'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { runtime, load } = require('../tools/project');

const { battle,bosses,defaults,level,readSave,save,weapons } = runtime().cosmicCombat;
const dt = 1/60;
function until(game, condition, seconds, input = () => []) {
  for (let frame = 0; frame < seconds*60 && !condition(); frame++) {
    game.step(dt,input(game.state));
  }
  assert.ok(condition(),'condition did not happen within '+seconds+' seconds');
}

test('arcade scenario starts at its blocking game component', () => {
  const story = runtime().compile(load('cosmic-defender'));
  assert.equal(story.cues[0].id,'cosmicDefender');
  assert.equal(story.cues[0].waitForCompletion,true);
});

test('weapon thresholds and theoretical damage per second rise; early waves grant the first upgrade', () => {
  const powers = [0,3,8,15,25,40].map((energy,index) => {
    assert.equal(level(energy),index);
    if (energy) assert.equal(level(energy-1),index-1);
    const { angles,damage,interval } = weapons[index];
    assert.ok(angles.includes(0));
    return angles.length*damage/interval;
  });
  assert.ok(powers.every((power,index) => index === 0 || power > powers[index-1]));
  const game = battle(defaults());
  until(game,() => game.state.energy >= 3,30);
  assert.ok(game.state.time >= 20);
  const player = game.state.players[0];
  game.hit(player);
  assert.equal(game.state.energy,0);
  const retry = battle({ ...defaults(), energy:game.state.energy, claimed:[...game.claimed] });
  for (let frame = 0; frame < 28*60; frame++) retry.step(dt);
  assert.equal(retry.state.energy,0,'the same early waves cannot give the same rewards twice');
});

test('a hit drops exactly one shared weapon level; invulnerability prevents further loss', () => {
  const game = battle({ ...defaults(), heroes:[0,1], energy:39 });
  const pilot = game.state.players[0];
  game.hit(pilot);
  assert.equal(pilot.hp,4);
  assert.equal(level(game.state.energy),3);
  game.hit(pilot);
  assert.equal(pilot.hp,4);
  assert.equal(level(game.state.energy),3);
});

test('picking up a bomb clears drones and projectiles and drops the usual rewards', () => {
  const game = battle({ ...defaults(), heroes:[0,1] });
  until(game,() => game.state.enemies.length > 0,3);
  const [pilot,partner] = game.state.players;
  game.state.drops.push({ x:pilot.x, y:pilot.y, age:0, target:pilot, kind:'bomb' });
  game.state.bullets.push({ x:100, y:150, vx:0, vy:100, kind:'orb' });
  game.step(dt);
  assert.equal(game.state.enemies.length,0);
  assert.equal(game.state.bullets.length,0);
  assert.equal(pilot.hp,5);
  assert.equal(partner.hp,5);
  assert.ok(game.state.drops.some(drop => drop.kind === 'gem'));
  assert.ok(game.state.drops.some(drop => drop.kind === 'heart'));
  until(game,() => game.state.energy > 0,10);
  assert.ok(game.state.score >= 100);
});

test('both shield types turn drone collisions into rewarded defeats', () => {
  for (const shield of ['gold','bonus']) {
    const game = battle(defaults());
    until(game,() => game.state.enemies.length > 0,3);
    const pilot = game.state.players[0];
    if (shield === 'gold') game.superpower(0);
    else {
      game.state.drops.push({ x:pilot.x, y:pilot.y, target:pilot, kind:'shield', age:0 });
      game.step(dt);
    }
    const drone = game.state.enemies[0];
    drone.x = pilot.x;
    drone.y = pilot.y;
    game.step(dt);
    assert.ok(pilot.hp >= 5);
    assert.ok(!game.state.enemies.includes(drone));
    assert.equal(game.state.energy,1);
    assert.equal(game.state.score,100);
    assert.ok(game.state.drops.some(drop => drop.kind === 'heart') || pilot.hp === 6);
  }
});

test('hearts raise health above the starting five, up to twelve', () => {
  const game = battle(defaults());
  const pilot = game.state.players[0];
  assert.equal(pilot.hp,5);
  for (let i = 0; i < 9; i++) {
    game.state.drops.push({ x:pilot.x,y:pilot.y,target:pilot,kind:'heart',age:0 });
    game.step(dt);
    assert.equal(pilot.hp,Math.min(6+i,12));
  }
});

test('the first downed drones in waves one and two drop a heart and a bomb', () => {
  const game = battle(defaults());
  const pilot = game.state.players[0];
  pilot.hp = 4;
  until(game,() => game.state.enemies.length > 0,3);
  assert.equal(game.state.enemies.length,7);
  until(game,() => game.state.drops.some(drop => drop.kind === 'heart'),3);
  until(game,() => pilot.hp === 5,9);
  until(game,() => game.state.drops.some(drop => drop.kind === 'bomb'),12);
});

test('bosses arrive in under 30 seconds without the developer shortcut', () => {
  for (const stage of bosses.keys()) {
    const game = battle({ ...defaults(), stage });
    until(game,() => game.state.boss !== null,30);
    assert.equal(game.state.wave,stage === 0 ? 3 : 4);
  }
});

test('late waves introduce armored drones and increase their number and health', () => {
  const armor = stage => {
    const game = battle({ ...defaults(), stage });
    until(game,() => game.state.enemies.length > 0,3);
    return game.state.enemies.filter(enemy => enemy.type >= 3);
  };
  assert.equal(armor(0).length,0);
  assert.ok(armor(3).length > 0);
  assert.ok(armor(8).length > armor(3).length);
  assert.ok(armor(8)[0].hp > armor(3)[0].hp);
  assert.ok(armor(5).some(enemy => enemy.type === 4));
  const late = armor(8);
  assert.ok(late.find(enemy => enemy.type === 4).hp > late.find(enemy => enemy.type === 3).hp);

});

