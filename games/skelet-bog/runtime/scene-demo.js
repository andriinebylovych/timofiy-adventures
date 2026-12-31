/* Animation/art laboratory, not a complete game. Reusable drawing helpers. */
(function(root){
  'use strict';
  const K=root.HouseSkeletonKit;
  const W=1600,H=900;
  function drawCar(ctx,images,x,groundY,color='blue',crush=0,rotation=0,width=174) {
    const s=width/180;
    ctx.save();ctx.translate(x,groundY-86*s);ctx.scale(s,s);
    ctx.fillStyle='#263e5140';ctx.beginPath();ctx.ellipse(90,81,87,8,0,0,Math.PI*2);ctx.fill();
    if(crush>=0.98)ctx.drawImage(images['assets/cars/car-crushed-'+color+'.svg'],0,0,180,86);
    else {
      ctx.save();ctx.translate(90,70);ctx.scale(1+crush*0.08,1-crush*0.65);ctx.translate(-90,-70);
      ctx.drawImage(images['assets/cars/car-body-'+color+'.svg'],0,0,180,86);ctx.restore();
      for(const axle of [44,139]){
        ctx.save();ctx.translate(axle+(axle<90?-crush*7:crush*7),66+crush*9);
        ctx.scale(1,1-crush*0.3);ctx.rotate(rotation);
        ctx.drawImage(images['assets/cars/wheel.svg'],-22,-22,44,44);ctx.restore();
      }
    }
    ctx.restore();
  }
  function tile(ctx,image,y,h,offset=0) {
    const x=-((offset%1600)+1600)%1600;
    ctx.drawImage(image,x,y,1600,h);ctx.drawImage(image,x+1600,y,1600,h);
  }
  function background(ctx,images,t=0,cameraX=0,weather={}) {
    ctx.drawImage(images['assets/world/sky.svg'],0,0,W,H);
    if(weather.overcast){ctx.save();ctx.globalAlpha=weather.overcast*.85;ctx.fillStyle='#eef0ee';ctx.fillRect(0,0,W,H);ctx.restore();}
    if(weather.darkness){ctx.save();ctx.globalAlpha=weather.darkness*.55;ctx.fillStyle='#46566d';ctx.fillRect(0,0,W,H);ctx.restore();}
    tile(ctx,images['assets/world/hills-tile.svg'],310,330,cameraX*.12);
    for(let i=0;i<5;i++){
      const x=((i*390-t*(8+i*2)-cameraX*.08)%1900+1900)%1900-260;
      ctx.save();ctx.filter='brightness('+(1-(weather.darkness||0)*.86)+')';
      ctx.drawImage(images['assets/world/cloud-'+(i%2?'b':'a')+'.svg'],x,90+(i%3)*95,260+(i%2)*30,110);ctx.restore();
    }
    tile(ctx,images['assets/world/town-tile.svg'],390,300,cameraX*.3);
    tile(ctx,images['assets/world/trees-tile.svg'],485,190,cameraX*.55);
    tile(ctx,images['assets/world/road-tile.svg'],660,240,cameraX);
  }
  function drone(ctx,images,x,y,w=138,angle=0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(images['assets/enemies/shahed.svg'],-w/2,-w*110/360,w,w*110/180);ctx.restore();
  }
  function rounded(ctx,x,y,w,h,rad,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,w,h,rad);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}
  }
  function ui(ctx,images){
    rounded(ctx,24,24,194,76,24,'#1f4d77c9','#ffffff55');
    ctx.drawImage(images['assets/ui/star.svg'],37,36,53,53);
    ctx.fillStyle='#fff';ctx.font='bold 42px sans-serif';ctx.fillText('120',105,77);
    rounded(ctx,1496,24,78,76,23,'#1f4d77c9','#ffffff55');ctx.drawImage(images['assets/ui/pause.svg'],1511,35,48,48);
    for(const [name,x] of [['left',40],['right',170],['hand',1450]]){
      rounded(ctx,x,780,108,100,36,'#1e435f99','#ffffffb0');
      ctx.drawImage(images['assets/ui/'+name+'.svg'],x+22,798,64,64);
    }
  }
  function drawScene(ctx,images,manifest,t=0,opts={}) {
    background(ctx,images,t,opts.cameraX||0);
    const tr={x:opts.x??610,groundY:765,scale:0.88,facing:opts.facing??1,jumpY:opts.jumpY||0};
    const cycle=((t%3)+3)%3;
    const age=opts.attackAge!==undefined?opts.attackAge:(cycle<0.62?cycle:null);
    const stomp=cycle<0.58;
    const press=K.ease((cycle-0.07)/0.36);
    // Follow the animated roof during the scripted compression, then release.
    let demoAnkleY=626.5+42.8*press;
    if(cycle<.07)demoAnkleY=K.lerp(600,626.5,K.ease(cycle/.07));
    if(cycle>.50)demoAnkleY=K.lerp(669.3,710,K.ease((cycle-.50)/.08));
    const footTargets=opts.showcase===false?{}:(stomp?{front:{x:382,y:demoAnkleY}}:{});
    const pose=K.samplePose({time:t,walk:opts.walk??0.8,phase:opts.phase,attackAge:age,footTargets});
    const contacts=K.contactsWorld(pose,tr);
    drawCar(ctx,images,120,765,'blue',0,t*3);
    drawCar(ctx,images,1100,765,'red',0,t*3);
    drawCar(ctx,images,1370,765,'green',0,t*3);
    const carX=tr.x+(tr.facing===1?31:-205);
    drawCar(ctx,images,carX,765,'yellow',stomp?press:1,t*2);
    K.drawSkeleton(ctx,images,manifest,pose,tr);
    drone(ctx,images,1320-(t*24)%110,195,138,-0.06);
    drone(ctx,images,1430-(t*17)%110,390,128,0.08);
    const hit=age!==null&&age>=0.23&&age<0.62;
    if(age!==null&&age<0.62){
      const p=contacts.palm;
      const a=K.clamp((age-0.23)/.39,0,1);
      const at={x:p.x+tr.facing*(69+a*120),y:p.y-5+a*40};
      drone(ctx,images,at.x,at.y,136,hit?a*2.1:0);
      if(hit){
        ctx.save();ctx.globalAlpha=1-a;
        ctx.drawImage(images['assets/effects/impact.svg'],p.x-8,p.y-49,94,94);
        for(let i=0;i<3;i++)ctx.drawImage(images['assets/effects/debris.svg'],p.x+50+a*(70+i*40),p.y+40+a*(60+i*35),22+i*4,22+i*4);
        ctx.restore();
      }
    } else drone(ctx,images,1050-cycle*45,270,136,0);
    if(stomp&&press>0.1){
      ctx.save();ctx.globalAlpha=Math.sin(press*Math.PI)*0.95;
      ctx.drawImage(images['assets/effects/dust.svg'],carX-43,683,120,75);
      ctx.drawImage(images['assets/effects/dust.svg'],carX+133,683,120,75);ctx.restore();
    }
    tile(ctx,images['assets/world/grass-tile.svg'],860,65,opts.cameraX||0);
    if(opts.hud!==false)ui(ctx,images);
    if(opts.debug){
      ctx.save();ctx.strokeStyle='#ef3387';ctx.fillStyle='#ef3387';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(contacts.palm.x,contacts.palm.y,contacts.radius,0,Math.PI*2);ctx.stroke();
      for(const s of Object.values(contacts.soles)){ctx.beginPath();ctx.moveTo(s.a.x,s.a.y);ctx.lineTo(s.b.x,s.b.y);ctx.stroke();}
      ctx.restore();
    }
    return {pose,contacts,tr};
  }
  root.HouseSkeletonScene={W,H,drawScene,drawCar,background,drone};
  if(typeof module==='object'&&module.exports)module.exports=root.HouseSkeletonScene;
})(typeof globalThis!=='undefined'?globalThis:this);
