'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { runtime, load } = require('../tools/project');

const { battle:createBattle,bosses,defaults,level,readSave,save,weapons } = runtime().cosmicCombat;
const battle = (data,emit) => createBattle({autoLaser:false,...data},emit);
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
  assert.equal(game.state.energy,3);
  const retry = battle({ ...defaults(), energy:game.state.energy, claimed:[...game.claimed] });
  for (let frame = 0; frame < 28*60; frame++) retry.step(dt);
  assert.equal(retry.state.energy,3,'the same early waves cannot give the same rewards twice');
});

test('a hit preserves the shared weapon level; invulnerability prevents further health loss', () => {
  const game = battle({ ...defaults(), heroes:[0,1], energy:39 });
  const pilot = game.state.players[0];
  game.hit(pilot);
  assert.equal(pilot.hp,4);
  assert.equal(level(game.state.energy),4);
  game.hit(pilot);
  assert.equal(pilot.hp,4);
  assert.equal(level(game.state.energy),4);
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
  const gem = game.state.drops.find(drop => drop.kind === 'gem');
  until(game,() => game.state.energy > 0,10,() => [gem]);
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

test('bosses arrive after waves and any scheduled portal without the developer shortcut', () => {
  for (const stage of bosses.keys()) {
    const game = battle({ ...defaults(), stage });
    game.state.players[0].hp = 12;
    until(game,() => game.state.boss !== null,58);
    assert.equal(game.state.portal,null);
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

function crystal(game,kind = 'gem',index = 0) {
  const pilot = game.state.players[index];
  game.state.drops.push({id:'test-'+game.state.time,x:pilot.x,y:pilot.y,age:0,target:pilot,kind});
  game.step(dt);
}
function target(x,y,hp = 210,type = 0) {
  return {x,y,hp,type,age:0,speed:0,radius:25};
}

test('laser opens once, aims diagonally, and shares one transaction', () => {
  const game = battle({ ...defaults(), heroes:[0,1],energy:39 });
  const state = game.state;
  crystal(game);
  assert.equal(state.laserCharges,1);
  assert.equal(game.fireLaser(0),false);
  state.laserIntro = 0;
  assert.equal(game.fireLaser(0),false);
  state.enemies.push(target(490,340));
  state.bullets.push({x:405,y:470},{x:50,y:470});
  assert.equal(game.fireLaser(0),true);
  assert.ok(state.laser.endX > state.laser.x);
  assert.equal(state.enemies[0].hp,120);
  assert.equal(state.bullets.length,1);
  assert.equal(state.laserCharges,0);
  assert.equal(game.fireLaser(1),false);
  assert.equal(state.laserDelay,25);
  assert.equal(state.laserCooldown,12);
});

test('automatic laser waits for a target and cannot fire during the manual-only window', () => {
  const game = battle({ ...defaults(), energy:40,laserCharges:3,autoLaser:true,laserDelay:13 });
  const state = game.state;
  game.step(dt);
  assert.equal(state.laserCharges,3);
  state.enemies.push(target(640,360,999));
  game.step(dt);
  assert.equal(state.laserCharges,3);
  assert.equal(game.fireLaser(0),true);
  assert.equal(state.laserDelay,25);
  state.laserDelay = dt/2;
  game.step(dt);
  assert.equal(state.laserCharges,1);
  assert.equal(game.fireLaser(0),false);
});

test('surplus crystals refill charges, then heal, award one shield, or add points', () => {
  const game = battle({ ...defaults(), heroes:[0,1],energy:40,laserCharges:2,support:4 });
  const state = game.state;
  const [one,two] = state.players;
  two.hp = 2;
  crystal(game);
  assert.equal(state.laserCharges,3);
  assert.equal(state.support,4);
  crystal(game);
  assert.equal(two.hp,3);
  assert.equal(one.hp,5);
  assert.equal(state.support,0);
  one.hp = two.hp = 12;
  for (let i=0;i<5;i++) crystal(game);
  assert.equal(state.supportShield,1);
  const score = state.score;
  for (let i=0;i<5;i++) crystal(game);
  assert.equal(state.score-score,1000);
  one.shield = 1;
  game.hit(one);
  assert.equal(state.supportShield,1);
  one.shield = 0;
  game.hit(one);
  assert.equal(state.supportShield,0);
  assert.equal(one.hp,12);
  one.guard = 0;
  game.hit(one);
  assert.equal(one.hp,11);
});

test('only the first boss has half HP in both modes, including on restart', () => {
  for(const heroes of [[0],[0,1]]) {
    for(const stage of [0,1]) {
      const data = {...defaults(),heroes,stage};
      const before = Math.round(bosses[stage].hp*(heroes.length===1 ? 1.24 : 2.10));
      for(let retry=0;retry<2;retry++) {
        const game = battle(data);
        game.skipToBoss();
        game.step(dt);
        assert.equal(game.state.boss.max,stage===0 ? Math.round(before/2) : before);
      }
    }
  }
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
  const data = { ...defaults(), stage:3, energy:15, score:2400, laserCharges:3, heroes:[1,1], muted:true, claimed:['0-0-gem'] };
  save(storage,data);
  assert.deepEqual(JSON.parse(JSON.stringify(readSave(storage))),{ ...data, version:3, weapon:4,modules:{},support:0,supportShield:0,laserDelay:0,legacyOverflow:0 });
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
      let x = boss.parts?.find(part => part.hp > 0)?.x ?? boss.x;
      if (stage >= 5) {
        const pilot = state.players[0];
        if (Math.abs(pilot.x-boss.x) < 70) game.fireLaser(0);
        const incoming = state.bullets.find(shot => {
          const travel = (pilot.y-shot.y)/shot.vy;
          return travel >= 0 && travel < .25 && Math.abs(shot.x+shot.vx*travel-pilot.x) < 55;
        });
        if (incoming) x = pilot.x < 640 ? pilot.x+145 : pilot.x-145;
      }
      if (current && config.id === 'warden') x = current.gaps[0];
      if (current && ['letter','sun'].includes(config.id)) x = current.lanes[0] < 640 ? 950 : 330;
      if (current && config.id === 'bomb' && current.age > .64 && current.age < 1.32) {
        const safe = [75,230,415,640,856,1050,1205].filter(lane =>
          current.zones.every(zone => Math.abs(lane-zone.x) > zone.r+12));
        x = safe.sort((a,b) => Math.abs(a-x)-Math.abs(b-x))[0] ?? x;
      }
      return [{x,y:stage >= 5 ? 610 : 470}];
    });
    assert.equal(game.state.status,stage === bosses.length-1 ? 'won' : 'cleared');
    assert.equal(game.state.score,1000);
    assert.equal(game.state.boss.phase,game.state.boss.cuts.length);
  });
}

test('collection stacks to rank three and offers only eligible modules or rewards', () => {
  const { options,choose,combos } = runtime().cosmicUpgrades;
  assert.equal(options(0,null).join(','),'missiles,satellites');
  let collection = {};
  for (const id of ['missiles','satellites','missiles','lightning','bounce']) collection = choose(collection,id);
  assert.equal(JSON.stringify(collection),JSON.stringify({missiles:2,satellites:1,lightning:1,bounce:1}));
  assert.equal(combos(collection).length,3);
  const full = {missiles:3,satellites:3,lightning:3,bounce:3};
  assert.equal(options(7,full).join(','),'shield,recharge');
  assert.equal(options(7,{...full,bounce:2}).join(','),'bounce');
  assert.equal(choose(full,'bounce').bounce,3);
});

test('old single-module saves migrate without altering pending score or choices', () => {
  const record = { ...defaults(),version:1,stage:3,score:2400,module:{id:'bounce',rank:2},offer:['missiles','lightning'] };
  const migrated = readSave({getItem:() => JSON.stringify(record)});
  assert.equal(migrated.version,3);
  assert.equal(migrated.modules.bounce,2);
  assert.equal(Object.keys(migrated.modules).length,1);
  assert.equal(migrated.score,2400);
  assert.equal(migrated.offer.join(','),'missiles,lightning');
});

test('all modules work at every rank with both one and two pilots', () => {
  for (const id of ['missiles','bounce','satellites','lightning']) {
    for (const rank of [1,2,3]) {
      for (const heroes of [[0],[0,1]]) {
        const game = battle({ ...defaults(), heroes, modules:{[id]:rank} });
        game.step(dt);
        if (id === 'lightning') {
          for (const pilot of game.state.players) {
            game.state.enemies.push({ hp:100,type:0,x:pilot.x,y:400,speed:0,radius:20 });
            pilot.moduleFire.lightning = 0;
            pilot.fire = 0;
          }
          game.step(dt);
          assert.ok(game.state.arcs.length >= heroes.length);
        } else assert.equal(game.state.shots.filter(shot => shot.kind === id).length,
          heroes.length*(id === 'satellites' ? 2 : 1));
      }
    }
  }
});

test('gold appears on stage two and grants ten seconds to both pilots without changing their weapons', () => {
  const game = battle({ ...defaults(), stage:1, heroes:[0,1], energy:15, modules:{bounce:2} });
  until(game,() => game.state.drops.some(drop => drop.kind === 'giant'),9);
  until(game,() => game.state.players.every(pilot => pilot.giant > 0),9);
  const pilot = game.state.players[0];
  const hp = pilot.hp;
  game.hit(pilot);
  assert.equal(pilot.hp,hp);
  game.grantGiant();
  assert.equal(pilot.giant,10);
  game.step(dt);
  assert.ok(game.state.shots.some(shot => !shot.kind && shot.damage > weapons[level(15)].damage*2));
  until(game,() => pilot.giant === 0,11);
  assert.equal(game.state.modules.bounce,2);
  assert.ok(game.state.energy >= 15);
  assert.equal(battle({ ...defaults(), stage:1, giantAt:game.state.giantAt }).state.players[0].giant,0);
});

test('a large hit cannot skip bomb phases; parts remain destroyed until all fall', () => {
  const game = battle({ ...defaults(), stage:3, energy:40 });
  game.skipToBoss();
  until(game,() => game.state.boss,1);
  const boss = game.state.boss;
  const impact = target => {
    game.state.shots.push({ x:target.x,y:target.y,vx:0,vy:0,damage:9999,size:4,color:'#fff' });
    game.step(dt);
  };
  impact(boss);
  assert.equal(boss.phase,1);
  assert.ok(boss.transition);
  assert.equal(boss.parts.length,3);
  assert.equal(game.state.bullets.length,0);
  until(game,() => boss.transition === 0,1);
  const parts = boss.parts.slice();
  impact(parts[0]);
  assert.equal(parts[0].hp,0);
  assert.equal(game.state.status,'fight');
  impact(parts[1]);
  assert.equal(boss.phase,1);
  impact(parts[2]);
  assert.equal(boss.phase,2);
  assert.equal(game.state.status,'fight');
  until(game,() => boss.transition === 0,1);
  impact(boss);
  assert.equal(game.state.status,'cleared');
  game.step(dt);
  assert.equal(game.state.score,1000);
});

test('the three combinations share bounded shots and apply nearby electric hits', () => {
  for (const heroes of [[0],[0,1]]) {
    const modules = {missiles:3,lightning:3,bounce:3,satellites:3};
    const game = battle({...defaults(),heroes,modules});
    const { state } = game;
    const pilot = state.players[0];
    const drone = (x,y) => ({x,y,origin:x,hp:100,radius:20,speed:0,type:0,age:0});
    const direct = drone(pilot.x,pilot.y-100);
    const neighbor = drone(pilot.x+90,pilot.y-110);
    const orbit = drone(pilot.x-55,pilot.y);
    orbit.grace = 2;
    state.enemies.push(direct,neighbor,orbit);
    game.step(dt);
    assert.ok(state.shots.some(shot => shot.kind === 'satellites' && shot.bounces === 3));
    assert.ok(orbit.hp < 100);
    assert.ok(state.arcs.some(arc => arc.x < pilot.x && arc.toX > pilot.x));
    const missile = state.shots.find(shot => shot.kind === 'missiles');
    Object.assign(missile,{x:direct.x,y:direct.y,vx:0,vy:0});
    const hp = neighbor.hp;
    game.step(dt);
    assert.ok(neighbor.hp < hp,'missile impact arcs to a different target');
    assert.ok(state.shots.length < 25);
  }
});

test('destroying a protector removes shield mitigation and a splitter makes only three fragments', () => {
  const game = battle({...defaults(),stage:3});
  game.debugEncounter('shield');
  const {state} = game;
  const protector = state.enemies.find(enemy => enemy.type === 5);
  const ally = state.enemies.find(enemy => game.protector(enemy) === protector);
  const damage = (enemy,amount) => {
    state.shots.push({x:enemy.x,y:enemy.y,size:6,vx:0,vy:0,damage:amount,color:'#fff'});
    game.step(dt);
  };
  damage(ally,3);
  assert.ok(ally.hp > (ally.type === 3 ? 35 : 0));
  damage(protector,500);
  assert.equal(game.protector(ally),undefined);
  until(game,() => state.enemies.some(enemy => enemy.type === 6),19);
  const splitter = state.enemies.find(enemy => enemy.type === 6);
  damage(splitter,500);
  assert.equal(state.enemies.filter(enemy => enemy.child).length,3);
});

test('portal warns then finishes with escape or destruction and pays only once', () => {
  for (const kills of [false,true]) {
    const game = battle({...defaults(),stage:1,heroes:[0,1],energy:40,laserCharges:50});
    game.debugEncounter('portal');
    const {state} = game;
    const portal = state.portal;
    for (let i = 0; i < 30; i++) game.step(dt);
    assert.equal(portal.packs,0);
    until(game,() => !state.portal,26,() => {
      if (kills) for (const enemy of state.enemies.filter(enemy => enemy.portal)) {
        state.shots.push({x:enemy.x,y:enemy.y,size:6,vx:0,vy:0,damage:999,color:'#fff'});
      }
      else for (const enemy of state.enemies.filter(enemy => enemy.portal)) enemy.y = 790;
      assert.equal(state.boss,null);
      return [{x:45,y:660},{x:1240,y:660}];
    });
    assert.equal(portal.packs,6);
    assert.ok(game.claimed.has('portal'));
    assert.equal(state.enemies.some(enemy => enemy.portal),false);
    assert.ok(state.score >= 100);
    const replay = battle({...defaults(),stage:1,score:state.score,claimed:[...game.claimed]});
    replay.debugEncounter('portal');
    until(replay,() => replay.state.portal === null,26,() => [{x:45,y:660}]);
    assert.equal(replay.state.score,state.score);
  }
});

test('excess legacy charges are converted once using the normal support rule', () => {
  let json = JSON.stringify({...defaults(),version:2,laserCharges:13,energy:40});
  const storage = {getItem:() => json,setItem:(key,value) => {json=value;}};
  const old = readSave(storage);
  assert.equal(old.laserCharges,3);
  assert.equal(old.legacyOverflow,10);
  const game = battle({...old,health:[12]});
  game.step(dt);
  assert.equal(game.state.supportShield,1);
  assert.equal(game.state.score,500);
  save(storage,{...old,score:game.state.score,supportShield:1,legacyOverflow:0});
  const reopened = battle(readSave(storage));
  reopened.step(dt);
  assert.equal(reopened.state.score,500);
});

test('uncollected bonuses fall straight past pilots even after four seconds',()=>{
  const game=battle(defaults()), pilot=game.state.players[0]
  const drop={kind:'heart',age:4,x:pilot.x+110,y:pilot.y-20}
  game.state.drops.push(drop)
  const {x,y}=drop
  game.step(dt)
  assert.equal(drop.x,x)
  assert.ok(drop.y>y)
})
