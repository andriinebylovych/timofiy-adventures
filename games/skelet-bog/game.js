'use strict';
(async()=>{
const K=HouseSkeletonKit,S=HouseSkeletonScene,canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s), world=new SkeletonGame.World();let images,mode='menu',muted=false,audio=null,last=0,acc=0,resumeMode='playing',blockSpace=false;
const voices=new Set();
function silence(){for(const voice of voices){try{voice.stop();}catch{}}voices.clear();}
const keys=new Set(),pointers=new Map(),buttons=[...document.querySelectorAll('[data-input]')];
function clear(){physical.clear();keys.clear();pointers.clear();buttons.forEach(b=>b.classList.remove('held'));}
function input(){const values=new Set([...keys,...pointers.values()]);return {left:values.has('left'),right:values.has('right'),attack:values.has('attack')};}
function unlock(){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}}
function sound(type){if(muted||!audio||audio.state!=='running')return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);const freq={hit:520,crush:100,swing:210,jump:330,land:80,step:130}[type]||200;o.type=type==='crush'?'triangle':'sine';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(type==='jump'?650:freq*.45,t+.14);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.16);voices.add(o);o.onended=()=>voices.delete(o);o.start(t);o.stop(t+.17);}
function transitioning(){return mode==='intro'||mode==='vanishing';}
function show(next){
 if(next!=='playing')silence();mode=next;clear();acc=0;
 $('#menu').hidden=next!=='menu';$('#paused').hidden=next!=='paused';$('#hud').hidden=next==='menu';
 $('#introHint').hidden=!transitioning();$('#controls').hidden=next!=='playing';
 $('#magic').disabled=next!=='playing'&&next!=='absent';
 $('#magic').textContent=world.absent?'✦ З’явитися':'✦ Зникнути';
 $('#introHint p').textContent=next==='vanishing'?'Герой повертається в казку…':'Народжується казка…';
 $('#skipIntro').textContent=next==='vanishing'?'Пропустити зникнення':'Пропустити появу';
 if(next==='paused')$('#resume').focus();if(next==='menu')$('#start').focus();
}
function pause(){if(['playing','intro','vanishing','absent'].includes(mode)){resumeMode=mode;show('paused');}}
function skipIntro(){if(!transitioning())return;world.finishIntro();show(world.absent?'absent':'playing');}
function toggleMagic(){if(mode!=='playing'&&mode!=='absent')return;unlock();if(world.togglePresence())show(world.introKind==='vanish'?'vanishing':'intro');}
$('#magic').onclick=toggleMagic;
$('#skipIntro').onclick=skipIntro;canvas.addEventListener('pointerdown',()=>{if(transitioning()){unlock();skipIntro();}});
$('#start').onclick=()=>{unlock();world.beginIntro();show('intro');};$('#pause').onclick=pause;$('#resume').onclick=()=>{unlock();show(resumeMode);};$('#home').onclick=()=>{world.reset();show('menu');};
$('#sound').onclick=()=>{unlock();muted=!muted;if(muted)silence();$('#sound').textContent=muted?'Звук: вимк.':'Звук: увімк.';$('#sound').setAttribute('aria-label',muted?'Увімкнути звук':'Вимкнути звук');};
const mapping={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'attack'};
// Track physical keys separately so releasing A does not release a held left arrow.
const physical=new Set();function refreshKeys(){keys.clear();for(const code of physical)if(mapping[code])keys.add(mapping[code]);}
addEventListener('keydown',e=>{if(e.code==='KeyM'){e.preventDefault();if(!e.repeat)toggleMagic();return;}if(e.code==='Space'&&transitioning()){e.preventDefault();blockSpace=true;skipIntro();return;}if(e.code==='Space'&&blockSpace){e.preventDefault();return;}if(['Escape','KeyP'].includes(e.code)&&!e.repeat&&mode!=='menu'){e.preventDefault();physical.clear();if(mode==='paused')show(resumeMode);else pause();return;}if(mode!=='playing'||!mapping[e.code])return;e.preventDefault();unlock();physical.add(e.code);refreshKeys();});
addEventListener('keyup',e=>{if(e.code==='Space')blockSpace=false;physical.delete(e.code);refreshKeys();});
for(const b of buttons){b.addEventListener('pointerdown',e=>{if(mode!=='playing')return;e.preventDefault();unlock();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.input);b.classList.add('held');});const release=e=>{pointers.delete(e.pointerId);if(![...pointers.values()].includes(b.dataset.input))b.classList.remove('held');};for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,release);b.addEventListener('contextmenu',e=>e.preventDefault());}
function loseFocus(){blockSpace=false;physical.clear();clear();pause();}addEventListener('blur',loseFocus);document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});
function resize(){const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);}addEventListener('resize',resize);resize();
function render(){ctx.setTransform(canvas.width/1600,0,0,canvas.height/900,0,0);const intro=world.introActive?SkeletonIntro.sample(world.introAge,world.introKind):null;S.background(ctx,images,world.sceneTime,world.camera,intro||{});ctx.save();ctx.translate(-world.camera,0);
 for(const c of world.cars){ctx.save();ctx.globalAlpha=c.state==='crushed'?Math.min(1,4-c.age):1;S.drawCar(ctx,images,c.x,765,c.color,c.crush,c.wheel);ctx.restore();}
 if(intro)SkeletonIntro.drawMagic(ctx,world.hero.x,world.introAge);
 ctx.save();ctx.globalAlpha=intro?intro.reveal:world.absent?0:1;
 ctx.fillStyle='#233c4933';ctx.beginPath();ctx.ellipse(world.hero.x,766,100-world.hero.jumpY*.2,12,0,0,Math.PI*2);ctx.fill();K.drawSkeleton(ctx,images,HouseSkeletonManifest,world.pose,world.hero);ctx.restore();
 if(intro)SkeletonIntro.drawMagic(ctx,world.hero.x,world.introAge,true);
 for(const d of world.drones){ctx.save();ctx.globalAlpha=d.state==='falling'?1-d.age/.7:1;S.drone(ctx,images,d.x,d.y,138,d.state==='falling'?d.age*8*d.facing:Math.sin(d.age*2)*.04);ctx.restore();}
 for(const e of world.effects){ctx.save();ctx.globalAlpha=1-e.age/.85;const size=e.kind==='dust'?125:95;ctx.drawImage(images['assets/effects/'+e.kind+'.svg'],e.x-size/2,e.y-size/2,size,size);if(e.kind==='impact')for(let i=0;i<4;i++)ctx.drawImage(images['assets/effects/debris.svg'],e.x+(i-1.5)*e.age*130,e.y+e.age*e.age*300,18,18);ctx.fillStyle='#fff4a3';ctx.strokeStyle='#664c33';ctx.lineWidth=4;ctx.font='900 32px system-ui';ctx.strokeText('+'+e.points,e.x,e.y-50-e.age*60);ctx.fillText('+'+e.points,e.x,e.y-50-e.age*60);ctx.restore();}
 ctx.restore();const offset=-world.camera%1600;ctx.drawImage(images['assets/world/grass-tile.svg'],offset,860,1600,65);ctx.drawImage(images['assets/world/grass-tile.svg'],offset+1600,860,1600,65);$('#score').value=world.score;$('#status').textContent=mode==='absent'?'Натисни «З’явитися» або M':world.celebrate>0?'Чудово, так тримати!':mode==='playing'&&world.time<8?'Крокуй і натискай долоню!':'';
}
function frame(now){const dt=Math.min((now-last)/1000||0,.05);last=now;if(['playing','intro','vanishing','absent'].includes(mode)){acc+=dt;while(acc>=SkeletonGame.STEP){const wasIntro=transitioning();world.step(SkeletonGame.STEP,mode==='playing'?input():{});acc-=SkeletonGame.STEP;if(wasIntro&&!world.introActive){show(world.absent?'absent':'playing');break;}if(mode==='playing')world.events.forEach(sound);}}render();requestAnimationFrame(frame);}
try{images=await K.loadAssets(HouseSkeletonAssets);$('#start').disabled=false;$('#start').textContent='Грати';requestAnimationFrame(frame);}catch(error){$('#start').textContent='Не вдалося завантажити';$('#status').textContent='Оновіть сторінку, щоб спробувати ще раз.';console.error(error);}
// Read-only diagnostic snapshot for browser smoke tests; never drives gameplay.
window.gameSnapshot=()=>({mode,absent:world.absent,introKind:world.introKind,introActive:world.introActive,introAge:world.introAge,sceneTime:world.sceneTime,carX:world.cars[0]?.x,wheel:world.cars[0]?.wheel,time:world.time,score:world.score,x:world.hero.x,jumpY:world.hero.jumpY,cars:world.cars.length,drones:world.drones.length,attack:world.attack?.id??null,input:input()});
})();
