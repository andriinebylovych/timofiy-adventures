/* Deterministic world simulation; rendering and input are separate. */
(function(root,factory){const K=typeof module==='object'?require('./rig.js'):root.HouseSkeletonKit; const api=factory(K); if(typeof module==='object')module.exports=api; root.SkeletonGame=api;})(globalThis,function(K){
'use strict';
const GROUND=765, SCALE=.88, WORLD=6400, STEP=1/60;
const roofY=c=>GROUND-(78-40.3*c.crush)*(174/180);
class World {
 constructor(random=Math.random){this.random=random;this.reset();}
 reset(){this.absent=false;this.introKind='intro';this.introStartJump=0;this.introActive=false;this.introAge=0;this.sceneTime=0;this.time=0;this.score=0;this.kills=0;this.camera=0;this.id=0;this.hero={x:610,groundY:GROUND,scale:SCALE,facing:1,jumpY:0,vy:0};this.phase=0;this.walk=0;this.attack=null;this.nextAttack=0;this.cars=[];this.drones=[];this.effects=[];this.events=[];this.plants={};this.spawnCarIn=2;this.spawnDroneIn=4;this.celebrate=0;
  for(const [x,col,v] of [[120,'blue',42],[810,'yellow',-40],[1220,'red',-55],[1500,'green',-65]])this.addCar(x,col,v);
  this.addDrone(870,340,-60);this.addDrone(1380,310,-72);this.updatePose();
 }
 beginIntro(){this.reset();this.startTransition('intro');}
 togglePresence(){if(this.introActive)return false;this.startTransition(this.absent?'appear':'vanish');return true;}
 startTransition(kind){
  this.introKind=kind;this.introActive=true;this.introAge=0;this.introStartJump=this.hero.jumpY;
  this.attack=null;this.walk=0;this.plants={};this.drones=[];this.effects=[];this.events=[];this.celebrate=0;
  this.hero.vy=0;if(kind!=='vanish')this.hero.jumpY=32;this.updatePose();
 }
 finishIntro(){if(!this.introActive)return;this.absent=this.introKind==='vanish';this.introActive=false;this.introAge=9;this.hero.jumpY=0;this.hero.vy=0;this.attack=null;this.effects=[];this.events=[];this.plants={};this.nextAttack=this.time;this.spawnDroneIn=.6;this.updatePose();}
 advanceCars(dt){
  for(const c of this.cars){c.previousX=c.x;c.age+=dt;if(c.state==='driving'){c.x+=c.speed*dt;c.wheel+=c.speed*dt/21;}else if(c.state==='crushing'){c.crush=K.clamp(c.age/.24,0,1);if(c.crush>=1){c.state='crushed';c.age=0;}}}
 }
 stepAmbient(dt){
  this.sceneTime+=dt;this.events=[];this.advanceCars(dt);
  this.cars=this.cars.filter(c=>c.state==='crushed'?c.age<4:Math.abs(c.x-this.hero.x)<2100);
  this.spawnCarIn-=dt;
  if(this.spawnCarIn<=0){this.spawnCarIn=2+this.random()*2;if(this.cars.filter(c=>c.state==='driving').length<6){const right=this.random()>.3;this.addCar(this.camera+(right?1700:-220),['blue','yellow','red','green'][Math.floor(this.random()*4)],(right?-1:1)*(35+this.random()*50));}}
 }
 stepIntro(dt){const elapsed=Math.min(dt,9-this.introAge);this.introAge+=elapsed;this.stepAmbient(elapsed);
  this.hero.jumpY=this.introKind==='vanish'?this.introStartJump*(1-K.ease(this.introAge/1.125)):32*(1-K.ease((this.introAge-6.6)/1.875));this.updatePose();
  if(this.introAge>=9-1e-8)this.finishIntro();
 }
 addCar(x,color='yellow',speed=-50){const c={id:++this.id,x,previousX:x,color,speed,state:'driving',crush:0,age:0,wheel:0};this.cars.push(c);return c;}
 addDrone(x,y,speed=-80){const d={id:++this.id,x,y,baseY:y,speed,state:'flying',age:0,radius:32,seed:this.random()*6};this.drones.push(d);return d;}
 updatePose(){const footTargets={};for(const c of this.cars)if(c.state==='crushing'&&this.hero.jumpY===0&&!this.introActive&&!this.absent)footTargets[c.foot]=K.worldToLocal({x:c.ankleX,y:roofY(c)-27*SCALE},this.hero);
  for(const [foot,x] of Object.entries(this.plants))if(!footTargets[foot])footTargets[foot]=K.worldToLocal({x,y:GROUND-27*SCALE},this.hero);
  this.pose=K.samplePose({time:this.time,walk:this.walk,phase:this.phase,attackAge:this.attack?this.time-this.attack.start:null,attackTarget:this.attack?K.worldToLocal(this.attack.target,this.hero):undefined,footTargets});this.contacts=K.contactsWorld(this.pose,this.hero);
 }
 beginAttack(){if(this.introActive||this.absent)return;if(this.time+1e-8<this.nextAttack)return; const h=this.hero;let best=null;
  for(const d of this.drones){if(d.state!=='flying')continue;const dx=(d.x-h.x)*h.facing;if(dx<25||dx>300)continue;
   const jump=d.y<275&&h.jumpY===0?110:h.jumpY;const shoulder={x:h.x+66*SCALE*h.facing,y:GROUND+(282-737)*SCALE-jump};
   const target={x:d.x+d.speed*.25,y:d.y};const dist=Math.hypot(target.x-shoulder.x,target.y+31*SCALE-shoulder.y);
   if(dist<208*SCALE+25&&(!best||dx<best.dx))best={d,dx,target,jump};
  }
  if(best&&best.jump===110&&h.jumpY===0){h.vy=650;this.plants={};this.events.push('jump');}
  this.attack={id:++this.id,start:this.time,target:best?best.target:K.localToWorld({x:565,y:290},h)};this.nextAttack=this.time+.72;this.events.push('swing');
 }
 effect(x,y,kind,points){this.effects.push({x,y,kind,points,age:0});if(this.effects.length>40)this.effects.shift();}
 step(dt,input={}){if(this.introActive){this.stepIntro(dt);return;}if(this.absent){this.stepAmbient(dt);return;}this.sceneTime+=dt;const previous=this.contacts,oldHero={...this.hero},oldTime=this.time,oldPhase=this.phase;this.events=[];this.time+=dt;const h=this.hero;
  const move=(input.right?1:0)-(input.left?1:0);const oldFacing=h.facing;if(move)h.facing=move;
  if(oldFacing!==h.facing){this.plants={};for(const c of this.cars)if(c.state==='crushing'){c.state='crushed';c.crush=1;c.age=0;}}
  h.x=K.clamp(h.x+move*220*dt,190,WORLD-190);this.walk=Math.min(1,this.walk+ (move?dt*8:-dt*8));this.walk=Math.max(0,this.walk);if(move)this.phase+=220*dt*Math.PI*2/232;
  if(move&&h.jumpY===0&&Math.floor(oldPhase/Math.PI)!==Math.floor(this.phase/Math.PI))this.events.push('step');
  if(input.attack)this.beginAttack();
  if(h.jumpY>0||h.vy>0){h.jumpY+=h.vy*dt-850*dt*dt;h.vy-=1700*dt;if(h.jumpY<=0){h.jumpY=0;h.vy=0;this.events.push('land');}this.plants={};}
  if(this.attack&&this.time-this.attack.start>.62)this.attack=null;
  this.advanceCars(dt);
  // Lock a grounded ankle in world space until its next swing; feet do not skate with the torso.
  const free=K.samplePose({time:this.time,walk:this.walk,phase:this.phase});
  for(const name of ['back','front']){const p=K.localToWorld(free.legs[name].end,h);if(h.jumpY||p.y<GROUND-27*SCALE-1||oldFacing!==h.facing)delete this.plants[name];else if(this.plants[name]===undefined)this.plants[name]=p.x;
   if(this.plants[name]!==undefined&&Math.abs(this.plants[name]-h.x)>95)delete this.plants[name];}
  this.updatePose();
  const occupied=new Set(this.cars.filter(c=>c.state==='crushing').map(c=>c.foot));
  if(h.jumpY===0)for(const c of this.cars){if(c.state!=='driving')continue;const roof={x:c.x+48*174/180,width:80*174/180,y:roofY(c)};
   for(const name of ['back','front']){if(occupied.has(name))continue;const s=this.contacts.soles[name],p=previous.soles[name];const dx=c.x-c.previousX;
    const relative={a:{x:p.a.x+dx,y:p.a.y},b:{x:p.b.x+dx,y:p.b.y}};
    const overlap=Math.max(s.a.x,s.b.x)>=roof.x&&Math.min(s.a.x,s.b.x)<=roof.x+roof.width;
    const pressure=s.a.y>=GROUND-5&&p.a.y>=GROUND-5&&overlap;
    if(K.crossedRoof(relative,s,roof)||pressure){c.state='crushing';c.age=0;c.foot=name;c.ankleX=K.localToWorld(this.pose.legs[name].end,h).x;occupied.add(name);delete this.plants[name];this.score+=2;this.effect((s.a.x+s.b.x)/2,roof.y,'dust',2);this.events.push('crush');break;}
   }
  }
  this.updatePose();
  // Clip both moving trajectories to the exact active interval, including boundary steps.
  let sweep=null;
  if(this.attack){const start=Math.max(oldTime,this.attack.start+.14),end=Math.min(this.time,this.attack.start+.32);
   if(end>=start){const palmAt=t=>{const f=K.clamp((t-oldTime)/dt,0,1),tr={...h,x:K.lerp(oldHero.x,h.x,f),jumpY:K.lerp(oldHero.jumpY,h.jumpY,f)};
    const pose=K.samplePose({time:t,walk:this.walk,phase:K.lerp(oldPhase,this.phase,f),attackAge:t-this.attack.start,attackTarget:K.worldToLocal(this.attack.target,tr)});return K.contactsWorld(pose,tr).palm;};
    sweep={a:palmAt(start),b:palmAt(end),f0:(start-oldTime)/dt,f1:(end-oldTime)/dt};}}
  for(const d of this.drones){const prev={x:d.x,y:d.y};d.age+=dt;if(d.state==='flying'){d.x+=d.speed*dt;d.y=d.baseY+Math.sin(d.age*1.8+d.seed)*9;
    if(sweep){const at=f=>({x:K.lerp(prev.x,d.x,f),y:K.lerp(prev.y,d.y,f)});
     if(K.sweptCircleHit(sweep.a,sweep.b,at(sweep.f0),at(sweep.f1),this.contacts.radius+d.radius)){d.state='falling';d.age=0;d.facing=h.facing;this.score+=10;this.kills++;this.effect(sweep.b.x,sweep.b.y,'impact',10);this.events.push('hit');if(this.kills%10===0)this.celebrate=3;}
    }
   }else{d.x+=d.facing*170*dt;d.y+=220*dt;}}
  this.camera=K.clamp(h.x-640,0,WORLD-1600);this.celebrate=Math.max(0,this.celebrate-dt);
  this.cars=this.cars.filter(c=>c.state==='crushed'?c.age<4:Math.abs(c.x-h.x)<2100);
  this.drones=this.drones.filter(d=>d.state==='falling'?d.age<.7:Math.abs(d.x-h.x)<2000);
  this.effects=this.effects.filter(e=>(e.age+=dt)<.85);
  this.spawnCarIn-=dt;this.spawnDroneIn-=dt;
  if(this.spawnCarIn<=0){this.spawnCarIn=2+this.random()*2;if(this.cars.filter(c=>c.state==='driving').length<6){const right=this.random()>.3;this.addCar(this.camera+(right?1700:-220),['blue','yellow','red','green'][Math.floor(this.random()*4)],(right?-1:1)*(35+this.random()*50));}}
  if(this.spawnDroneIn<=0){this.spawnDroneIn=3+this.random()*2;if(this.drones.filter(d=>d.state==='flying').length<3){const right=h.facing===1;this.addDrone(this.camera+(right?1690:-90),this.time<15?310+this.random()*65:200+this.random()*190,(right?-1:1)*(60+this.random()*40));}}
 }
}
return {World,GROUND,SCALE,WORLD,STEP,roofY};
});
