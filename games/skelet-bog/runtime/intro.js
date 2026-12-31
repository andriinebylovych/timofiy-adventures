/* Nine-second fairy-tale arrival. All curves are continuous; no random flashes. */
(function(root){
'use strict';
const duration=9;
const ease=(a,b,t)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x);};
function sample(t,kind='intro'){t*=6/duration;return {
 darkness:ease(.7,2.8,t)*(1-ease(4.7,6,t)),
 overcast:(kind==='intro'?1:ease(0,1,t)*.7)*(1-ease(4.7,6,t)),
 reveal:kind==='vanish'?1-ease(2.7,4.8,t):ease(2.7,4.8,t),
 magic:ease(2,2.9,t)*(1-ease(4.8,6,t)),
 lift:32*(1-ease(4.4,5.65,t))
};}
function drawMagic(ctx,x,t,front=false){
 const strength=sample(t).magic;if(strength<=0)return;
 ctx.save();ctx.translate(x,0);
 if(!front){
  const glow=ctx.createRadialGradient(0,470,20,0,470,340);
  glow.addColorStop(0,'rgba(255,222,155,.48)');glow.addColorStop(.5,'rgba(163,210,228,.26)');glow.addColorStop(1,'rgba(173,194,230,0)');
  ctx.globalAlpha=strength;ctx.fillStyle=glow;ctx.fillRect(-350,100,700,680);
  ctx.strokeStyle='#ffe3ad';ctx.lineWidth=4;
  for(let i=0;i<3;i++){ctx.globalAlpha=strength*(.3-i*.06);ctx.beginPath();ctx.ellipse(0,754,115+i*29,13+i*5,0,0,Math.PI*2);ctx.stroke();}
 }
 // Fixed particle count, stable seeded paths; only their positions advance.
 for(let i=0;i<64;i++){
  const phase=t*(6.9/duration)+i*2.39996,depth=Math.sin(phase);
  if((depth>0)!==front)continue;
  const rise=((i/64+t*(1.26/duration))%1),y=752-rise*610;
  const radius=125+45*Math.sin(rise*Math.PI),px=Math.cos(phase)*radius;
  ctx.globalAlpha=strength*Math.sin(rise*Math.PI)*(.35+.3*(depth+1)/2);
  ctx.fillStyle=i%3===0?'#bce9ee':'#ffe7b5';const r=2+(i%4);
  ctx.beginPath();ctx.ellipse(px,y,r,r,0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
const api={duration,sample,drawMagic};root.SkeletonIntro=api;if(typeof module==='object')module.exports=api;
})(globalThis);
