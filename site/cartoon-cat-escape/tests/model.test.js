import test from 'node:test';
import assert from 'node:assert/strict';
import {Chase,ESCAPE_DISTANCE,GRAB_SECONDS,CAPTURE_SECONDS,SECTION_LENGTH} from '../model.js';
import {catScreenX} from '../scene.js';

function run(game,seconds,fps=60){for(let i=0;i<Math.round(seconds*fps);i++)game.update(1/fps);}

test('all roads last about six times longer and still escape with one held pedal',()=>{
  const originalSeconds={easy:[9.1333,9.2667,9.1083],brave:[9.3083,9.4417,9.275]};
  for(const mode of ['easy','brave'])for(let level=0;level<3;level++){
    const game=new Chase();game.mode=mode;game.start(level);game.press('finger');
    const events=[];let duration=0;
    while(game.state!=='won'&&duration<85){game.update(1/60);events.push(...game.drain());duration+=1/60;}
    assert.equal(game.state,'won');
    const multiplier=duration/originalSeconds[mode][level];
    assert.ok(multiplier>5.6&&multiplier<6.4,`${mode} road ${level}: ${duration}s, ${multiplier}x`);
    assert.equal(game.winReason,'escape');assert.ok(game.distance<game.route.goal);
    assert.ok(game.gap>=ESCAPE_DISTANCE);assert.equal(game.escapeProgress,1);
    assert.equal(events.filter(e=>e.type==='escape').length,1);
    assert.equal(events.filter(e=>e.type==='win').length,1);
    assert.equal(game.held.size,0);
  }
});

test('smooth acceleration grows the gap past the old limit',()=>{
  const game=new Chase();game.start();game.press('finger');run(game,3);
  assert.equal(game.state,'playing');assert.ok(game.gap>120);
  const firstGap=game.gap;run(game,2);
  assert.ok(game.gap>firstGap+35);assert.ok(game.escapeProgress>0);
});

test('the cat moves steadily off-screen on phone and desktop',()=>{
  for(const [width,unit] of [[320,320/530],[390,390/530],[1363,1363/860]]){
    const gaps=[85,120,160,200,240,ESCAPE_DISTANCE];
    const positions=gaps.map(gap=>catScreenX(width,unit,gap));
    assert.ok(positions[0]>0);
    for(let i=1;i<positions.length;i++)assert.ok(positions[i]<positions[i-1]);
    assert.ok(positions.at(-1)+100*unit*1.06<0,'even the outstretched glove must leave the frame');
  }
});

test('complete escape stays won after releasing; its celebration can be paused',()=>{
  const g=new Chase();g.start();g.press('finger');
  for(let i=0;i<3600&&g.state==='playing';i++)g.update(1/60);
  assert.equal(g.state,'escaping');assert.equal(g.held.size,0);
  g.pause();const saved=[g.gap,g.distance,g.escapeTime];run(g,10);
  assert.deepEqual([g.gap,g.distance,g.escapeTime],saved);
  g.resume();run(g,3);assert.equal(g.state,'won');assert.equal(g.winReason,'escape');
  const gap=g.gap;run(g,30);assert.equal(g.state,'won');assert.equal(g.gap,gap);
  g.start();assert.equal(g.winReason,null);assert.equal(g.escapeProgress,0);assert.equal(g.escapeTime,0);
});

test('a stationary car gives time to react, then is caught when no gas is used',()=>{
  const game=new Chase();game.start();run(game,5);assert.equal(game.state,'playing');
  assert.equal(game.speed,0);assert.equal(game.distance,0);assert.ok(game.gap<85&&game.gap>20);
  run(game,20);assert.equal(game.state,'lost');assert.equal(game.gap,0);assert.equal(game.distance,0);
});

test('same actions at 30, 60 and 120 FPS produce the same chase',()=>{
  const states=[30,60,120].map(fps=>{const g=new Chase();g.start();g.press('finger');run(g,3.5,fps);return g;});
  for(const g of states){assert.ok(Math.abs(g.distance-states[0].distance)<.001);assert.ok(Math.abs(g.gap-states[0].gap)<.001);assert.ok(Math.abs(g.speed-states[0].speed)<.001);}
});

test('pause freezes physics, events and finish animation; resume releases input',()=>{
  const g=new Chase();g.start();g.press('finger');run(g,2);g.pause();
  const saved=[g.distance,g.speed,g.gap,g.turbo,g.time,g.arrival,g.throttle];run(g,20);
  assert.deepEqual([g.distance,g.speed,g.gap,g.turbo,g.time,g.arrival,g.throttle],saved);assert.equal(g.held.size,0);
  g.resume();run(g,1);assert.ok(g.distance>saved[0]);
  g.distance=g.route.goal-1;g.press('finish');g.update(.25);assert.equal(g.state,'arriving');const arrival=g.arrival;g.pause();run(g,5);assert.equal(g.arrival,arrival);
  g.resume();run(g,4);assert.equal(g.state,'won');assert.equal(g.winReason,'garage');
});

