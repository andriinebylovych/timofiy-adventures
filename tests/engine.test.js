'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const { load, runtime, read } = require('../tools/project');
const { exportStory } = require('../tools/export');

const engine = runtime();
const compile = (timeline, characters = [{ id:'hero',type:'transformer',x:100 }]) =>
  engine.compile({ version:1,id:'test',title:'Тест',background:'city',characters,timeline });

test('sequence, parallel, repeat, motion and interruption share one clock', () => {
  const story = compile([
    { action:'parallel', actions:[
      { action:'move',target:'hero',to:{ x:500 },duration:4 },
      { action:'sequence', actions:[
        { action:'animate',target:'hero',animation:'walk',duration:2 },
        { action:'animate',target:'hero',animation:'jump',duration:1 }
      ] }
    ] },
    { action:'repeat',count:3,actions:[{ action:'wait',duration:1 }] },
    { action:'end' }
  ]);
  assert.equal(story.duration,7);
  const before = engine.evaluate(story,1).actors[0];
  assert.equal(before.x,162.5);
  assert.equal(before.clip.id,'walk');
  assert.equal(engine.evaluate(story,2.5).actors[0].pose.y,-155);
  assert.equal(engine.evaluate(story,6).actors[0].x,500);
});

test('morph progresses continuously both ways and actors appear and disappear', () => {
  const story = compile([
    { action:'spawn', character:{ id:'f',type:'monster',heads:2 } },
    { action:'transform',target:'hero',into:'car',duration:2 },
    { action:'transform',target:'hero',into:'robot',duration:2 },
    { action:'remove',target:'f' },
    { action:'wait',duration:1 }
  ]);
  assert.equal(engine.evaluate(story,1).actors[0].morph,.5);
  assert.equal(engine.evaluate(story,2).actors[0].morph,1);
  assert.equal(engine.evaluate(story,3).actors[0].morph,.5);
  assert.equal(engine.evaluate(story,4).actors.length,1);
  assert.equal(engine.evaluate(story,4).actors[0].morph,0);
});

test('validation rejects unknown components, invalid timing, duplicate IDs and missing actors', () => {
  assert.throws(() => compile([{ action:'move',target:'ghost',to:{ x:5 },duration:2 }]), /ghost/);
  assert.throws(() => compile([{ action:'animate',target:'hero',animation:'attack',duration:2 }], [{ id:'hero',type:'car' }]), /attack/);
  assert.throws(() => compile([{ action:'wait',duration:-1 }]), /duration/);
  assert.throws(() => compile([{ action:'wait',duration:1 }], [{ id:'x',type:'car' },{ id:'x',type:'robot' }]), /повторний/);
  assert.throws(() => compile([{ action:'sound',id:'unknown' },{ action:'wait',duration:1 }]), /unknown/);
  assert.throws(() => compile([{ action:'parallel', actions:[{ action:'waitForTap' }] }, { action:'wait',duration:1 }]), /parallel/);
});

test('demo validates and exports deterministically with no external links', () => {
  const first = load('transformer-01');
  const story = engine.compile(first);
  assert.ok(story.duration >= 40 && story.duration <= 60);
  const output = exportStory('transformer-01');
  const html = fs.readFileSync(output,'utf8');
  assert.equal(fs.readFileSync(exportStory('transformer-01'),'utf8'),html);
  assert.ok(!/<script\s+src=|<link\s+rel="stylesheet"|data-src=/.test(html));
  const data = html.match(/<script type="application\/json" id="story">([^]*?)<\/script>/)[1];
  assert.equal(JSON.parse(data).title,first.title);
  assert.match(JSON.parse(data).audio['f-wins-uk'], /^data:audio\/wav;base64,/);
});

