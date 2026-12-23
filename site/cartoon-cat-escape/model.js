export const REPEAT_COUNT=6;
export const SECTION_LENGTH=385;
export const GRAB_SECONDS=.9;
export const CAPTURE_SECONDS=4.8;
const FINISH_DISTANCE=SECTION_LENGTH*REPEAT_COUNT+10;
const obstacleCues={bridge:[[28,'bridge'],[160,'bridge-clear']],tunnel:[[28,'tunnel'],[170,'tunnel-clear']],stumble:[[18,'stumble'],[145,'big-jump']]};
const road=(name,layout,sky,hills)=>({name,layout,sky,hills,goal:FINISH_DISTANCE+400,
  cues:layout.flatMap((kind,cycle)=>obstacleCues[kind].map(([distance,type])=>[distance+cycle*SECTION_LENGTH,type,cycle]))
    .concat([[SECTION_LENGTH*3+250,'shortcut-warning',3],[SECTION_LENGTH*3+300,'shortcut',3]]).sort((a,b)=>a[0]-b[0])});
export const ROUTES = [
  road('Лісова втеча',['bridge','tunnel','stumble','bridge','stumble','tunnel'],'#193f4b','#285158'),
  road('Місячний шлях',['tunnel','stumble','bridge','tunnel','bridge','stumble'],'#343d61','#3f516b'),
  road('Дорога додому',['stumble','bridge','tunnel','bridge','tunnel','stumble'],'#674d62','#655771'),
];
export const ESCAPE_DISTANCE=260;
const STEP=1/120;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// The simulation uses a fixed clock, independently of rendering and screen size.
export class Chase {
  constructor(){this.mode='easy';this.level=0;this.reset();this.state='menu';}
  reset(){
    Object.assign(this,{distance:0,speed:0,gap:85,time:0,turbo:0,jump:0,throttle:0,driveCharge:0,acceleration:0,
      arrival:0,escapeTime:0,winReason:null,caught:0,accumulator:0,giftIndex:0,rampIndex:0,
      storyIndex:0,starIndex:0,stars:0,shortcut:0,stumble:0,stumbleGap:85,stumbleDistance:0,hasDriven:false});
    this.held=new Set();this.events=[];this.resumeState=null;
    this.sections=Array.from({length:REPEAT_COUNT},(_,i)=>i*SECTION_LENGTH);
    this.landmarks=this.sections.map((offset,cycle)=>({offset,cycle,kind:this.route.layout[cycle]}));
    this.gifts=this.sections.map(offset=>offset+126);
    this.ramps=this.landmarks.filter(item=>item.kind==='stumble').map(item=>item.offset+145);
    this.starTargets=this.landmarks.map(item=>({distance:item.offset+(item.kind==='stumble'?165:210),airborne:item.kind==='stumble',cycle:item.cycle}));
    this.collectedStars=[];
    this.stumbleMarkers=[];
  }
  get route(){return ROUTES[this.level];}
  get section(){return Math.min(REPEAT_COUNT-1,Math.floor(this.distance/SECTION_LENGTH));}
  get captureProgress(){return clamp(this.caught/GRAB_SECONDS,0,1);}
  get escapeProgress(){
    const progress=clamp(this.distance/FINISH_DISTANCE,0,1);
    return this.gap>=ESCAPE_DISTANCE?progress:Math.min(.99,progress);
  }
  emit(type,data={}){this.events.push({type,...data});}
  drain(){return this.events.splice(0);}
  start(level=0){this.level=clamp(level,0,2);this.reset();this.state='playing';this.emit('start');}
  menu(){this.level=0;this.reset();this.state='menu';}
  press(source){
    if(this.state!=='playing'||this.held.has(source))return;
    this.held.add(source);this.hasDriven=true;
  }
  release(source){this.held.delete(source);}
  releaseAll(){this.held.clear();}
  pause(){
    if(!['playing','arriving','escaping','caught'].includes(this.state))return;
    this.resumeState=this.state;this.state='paused';this.releaseAll();this.accumulator=0;this.emit('pause');
  }
  resume(){if(this.state!=='paused')return;this.state=this.resumeState;this.resumeState=null;this.accumulator=0;this.emit('resume');}
  update(delta){
    if(!Number.isFinite(delta)||delta<=0||this.state==='paused')return;
    this.accumulator+=Math.min(delta,.25);
    while(this.accumulator+1e-10>=STEP){this.accumulator-=STEP;this.tick(STEP);}
  }
  tick(dt){
    if(this.state==='escaping'){
      this.escapeTime+=dt;this.distance+=this.speed*dt;this.gap+=this.speed*dt;
      this.throttle*=Math.exp(-5*dt);this.acceleration*=Math.exp(-5*dt);this.turbo=Math.max(0,this.turbo-dt);this.jump=Math.max(0,this.jump-dt);this.stumble=Math.max(0,this.stumble-dt);
      if(this.escapeTime>=2.2){this.state='won';this.emit('win');}
      return;
    }
    if(this.state==='arriving'){
      this.arrival+=dt;
      if(this.arrival>=3.1){this.state='won';this.emit('win');}
      return;
    }
    if(this.state==='caught'){
      const previous=this.caught;
      this.caught+=dt;
      if(previous<GRAB_SECONDS&&this.caught>=GRAB_SECONDS)this.emit('captured');
      if(this.caught>=CAPTURE_SECONDS){this.state='lost';this.emit('lose');}
      return;
    }
    if(this.state!=='playing')return;
    this.time+=dt;
    this.jump=Math.max(0,this.jump-dt);
    this.stumble=Math.max(0,this.stumble-dt);
    this.turbo=Math.max(0,this.turbo-dt);
    this.shortcut=Math.max(0,this.shortcut-dt);
    const pedal=this.held.size?1:0;
    this.throttle=pedal+(this.throttle-pedal)*Math.exp(-16*dt);
    // A quick launch, followed by eight seconds of continued acceleration.
    this.driveCharge=clamp(this.driveCharge+(pedal?dt/8:-dt*.4),0,1);
    const target=pedal?this.throttle*(22+22*this.driveCharge+(this.turbo>0?10:0)):0;
    const response=pedal?7:5,decay=Math.exp(-response*dt),before=this.speed;
    const dx=target*dt+(before-target)*(1-decay)/response;
    this.speed=target+(before-target)*decay;
    if(!pedal&&this.speed<.08)this.speed=0;
    this.acceleration=(this.speed-before)/dt;
    this.distance+=dx;
    const stumbleFactor=this.stumble>0?1-.92*Math.sin(Math.PI*(1-this.stumble/2)):1;
    const lift=this.hasDriven&&!pedal?1-this.throttle:0;
    const catchUp=lift*((this.mode==='easy'?16:19)+Math.max(0,this.gap-70)*2.8);
    const shortcutSpeed=this.shortcut>0?Math.max(0,this.gap-115)*2.4:0;
    const catSpeed=((this.time<5?8*(1-Math.exp(-this.time*2)):(this.mode==='easy'?10:12.5)+this.level*.3)+catchUp+shortcutSpeed)*stumbleFactor;
    this.gap=Math.max(0,this.gap+dx-catSpeed*dt);
    while(this.storyIndex<this.route.cues.length&&this.distance>=this.route.cues[this.storyIndex][0]){
      const [,type,cycle]=this.route.cues[this.storyIndex++];
      if(type==='stumble'){
        this.stumble=2;this.stumbleGap=this.gap;this.stumbleDistance=this.distance;
        this.stumbleMarkers.push({cycle,gap:this.gap,distance:this.distance});
      }
      if(type==='shortcut')this.shortcut=3.8;
      this.emit(type,{cycle});
    }
    if(this.giftIndex<this.gifts.length&&this.distance>=this.gifts[this.giftIndex]){
      this.giftIndex++;this.turbo=2.6;this.emit('turbo');
    }
    if(this.rampIndex<this.ramps.length&&this.distance>=this.ramps[this.rampIndex]){
      this.rampIndex++;this.jump=1.3;this.emit('jump');
    }
    while(this.starIndex<this.starTargets.length&&this.distance>=this.starTargets[this.starIndex].distance){
      const star=this.starTargets[this.starIndex++];
      if(pedal&&this.speed>=30&&(!star.airborne||this.jump>0)){
        this.stars++;this.collectedStars.push(star.cycle);this.emit('star',{cycle:star.cycle});
      }else this.emit('star-missed',{cycle:star.cycle});
    }
    if(this.distance>=FINISH_DISTANCE&&this.gap>=ESCAPE_DISTANCE){
      this.state='escaping';this.winReason='escape';this.escapeTime=0;this.releaseAll();this.emit('escape');
    }else if(this.distance>=this.route.goal){
      this.distance=this.route.goal;this.state='arriving';this.winReason='garage';this.arrival=0;this.releaseAll();this.emit('arrive');
    }else if(this.gap<=0){
      this.gap=0;this.speed=0;this.throttle=0;this.driveCharge=0;this.acceleration=0;this.jump=0;this.stumble=0;this.turbo=0;this.shortcut=0;
      this.state='caught';this.caught=0;this.releaseAll();this.emit('catch');
    }
  }
}