test('restart clears the pedal and repeated presses cannot create impulses',()=>{
  const g=new Chase();g.start();g.press('finger');g.press('finger');run(g,12);g.start();
  assert.equal(g.giftIndex,0);assert.equal(g.rampIndex,0);assert.equal(g.turbo,0);assert.equal(g.held.size,0);assert.equal(g.time,0);
  assert.equal(g.distance,0);assert.equal(g.gap,85);assert.equal(g.throttle,0);assert.equal(g.acceleration,0);
  const before=g.speed;g.press('finger');g.press('finger');assert.equal(g.speed,before);assert.equal(g.held.size,1);
  run(g,1);const speed=g.speed;g.release('finger');assert.equal(g.speed,speed);run(g,.5);assert.ok(g.speed<speed);assert.ok(g.speed>=0);
});

test('the pedal reacts quickly with continuous acceleration and deceleration',()=>{
  const g=new Chase();g.start();const initial=g.speed;g.press('finger');assert.equal(g.speed,initial);
  for(let i=0;i<240;i++){const before=g.speed;g.update(1/120);assert.ok(g.speed>=before);assert.ok(g.speed-before<1.5);}
  assert.ok(g.speed>26&&g.speed<29);const atRelease=g.speed;g.release('finger');assert.equal(g.speed,atRelease);
  for(let i=0;i<120;i++){const before=g.speed;g.update(1/120);assert.ok(Math.abs(g.speed-before)<1.5);}
  assert.ok(g.speed<1);assert.ok(g.speed>=0);
});

test('half a second of gas gives strong acceleration without input impulses',()=>{
  const g=new Chase();g.start();const speed=g.speed,gap=g.gap;g.press('finger');
  assert.equal(g.speed,speed);assert.equal(g.gap,gap);
  for(let i=0;i<60;i++){const before=g.gap;g.update(1/120);assert.ok(g.gap>before-.01);}
  assert.ok(g.speed>21);assert.ok(g.gap>gap+5);
});

test('lifting gas brings the cat back quickly even after a large lead',()=>{
  for(const mode of ['easy','brave'])for(const heldSeconds of [10,42]){
    const g=new Chase();g.mode=mode;g.start();g.press('finger');run(g,heldSeconds);
    assert.ok(g.gap>260);const progress=g.escapeProgress,section=g.section,gap=g.gap,speed=g.speed;
    g.release('finger');assert.equal(g.gap,gap);assert.equal(g.speed,speed);
    run(g,.5);assert.ok(g.speed<8);assert.ok(g.gap<gap*.5);
    run(g,1);assert.ok(g.gap<85);assert.equal(g.state,'playing');
    assert.ok(g.escapeProgress>=progress);assert.ok(g.section>=section);
    const near=g.gap;g.press('finger');run(g,1);
    assert.equal(g.state,'playing');assert.ok(g.speed>33);assert.ok(g.gap>near);
  }
});

test('a visible early lead does not finish the long road prematurely',()=>{
  const g=new Chase();g.start();g.press('finger');run(g,10);
  assert.ok(g.gap>260);assert.equal(g.state,'playing');assert.ok(g.escapeProgress<.25);
  assert.ok(catScreenX(390,390/530,g.gap)+100*(390/530)<0);
});

test('rapid press, release and recovery agree at 30, 60 and 120 FPS',()=>{
  const states=[30,60,120].map(fps=>{
    const g=new Chase();g.start();g.press('finger');run(g,8,fps);g.release('finger');run(g,1.5,fps);g.press('finger');run(g,1,fps);
    return g;
  });
  for(const g of states){assert.equal(g.state,'playing');for(const key of ['speed','gap','distance','time'])assert.ok(Math.abs(g[key]-states[0][key])<.001);}
});

test('turbo expiry does not abruptly clamp the speed',()=>{
  const g=new Chase();g.start();g.press('finger');g.throttle=1;g.driveCharge=1;g.speed=50;g.turbo=.1;
  for(let i=0;i<120;i++){const before=g.speed;g.update(1/120);assert.ok(Math.abs(g.speed-before)<.65);}
  assert.ok(g.speed>44);assert.ok(g.speed<50);
});