function fakeBrowser(source, configure) {
  class Element {
    constructor() {
      this.handlers = new Map();
      this.dataset = {};
    }
    addEventListener(name, handler) { this.handlers.set(name,handler); }
    setAttribute() {}
    click() { this.handlers.get('click')(); }
  }
  let operations = [];
  const methods = new Proxy({ globalAlpha:1 },{
    get(target,key) {
      return key in target ? target[key] : (...args) => {
        if (['translate','scale','setTransform','rotate','ellipse','roundRect','fillRect'].includes(key)) {
          assert.ok(args.slice(0,key === 'roundRect' ? 4 : undefined).every(Number.isFinite),key + ': ' + args);
        }
        operations.push([key,...args]);
        return { addColorStop() {} };
      };
    }
  });
  const canvas = { clientWidth:750,clientHeight:422,getContext:() => methods };
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id,new Element());
    return nodes.get(id);
  };
  get('story').textContent = JSON.stringify(source);
  const frames = new Map();
  let counter = 0;
  let sounds = 0;
  const samples = [];
  class Audio {
    constructor(src) { this.src = src; }
    play() { samples.push(this.src); return Promise.resolve(); }
    pause() {}
  }
  class AudioContext {
    currentTime = 0;
    destination = {};
    createGain() {
      return {
        connect() {}, disconnect() {},
        gain:{ setValueAtTime() {}, exponentialRampToValueAtTime() {} }
      };
    }
    createOscillator() {
      return {
        connect: node => node, start() { sounds++; }, stop() {},
        frequency:{ setValueAtTime() {}, exponentialRampToValueAtTime() {} }
      };
    }
    resume() { return Promise.resolve(); }
  }
  const context = vm.createContext({
    console, Audio, AudioContext, devicePixelRatio:3,
    document:{ getElementById:get,querySelector:() => canvas,addEventListener() {} },
    requestAnimationFrame(fn) { frames.set(++counter,fn); return counter; },
    cancelAnimationFrame(id) { frames.delete(id); },
    ResizeObserver: class { observe() {} }
  });
  for (const [name] of [...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => [match[1]])) {
    if (name === 'engine/player.js') configure?.(context.Cartoon);
    vm.runInContext(read(name),context,{ filename:name });
  }
  function frame(stamp) {
    const scheduled = [...frames.values()];
    frames.clear();
    for (const callback of scheduled) callback(stamp);
    const drawn = operations;
    operations = [];
    return drawn;
  }
  return { get,frame,canvas,samples,pending:() => frames.size,sounds:() => sounds };
}

test('player starts, pauses, resumes, gates on tap, plays audio, ends and restarts', () => {
  const app = fakeBrowser({
    version: 1, id: 'player-test', title: 'Тест плеєра', background: 'city', characters: [],
    timeline: [
      { action: 'wait', duration: 2 },
      { action: 'waitForTap' },
      { action: 'sound', id: 'engine' },
      { action: 'wait', duration: 4.8 }
    ]
  });
  app.get('start').click();
  app.frame(0);
  app.frame(1000);
  app.get('play').click();
  assert.equal(app.pending(),0);
  app.frame(9000);
  assert.equal(app.get('progress').value,1);
  app.get('play').click();
  app.frame(10000);
  app.frame(11000);
  assert.equal(app.get('progress').value,2);
  assert.equal(app.get('continue').hidden,false);
  assert.equal(app.sounds(),0);
  app.get('continue').click();
  app.frame(12000);
  assert.equal(app.sounds(),1);
  assert.equal(app.canvas.width,1500);
  app.frame(18000);
  assert.equal(app.get('intro').hidden,false);
  assert.equal(app.pending(),0);
  app.get('restart').click();
  assert.equal(app.pending(),1);
  assert.equal(app.get('progress').value,0);
});

