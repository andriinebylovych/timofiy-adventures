'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const race = require('../tools/project').runtime().scenes.get('forestChase').race;

test('Holding completes every road with two boosts and two jumps',()=>{
  for(const level of [0,1,2]) {
    for(const fps of [20,30,60,144]) {
      const sounds = [];
      const game = race(level,id=>sounds.push(id));
      game.push();
      for(let i=0;i<70*fps && game.s.mode!=='won';i++) game.update(1/fps,true);
      assert.equal(game.s.mode,'won');
      assert.ok(game.s.time>40 && game.s.time<60);
      assert.equal(sounds.filter(x=>x==='roadWin').length,1);
      for(const id of ['chaseTurbo','chaseJump','roadLand'])
        assert.equal(sounds.filter(x=>x===id).length,2);
    }
  }
});

test('Grace period, catch, fresh restart and capped speed',()=>{
  const game = race(0,()=>{});
  game.update(4,false);
  assert.equal(game.s.gap,85);
  game.update(32,false);
  assert.equal(game.s.mode,'lost');
  assert.ok(game.s.time>25 && game.s.time<35);
  const next = race(0,()=>{});
  assert.equal(next.s.distance,0);
  for(let i=0;i<200;i++) { next.push(); next.update(.04,false); }
  assert.ok(next.s.extra<=17);
  assert.equal(next.s.gap,120);
});
