import {Chase,ESCAPE_DISTANCE} from './model.js?v=8';
import {createScene} from './scene.js?v=8';
import {VOICE_CLIPS} from './voices.js?v=8';

const $=id=>document.getElementById(id),g=new Chase(),canvas=$('scene');
const scene=createScene(canvas,g);
const offlineCopy=document.documentElement.dataset.offline==='true';
let lastState='',last=performance.now(),hudTime=0,toastTime=0,warningTime=0;
let soundOn=true;
try{soundOn=localStorage.getItem('kartun-ket-sound')!=='off';}catch{}

class Sounds {
 constructor(){this.context=null;this.active=new Set();this.engine=null;}
 unlock(){if(!soundOn)return;try{this.context??=new (window.AudioContext||window.webkitAudioContext)();this.context.resume().catch(()=>{});}catch{}}
 note(freq,duration=.1,delay=0,type='triangle',volume=.055,end){
   if(!soundOn||!this.context||this.context.state==='suspended')return;
   try{
     const t=this.context.currentTime+delay,o=this.context.createOscillator(),v=this.context.createGain();
     o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration);
     v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
     o.connect(v);v.connect(this.context.destination);o.onended=()=>this.active.delete(o);this.active.add(o);o.start(t);o.stop(t+duration+.02);
   }catch{}
 }
 hush(){for(const o of this.active){try{o.stop();}catch{}}this.active.clear();if(this.engine)this.engine.gain.gain.setValueAtTime(0,this.context.currentTime);}
 drive(){
   if(!this.context)return;
   const running=soundOn&&['playing','escaping'].includes(g.state);
   if(!running){if(this.engine)this.engine.gain.gain.setTargetAtTime(0,this.context.currentTime,.05);return;}
   if(!this.engine){const oscillator=this.context.createOscillator(),gain=this.context.createGain();oscillator.type='triangle';gain.gain.value=0;oscillator.connect(gain);gain.connect(this.context.destination);oscillator.start();this.engine={oscillator,gain};}
   this.engine.oscillator.frequency.setTargetAtTime(55+g.speed*2.6,this.context.currentTime,.12);
   this.engine.gain.gain.setTargetAtTime(.008+g.throttle*.006,this.context.currentTime,.12);
 }
 win(){[0,4,7,12].forEach((n,i)=>this.note(330*2**(n/12),.22,i*.13));}
}
const sounds=new Sounds();
class Voices {
 constructor(){this.buffers=new Map();this.loading=null;this.source=null;this.sequence=0;this.pending=null;this.until=0;}
 prepare(){
   sounds.unlock();if(!sounds.context)return Promise.resolve();
   return this.loading??=Promise.all(Object.entries(VOICE_CLIPS).map(async([id,clip])=>{
     try{const bytes=Uint8Array.from(atob(clip.audio),char=>char.charCodeAt(0));this.buffers.set(id,await sounds.context.decodeAudioData(bytes.buffer));}catch{}
   }));
 }
 async say(id,urgent=false){
   if(!urgent&&(this.source||this.until>performance.now())){this.pending=id;return;}
   this.stop();const sequence=this.sequence,clip=VOICE_CLIPS[id];if(!clip)return;
   $('speechText').textContent=clip.text;$('speech').hidden=false;this.until=performance.now()+clip.duration*1000;
   if(!soundOn)return;
   await this.prepare();if(sequence!==this.sequence||!soundOn||g.state==='paused'||g.state==='menu')return;
   const buffer=this.buffers.get(id);if(!buffer){$('speechText').textContent=clip.text;$('speech').hidden=false;this.until=performance.now()+clip.duration*1000;return;}
   const source=sounds.context.createBufferSource(),gain=sounds.context.createGain();source.buffer=buffer;gain.gain.value=.8;source.connect(gain);gain.connect(sounds.context.destination);
   this.source=source;$('speechText').textContent=clip.text;$('speech').hidden=false;this.until=Infinity;
   source.onended=()=>{source.disconnect();gain.disconnect();if(this.source===source){this.source=null;this.finish();}};
   source.start();
 }
 finish(){this.until=0;$('speech').hidden=true;const next=this.pending;this.pending=null;if(next)this.say(next);}
 stop(){this.sequence++;this.pending=null;if(this.source){try{this.source.stop();}catch{}this.source=null;}$('speech').hidden=true;this.until=0;}
 update(){if(this.until&&performance.now()>this.until)this.finish();}
}
const voices=new Voices();
function soundIcon(){
 $('soundButton').setAttribute('aria-label',soundOn?'Вимкнути звук':'Увімкнути звук');
 $('soundWave').setAttribute('d',soundOn?'M16 8q5 4 0 8m3-11q8 7 0 14':'m17 9 5 6m0-6-5 6');
}
soundIcon();
function message(text,duration=2){$('toast').textContent=text;toastTime=duration;$('toast').classList.add('show');}
function syncScreen(){
 const st=g.state;if(st===lastState)return;lastState=st;$('game').dataset.state=st;
 $('modal').hidden=!['menu','paused','won','lost'].includes(st);
 $('gas').disabled=st!=='playing';$('gas').classList.remove('pressed');
 $('pauseButton').hidden=['menu','won','lost'].includes(st);
 $('controls').style.opacity=st==='playing'?'1':'.38';
 $('sheet').classList.toggle('result',['won','lost'].includes(st));
 $('difficulty').hidden=st!=='menu';$('subtle').hidden=st!=='menu';$('mascot').hidden=st!=='menu';
 $('menuButton').hidden=st==='menu';$('offlineLink').hidden=offlineCopy||st==='paused';
 if(st==='menu'){
   $('eyebrow').textContent='Три пригоди для Тимофія';$('modalTitle').innerHTML='Тисни на газ.<br><em>Тікай від кота!</em>';
   $('modalText').innerHTML='Мости, тунелі й стрибки на кожній дорозі!<br>Довше тримаєш газ — швидше їдеш.';$('startButton').textContent='Поїхали!';
 }else if(st==='paused'){
   $('eyebrow').textContent='Перепочинок';$('modalTitle').innerHTML='Машина чекає.<br><em>Кіт теж!</em>';
   $('modalText').textContent='Продовжимо, коли будеш готовий.';$('startButton').textContent='Продовжити';
 }else if(st==='won'){
   $('eyebrow').textContent='Усі в безпеці!';$('modalTitle').innerHTML='Ми втекли!<br><em>Дай п’ять!</em>';
   $('modalText').textContent=g.winReason==='escape'?
     (g.level<2?'Ти відірвався від кота повністю! Він залишився далеко позаду. Спробуємо наступну дорогу?':'Усі три дороги позаду! Ми втекли від кота — він більше не може нас наздогнати!'):
     (g.level<2?'Гараж зачинено, кіт залишився надворі. Попереду ще одна дорога!':'Усі три дороги позаду. Люди вдома, а кіт залишився за воротами!');
   $('startButton').textContent=g.level<2?'Наступна дорога':'Зіграти ще';
   $('modalText').textContent+=' Зірочки: '+g.stars+'/6'+(g.stars===6?' — усі наші!':' — спробуємо зібрати всі?');
 }else if(st==='lost'){
   $('eyebrow').textContent='Гру завершено';$('modalTitle').innerHTML='Поні,<br><em>нас піймали!</em>';
   $('modalText').textContent='Кіт схопив машину обома руками. Спробуємо ще? Тримай газ, щоб утекти!';$('startButton').textContent='Спробувати ще';
 }
 updateHUD();
}
function updateHUD(){
 const escaped=g.winReason==='escape'&&['escaping','won'].includes(g.state);
 const arriving=g.winReason==='garage'&&['arriving','won'].includes(g.state);
 const caught=['caught','lost'].includes(g.state)||(g.state==='paused'&&g.resumeState==='caught');
 const pct=arriving?100:Math.round(g.escapeProgress*100);
 $('routeName').textContent=(g.level+1)+'/3 · '+g.route.name;$('remaining').textContent=escaped?'Повна втеча!':'Відрив: '+Math.round(g.gap)+' м';
 $('progress').style.width=pct+'%';document.querySelector('.track').setAttribute('aria-valuenow',pct);
 const charge=Math.round(g.driveCharge*100);
 $('chargeLabel').textContent=charge===100?'Повний розгін!':'Розгін '+charge+'%';$('chargeFill').style.width=charge+'%';
 $('starCount').textContent=g.stars+'/6';$('starRow').setAttribute('aria-label','Зібрано '+g.stars+' з 6 зірок');
 [...$('starIcons').children].forEach((icon,cycle)=>icon.classList.toggle('filled',g.collectedStars.includes(cycle)));
 $('speed').textContent=['menu','won','lost','caught'].includes(g.state)?'0':Math.round((arriving?Math.max(0,16*(1-g.arrival/1.6)):g.speed)*2.2);
 $('gapText').textContent=caught?(g.captureProgress>=1?'Кіт тримає машину':'Кіт хапає машину!'):escaped?'Ми втекли!':arriving?'Ми врятувались':g.gap<30?'Кіт близько!':g.gap<85?'Наздоганяє!':g.gap>=ESCAPE_DISTANCE?'Кіт відстав!':'Кіт позаду';
 $('gapBadge').classList.toggle('near',g.gap<60&&!arriving&&!escaped);
 $('hintTitle').textContent=caught?'Нас піймали!':escaped?'Ми повністю втекли!':arriving?'У гараж! Ворота зачиняються':g.gap<60?'Газ! Кіт наздоганяє!':g.held.size===0&&g.hasDriven?'Без газу кіт наближається!':g.shortcut>0?'Кіт зрізає шлях! Тримай газ!':g.turbo>0?'Турбо! Машина летить!':g.escapeProgress>=.6?'Ще трохи — і втечемо!':charge<100?'Тримай довше — їдемо швидше!':'Повний розгін! Лови зірочки!';
 const kind={bridge:'Міст',tunnel:'Тунель',stumble:'Стрибок'}[g.route.layout[g.section]];
 $('hintText').textContent=caught?'Кіт схопив машину':escaped?'Кіт залишився далеко позаду':arriving?'Усі люди в безпеці':kind+' · Ділянка '+(g.section+1)+' із '+g.sections.length;
}
function events(){for(const event of g.drain()){
 switch(event.type){
   case 'start':warningTime=0;toastTime=0;message('Затисни газ — і поїхали!',1.3);voices.say('start');break;
   case 'bridge':message('Дерев’яний міст над річкою',1.7);voices.say('bridge');sounds.note(120,.12,0,'triangle',.025,80);break;
   case 'bridge-clear':message('Міст позаду! Усі цілі!',1.4);voices.say('bridge-clear');break;
   case 'tunnel':message('Тунель! Вмикаємо фари',1.7);voices.say('tunnel');break;
   case 'tunnel-clear':message('І знову зоряне небо!',1.4);voices.say('tunnel-clear');break;
   case 'stumble':message('Кіт перечепився об колоду!',1.7);voices.say('stumble');sounds.note(170,.25,0,'sine',.04,90);sounds.note(420,.15,.2);break;
   case 'big-jump':voices.say('big-jump');break;
   case 'turbo':message('Турбо! Тримайся міцніше!');sounds.note(330,.16);sounds.note(660,.22,.1);break;
   case 'jump':message('Оце так стрибок!');sounds.note(200,.3,0,'sine',.05,600);break;
   case 'star':message('Зірочка наша! '+g.stars+'/6',1.3);scene.sparkle();voices.say('star');break;
   case 'star-missed':message('Наступна зірочка буде наша! Тримай газ!',1.5);break;
   case 'shortcut-warning':message('Кіт знає коротку стежку!',1.1);break;
   case 'shortcut':message('Кіт зрізав шлях! Не відпускай газ!',2.2);voices.say('warning');break;
   case 'escape':message('Ми втекли! Кіт далеко позаду!',2.2);scene.celebrate();sounds.win();voices.say('escape');break;
   case 'arrive':message('У гараж! Швидше зачиняймо!',2.2);sounds.note(440,.15);break;
   case 'win':toastTime=0;if(g.winReason!=='escape'){scene.celebrate();sounds.win();}break;
   case 'catch':message('Кіт простягає руки!',.9);voices.stop();sounds.note(140,.25,0,'triangle',.04,90);break;
   case 'captured':message('Кіт схопив машину!',2.5);voices.say('catch',true);break;
   case 'pause':sounds.hush();voices.stop();break;
   case 'resume':sounds.unlock();if(g.state==='caught'&&g.captureProgress>=1)voices.say('catch',true);break;
 }
}}
function start(){
 sounds.unlock();
 if(g.state==='paused')g.resume();
 else{const next=g.state==='won'?(g.level+1)%3:g.state==='menu'?0:g.level;voices.stop();scene.reset();g.start(next);}
 events();syncScreen();canvas.focus({preventScroll:true});last=performance.now();
}
$('startButton').addEventListener('click',start);
$('menuButton').addEventListener('click',()=>{g.menu();scene.reset();sounds.hush();voices.stop();toastTime=0;syncScreen();});
$('pauseButton').addEventListener('click',()=>{g.state==='paused'?g.resume():g.pause();events();syncScreen();});
function chooseMode(mode){g.mode=mode;$('easyMode').setAttribute('aria-pressed',String(mode==='easy'));$('braveMode').setAttribute('aria-pressed',String(mode==='brave'));}
$('easyMode').addEventListener('click',()=>chooseMode('easy'));
$('braveMode').addEventListener('click',()=>chooseMode('brave'));
$('soundButton').addEventListener('click',()=>{soundOn=!soundOn;if(soundOn){sounds.unlock();voices.prepare();sounds.note(440,.12);}else{sounds.hush();voices.stop();}try{localStorage.setItem('kartun-ket-sound',soundOn?'on':'off');}catch{}soundIcon();});
if(!document.fullscreenEnabled)$('fullscreenButton').hidden=true;
$('fullscreenButton').addEventListener('click',()=>{try{const task=document.fullscreenElement?document.exitFullscreen():$('game').requestFullscreen();task?.catch(()=>message('Грай у цьому вікні'));}catch{}});
function press(event){
 if(g.state!=='playing')return;event.preventDefault();g.press('pointer:'+event.pointerId);sounds.unlock();
 try{event.currentTarget.setPointerCapture(event.pointerId);}catch{}
 $('gas').classList.add('pressed');
}
function release(event){g.release('pointer:'+event.pointerId);$('gas').classList.toggle('pressed',g.held.size>0);}
for(const el of [canvas,$('gas')]){
 el.addEventListener('pointerdown',press);el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);
 el.addEventListener('contextmenu',e=>e.preventDefault());
}
$('gas').addEventListener('click',e=>{
 if(e.detail===0&&!e.pointerType&&g.state==='playing'){
   g.held.has('accessible')?g.release('accessible'):g.press('accessible');
   $('gas').classList.toggle('pressed',g.held.size>0);
 }
});
addEventListener('keydown',e=>{
 if((e.code==='Space'||e.code==='Enter'&&e.target===$('gas'))&&g.state==='playing'){e.preventDefault();if(!e.repeat){g.press('keyboard');$('gas').classList.add('pressed');sounds.unlock();}}
 if(e.code==='Escape'){if(g.state==='paused')g.resume();else g.pause();events();syncScreen();}
});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();g.release('keyboard');$('gas').classList.toggle('pressed',g.held.size>0);}});
function backgroundPause(){g.releaseAll();g.pause();events();syncScreen();last=performance.now();}
addEventListener('blur',backgroundPause);document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundPause();});
function frame(now){
 const dt=Math.max(0,Math.min((now-last)/1000,.25));last=now;g.update(dt);events();syncScreen();
 if(g.state!=='paused'){
   toastTime=Math.max(0,toastTime-dt);warningTime=Math.max(0,warningTime-dt);
   if(g.state==='playing'&&g.gap<60&&warningTime===0&&toastTime===0){message('Кіт близько! Тримай газ!',2);voices.say('warning');warningTime=6;}
 }
 $('toast').classList.toggle('show',toastTime>0);
 hudTime+=dt;if(hudTime>=.1){hudTime=0;updateHUD();sounds.drive();}
 voices.update();scene.render(Math.min(dt,.05));requestAnimationFrame(frame);
}
syncScreen();requestAnimationFrame(frame);
if(!offlineCopy&&'serviceWorker' in navigator&&location.protocol==='https:'){
 const hadController=Boolean(navigator.serviceWorker.controller);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)location.reload();});
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