test('completion tasks hold the plot, preserve auto mode and dispose on replay', () => {
  let complete = false;
  let disposed = 0;
  let automatic;
  const draw = () => {};
  draw.interact = (_, cue, player) => {
    automatic = player.isAutomatic();
    return {
      update: () => complete,
      apply() {},
      clearInput() {},
      setActive() {},
      dispose() { disposed++; }
    };
  };
  const task = { action:'custom',id:'task',duration:1,waitForCompletion:true };
  const app = fakeBrowser({
    version:1,id:'completion-test',title:'Завдання',background:'city',characters:[],
    timeline:[{ action:'wait',duration:2 },task,{ action:'sound',id:'step' },{ action:'wait',duration:4 }]
  }, api => api.scenes.add('task',draw));
  app.get('auto-start').click();
  app.frame(0);
  app.frame(8500);
  app.frame(9200);
  assert.equal(automatic,true);
  assert.equal(app.get('progress').value,2);
  assert.equal(app.sounds(),0);
  app.get('restart').click();
  assert.equal(disposed,1);
  app.frame(10000);
  app.frame(12000);
  complete = true;
  app.frame(12050);
  assert.equal(disposed,2);
  assert.ok(app.get('progress').value >= 3);
  assert.equal(app.sounds(),2);
  assert.throws(() => compile([{ action:'parallel',actions:[task] }]), /waitForCompletion/);
});

test('scrubbing crosses past cues and restarts an interactive clip at its beginning', () => {
  let started = 0;
  let disposed = 0;
  const draw = () => {};
  draw.interact = () => {
    started++;
    return {
      update: () => false,
      apply() {},
      clearInput() {},
      setActive() {},
      dispose() { disposed++; }
    };
  };
  const app = fakeBrowser({
    version:1,id:'seek-test',title:'Перемотка',background:'city',characters:[],
    timeline:[
      { action:'wait',duration:2 },
      { action:'sound',id:'step' },
      { action:'custom',id:'task',duration:2,waitForCompletion:true },
      { action:'wait',duration:4 }
    ]
  }, api => api.scenes.add('task',draw));
  const control = app.get('progress');
  function seek(value) {
    control.value = value;
    control.handlers.get('input')();
    control.handlers.get('change')();
  }
  seek(6);
  app.frame(0);
  assert.equal(control.value,6);
  assert.equal(started,0);
  assert.equal(app.sounds(),0);
  seek(3);
  assert.equal(control.value,2);
  app.frame(50);
  assert.equal(started,1);
  app.frame(2000);
  assert.equal(control.value,2);
  seek(7);
  assert.equal(disposed,1);
  app.frame(2050);
  assert.equal(control.value,7);
});

test('all demo frames render finite Canvas coordinates and background traffic moves', () => {
  const app = fakeBrowser(load('transformer-01'));
  app.get('start').click();
  const first = app.frame(0).filter(([key]) => key === 'translate');
  const next = app.frame(125).filter(([key]) => key === 'translate');
  assert.notDeepEqual(first,next);
  for (let ms = 250; ms <= 49000; ms += 125) app.frame(ms);
  assert.equal(app.get('intro').hidden,false);
  assert.ok(app.sounds() > 10);
  assert.deepEqual(app.samples, [
    'assets/audio/f-inspects-uk.wav',
    'assets/audio/f-wins-uk.wav'
  ]);
});

test('F has a pillar body and only the bite damages the transformer', () => {
  const story = engine.compile(load('transformer-01'));
  const at = (id, time) => engine.evaluate(story,time).actors.find(actor => actor.id === id);
  const lashes = story.cues.filter(cue => cue.animation === 'tongueLash');
  assert.equal(lashes.length,2);
  for (const lash of lashes) {
    const peak = lash.at + lash.duration / 2;
    assert.equal(at('f',peak).type,'pillarMonster');
    assert.ok(at('f',peak).pose.tongue > .9);
    assert.equal(at('hero',peak).pose.damage ?? 0,0);
  }
  const bite = story.cues.find(cue => cue.animation === 'bite');
  const damage = story.cues.filter(cue => cue.animation === 'breakApart');
  assert.equal(damage.length,1);
  assert.ok(damage[0].at > bite.at && damage[0].at < bite.at + bite.duration);
  assert.equal(at('hero',damage[0].at - .01).pose.damage ?? 0,0);
  assert.ok(at('hero',damage[0].at + .5).pose.damage > 0);
  assert.equal(at('hero',story.duration).pose.damage,1);
});
