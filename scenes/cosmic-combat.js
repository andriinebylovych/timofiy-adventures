'use strict';

(() => {
  const { clamp } = Cartoon;
  const { modules,giant,rewards,comboSpecs,combos,validCollection,migrate,satellites } = Cartoon.cosmicUpgrades;
  const width = 1280;
  const height = 720;
  const heroes = [
    { name: 'Золотий скелет Бог', icon: '🛡', color: '#ffcf65' },
    { name: 'Трансформер', icon: '🚀', color: '#6beaff' }
  ];
  const weapons = [
    { energy: 0, angles: [0], interval: .32, damage: 2, size: 7 },
    { energy: 3, angles: [0, 0], interval: .31, damage: 2, size: 7 },
    { energy: 8, angles: [-.16, 0, .16], interval: .3, damage: 2, size: 8 },
    { energy: 15, angles: [-.16, 0, .16], interval: .28, damage: 3, size: 10 },
    { energy: 25, angles: [-.27, -.13, 0, .13, .27], interval: .26, damage: 3, size: 10 },
    { energy: 40, angles: [-.27, -.13, 0, .13, .27], interval: .21, damage: 4, size: 12 }
  ];
  const bosses = [
    { id: 'letter', name: 'Ф', hp: 125, color: '#a779ec' },
    { id: 'double', name: 'Ф із двома головами', hp: 312, color: '#bc72e8' },
    { id: 'bones', name: 'Звичайний скелет Бог', hp: 195, color: '#ffdcac' },
    { id: 'bomb', name: 'Людина-бомба', hp: 305, color: '#ff9a78' },
    { id: 'warden', name: 'Варден', hp: 290, color: '#59e6ce' },
    { id: 'ghost', name: 'Невидимий скелет', hp: 295, color: '#b7c7ff' },
    { id: 'sun', name: 'Сонце з десятьма очима', hp: 350, color: '#ffbb5b' },
    { id: 'crab', name: 'Зоряний краб', hp: 420, color: '#71f4bb' },
    { id: 'doubleRival', name: 'Ф із двома головами: реванш', hp: 450, color: '#ff8ed1' }
  ];
  const enemies = [
    { hp: 4, radius: 42, speed: 54 },
    { hp: 6, radius: 48, speed: 64 },
    { hp: 12, radius: 56, speed: 39 },
    { hp: 38, radius: 58, speed: 44 },
    { hp: 86, radius: 66, speed: 35 },
    { hp: 44, radius: 49, speed: 53 },
    { hp: 36, radius: 45, speed: 56 }
  ];
  const encounters = {
    shield: { factor:.38,radius:245,firstStage:2 },
    split: { count:3,spread:115,firstStage:3,grace:.85 },
    flank: { speed:145,shieldWaveArmor:155 },
    portal: { firstStage:1,every:3,warning:1,period:2.2,packs:6,packSize:3,cap:9,limit:24 },
    boss: { solo:1.24,coop:2.10,wardenCoop:1.72,late:[1,1,1,1,1.56,1.18,1.36,1.24,1.28] },
    formations: [{shift:0,drift:0},{shift:-112,drift:160},{shift:112,drift:-160},{shift:0,drift:95}]
  };
  const phaseCuts = { bomb:[.66,.2], bones:[.71,.37], sun:[.7,.36] };
  const cutsFor = id => phaseCuts[id] ?? [.48];
  const transitionDuration = .72;
  const laserConfig = { manual:12, auto:25, capacity:3, support:5, halfWidth:83,
    droneDamage:90,bossDamage:70,duration:.45,maxLegacyOverflow:100 };
  const laserCooldown = laserConfig.manual;
  const maxHealth = 12;
  const level = energy => weapons.findLastIndex(weapon => energy >= weapon.energy);
  const close = (a,b,r) => (a.x-b.x)**2 + (a.y-b.y)**2 < r*r;
  const defaults = () => ({ heroes: [0], stage: 0, energy: 0, score: 0, muted: false, claimed: [] });

  function readSave(storage) {
    try {
      const data = JSON.parse(storage.getItem('cosmic-defender-v1'));
      if (![1,2,3].includes(data?.version) || !Array.isArray(data.heroes) || ![1,2].includes(data.heroes.length)
          || !data.heroes.every(hero => Number.isInteger(hero) && heroes[hero])
          || !Number.isInteger(data.stage) || !bosses[data.stage] || !Number.isSafeInteger(data.energy)
          || data.energy < 0 || data.energy > 40 || !Number.isSafeInteger(data.score) || data.score < 0
          || (data.laserCharges != null && (!Number.isSafeInteger(data.laserCharges) || data.laserCharges < 0))
          || (data.version >= 2 && !validCollection(data.modules))
          || (data.activeTime != null && (!Number.isFinite(data.activeTime) || data.activeTime < 0))
          || (data.giantAt != null && (!Number.isFinite(data.giantAt) || data.giantAt < 0))
          || (data.offer != null && (!Array.isArray(data.offer) || ![1,2].includes(data.offer.length) ||
            data.offer[0] === data.offer[1] || !data.offer.every(id => (Object.hasOwn(modules,id) || Object.hasOwn(rewards,id)))))
          || (data.health != null && (!Array.isArray(data.health) || data.health.length !== data.heroes.length ||
            !data.health.some(Boolean) || !data.health.every(hp => Number.isInteger(hp) && hp >= 0 && hp <= maxHealth)))
          || typeof data.muted !== 'boolean' || !Array.isArray(data.claimed)
          || data.claimed.length > 90 || !data.claimed.every(id => /^(?:\d-[0-8]-gem|portal)$/.test(id))) return null;
      const { module,...rest } = data;
      const bounded = (value,limit,fallback = 0) => Number.isFinite(value) ? clamp(Math.floor(value),0,limit) : fallback;
      const previous = data.laserCharges ?? (data.energy === weapons.at(-1).energy ? 1 : null);
      return { ...rest,version:3,modules:data.version === 1 ? migrate(module) : data.modules ?? {},
        laserCharges:previous === null ? null : bounded(previous,laserConfig.capacity),
        support:bounded(data.support,4), supportShield:bounded(data.supportShield,1),
        laserDelay:Number.isFinite(data.laserDelay) ? clamp(data.laserDelay,0,laserConfig.auto) : 0,
        legacyOverflow:bounded(data.version < 3 ? (previous ?? 0)-laserConfig.capacity : data.legacyOverflow,laserConfig.maxLegacyOverflow) };
    } catch {
      return null;
    }
  }

  function save(storage, checkpoint) {
    try {
      storage.setItem('cosmic-defender-v1', JSON.stringify({ ...checkpoint, version: 3, weapon: level(checkpoint.energy)+1 }));
    } catch {
      // Play is independent of persistent storage.
    }
  }

  function battle(checkpoint, emit = () => {}) {
    const stage = checkpoint.stage;
    const config = bosses[stage];
    const players = checkpoint.heroes.map((hero,index,array) => ({
      hero, x: array.length === 1 ? 640 : 320 + index*640, y: 601, hp:checkpoint.health?.[index] ?? 5,
      fire: 0, moduleFire: {}, orbitFire:0, haste:0, giant: 0, guard: 0, shield: 0, power: 0, cooldown: 0, turbo: 0, glow: 0
    }));
    const state = {
      stage, players, energy: checkpoint.energy, score: checkpoint.score, time: 0,
      enemies: [], shots: [], bullets: [], drops: [], sparks: [], boss: null,
      laser:null, laserDelay:checkpoint.laserDelay ?? 0, laserCooldown:Math.max(0,(checkpoint.laserDelay ?? 0)-13),
      autoLaser:checkpoint.autoLaser !== false, support:checkpoint.support ?? 0, supportShield:checkpoint.supportShield ?? 0,
      legacyOverflow:checkpoint.legacyOverflow ?? 0, laserIntro:0,
      modules:checkpoint.modules ?? migrate(checkpoint.module), arcs:[], portal:null,
      activeTime:checkpoint.activeTime ?? 0, giantAt:checkpoint.giantAt ?? null,
      laserCharges:checkpoint.laserCharges == null ? (checkpoint.energy === weapons.at(-1).energy ? 1 : null) :
        Math.min(laserConfig.capacity,checkpoint.laserCharges),
      status: 'fight', wave: 0, notice: '', noticeUntil: 0
    };
    const claimed = new Set(checkpoint.claimed);
    const rewardedWaves = new Set();
    const activeCombos = new Set(combos(state.modules));
    const portalSpec = encounters.portal;
    let portalStarted = false;
    let nextWave = 2;
    const waveCount = stage === 0 ? 3 : 4;
    const dronesPerWave = 7 + Math.floor(stage/3);
    const middleSlot = Math.floor(dronesPerWave/2);
    const waveInterval = stage === 0 ? 8.2 : 6.5;
    const announce = (text,duration = 2) => {
      state.notice = text;
      state.noticeUntil = state.time + duration;
    };
    const unlocked = (checkpoint.newCombo ?? []).map(key => comboSpecs[key]).filter(Boolean);
    announce(unlocked.length ? unlocked.map(spec => spec.icon+' '+spec.name).join(' · ')+'!' :
      stage === 0 ? 'Збий шахеди!' : '✦  Етап ' + (stage+1),3);
    for (const pilot of players) {
      if (checkpoint.boost === 'shield') pilot.shield = rewards.shield.duration;
      if (checkpoint.boost === 'recharge') pilot.haste = rewards.recharge.duration;
    }
    const burst = (x,y,color) => {
      if (state.sparks.length < 65) state.sparks.push({ x,y,color, age: 0 });
    };

    const shielded = player => player.giant > 0 || player.shield > 0 || (player.hero === 0 && player.power > 0);

    function protector(enemy) {
      if (enemy.type === 5 || enemy.group == null) return null;
      return state.enemies.find(item => item.hp > 0 && item.type === 5 && item.group === enemy.group &&
        close(item,enemy,encounters.shield.radius));
    }

    function droneDamage(enemy,damage,carrier,color) {
      if (enemy.hp <= 0) return;
      enemy.hp -= damage*(protector(enemy) ? encounters.shield.factor : 1);
      if (enemy.hp <= 0) defeatDrone(enemy,carrier,color);
      else { burst(enemy.x,enemy.y,color); emit('hit'); }
    }

    function defeatDrone(enemy, carrier, color) {
      enemy.hp = 0;
      emit('enemy_down');
      burst(enemy.x,enemy.y,color);
      if (enemy.type === 5) {
        for (const ally of state.enemies) {
          if (ally !== enemy && ally.group === enemy.group && ally.hp > 0) burst(ally.x,ally.y,'#b9fdff');
        }
      }
      if (enemy.type === 6) {
        for (let i = 0; i < encounters.split.count; i++) state.enemies.push({
          type:0,hp:5,radius:24,speed:103,x:enemy.x,y:enemy.y-18,age:0,
          vx:(i-1)*encounters.split.spread,grace:encounters.split.grace,child:true,portal:enemy.portal
        });
      }
      if (enemy.portal && state.portal) {
        if (!enemy.child) state.portal.kills++;
        return;
      }
      if (enemy.child) return;
      if (!carrier || state.drops.length >= 80) return;

      const y = Math.max(24,enemy.y);
      const slot = stage === 0 && enemy.wave < 3 ? 0 : enemy.slot;
      const id = enemy.wave+'-'+slot+'-gem';
      if (!claimed.has(id) && !state.drops.some(drop => drop.id === id)) {
        state.drops.push({ id, x:enemy.x, y, age:0, target:carrier, kind:'gem' });
      }
      const firstKill = !rewardedWaves.has(enemy.wave);
      rewardedWaves.add(enemy.wave);
      const waveBonus = enemy.wave % 2 ? 'bomb' : 'heart';
      const extras = ['heart','shield','turbo'];
      const kind = firstKill ? waveBonus :
        (enemy.slot+enemy.wave)%2 === 0 ? extras[(enemy.slot+enemy.wave+stage)%extras.length] : null;
      if (kind && state.drops.length < 80) {
        state.drops.push({ x:enemy.x+44, y, age:0, target:carrier, kind });
      }
    }

    function superpower(index) {
      const player = players[index];
      if (state.status !== 'fight' || !player?.hp || player.cooldown > 0) return;
      player.power = 4;
      player.cooldown = player.haste > 0 ? 8 : 15;
      player.haste = 0;
      player.fire = 0;
      emit('energy');
    }

    let nextPilot = 0;
    function laserAim(index) {
      const targets = [...bossTargets().filter(target => !target.decoy), ...state.enemies.filter(target => target.hp > 0)];
      const candidates = [];
      for (const target of targets) {
        const priority = state.enemies.includes(target) ? target.type === 5 ? 1 : 2 : 0;
        players.forEach((player,i) => {
          if (!player.hp || (index !== undefined && i !== index) || target.y < 0 || target.x < 0 || target.x > width) return;
          const rise = player.y-target.y;
          const dx = Math.abs(target.x-player.x);
          if (rise >= 15 && dx <= rise*Math.sqrt(3)) {
            candidates.push({target,player,i,priority,distance:Math.hypot(dx,rise)});
          }
        });
      }
      return candidates.sort((a,b) => a.priority-b.priority ||
        (a.priority === 2 ? b.target.hp-a.target.hp : 0) || a.distance-b.distance ||
        Number(b.i === nextPilot)-Number(a.i === nextPilot))[0];
    }

    function fireLaser(index,automatic = false) {
      if (state.status !== 'fight' || !state.laserCharges || state.laserIntro > 0 ||
          (automatic ? !state.autoLaser || state.laserDelay > 0 : state.laserCooldown > 0)) return false;
      const aim = laserAim(index);
      if (!aim) return false;
      const { x,y } = aim.player;
      const dx = aim.target.x-x;
      const dy = aim.target.y-y;
      const length = Math.hypot(dx,dy);
      const ux = dx/length;
      const uy = dy/length;
      const inBeam = target => target.y >= 0 && (target.x-x)*ux+(target.y-y)*uy >= 0 &&
        Math.abs((target.x-x)*uy-(target.y-y)*ux) <= laserConfig.halfWidth;
      state.laser = { x,y,endX:x-ux*y/uy,endY:0,remaining:laserConfig.duration };
      state.laserDelay = laserConfig.auto;
      state.laserCooldown = laserConfig.manual;
      state.laserCharges--;
      nextPilot = 1-aim.i;
      for (const enemy of state.enemies.slice()) {
        if (inBeam(enemy)) droneDamage(enemy,laserConfig.droneDamage,aim.player,'#a9faff');
      }
      state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
      state.bullets = state.bullets.filter(bullet => !inBeam(bullet));
      for (const target of bossTargets().filter(inBeam)) damageBoss(target,laserConfig.bossDamage,'#a9faff');
      emit('laser_fire');
      return true;
    }

    function supportPoint(collector) {
      if (++state.support < laserConfig.support) return;
      state.support = 0;
      const injured = players.filter(pilot => pilot.hp > 0 && pilot.hp < maxHealth)
        .sort((a,b) => a.hp-b.hp || Number(b === collector)-Number(a === collector))[0];
      if (injured) {
        injured.hp++;
        announce('Здоров’я відновлено!');
        emit('heal');
      } else if (!state.supportShield) {
        state.supportShield = 1;
        announce('Щит готовий!');
        emit('shield_gain');
      } else {
        state.score += 500;
        announce('✦ +500');
      }
    }

    function hit(player) {
      if (!player.hp || player.guard > 0) return;
      if (shielded(player)) {
        emit('shield_block');
        return;
      }
      player.guard = 2;
      if (state.supportShield) {
        state.supportShield = 0;
        burst(player.x,player.y,'#a9faff');
        emit('shield_block');
        return;
      }
      player.hp--;
      burst(player.x,player.y,'#ff997e');
      emit('player_hurt');
      if (!players.some(item => item.hp)) { state.status = 'lost'; emit('lost'); }
    }

    function reward(drop,player) {
      burst(drop.x,drop.y,'#8effea');
      if (drop.kind === 'gem') {
        claimed.add(drop.id);
        emit('crystal');
        const before = level(state.energy);
        state.score += 100;
        if (state.energy === weapons.at(-1).energy) {
          if (state.laserCharges < laserConfig.capacity) {
            state.laserCharges++;
            announce('Заряд лазера +1');
            emit('laser_charge');
          } else supportPoint(player);
        } else {
          state.energy++;
          if (state.energy === weapons.at(-1).energy && state.laserCharges === null) {
            state.laserCharges = 1;
            state.laserIntro = 1.3;
          }
        }
        if (level(state.energy) !== before) {
          for (const item of players) item.glow = 1.5;
          announce(level(state.energy) === weapons.length-1 ? '✦ Суперлазер відкрито!' : '✧  Сильніша зброя!');
          emit(state.laserIntro > 0 ? 'laser_unlock' : 'weapon_up');
          return;
        }
      } else if (drop.kind === 'heart') {
        if (player.hp < maxHealth) emit('heal');
        player.hp = Math.min(maxHealth,player.hp+1);
      } else if (drop.kind === 'shield') {
        player.shield = 6;
        emit('shield_gain');
      }
      else if (drop.kind === 'turbo') player.turbo = 8;
      else if (drop.kind === 'giant') grantGiant();
      else if (drop.kind === 'bomb') {
        for (const enemy of state.enemies.slice()) {
          if (enemy.hp > 0) droneDamage(enemy,110,player,'#ffbb78');
        }
        state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
        state.bullets = [];
        for (const target of bossTargets()) damageBoss(target,24,'#ffbb78');
        announce('💥 Бомба!');
        emit('energy');
        return;
      }
      emit('flash');
    }

    function grantGiant() {
      for (const player of players) {
        if (!player.hp) continue;
        player.giant = giant.duration;
        player.fire = 0;
      }
      announce('✦ Гігантська сила!');
      emit('energy');
    }

    function volley(player,dt) {
      player.fire -= dt;
      if (player.fire > 0 || state.shots.length > 190) return;
      const weapon = weapons[level(state.energy)];
      const large = player.giant > 0;
      const transformed = !large && player.hero === 1 && player.power > 0;
      const angles = large ? weapon.angles.map(angle => angle*1.34) : transformed ? [-.33,-.17,0,.17,.33] : weapon.angles;
      player.fire += weapon.interval * (large ? giant.interval : 1) * (!large && player.turbo > 0 ? .62 : 1) * (transformed ? .74 : 1);
      const ricochet = state.modules.bounce ?? 0;
      const side = player.x < width/2 ? -1 : 1;
      const edge = side < 0 ? 0 : angles.length-1;
      const ready = ricochet && (player.moduleFire.bounce ?? 0) <= 0;
      emit('shot');
      angles.forEach((angle,index) => {
        if (ready && index === edge) {
          player.moduleFire.bounce = modules.bounce.interval[ricochet-1];
          state.shots.push({x:player.x,y:player.y-35,vx:side*620,vy:-300,life:2.4,
            damage:weapon.damage+ricochet,color:'#a3fff0',size:weapon.size,kind:'bounce',bounces:ricochet,player});
          return;
        }
        state.shots.push({
          x: player.x + (index-(angles.length-1)/2)*14, y: player.y-35,
          vx: Math.sin(angle)*650, vy: -Math.cos(angle)*650,
          color: heroes[player.hero].color, size: weapon.size + (large ? 5 : transformed ? 4 : 0),
          giant:large, damage: large ? weapon.damage*giant.damage : weapon.damage + (transformed ? 2 : 0)
        });
      });
    }

    function arc(from,to) {
      if (state.arcs.length < 40) state.arcs.push({ x:from.x,y:from.y,toX:to.x,toY:to.y,age:0 });
    }

    function strike(target,damage,player,color) {
      if (state.enemies.includes(target)) droneDamage(target,damage,player,color);
      else damageBoss(target,damage,color);
    }

    function chain(from,player,damage,jumps,range,excluded = null) {
      const seen = new Set(excluded ? [excluded] : []);
      for (let i = 0; i < jumps; i++) {
        const reach = i === 0 ? range : Math.min(range,205);
        const candidates = [...state.enemies,...bossTargets()];
        const target = candidates.filter(item => item.hp > 0 && !seen.has(item) && close(item,from,reach))
          .sort((a,b) => Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y))[0];
        if (!target) break;
        seen.add(target);
        arc(from,target);
        strike(target,damage,player,'#d7adff');
        from = target;
      }
    }

    function orbitStrike(player,dt) {
      if (!activeCombos.has('orbitArc')) return;
      player.orbitFire -= dt;
      if (player.orbitFire > 0) return;
      const spec = comboSpecs.orbitArc;
      player.orbitFire = spec.interval;
      const [a,b] = satellites(player,state.time);
      arc(a,b);
      const dx = b.x-a.x;
      const dy = b.y-a.y;
      for (const target of [...state.enemies,...bossTargets()]) {
        const t = clamp(((target.x-a.x)*dx+(target.y-a.y)*dy)/(dx*dx+dy*dy));
        if (target.hp > 0 && close(target,{x:a.x+dx*t,y:a.y+dy*t},spec.radius+(target.radius ?? 62))) {
          strike(target,5+state.modules.lightning,player,'#d7adff');
        }
      }
    }

    function moduleVolley(player,dt) {
      orbitStrike(player,dt);
      for (const [id,rank] of Object.entries(state.modules)) {
        if (!rank) continue;
        const spec = modules[id];
        player.moduleFire[id] = (player.moduleFire[id] ?? 0)-dt;
        if (id === 'bounce') continue;
        if (player.moduleFire[id] > 0 || state.shots.length > 180) continue;
        player.moduleFire[id] = spec.interval[rank-1];
        const damage = 2+rank+level(state.energy)*.47;
        if (id === 'lightning') {
          chain(player,player,damage,spec.jumps[rank-1],315);
          continue;
        }
        const color = id === 'missiles' ? '#ffb381' : '#baff91';
        const origins = id === 'satellites' ? satellites(player,state.time) : [{ x:player.x,y:player.y-35 }];
        origins.forEach((origin,index) => {
          const bounces = id === 'satellites' && activeCombos.has('orbitBounce') ? state.modules.bounce : 0;
          const vx = id === 'satellites' ? (index ? 1 : -1)*(bounces ? 360 : 30) : 0;
          state.shots.push({ ...origin,vx,vy:bounces ? -300 : -470,life:2.4,damage,color,size:9,kind:id,player,bounces });
        });
      }
    }

    function makeDrone(type,x,y,wave,slot,extra = {}) {
      const config = enemies[type];
      return {
        ...config,hp:config.hp+(type >= 3 && type <= 4 ? Math.max(0,stage-3)*5 : 0),
        type,x,y,origin:x,wave,slot,age:0,cooldown:3+slot*.5,warning:0,...extra
      };
    }

    function spawnWave(forceShield = false) {
      const wave = state.wave++;
      const shield = forceShield || stage >= encounters.shield.firstStage && wave%3 === 1;
      const split = stage >= encounters.split.firstStage && wave%3 === 2;
      const formation = stage ? encounters.formations[wave%encounters.formations.length] : encounters.formations[0];
      for (let i = 0; i < dronesPerWave; i++) {
        const armored = stage >= 3 && (wave+i)%4 < (stage >= 6 ? 2 : 1);
        const heavy = stage >= 5 && (wave+i)%6 < (stage >= 7 ? 2 : 1);
        const flank = stage >= 3 && (i === 0 || i === dronesPerWave-1);
        const type = shield && i === 1 ? 5 : split && i === middleSlot ? 6 : flank ? 3 :
          heavy ? 4 : armored ? 3 : stage === 0 ? 0 : (wave+i+stage)%3;
        const side = wave%2 ? -1 : 1;
        const lane = (i-(dronesPerWave-1)/2)*126;
        const x = flank ? (side*lane < 0 ? 55 : width-55) : clamp(640+side*lane+formation.shift,56,width-56);
        const formationY = -46-(wave%3)*Math.abs(i-middleSlot)*30;
        state.enemies.push(makeDrone(type,x,type === 5 ? formationY+28 : formationY,wave,i,{
          group:shield && i < 4 ? 'wave-'+wave : null, drift:flank ? 0 : formation.drift,
          speed:flank ? encounters.flank.speed : enemies[type].speed,
          ...(flank && shield ? {hp:enemies[type].hp+encounters.flank.shieldWaveArmor} : {})
        }));
      }
      nextWave += waveInterval;
    }

    function openPortal() {
      if (state.portal || state.boss) return;
      portalStarted = true;
      const side = Math.floor(stage/portalSpec.every)%2 ? 1 : -1;
      state.portal = { x:640+side*320,y:130,side,age:0,packs:0,kills:0,spawnAt:portalSpec.warning };
      announce('Відкривається портал!',2);
      emit('portal_open');
    }

    function updatePortal(dt) {
      const portal = state.portal;
      if (!portal) return;
      portal.age += dt;
      const active = state.enemies.filter(enemy => enemy.portal && enemy.hp > 0).length;
      if (portal.packs < portalSpec.packs && portal.age >= portal.spawnAt && active <= portalSpec.cap-portalSpec.packSize) {
        const pack = portal.packs++;
        for (let slot = 0; slot < portalSpec.packSize; slot++) {
          const guarded = stage >= 4 && pack === 2;
          const type = guarded && slot === 0 ? 5 : (pack+slot)%3;
          const vx = -portal.side*(slot-1+pack%2*.5)*62;
          state.enemies.push(makeDrone(type,portal.x+slot*17-17,portal.y+14,0,slot,{
            speed:100,portal:true,vx,group:guarded ? 'portal-pack' : null,grace:.6
          }));
        }
        portal.spawnAt = portal.age+portalSpec.period;
      }
      const expired = portal.age >= portalSpec.limit;
      if (!expired && (portal.packs !== portalSpec.packs || state.enemies.some(enemy => enemy.portal && enemy.hp > 0))) return;
      state.enemies = state.enemies.filter(enemy => !enemy.portal);
      state.portal = null;
      nextWave = state.time+.7;
      if (claimed.has('portal') || state.status !== 'fight') return;
      claimed.add('portal');
      const carrier = players.find(player => player.hp);
      if (!carrier) return;
      state.score += 100+portal.kills*25;
      const count = Math.ceil(portal.kills/5);
      for (let i = 0; i < count; i++) reward({kind:'gem',id:'portal',x:carrier.x,y:carrier.y},carrier);
      if (portal.kills >= 12) {
        state.drops.push({kind:'turbo',target:carrier,x:portal.x,y:portal.y,age:0});
      }
      announce('✦ Портал закрито!  '+portal.kills+'/'+(portalSpec.packs*portalSpec.packSize),2.5);
      emit('energy');
    }

    function bullet(x,y,vx,vy,kind = 'orb') {
      if (state.bullets.length < 130) state.bullets.push({ x,y,vx,vy,kind });
    }

    function bossTargets() {
      const boss = state.boss;
      if (!boss || protectedBoss() || boss.hp <= 0) return [];
      return boss.parts ? boss.parts.filter(part => part.hp > 0) :
        [...boss.decoys.filter(decoy => decoy.hp > 0),boss];
    }

    function nextPhase(boss) {
      boss.phase++;
      boss.transition = transitionDuration;
      boss.attack = null;
      boss.timer = .85;
      state.bullets = [];
      state.shots = [];
      if (config.id === 'bomb') {
        if (boss.phase === 1) {
          const pool = (boss.hp-boss.max*boss.cuts[1])/3;
          boss.parts = [-1,0,1].map((offset,index) => ({
            x:640+offset*265,y:155,offset,index,hp:pool,max:pool,radius:69
          }));
        } else boss.parts = null;
      }
      if (config.id === 'ghost' && boss.phase === 1) {
        boss.decoys = [-1,1].map(side => ({ x:boss.x+side*160,y:boss.y,side,hp:1,radius:47,decoy:true }));
      }
      const text = {
        letter:'Захист розбито!', double:'Одна голова відлетіла!', doubleRival:'Одна голова відлетіла!',
        bones:boss.phase === 1 ? 'Броня тріскає!' : 'Ядро відкрите!',
        bomb:boss.phase === 1 ? 'Три бомбочки!' : 'Остання форма!',
        warden:'Ядро відкрите!', ghost:'Стережись приманок!', sun:'Очі гаснуть!', crab:'Панцир розбито!'
      };
      announce(text[config.id],1.4);
      burst(boss.x,boss.y,config.color);
      emit('boss_exposed');
    }

    function damageBoss(target,damage,color,source) {
      const boss = state.boss;
      if (!bossTargets().includes(target)) return;
      burst(target.x,target.y,color);
      if (target.decoy) {
        target.hp = 0;
        return;
      }
      // Boss plating disperses heavy conventional hits without nullifying small shots.
      if (source === 'primary' || source === 'giant') {
        const boost = source === 'giant' ? giant.damage : 1;
        const base = damage/boost;
        damage = (Math.min(base,2)*.73+.2+Math.max(0,base-2)*.14)*boost;
      }
      if (target !== boss) {
        target.hp = Math.max(0,target.hp-damage);
        boss.hp = boss.max*boss.cuts[1] + boss.parts.reduce((hp,part) => hp+part.hp,0);
        if (boss.parts.every(part => part.hp <= 0)) nextPhase(boss);
        return;
      }
      const limit = boss.max*(boss.cuts[boss.phase] ?? 0);
      boss.hp = Math.max(limit,boss.hp-damage);
      if (limit && boss.hp === limit) nextPhase(boss);
    }

    function planAttack(boss) {
      const alive = players.filter(player => player.hp);
      const target = alive[boss.turn % alive.length];
      const id = config.id;
      const direction = target.x < 640 ? 1 : -1;
      const lanes = id === 'sun' ? Array.from({length:boss.phase+2},(_,i) => target.x+direction*i*170) : [target.x];
      const bombOrigins = boss.parts ? boss.parts.filter(part => part.hp > 0).map(part => part.x) : [target.x-145,target.x+145];
      const zones = id === 'bomb' ? bombOrigins.map(x => ({
        x: clamp(x,105,1175), y: clamp(target.y,350,615), r: 100
      })) : [];
      const gaps = players.length === 2 ? [320,960] : [boss.turn%2 ? 960 : 320];
      boss.attack = { age: 0, origin: boss.x, lanes, zones, gaps, fired: 0 };
      boss.turn++;
      emit('boss_warning');
    }

    function bossStep(dt) {
      const boss = state.boss;
      boss.age += dt;
      const attack = boss.attack;
      const id = config.id;
      const floating = 640 + Math.sin(boss.age*(boss.phase ? 1.27 : .79))*(boss.phase ? 425 : 350);
      if (!boss.transition) boss.x = attack ? attack.origin : floating;
      boss.y = 155;
      for (const part of boss.parts ?? []) {
        part.x = 640+part.offset*265+Math.sin(boss.age*1.35+part.index)*100;
        part.y = 155+Math.sin(boss.age*1.8+part.index)*36;
      }
      for (const decoy of boss.decoys) {
        decoy.x = clamp(boss.x+decoy.side*178,60,1220);
        decoy.y = 200+Math.sin(boss.age*2+decoy.side)*30;
      }
      if (boss.transition > 0) {
        boss.transition = Math.max(0,boss.transition-dt);
        return;
      }
      if (!attack) {
        boss.timer -= dt;
        if (boss.timer <= 0) planAttack(boss);
        return;
      }
      attack.age += dt;
      const t = attack.age-1;
      if (t < 0) return;
      if (id === 'letter' && boss.phase > 0 && t < .64) {
        boss.x = attack.lanes[0];
        boss.y = 155 + Math.sin(t/.64*Math.PI)*485;
        players.filter(player => close(player,boss,83)).forEach(hit);
      }
      if (id === 'bomb' && t < .32) {
        for (const zone of attack.zones) players.filter(player => close(player,zone,zone.r)).forEach(hit);
      }
      if (id === 'sun') {
        const lane = attack.lanes[Math.floor(t/(1/(boss.phase+2)))];
        if (lane !== undefined) players.filter(player => Math.abs(player.x-lane) < 51).forEach(hit);
      }
      if (attack.fired === 0) {
        attack.fired++;
        if (id === 'warden') {
          for (let x = 24; x < width; x += 43) {
            if (attack.gaps.every(gap => Math.abs(x-gap) > 125)) bullet(x,200,0,258,'wave');
          }
        }
        if (['letter','double','doubleRival','crab','bones','ghost'].includes(id) && !(id === 'letter' && boss.phase)) {
          const side = boss.turn%2 ? -1 : 1;
          const twin = id === 'double' || id === 'doubleRival';
          const origins = twin ? [boss.phase ? 0 : side*52] :
            id === 'crab' && !boss.phase ? [-66,66] : [0];
          const offsets = boss.phase ? [-160,-80,0,80,160] : [-85,0,85];
          for (const dx of origins) {
            const vx = clamp((attack.lanes[0]-boss.x-dx)*.48,-250,250);
            for (const offset of offsets) bullet(boss.x+dx,190,vx+offset,id === 'bones' && boss.phase === 2 ? 174 : id === 'crab' ? 310 : 265,
              id === 'bones' ? boss.phase === 2 ? 'ring' : 'bone' : 'orb');
          }
        }
      }
      if (id === 'warden' && boss.phase && attack.fired === 1 && t >= .4) {
        attack.fired++;
        for (let x = 44; x < width; x += 43) {
          if (attack.gaps.every(gap => Math.abs(x-gap) > 128)) bullet(x,200,0,225,'wave');
        }
      }
      if (id === 'doubleRival' && boss.phase && attack.fired === 1 && t >= .45) {
        attack.fired++;
        for (const offset of [-125,0,125]) bullet(boss.x,190,offset,340);
      }
      if (t >= 1) {
        boss.attack = null;
        boss.timer = boss.phase ? 1.8 : 2.45;
      }
    }

    function step(dt, inputs = []) {
      if (state.status !== 'fight') return;
      dt = clamp(dt,0,.05);
      state.time += dt;
      state.activeTime += dt;
      if (stage >= 1 && state.time >= 8 && (state.giantAt === null || state.activeTime-state.giantAt >= giant.repeat)) {
        state.giantAt = state.activeTime;
        const target = players.find(player => player.hp);
        state.drops.push({ x:target.x,y:180,age:0,target,kind:'giant' });
        announce('✦ Золотий кристал!');
      }
      const wasWaiting = state.laserDelay > 0;
      state.laserIntro = Math.max(0,state.laserIntro-dt);
      state.laserDelay = Math.max(0,state.laserDelay-dt);
      state.laserCooldown = Math.max(0,state.laserDelay-(laserConfig.auto-laserConfig.manual));
      if (wasWaiting && !state.laserDelay && state.laserCharges) emit('laser_ready');
      if (state.legacyOverflow > 0) {
        for (let i = 0; i < state.legacyOverflow; i++) supportPoint(players[0]);
        state.legacyOverflow = 0;
      }
      if (state.laser) {
        state.laser.remaining -= dt;
        if (state.laser.remaining <= 0) state.laser = null;
      }
      players.forEach((player,index) => {
        for (const timer of ['haste','giant','guard','shield','power','cooldown','turbo','glow']) player[timer] = Math.max(0,player[timer]-dt);
        if (!player.hp) return;
        const input = inputs[index];
        if (input) {
          const distance = Math.hypot(input.x-player.x,input.y-player.y);
          const fraction = distance ? Math.min(1,840*dt/distance) : 0;
          player.x = clamp(player.x+(input.x-player.x)*fraction,34,width-34);
          player.y = clamp(player.y+(input.y-player.y)*fraction,252,660);
        }
        const partner = players[1-index];
        if (partner && !partner.hp && close(player,partner,100)) {
          partner.hp = 3;
          partner.guard = 3;
          partner.y = 635;
          burst(partner.x,partner.y,'#b0faff');
          emit('energy');
        }
        volley(player,dt);
        moduleVolley(player,dt);
      });

      const portalStage = stage >= portalSpec.firstStage && (stage-portalSpec.firstStage)%portalSpec.every === 0;
      if (state.wave < waveCount && state.time >= nextWave && !state.portal) spawnWave();
      if (!state.boss && state.wave >= waveCount-1 && state.time >= nextWave-waveInterval*.25 &&
        portalStage && !portalStarted && !claimed.has('portal')) openPortal();
      updatePortal(dt);
      if (!state.boss && !state.portal && state.wave === waveCount && state.time >= nextWave+1) {
        state.enemies = [];
        state.bullets = [];
        const balance = encounters.boss;
        const cooperative = players.length === 2;
        const late = cooperative && config.id === 'warden' ? balance.wardenCoop : balance.late[stage];
        const max = Math.max(1,Math.round(Math.round(config.hp*(cooperative ? balance.coop : balance.solo)*late)*(stage === 0 ? .5 : 1)));
        const boss = state.boss = { x:640,y:155,age:0,hp:max,max,turn:0,timer:1.9,attack:null,
          phase:0, cuts:cutsFor(config.id), transition:0, parts:null, decoys:[] };
        announce('✦  ' + config.name,2.5);
        emit('boss_arrival');
        for (let i = 0; i < Math.min(debugPhase,boss.cuts.length); i++) {
          boss.hp = boss.max*boss.cuts[i];
          nextPhase(boss);
        }
      }
      if (state.boss?.hp > 0) bossStep(dt);
      for (const enemy of state.enemies.slice()) {
        if (enemy.hp <= 0) continue;
        enemy.age += dt;
        enemy.y += enemy.speed*dt;
        if (enemy.vx !== undefined) {
          enemy.x += enemy.vx*dt;
          if (enemy.x < 35 || enemy.x > width-35) {
            enemy.x = clamp(enemy.x,35,width-35);
            enemy.vx *= -1;
          }
        } else if (enemy.type === 1 || enemy.drift) {
          enemy.x = clamp(enemy.origin + Math.sin(enemy.age*(enemy.type === 1 ? 2.4 : .55))*
            (enemy.type === 1 ? 98 : enemy.drift),46,width-46);
        }
        if (enemy.type >= 2 && enemy.y > 25) {
          enemy.cooldown -= dt;
          enemy.warning = enemy.cooldown < 1 ? 1-enemy.cooldown : 0;
          if (enemy.cooldown <= 0) {
            bullet(enemy.x,enemy.y,0,220);
            enemy.cooldown = 4;
          }
        }
        for (const player of players) {
          if (player.hp && enemy.age >= (enemy.grace ?? 0) && close(player,enemy,enemy.radius+24)) {
            if (shielded(player)) {
              droneDamage(enemy,100,player,'#8effea');
              if (enemy.hp > 0) enemy.grace = enemy.age+.7;
            }
            else {
              hit(player);
              enemy.hp = 0;
              burst(enemy.x,enemy.y,'#ff997e');
            }
            break;
          }
        }
      }
      for (const shot of state.shots) {
        if (shot.life !== undefined) {
          shot.life -= dt;
          if (shot.life <= 0) continue;
        }
        if (shot.kind === 'missiles') {
          const priority = item => Math.hypot(item.x-shot.x,item.y-shot.y)-(item.type === 5 ? 70 : 0);
          const target = [...state.enemies,...bossTargets()].filter(item => item.hp > 0 && item.y < shot.y && close(item,shot,390))
            .sort((a,b) => priority(a)-priority(b))[0];
          if (target) shot.vx += clamp((target.x-shot.x)*3-shot.vx,-850*dt,850*dt);
        }
        shot.x += shot.vx*dt;
        shot.y += shot.vy*dt;
        if (shot.bounces > 0 && (shot.x < 9 || shot.x > width-9)) {
          shot.x = clamp(shot.x,9,width-9);
          shot.vx *= -1;
          shot.bounces--;
        }
        const enemy = state.enemies.find(item => item.hp > 0 && close(shot,item,item.radius+shot.size));
        const target = enemy ?? bossTargets().find(item => close(shot,item,item.radius ?? 94));
        if (target) {
          const carrier = shot.player ?? players.filter(player => player.hp)
            .sort((a,b) => Math.abs(a.x-target.x)-Math.abs(b.x-target.x))[0];
          if (enemy) droneDamage(enemy,shot.damage,carrier,shot.color);
          else damageBoss(target,shot.damage,shot.color,shot.giant ? 'giant' : shot.kind ? 'module' : 'primary');
          if (shot.kind === 'missiles' && activeCombos.has('rocketArc')) {
            const spec = comboSpecs.rocketArc;
            chain(target,carrier,3+state.modules.lightning,spec.jumps,spec.range,target);
          }
          shot.y = -100;
        }
      }
      for (const shot of state.bullets) {
        shot.x += shot.vx*dt;
        shot.y += shot.vy*dt;
        for (const player of players) {
          if (!player.hp) continue;
          if (player.hero === 0 && player.power > 0 && close(player,shot,170)) shot.y = 900;
          if (close(player,shot,31)) {
            hit(player);
            shot.y = 900;
          }
        }
      }
      for (const drop of state.drops.slice()) {
        drop.age += dt;
        const target = drop.target.hp ? drop.target : players.find(player => player.hp);
        if (!target) continue;
        const dx = target.x-drop.x;
        const dy = target.y-drop.y;
        const distance = Math.hypot(dx,dy);
        if (distance < 180 || drop.age >= 4) {
          const ratio = Math.min(1,(drop.age >= 4 ? 360 : 265)*dt/Math.max(1,distance));
          drop.x += dx*ratio;
          drop.y += dy*ratio;
        } else {
          drop.y = Math.min(647,drop.y+91*dt);
        }
        const collector = players.find(player => player.hp && close(player,drop,45));
        if (collector) {
          reward(drop,collector);
          drop.age = 99;
        }
      }
      for (const spark of state.sparks) spark.age += dt;
      for (const arc of state.arcs) arc.age += dt;
      state.arcs = state.arcs.filter(arc => arc.age < .18);
      state.shots = state.shots.filter(shot => (shot.life ?? 1) > 0 && shot.y > -20 && shot.x > -20 && shot.x < width+20);
      state.bullets = state.bullets.filter(shot => shot.y < 750 && shot.x > -30 && shot.x < width+30);
      state.enemies = state.enemies.filter(enemy => enemy.hp > 0 && enemy.y < 770);
      state.drops = state.drops.filter(drop => drop.age < 18);
      state.sparks = state.sparks.filter(spark => spark.age < .26);
      if (state.autoLaser) fireLaser(undefined,true);
      if (state.boss?.hp <= 0 && state.status === 'fight') {
        state.status = stage === bosses.length-1 ? 'won' : 'cleared';
        state.score += 1000;
        emit('victory');
      }
    }

    function protectedBoss() {
      const boss = state.boss;
      if (!boss) return false;
      return boss.transition > 0 || (config.id === 'bones' && boss.phase === 0 && !boss.attack && boss.timer > 1.3)
        || (config.id === 'ghost' && !boss.attack && boss.timer < .9);
    }

    let debugPhase = 0;
    function skipToBoss(phase = 0) {
      debugPhase = phase;
      portalStarted = true;
      state.wave = waveCount;
      nextWave = state.time-1;
      state.giantAt ??= state.activeTime;
    }

    function debugEncounter(kind) {
      if (kind === 'shield') spawnWave(true);
      else if (kind === 'portal') openPortal();
    }

    return { state, step, superpower, fireLaser, laserAim, protectedBoss, hit, skipToBoss, grantGiant, debugEncounter, protector, claimed };
  }

  Cartoon.cosmicCombat = { width, height, heroes, weapons, bosses, encounters, laserConfig, laserCooldown, maxHealth, level, defaults, readSave, save, battle };
})();