test('six mixed sections, stars and the shortcut finish before the full escape',()=>{
  const expected={bridge:['bridge','bridge-clear'],tunnel:['tunnel','tunnel-clear'],stumble:['stumble','big-jump']};
  for(let level=0;level<3;level++)for(const mode of ['easy','brave']){
    const g=new Chase();g.mode=mode;g.start(level);g.press('finger');const events=[];
    while(g.state!=='won'&&g.time<85){g.update(1/60);events.push(...g.drain());}
    const seen=events.map(event=>event.type);
    assert.deepEqual(new Set(g.route.layout),new Set(['bridge','tunnel','stumble']));
    for(const [kind,types] of Object.entries(expected))for(const type of types){
      const cycles=g.route.layout.flatMap((item,cycle)=>item===kind?[cycle]:[]);
      assert.equal(seen.filter(item=>item===type).length,2);
      assert.deepEqual(events.filter(item=>item.type===type).map(item=>item.cycle),cycles);
      assert.ok(seen.lastIndexOf(type)<seen.indexOf('escape'));
    }
    assert.equal(seen.filter(type=>type==='turbo').length,6);
    assert.equal(seen.filter(type=>type==='jump').length,2);
    assert.equal(seen.filter(type=>type==='shortcut').length,1);
    assert.ok(seen.indexOf('shortcut-warning')<seen.indexOf('shortcut'));
    assert.equal(g.stars,6);assert.deepEqual(g.collectedStars,[0,1,2,3,4,5]);
    assert.equal(seen.filter(type=>type==='star').length,6);
    assert.equal(g.state,'won');assert.equal(g.winReason,'escape');
    g.start(level);assert.equal(g.storyIndex,0);assert.equal(g.stumble,0);
  }
});

test('the stumbling cat makes escape easier without jolting the car',()=>{
  const g=new Chase();g.start(2);g.press('finger');
  while(g.storyIndex===0){g.update(1/120);}
  assert.ok(g.stumble>0);assert.ok(g.stumbleGap>=85);const speed=g.speed;
  g.update(1/120);assert.ok(Math.abs(g.speed-speed)<.4);
  g.pause();const frozen=[g.stumble,g.distance,g.gap,g.storyIndex];run(g,4);
  assert.deepEqual([g.stumble,g.distance,g.gap,g.storyIndex],frozen);
  g.resume();g.press('finger');run(g,2.1);assert.equal(g.stumble,0);assert.ok(g.gap>frozen[2]);
});

test('the adventure clock agrees at 30, 60 and 120 FPS',()=>{
  for(let level=0;level<3;level++){
    const results=[30,60,120].map(fps=>{const g=new Chase();g.start(level);g.press('finger');run(g,35,fps);return [g.distance,g.gap,g.storyIndex,g.stumble];});
    for(const result of results)for(let i=0;i<result.length;i++)assert.ok(Math.abs(result[i]-results[0][i])<.001);
  }
});

test('repeated obstacles survive pause and release, while restart clears their history',()=>{
  const g=new Chase();g.start(2);g.press('finger');run(g,25);
  assert.ok(g.stumbleMarkers.length>=1);assert.ok(g.section>=2);assert.equal(g.state,'playing');
  g.pause();const frozen=JSON.stringify([g.stumbleMarkers,g.storyIndex,g.section,g.distance,g.gap]);run(g,10);
  assert.equal(JSON.stringify([g.stumbleMarkers,g.storyIndex,g.section,g.distance,g.gap]),frozen);
  g.resume();run(g,2);assert.equal(g.state,'playing');g.press('finger');
  for(let i=0;i<60*80&&g.state!=='won';i++)g.update(1/60);
  assert.equal(g.state,'won');assert.equal(g.stumbleMarkers.length,2);assert.equal(g.section,5);
  g.start(2);assert.equal(g.stumbleMarkers.length,0);assert.equal(g.storyIndex,0);assert.equal(g.section,0);
});

test('the cat approaches an idle car continuously on every road and difficulty',()=>{
  for(const mode of ['easy','brave'])for(let level=0;level<3;level++){
    const g=new Chase();g.mode=mode;g.start(level);let seconds=0;
    while(g.state==='playing'&&seconds<20){const gap=g.gap;g.update(1/120);assert.ok(g.gap<=gap);assert.ok(gap-g.gap<.2);assert.equal(g.speed,0);assert.equal(g.distance,0);seconds+=1/120;}
    assert.equal(g.state,'caught');assert.ok(seconds>5&&seconds<14);assert.equal(g.gap,0);
  }
});