test('maximum-level crystals retain score and reduce the collector cooldown', () => {
  const game = battle({ ...defaults(), energy:40 });
  const player = game.state.players[0];
  game.superpower(0);
  game.state.drops.push({ id:'0-0-gem', x:player.x, y:player.y, age:0, target:player, kind:'gem' });
  game.step(dt);
  assert.equal(game.state.energy,40);
  assert.equal(game.state.score,100);
  assert.ok(player.cooldown <= 13);
});

test('superlaser unlocks at maximum energy, hits its lane and recharges', () => {
  const game = battle({ ...defaults(), energy:39 });
  const { state } = game;
  const pilot = state.players[0];
  game.fireLaser(0);
  assert.equal(state.laser,null);
  state.drops.push({ id:'0-0-gem', x:pilot.x, y:pilot.y, age:0, target:pilot, kind:'gem' });
  game.step(dt);
  assert.equal(state.energy,40);
  state.bullets.push({ x:pilot.x, y:200 },{ x:pilot.x+150, y:200 });
  game.fireLaser(0);
  assert.equal(state.laser.x,pilot.x);
  assert.equal(state.laserCharges,0);
  assert.equal(state.bullets.length,1);
  state.bullets = [];
  until(game,() => state.laser === null,1);
  game.fireLaser(0);
  assert.equal(state.laser,null);
  until(game,() => state.laserCooldown === 0,12);
  game.fireLaser(0);
  assert.equal(state.laser,null);
  for (const id of ['8-0-gem','8-1-gem']) {
    state.drops.push({ id, x:pilot.x, y:pilot.y, age:0, target:pilot, kind:'gem' });
  }
  game.step(dt);
  assert.equal(state.laserCharges,2);
  game.fireLaser(0);
  assert.ok(state.laser);
  assert.equal(state.laserCharges,1);
  pilot.guard = 0;
  pilot.shield = 0;
  game.hit(pilot);
  assert.equal(level(state.energy),4);
  assert.equal(state.laserCharges,1);
  until(game,() => state.laser === null,1);
  state.laserCooldown = 0;
  game.fireLaser(0);
  assert.ok(state.laser,'the saved charge can be fired below maximum weapon level');
  assert.equal(state.laserCharges,0);
});

test('co-op movement, independent powers, revival and game over', () => {
  const game = battle({ ...defaults(), heroes:[0,1] });
  const [left,right] = game.state.players;
  until(game,() => left.x >= 800 && right.x <= 480,1,() => [{x:810,y:620},{x:470,y:620}]);
  until(game,() => left.x === right.x && left.y === right.y,1,() => [{x:640,y:620},{x:640,y:620}]);
  game.superpower(0);
  game.hit(left);
  assert.equal(left.hp,5);
  game.superpower(1);
  assert.equal(right.power,4);
  right.hp = 1;
  game.hit(right);
  assert.equal(right.hp,0);
  game.step(dt);
  assert.equal(right.hp,3);
  for (const pilot of [left,right]) {
    pilot.power = 0;
    pilot.guard = 0;
    pilot.hp = 1;
    game.hit(pilot);
  }
  assert.equal(game.state.status,'lost');
  const time = game.state.time;
  game.step(dt);
  assert.equal(game.state.time,time);
});

test('checkpoint accepts matching versions and rejects bad or inaccessible storage', () => {
  let json;
  const storage = {
    getItem() { return json; },
    setItem(key,value) { json = value; }
  };
  const data = { ...defaults(), stage:3, energy:15, score:2400, laserCharges:4, heroes:[1,1], muted:true, claimed:['0-0-gem'] };
  save(storage,data);
  assert.deepEqual(JSON.parse(JSON.stringify(readSave(storage))),{ ...data, version:1, weapon:4 });
  json = json.replace('"stage":3','"stage":20');
  assert.equal(readSave(storage),null);
  assert.equal(readSave({ getItem() { throw Error('blocked'); } }),null);
  assert.doesNotThrow(() => save(undefined,data));
});

for (const [stage,config] of bosses.entries()) {
  test(config.name+': warns before its first attack and can be defeated', () => {
    const game = battle({ ...defaults(), stage, energy:40, laserCharges:3 });
    game.skipToBoss();
    until(game,() => game.state.boss?.attack,4,() => [{x:34,y:660}]);
    const attack = game.state.boss.attack;
    assert.ok(attack.age < .1);
    const hp = game.state.players[0].hp;
    until(game,() => attack.age >= .9,1,() => [{x:34,y:660}]);
    assert.equal(game.state.players[0].hp,hp);
    until(game,() => game.state.status !== 'fight',60,state => {
      const boss = state.boss;
      const current = boss.attack;
      let x = boss.x;
      if (config.id === 'doubleRival') {
        const pilot = state.players[0];
        if (Math.abs(pilot.x-boss.x) < 70) game.fireLaser(0);
        const incoming = state.bullets.find(shot => {
          const travel = (pilot.y-shot.y)/shot.vy;
          return travel >= 0 && travel < .23 && Math.abs(shot.x+shot.vx*travel-pilot.x) < 44;
        });
        if (incoming) x = pilot.x < 640 ? pilot.x+140 : pilot.x-140;
      }
      if (current && config.id === 'warden') x = current.gaps[0];
      if (current && ['letter','sun'].includes(config.id)) x = current.lanes[0] < 640 ? 950 : 330;
      if (current && config.id === 'bomb') x = current.zones[0].x < 640 ? 1100 : 180;
      return [{x,y:470}];
    });
    assert.equal(game.state.status,stage === bosses.length-1 ? 'won' : 'cleared');
    assert.equal(game.state.score,1000);
  });
}
