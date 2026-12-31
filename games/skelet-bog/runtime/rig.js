/* HouseSkeletonKit v1. Plain JS, Canvas 2D. Browser + CommonJS; no dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HouseSkeletonKit = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const BASELINE = 737, ORIGIN_X = 320, TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const mixPoint = (a,b,t) => ({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const rotate = (p,a) => ({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)});

  /** Solve a two-bone chain; end is the REACHABLE endpoint, not an unclamped target. */
  function solveIK(root, target, l1, l2, bend = 1) {
    const dx=target.x-root.x, dy=target.y-root.y, raw=Math.hypot(dx,dy);
    const d=clamp(raw,Math.abs(l1-l2)+0.001,l1+l2-0.001);
    const ux=raw>0.0001?dx/raw:0, uy=raw>0.0001?dy/raw:1;
    const a=(l1*l1-l2*l2+d*d)/(2*d);
    const h=Math.sqrt(Math.max(0,l1*l1-a*a));
    const joint={x:root.x+ux*a-uy*h*bend,y:root.y+uy*a+ux*h*bend};
    const end={x:root.x+ux*d,y:root.y+uy*d};
    return {root:{...root},joint,end,
      a1:Math.atan2(joint.y-root.y,joint.x-root.x)-Math.PI/2,
      a2:Math.atan2(end.y-joint.y,end.x-joint.x)-Math.PI/2};
  }

  /** Angles in radians; points are in the 640x800 rig's local space. */
  function samplePose({time=0, walk=0, phase, attackAge=null,
    attackTarget={x:570,y:180}, footTargets={}}={}) {
    const moving=clamp(Math.abs(walk),0,1);
    const ph=phase===undefined ? time*TAU*0.95 : phase;
    const bob=6+moving*2*Math.cos(ph*2)+(1-moving)*Math.sin(time*2)*1.5;
    const torso={x:320,y:276+bob};
    const hipY=468+bob;
    const legs={};
    for(const [name,x,offset] of [['back',287,Math.PI],['front',353,0]]) {
      const cycle=ph+offset;
      const ankle=footTargets[name] || {
        x:x+moving*34*Math.cos(cycle),
        y:710-moving*92*Math.max(0,Math.sin(cycle))
      };
      legs[name]=solveIK({x,y:hipY},ankle,116,126,-1);
    }
    const frontShoulder={x:386,y:276+bob},backShoulder={x:254,y:276+bob};
    const idle={x:433+moving*12*Math.sin(ph),y:429+bob};
    let wrist={...idle}, handAngle=Math.PI-0.12;
    const age=attackAge;
    const attacking=Number.isFinite(age)&&age>=0&&age<0.62;
    if(attacking) {
      const windup={x:414,y:346+bob};
      const targetWrist={x:attackTarget.x,y:attackTarget.y+31};
      if(age<0.12) {
        const f=ease(age/0.12); wrist=mixPoint(idle,windup,f);
        handAngle=lerp(Math.PI-0.12,-0.85,f);
      } else if(age<0.25) {
        const f=ease((age-0.12)/0.13); wrist=mixPoint(windup,targetWrist,f);
        handAngle=lerp(-0.85,0,f);
      } else if(age<0.32) { wrist=targetWrist; handAngle=0; }
      else {
        const f=ease((age-0.32)/0.30); wrist=mixPoint(targetWrist,idle,f);
        handAngle=lerp(0,Math.PI-0.12,f);
      }
    }
    const front=solveIK(frontShoulder,wrist,100,108,-1);
    const back=solveIK(backShoulder,{x:211-moving*17*Math.sin(ph),y:430+bob},100,108,1);
    const handOffset=rotate({x:0,y:-31},handAngle);
    const palm={x:front.end.x+handOffset.x,y:front.end.y+handOffset.y};
    return {
      torso, pelvis:{x:320,y:hipY}, legs,
      arms:{front,back},handAngle,
      cottage:{x:320,y:268+bob,angle:Math.sin(ph)*0.023*moving+Math.sin(time*1.6)*0.006},
      attackActive:attacking&&age>=0.14&&age<=0.32,
      attacking, contacts:{palm,radius:28,
        soles:Object.fromEntries(Object.entries(legs).map(([k,v])=>[k,
          {a:{x:v.end.x-14,y:v.end.y+27},b:{x:v.end.x+59,y:v.end.y+27}}]))}
    };
  }

  function localToWorld(p, tr) {
    const scale=tr.scale===undefined?0.88:tr.scale, facing=tr.facing===-1?-1:1;
    return {x:tr.x+(p.x-ORIGIN_X)*scale*facing,
      y:tr.groundY-(tr.jumpY||0)+(p.y-BASELINE)*scale};
  }
  function worldToLocal(p,tr) {
    const scale=tr.scale===undefined?0.88:tr.scale,facing=tr.facing===-1?-1:1;
    return {x:ORIGIN_X+(p.x-tr.x)/(scale*facing),
      y:BASELINE+(p.y-tr.groundY+(tr.jumpY||0))/scale};
  }
  function contactsWorld(pose,tr) {
    return {palm:localToWorld(pose.contacts.palm,tr),radius:pose.contacts.radius*(tr.scale??0.88),
      soles:Object.fromEntries(Object.entries(pose.contacts.soles).map(([name,s])=>[name,
        {a:localToWorld(s.a,tr),b:localToWorld(s.b,tr)}]))};
  }
  /** Relative sweep catches fast moving drones and palms between frames. */
  function sweptCircleHit(handPrev,handNow,dronePrev,droneNow,combinedRadius) {
    const a={x:handPrev.x-dronePrev.x,y:handPrev.y-dronePrev.y};
    const b={x:handNow.x-droneNow.x,y:handNow.y-droneNow.y};
    const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
    const t=l?clamp(-(a.x*dx+a.y*dy)/l,0,1):0;
    return (a.x+dx*t)**2+(a.y+dy*t)**2 <= combinedRadius**2;
  }
  /** First descending crossing of a car roof. World points, Y down. */
  function crossedRoof(previous,current,roof) {
    const y0=(previous.a.y+previous.b.y)/2,y1=(current.a.y+current.b.y)/2;
    if(y1<=y0||y0>roof.y+0.01||y1<roof.y)return false;
    const t=clamp((roof.y-y0)/(y1-y0),0,1);
    const a=lerp(previous.a.x,current.a.x,t),b=lerp(previous.b.x,current.b.x,t);
    return Math.max(a,b)>=roof.x && Math.min(a,b)<=roof.x+roof.width;
  }
  function drawPart(ctx,images,manifest,name,x,y,angle=0) {
    const entry=manifest.hero.parts[name], box=entry.box, image=images[entry.path];
    if(!image)throw new Error('Missing SVG part: '+entry.path);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(image,box[0],box[1],box[2],box[3]);ctx.restore();
  }
  function drawSkeleton(ctx,images,manifest,pose,tr) {
    ctx.save();ctx.translate(tr.x,tr.groundY-(tr.jumpY||0));
    ctx.scale((tr.facing===-1?-1:1)*(tr.scale??0.88),tr.scale??0.88);
    ctx.translate(-ORIGIN_X,-BASELINE);
    const leg=(name)=>{
      const l=pose.legs[name];
      drawPart(ctx,images,manifest,'thigh',l.root.x,l.root.y,l.a1);
      drawPart(ctx,images,manifest,'shin',l.joint.x,l.joint.y,l.a2);
      drawPart(ctx,images,manifest,'foot',l.end.x,l.end.y,0);
    };
    const arm=(name)=>{
      const a=pose.arms[name];
      drawPart(ctx,images,manifest,'upper-arm',a.root.x,a.root.y,a.a1);
      drawPart(ctx,images,manifest,'forearm',a.joint.x,a.joint.y,a.a2);
      drawPart(ctx,images,manifest,'hand',a.end.x,a.end.y,name==='front'?pose.handAngle:Math.PI+0.12);
    };
    ctx.save();ctx.globalAlpha*=0.88;leg('back');arm('back');ctx.restore();
    drawPart(ctx,images,manifest,'torso',pose.torso.x,pose.torso.y);
    drawPart(ctx,images,manifest,'pelvis',pose.pelvis.x,pose.pelvis.y);
    leg('front');arm('front');
    drawPart(ctx,images,manifest,'cottage',pose.cottage.x,pose.cottage.y,pose.cottage.angle);
    ctx.restore();
  }
  function loadAssets(encoded,ImageClass) {
    const C=ImageClass || (typeof Image!=='undefined'?Image:null);
    if(!C)throw new Error('Pass ImageClass outside a browser');
    return Promise.all(Object.entries(encoded).map(([path,content])=>new Promise((resolve,reject)=>{
      const image=new C();image.onload=()=>resolve([path,image]);
      image.onerror=()=>reject(new Error('Could not load '+path));
      image.src='data:image/svg+xml;base64,'+content;
    }))).then(entries=>Object.fromEntries(entries));
  }
  return {BASELINE,ORIGIN_X,clamp,lerp,ease,distance,solveIK,samplePose,
    localToWorld,worldToLocal,contactsWorld,sweptCircleHit,crossedRoof,drawPart,drawSkeleton,loadAssets};
});