test('grab, dialogue and game over run once in order, and capture can be paused',()=>{
  const g=new Chase();g.start();while(g.state==='playing')g.update(1/120);
  assert.equal(g.state,'caught');assert.equal(g.speed,0);assert.equal(g.held.size,0);
  assert.equal(g.drain().filter(event=>event.type==='catch').length,1);
  g.press('too-late');assert.equal(g.held.size,0);
  run(g,GRAB_SECONDS/2);assert.ok(g.captureProgress>0&&g.captureProgress<1);
  g.pause();const frozen=[g.caught,g.captureProgress,g.distance,g.gap];run(g,8);
  assert.deepEqual([g.caught,g.captureProgress,g.distance,g.gap],frozen);
  g.resume();run(g,GRAB_SECONDS);assert.equal(g.captureProgress,1);assert.equal(g.state,'caught');
  assert.equal(g.drain().filter(event=>event.type==='captured').length,1);
  run(g,CAPTURE_SECONDS);assert.equal(g.state,'lost');assert.equal(g.captureProgress,1);
  assert.equal(g.drain().filter(event=>event.type==='lose').length,1);run(g,10);assert.equal(g.drain().length,0);
  g.start();assert.equal(g.caught,0);assert.equal(g.captureProgress,0);assert.equal(g.speed,0);assert.equal(g.hasDriven,false);
});

test('a last-second press before contact can still rescue the car',()=>{
  for(const mode of ['easy','brave'])for(let level=0;level<3;level++){
    const g=new Chase();g.mode=mode;g.start(level);
    while(g.gap>12&&g.state==='playing')g.update(1/120);
    const gap=g.gap;assert.equal(g.state,'playing');g.press('rescue');run(g,1);
    assert.equal(g.state,'playing');assert.ok(g.gap>gap);assert.ok(g.speed>23);
  }
});

test('releasing the pedal really stops the car while the cat keeps approaching',()=>{
  const g=new Chase();g.start();g.press('finger');run(g,5);g.release('finger');run(g,1.6);
  assert.equal(g.state,'playing');assert.equal(g.speed,0);const distance=g.distance,gap=g.gap;run(g,.3);
  assert.equal(g.distance,distance);assert.ok(g.gap<gap);
});

test('holding gas keeps increasing normal speed for eight seconds',()=>{
  const g=new Chase();g.start();g.gifts=[];g.press('finger');const speeds=[];
  for(const seconds of [.5,1.5,2,4]){run(g,seconds);speeds.push(g.speed);}
  assert.ok(speeds[0]>20&&speeds[0]<23);
  assert.ok(speeds[1]>speeds[0]+4);assert.ok(speeds[2]>speeds[1]+5);assert.ok(speeds[3]>speeds[2]+10);
  assert.ok(speeds[3]>43&&speeds[3]<=44);assert.equal(g.driveCharge,1);
  run(g,2);assert.ok(g.speed<=44.001);
});

test('tapping cannot charge the engine faster than holding and pause freezes charge',()=>{
  const held=new Chase(),tapped=new Chase();held.start();tapped.start();held.gifts=[];tapped.gifts=[];held.press('finger');
  for(let i=0;i<240;i++){
    i%2?tapped.release('finger'):tapped.press('finger');held.update(1/60);tapped.update(1/60);
  }
  assert.ok(held.driveCharge>.49);assert.ok(tapped.driveCharge<.02);assert.ok(held.speed>tapped.speed);
  held.pause();const saved=held.driveCharge;run(held,10);assert.equal(held.driveCharge,saved);
  held.resume();run(held,.5);assert.ok(held.driveCharge<saved);held.start();assert.equal(held.driveCharge,0);
});

test('stars require speed and held gas, are counted once, and reset for replay',()=>{
  const slow=new Chase();slow.start();slow.distance=slow.starTargets[0].distance-.01;slow.speed=12;slow.gap=200;slow.giftIndex=6;
  slow.update(1/120);assert.equal(slow.starIndex,1);assert.equal(slow.stars,0);
  assert.equal(slow.drain().filter(e=>e.type==='star-missed').length,1);
  slow.press('finger');run(slow,1);assert.equal(slow.stars,0);
  const fast=new Chase();fast.start();fast.press('finger');run(fast,10);assert.equal(fast.stars,1);
  fast.pause();run(fast,10);assert.equal(fast.stars,1);fast.resume();fast.press('finger');run(fast,1);assert.equal(fast.stars,1);
  fast.start();assert.equal(fast.stars,0);assert.equal(fast.starIndex,0);assert.deepEqual(fast.collectedStars,[]);
});

test('the shortcut brings the cat back continuously and leaves room to escape',()=>{
  for(const mode of ['easy','brave'])for(let level=0;level<3;level++){
    const g=new Chase();g.mode=mode;g.start(level);g.press('finger');
    while(g.distance<SECTION_LENGTH*3+300)g.update(1/120);
    assert.ok(g.shortcut>0);const far=g.gap;let minimum=far;
    while(g.shortcut>0){const before=g.gap;g.update(1/120);minimum=Math.min(minimum,g.gap);assert.equal(g.state,'playing');assert.ok(Math.abs(g.gap-before)<Math.max(1,before*.025));}
    assert.ok(minimum>100&&minimum<160);assert.ok(minimum<far*.5);
    const near=g.gap;run(g,3);assert.ok(g.gap>near+80);
  }
});
