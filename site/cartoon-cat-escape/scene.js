import {ESCAPE_DISTANCE} from './model.js?v=8';

const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const rand=n=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a);};

// Separation keeps moving the cat left, until his entire body is outside the screen.
export function catScreenX(width,unit,gap,carBase=width*.64){
 const far=Math.max(76*unit,width*.17),near=carBase-170*unit;
 if(gap<=85)return mix(near,far,clamp(gap/85,0,1));
 return far-(gap-85)/(ESCAPE_DISTANCE-85)*(far+130*unit);
}

export function createScene(canvas,g){
 const ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w=1000,h=700,u=1,ground=500,clock=0,confetti=[],sparkles=[];
 const stars=Array.from({length:60},(_,i)=>({x:rand(i*4+1),y:rand(i*4+2),r:.4+rand(i*4+3)*1.3}));
 const activeState=()=>g.state==='paused'?g.resumeState:g.state;
 const atGarage=()=>g.winReason==='garage'&&['arriving','won'].includes(activeState());
 const escaped=()=>g.winReason==='escape'&&['escaping','won'].includes(activeState());
 const camera=()=>atGarage()?180*u*smooth(g.arrival/1.65):0;
 const baseX=()=>w*.64;
 const carX=()=>baseX()+(atGarage()?160*u*smooth(g.arrival/1.6):
   (g.state==='menu'?0:clamp((g.speed-8)/26,0,1)*35*u+g.escapeProgress*22*u))-camera();
 const garageX=()=>baseX()+160*u+Math.max(0,g.route.goal-g.distance)*3*u-camera();
 const catX=()=>{
   const normal=catScreenX(w,u,g.gap,baseX());
   if(['caught','lost'].includes(activeState()))return mix(normal,carX()-158*u,smooth(g.captureProgress));
   return atGarage()?mix(normal,baseX()+3*u,smooth(g.arrival/1.55))-camera():normal;
 };
 function resize(){const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ground=h*(w<h?.67:.73);u=w<h?w/530:Math.min(w/860,h/500);}
 addEventListener('resize',resize);resize();
 function round(x,y,ww,hh,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,ww,hh,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
 function path(points,fill,stroke,width=2){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
 function ellipse(x,y,rx,ry,fill,rotation=0){ctx.beginPath();ctx.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rotation,0,TAU);ctx.fillStyle=fill;ctx.fill();}
 function line(x1,y1,x2,y2,color,width){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 function scenery(){
   const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#0d2033');sky.addColorStop(.62,g.route.sky);sky.addColorStop(1,'#19312f');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
   stars.forEach(s=>ellipse(s.x*w,s.y*ground*.78,s.r,s.r,`rgba(212,237,221,${.2+.45*s.x})`));
   const mx=w*.82,my=Math.max(150,h*.23),mr=32*u;
   const glow=ctx.createRadialGradient(mx,my,mr*.7,mx,my,mr*4);glow.addColorStop(0,'#ffe7ac21');glow.addColorStop(1,'#ffe7ac00');ctx.fillStyle=glow;ctx.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);
   ellipse(mx,my,mr,mr,'#ece7bd');ellipse(mx-10*u,my-9*u,4*u,5*u,'#d9d9b0');ellipse(mx+9*u,my+8*u,7*u,6*u,'#d9d9b0');
   const travel=g.distance*3*u+camera();
   for(let layer=0;layer<3;layer++){
     const base=ground-(130-layer*49)*u,amp=(50-layer*7)*u;ctx.beginPath();ctx.moveTo(0,ground);
     for(let x=0;x<=w+12;x+=12){const t=(x+travel*(.05+layer*.06))/(200*u);ctx.lineTo(x,base+Math.sin(t+layer)*amp+Math.sin(t*1.9+layer)*amp*.3);}
     ctx.lineTo(w,ground);ctx.closePath();ctx.fillStyle=[g.route.hills,'#173e44','#153a3b'][layer];ctx.fill();
   }
   for(let layer=0;layer<2;layer++){
     const spacing=(layer?155:105)*u,drift=travel*(layer?.55:.25),off=drift%spacing;
     for(let i=-1;i<w/spacing+2;i++){
       const seed=i+Math.floor(drift/spacing)+40;tree(i*spacing-off,ground-(layer?0:37)*u,(90+rand(seed)*90)*(layer?1:.75)*u,layer?'#0d2d31':'#1c4146');
     }
   }
   const road=ctx.createLinearGradient(0,ground,0,h);road.addColorStop(0,'#546157');road.addColorStop(.1,'#424d45');road.addColorStop(1,'#243a37');ctx.fillStyle=road;ctx.fillRect(0,ground,w,h-ground);
   line(0,ground+5*u,w,ground+5*u,'#a5aa7b',4*u);line(0,ground+9*u,w,ground+9*u,'#293e35',5*u);
   for(let i=-1;i<w/(120*u)+2;i++)round(i*120*u-travel%(120*u),ground+55*u,58*u,5*u,3*u,'#a9ad7e55');
   for(let i=-1;i<w/(83*u)+2;i++){const x=i*83*u-travel%(83*u),yy=ground+24*u+rand(i+Math.floor(travel/(83*u)))*8*u;ellipse(x,yy,2*u,u,'#c3c29c60');}
   for(let i=0;i<12;i++){const x=(rand(i+500)*w-travel*.25%(w+60)+w+60)%(w+60)-30,y=ground-(25+rand(i+800)*145)*u+Math.sin(clock*.7+i)*7*u;ellipse(x,y,1.8*u,1.8*u,'#b3dc7888');}
 }
 function tree(x,y,height,color){ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.fillRect(-4*u,-height*.65,8*u,height*.65);for(let j=0;j<3;j++){const yy=-height+j*height*.23,ww=height*(.25+j*.08);path([[0,yy],[-ww,yy+height*.5],[ww,yy+height*.5]],color);}ctx.restore();}
 const worldX=distance=>baseX()+(distance-g.distance)*3*u;
 function sign(x,text){
   line(x,ground,x,ground-68*u,'#a59d7c',4*u);round(x-34*u,ground-87*u,68*u,27*u,6*u,'#e6d69f','#6a785f');
   ctx.fillStyle='#263d3b';ctx.font=`900 ${Math.max(10,11*u)}px system-ui`;ctx.textAlign='center';ctx.fillText(text,x,ground-69*u);
 }
 function adventure(front=false){
   if(g.state==='menu')return;
   if(!front){
     for(const marker of g.stumbleMarkers)log(catScreenX(w,u,marker.gap,baseX())-(g.distance-marker.distance)*3*u);
     const next=g.route.cues.slice(g.storyIndex).find(cue=>cue[1]==='stumble')?.[0];
     if(next!==undefined&&next-g.distance<65)log(catX()+Math.max(0,next-g.distance)*3*u);
     const pathX=worldX(g.sections[3]+300);
     if(pathX>-140*u&&pathX<w+140*u){
       line(pathX-115*u,ground-65*u,pathX+20*u,ground-8*u,'#b9a77677',16*u);
       for(let i=0;i<4;i++)ellipse(pathX-(i*29)*u,ground-(12+i*13)*u,5*u,3*u,'#d7c49a88',.45);
       sign(pathX+48*u,'СТЕЖКА');
     }
   }
   for(const landmark of g.landmarks)adventureSection(landmark.offset,landmark.kind,front);
 }
 function log(xx){
   if(xx< -100*u||xx>w+50*u)return;
   ctx.save();ctx.translate(xx,ground-7*u);ctx.rotate(-.1);round(-28*u,-10*u,58*u,19*u,8*u,'#885c48','#c99a6c');ellipse(28*u,0,8*u,9*u,'#e1b881');ellipse(28*u,0,4*u,5*u,'#aa7951');line(-16*u,-4*u,13*u,-4*u,'#bc8d62',2*u);ctx.restore();
 }
 function adventureSection(offset,kind,front){
   if(kind==='bridge'){
     const left=worldX(offset+60),right=worldX(offset+120),span=right-left;
     if(right< -100*u||left>w+100*u)return;
     if(!front){
       const water=ctx.createLinearGradient(0,ground,0,h);water.addColorStop(0,'#183d53');water.addColorStop(1,'#236779');
       ctx.fillStyle=water;ctx.fillRect(left-8*u,ground,span+16*u,h-ground);
       for(let i=0;i<7;i++){const yy=ground+(30+i*30)*u;for(let j=0;j<3;j++){const xx=left+((j*65+clock*18+i*13)%(span/u))*u;line(xx,yy,Math.min(right,xx+30*u),yy,'#9adfdf66',2*u);}}
       path([[left-25*u,ground],[left-8*u,ground+70*u],[left+8*u,ground]],'#254b4c');
       path([[right-8*u,ground],[right+8*u,ground+70*u],[right+25*u,ground]],'#254b4c');
       const crumble=smooth((g.distance-offset-160)/45);
       for(let i=0;i<9;i++){const fall=i%3===1?crumble*65*u:0,xx=left+i*span/9;round(xx,ground-3*u+fall,span/9-2*u,12*u,2*u,fall>0?'#a46a44':'#d7a064','#f6cb8c');}
       for(const xx of [left-8*u,right+8*u]){line(xx,ground,xx,ground-76*u,'#9c7255',7*u);ellipse(xx,ground-78*u,6*u,6*u,'#f1c98b');}
       ctx.beginPath();ctx.moveTo(left-8*u,ground-67*u);ctx.quadraticCurveTo((left+right)/2,ground-26*u,right+8*u,ground-67*u);ctx.strokeStyle='#d8c292';ctx.lineWidth=3*u;ctx.stroke();sign(left-58*u,'МІСТ');
     }else{line(left,ground+12*u,right,ground+12*u,'#714d3c',6*u);for(const xx of [left+12*u,right-12*u])line(xx,ground+12*u,xx,ground+60*u,'#6c6357',9*u);}
   }else if(kind==='tunnel'){
     const left=worldX(offset+60),right=worldX(offset+140);
     if(right< -120*u||left>w+120*u)return;
     if(!front){
       path([[left-60*u,ground],[left-35*u,ground-220*u],[left+80*u,ground-265*u],[right+50*u,ground-185*u],[right+70*u,ground]],'#405664','#71817b',3*u);
       const light=ctx.createLinearGradient(left,0,right,0);light.addColorStop(0,'#596367');light.addColorStop(.12,'#17262e');light.addColorStop(.88,'#17262e');light.addColorStop(1,'#707b73');round(left,ground-175*u,right-left,183*u,22*u,light);
       for(let i=0;i<4;i++){const xx=left+(i+.5)*(right-left)/4;ellipse(xx,ground-154*u,6*u,3*u,'#ffeab3');line(xx,ground-145*u,xx+18*u,ground-30*u,'#ffe8a912',18*u);}
       line(left,ground+5*u,right,ground+5*u,'#b5a984',4*u);sign(left-45*u,'ТУНЕЛЬ');
     }else{
       for(const xx of [left,right]){line(xx,ground+7*u,xx,ground-127*u,'#8c9690',13*u);ctx.beginPath();ctx.moveTo(xx,ground-127*u);ctx.quadraticCurveTo(xx+12*u,ground-192*u,xx+45*u,ground-178*u);ctx.strokeStyle='#a5aaa0';ctx.lineWidth=13*u;ctx.stroke();for(let yy=35;yy<130;yy+=30)line(xx-5*u,ground-yy*u,xx+5*u,ground-(yy+10)*u,'#efcf81',4*u);}
     }
   }
 }
 function props(){
   if(g.state==='menu'||escaped())return;
   const star=g.starTargets[g.starIndex];
   if(star){const x=worldX(star.distance);if(x>-35*u&&x<w+45*u){
     ctx.save();ctx.translate(x,ground-(star.airborne?105:64)*u);ctx.rotate(reduced?0:Math.sin(clock*3)*.12);
     const glow=ctx.createRadialGradient(0,0,5*u,0,0,43*u);glow.addColorStop(0,'#ffe39499');glow.addColorStop(1,'#ffe39400');ctx.fillStyle=glow;ctx.fillRect(-43*u,-43*u,86*u,86*u);
     starShape(0,0,23*u,'#ffe18b');ctx.restore();
   }}
   if(g.giftIndex<g.gifts.length){
     const x=baseX()+(g.gifts[g.giftIndex]-g.distance)*3*u;
     if(x<w+40){ctx.save();ctx.translate(x,ground-64*u+Math.sin(clock*4)*5*u);ctx.rotate(Math.sin(clock*2)*.12);const glow=ctx.createRadialGradient(0,0,0,0,0,38*u);glow.addColorStop(0,'#ffdf6870');glow.addColorStop(1,'#ffdf6800');ctx.fillStyle=glow;ctx.fillRect(-40*u,-40*u,80*u,80*u);path([[-9*u,-20*u],[13*u,-20*u],[4*u,-3*u],[16*u,-3*u],[-9*u,23*u],[-2*u,4*u],[-15*u,4*u]],'#ffe18b');ctx.restore();}
   }
   if(g.rampIndex<g.ramps.length){const x=baseX()+(g.ramps[g.rampIndex]-g.distance)*3*u;if(x<w+120)path([[x-55*u,ground],[x+27*u,ground-29*u],[x+35*u,ground]],'#cf935c','#f8c782',3*u);}
 }
 function garage(front=false){
   if(g.state==='menu'||escaped()||g.route.goal-g.distance>160)return;
   ctx.save();ctx.translate(garageX(),ground);ctx.scale(u,u);
   if(!front){
     round(-116,-166,242,170,5,'#45646a','#193a3e');path([[-137,-166],[4,-220],[148,-166]],'#b77962','#d4a487',5);
     round(-82,-124,169,126,7,'#142b32');const warm=ctx.createLinearGradient(0,-124,0,0);warm.addColorStop(0,'#345054');warm.addColorStop(1,'#c9b674');round(-78,-120,161,120,3,warm);
     line(-70,-4,76,-4,'#e6d29e',5);round(-47,-192,100,26,9,'#e8ddaa');ctx.fillStyle='#294742';ctx.font='900 13px system-ui';ctx.textAlign='center';ctx.fillText('НАШ ГАРАЖ',3,-174);ellipse(-102,-144,7,7,'#ffd887');ellipse(112,-144,7,7,'#ffd887');
   }else{
     round(-95,-128,15,131,2,'#6f8982');round(85,-128,15,131,2,'#6f8982');
     const close=atGarage()?clamp((g.arrival-1.65)/.95,0,1):0;
     if(close>0){ctx.save();ctx.beginPath();ctx.rect(-79,-124,164,127*close);ctx.clip();for(let i=0;i<7;i++)round(-79,-124+i*20,164,18,2,'#849b8d');round(-5,-13,22,5,2,'#3e5e5d');ctx.restore();}
   }
   ctx.restore();
 }
 function glove(x,y,angle,closed=0){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ellipse(0,0,12,13,'#eee9d5');line(-8,-6,mix(-13,-10,closed),mix(-17,-10,closed),'#eee9d5',7);line(-2,-10,mix(-4,-3,closed),mix(-24,-12,closed),'#eee9d5',7);line(5,-9,mix(9,6,closed),mix(-22,-11,closed),'#eee9d5',7);line(10,-1,mix(21,14,closed),mix(-9,-3,closed),'#eee9d5',7);line(-6,-2,-2,-5,'#81928b',1);line(0,-2,4,-4,'#81928b',1);ctx.restore();}
 function captureHands(){
   if(!['caught','lost'].includes(activeState()))return;
   const x=catX(),s=u*(w<h?1:1.06),p=smooth(g.captureProgress),t=g.time*7;
   ctx.save();ctx.translate(x,ground-8*u);ctx.scale(s,s);ctx.lineCap='round';ctx.lineJoin='round';
   for(const sign of [-1,1]){
     const startX=sign===1?(carX()-116*u-x)/s:-39+Math.sin(t)*14;
     const startY=sign===1?-75:-89+Math.sin(t)*20;
     const endX=(carX()-(sign===1?80:119)*u-x)/s;
     const handX=mix(startX,endX,p),handY=mix(startY,sign===1?-57:-21,p);
     const bend=sign===1?Math.max(45,handX*.65):mix(-53,handX*.25,p);
     ctx.beginPath();ctx.moveTo(sign*18,-131);ctx.quadraticCurveTo(bend,-105,handX,handY);
     ctx.strokeStyle='#45606e';ctx.lineWidth=13;ctx.stroke();ctx.strokeStyle='#091724';ctx.lineWidth=9;ctx.stroke();
     glove(handX,handY,mix(sign===1?.6:-.8,sign===1?-.15:.4,p),smooth((p-.4)/.6));
   }
   ctx.restore();
 }
 function cat(){
   const x=catX(),s=u*(w<h?1:1.06),st=activeState();
   if(x+100*s<0)return;
   const stop=atGarage()?1-smooth((g.arrival-.8)/.8):st==='caught'||st==='lost'?0:1;
   const t=st==='menu'?clock*1.4:g.time*7+(atGarage()?g.arrival*6:0)+(escaped()?g.escapeTime*8:0);
   const reach=st==='caught'||st==='lost'?1:atGarage()?.8:clamp(1-g.gap/75,0,1);
   const stumble=g.stumble>0?Math.sin((1-g.stumble/2)*Math.PI):0;
   ctx.save();ctx.translate(x,ground-8*u);ctx.scale(s,s);ellipse(0,5,51,8,'#081e2566');if(stumble>0&&!reduced){ctx.translate(0,stumble*32);ctx.rotate(stumble*.65);}ctx.translate(0,reduced?0:Math.sin(t*2)*3*stop*(1-stumble));ctx.lineCap='round';ctx.lineJoin='round';
   ctx.beginPath();ctx.moveTo(-9,-80);ctx.bezierCurveTo(-77,-61,-56,-129,-69,-122);ctx.strokeStyle='#0a1724';ctx.lineWidth=12;ctx.stroke();
   for(const sign of [-1,1]){
     const stride=Math.sin(t+(sign===1?Math.PI:0))*27*stop;ctx.beginPath();ctx.moveTo(sign*13,-83);ctx.quadraticCurveTo(sign*25+stride,-44,sign*27-stride,-8);ctx.strokeStyle='#4c6372';ctx.lineWidth=14;ctx.stroke();ctx.strokeStyle='#0a1825';ctx.lineWidth=10;ctx.stroke();ellipse(sign*27-stride+8,-6,20,9,'#0a1825');
   }
   ctx.beginPath();ctx.moveTo(-18,-142);ctx.quadraticCurveTo(-34,-111,-17,-82);ctx.quadraticCurveTo(3,-69,21,-85);ctx.quadraticCurveTo(31,-114,17,-141);ctx.closePath();ctx.fillStyle='#0a1825';ctx.fill();ctx.strokeStyle='#45606e';ctx.lineWidth=2;ctx.stroke();
   if(!['caught','lost'].includes(st))for(const sign of [-1,1]){
     const target=(carX()-116*u-x)/s;
     const handX=sign===1?mix(39+Math.sin(t)*15*stop,Math.max(35,target),reach):(-39+Math.sin(t)*14*stop);
     const handY=sign===1?mix(-81-Math.sin(t)*18*stop,-75,reach):(-89+Math.sin(t)*20*stop);
     ctx.beginPath();ctx.moveTo(sign*18,-131);ctx.quadraticCurveTo(sign===1?Math.max(50,handX*.65):-53,-105,handX,handY);ctx.strokeStyle='#45606e';ctx.lineWidth=13;ctx.stroke();ctx.strokeStyle='#091724';ctx.lineWidth=9;ctx.stroke();glove(handX,handY,sign===1?.6:-.8);
   }
   ctx.save();ctx.translate(0,-164);ctx.rotate(reduced?0:Math.sin(t*.5)*.035);path([[-30,-9],[-33,-53],[-9,-31],[12,-31],[35,-53],[31,-9]],'#091724','#45606e',2);ellipse(0,-4,38,34,'#0a1825');ellipse(-14,-10,9,14,'#f0eed8',-.1);ellipse(14,-10,9,14,'#f0eed8',.1);ellipse(-11,-8,3.3,8,'#182638');ellipse(17,-8,3.3,8,'#182638');path([[-3,2],[3,2],[0,6]],'#9faeaf');
   if(atGarage()&&g.arrival>1.4){ellipse(1,18,9,11,'#f1efd5');ellipse(1,18,5,8,'#132b36');ctx.fillStyle='#ffdb88';ctx.font='900 28px system-ui';ctx.fillText('!',42,-29);}
   else{ctx.beginPath();ctx.moveTo(-26,8);ctx.quadraticCurveTo(0,41,27,7);ctx.quadraticCurveTo(0,17,-26,8);ctx.fillStyle='#f1efd5';ctx.fill();for(let i=-17;i<=17;i+=7)line(i,15,i,27-Math.abs(i)*.35,'#263c43',1.2);}
   ctx.restore();
   if(stumble>.15){for(let i=0;i<3;i++){const angle=clock*3+i*TAU/3;ctx.save();ctx.translate(Math.cos(angle)*47,-211+Math.sin(angle)*12);ctx.rotate(angle);path([[0,-7],[2,-2],[7,0],[2,2],[0,7],[-2,2],[-7,0],[-2,-2]],'#ffdb7b');ctx.restore();}}
   ctx.restore();
 }
 function person(x,y,shirt,hair,skin,index){
   const captured=['caught','lost'].includes(activeState());
   ctx.save();ctx.translate(x,y);const wave=reduced?0:captured?.55*smooth(g.captureProgress):escaped()?.5+.35*Math.sin(clock*3+index):0;
   ctx.rotate(-wave*.12+Math.sin(clock*1.5+index)*.006);ctx.translate(wave*3,-wave*4);
   round(-13,0,26,31,8,shirt);line(-9,9,-19-wave*7,10-wave*26,shirt,7);line(10,9,20+wave*6,10-wave*26,shirt,7);ellipse(-19-wave*7,11-wave*26,4,4,skin);ellipse(20+wave*6,11-wave*26,4,4,skin);
   ellipse(0,-15,15,18,hair);ellipse(0,-11,13,14,skin);ellipse(-5,-12,captured?2:1.6,captured?2.7:2,'#21323a');ellipse(5,-12,captured?2:1.6,captured?2.7:2,'#21323a');
   if(captured){const speaking=activeState()==='caught'&&g.caught>=.9;ellipse(0,-4,3.4,speaking?4+Math.sin(clock*12+index)*1.2:3,'#7a4c46');line(-8,-18,-2,-19,'#654637',1.2);line(2,-19,8,-18,'#654637',1.2);}
   else{ctx.beginPath();ctx.arc(0,-8,5,.1,Math.PI-.1);ctx.strokeStyle='#a25e4e';ctx.lineWidth=1.5;ctx.stroke();}
   ctx.beginPath();ctx.moveTo(-14,-20);ctx.quadraticCurveTo(-1,-36,14,-20);ctx.lineTo(14,-13);ctx.quadraticCurveTo(4,-16,0,-22);ctx.quadraticCurveTo(-5,-13,-14,-14);ctx.closePath();ctx.fillStyle=hair;ctx.fill();ctx.restore();
 }
 function car(){
   const arrival=atGarage()?g.arrival:0;if(arrival>1.8)return;
   const jump=g.jump>0?Math.sin((1.3-g.jump)/1.3*Math.PI)*28*u:0;
   const bob=reduced?0:Math.sin(g.distance*.45)*.2*u;
   ctx.save();ctx.globalAlpha=arrival>1?clamp(1-(arrival-1)/.8,0,1):1;ctx.translate(carX(),ground-20*u-jump);ctx.scale(u,u);
   ellipse(-2,19+jump/u,122,12,'#061d2866');ctx.translate(0,bob/u);ctx.rotate(reduced?0:-clamp(g.acceleration/35,-1,1)*.008-(g.jump>0?Math.sin((1.3-g.jump)/1.3*Math.PI)*.015:0));
   if(g.turbo>0){for(let i=0;i<6;i++){const yy=-15+i*9;line(-135-rand(i+Math.floor(clock*12))*70,yy,-170-rand(i+200)*80,yy,'#ffd86899',3);}path([[-111,-4],[-153-Math.sin(clock*30)*10,5],[-125,13],[-177,18],[-113,25]],'#ffc95b');}
   const inTunnel=g.landmarks.some(({offset,kind})=>kind==='tunnel'&&g.distance>offset+45&&g.distance<offset+170);
   const light=ctx.createLinearGradient(103,-5,inTunnel?330:260,10);light.addColorStop(0,inTunnel?'#fff3bdbb':'#ffe8a94d');light.addColorStop(1,'#ffe8a900');path([[105,-12],[inTunnel?340:275,-67],[inTunnel?355:285,31],[105,4]],light);
   round(-114,-100,191,100,22,'#d5933c','#112f38');round(-106,-95,177,67,17,'#183b48');round(-95,-88,153,58,12,'#4e81874a');
   person(-73,-54,'#ca775e','#4d3a35','#e5b593',0);person(-21,-54,'#83b9a7','#53412f','#efc7a3',1);person(32,-54,'#c0a8c0','#785041','#f0c5a5',2);
   path([[-117,-45],[-110,-20],[-105,8],[105,8],[119,-12],[106,-42],[73,-49]],'#f6c45c','#19343d',3);round(-116,-42,189,44,7,'#efba50');path([[73,-48],[104,-39],[116,-14],[75,-14]],'#f8d076');line(-103,-34,65,-34,'#ffe297',3);line(-52,-31,-52,2,'#ce963e',2);line(15,-31,15,2,'#ce963e',2);round(-28,-30,16,5,2,'#775e3d');round(-93,-27,17,5,2,'#775e3d');
   round(-125,-7,18,13,4,'#a7c5b5');round(104,-6,24,13,5,'#a7c5b5');round(104,-27,13,16,4,'#fff1b5');round(-119,-30,9,14,3,'#e1896b');round(79,-3,19,8,3,'#466569');
   ctx.save();ctx.translate(43,-17);ctx.rotate(.1);path([[0,-9],[3,-3],[10,-2],[5,3],[6,10],[0,6],[-6,10],[-5,3],[-10,-2],[-3,-3]],'#fff0a1');ctx.restore();
   for(const xx of [-75,76]){ellipse(xx,11,25,26,'#142a32');ellipse(xx,11,17,18,'#819896');ellipse(xx,11,10,11,'#bac5b1');ctx.save();ctx.translate(xx,11);ctx.rotate(g.distance*.2);for(let i=0;i<4;i++){ctx.rotate(TAU/4);line(0,0,12,0,'#536f72',3);}ellipse(0,0,5,5,'#466066');ctx.restore();}
   ctx.restore();
   if(g.state==='menu'){ctx.fillStyle='#b6d9c4';ctx.font=`700 ${Math.max(12,14*u)}px system-ui`;ctx.textAlign='center';ctx.fillText('Тримай газ!',carX(),ground-144*u);}
 }
 function celebrate(){confetti=Array.from({length:reduced?0:85},(_,i)=>({x:rand(i+7)*w,y:-rand(i+100)*h,vx:(rand(i+200)-.5)*120,vy:50+rand(i+300)*110,r:rand(i+400)*TAU,c:['#ffd269','#a1e8c0','#f29d91','#a2cbe2'][i%4]}));}
 function starShape(x,y,r,color){path(Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;return [x+Math.cos(a)*rr,y+Math.sin(a)*rr];}),color);}
 function sparkle(){sparkles=Array.from({length:reduced?0:14},(_,i)=>({x:carX(),y:ground-105*u,vx:Math.cos(i*TAU/14)*80*u,vy:Math.sin(i*TAU/14)*80*u-30*u,life:.65}));}
 function effects(dt){
   sparkles=sparkles.filter(p=>p.life>0);sparkles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.save();ctx.globalAlpha=Math.max(0,p.life/.65);starShape(p.x,p.y,5*u,'#ffe6a6');ctx.restore();});
   if(g.state==='won'||g.state==='escaping')confetti.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*2;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-3,-6,6,12);ctx.restore();});
 }
 function reset(){confetti=[];sparkles=[];}
 function render(dt){
   if(g.state==='paused')dt=0;clock+=dt;ground=h*(w<h?(g.state==='menu'?.74:.67):.73);ctx.clearRect(0,0,w,h);scenery();adventure();props();garage();cat();car();adventure(true);garage(true);captureHands();effects(dt);
   const shade=ctx.createLinearGradient(0,h-180,0,h);shade.addColorStop(0,'#0c212800');shade.addColorStop(1,'#0c2128c7');ctx.fillStyle=shade;ctx.fillRect(0,h-180,w,180);
 }
 return {render,celebrate,sparkle,reset,resize};
}
