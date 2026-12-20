'use strict';

(() => {
  const { clamp } = Cartoon;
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
    { id: 'double', name: 'Ф із двома головами', hp: 170, color: '#bc72e8' },
    { id: 'bones', name: 'Звичайний скелет Бог', hp: 195, color: '#ffdcac' },
    { id: 'bomb', name: 'Людина-бомба', hp: 230, color: '#ff9a78' },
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
    { hp: 86, radius: 66, speed: 35 }
  ];
  const laserCooldown = 12;
  const maxHealth = 12;
  const level = energy => weapons.findLastIndex(weapon => energy >= weapon.energy);
  const close = (a,b,r) => (a.x-b.x)**2 + (a.y-b.y)**2 < r*r;
  const defaults = () => ({ heroes: [0], stage: 0, energy: 0, score: 0, muted: false, claimed: [] });

  function readSave(storage) {
    try {
      const data = JSON.parse(storage.getItem('cosmic-defender-v1'));
      if (data?.version !== 1 || !Array.isArray(data.heroes) || ![1,2].includes(data.heroes.length)
          || !data.heroes.every(hero => Number.isInteger(hero) && heroes[hero])
          || !Number.isInteger(data.stage) || !bosses[data.stage] || !Number.isSafeInteger(data.energy)
          || data.energy < 0 || data.energy > 40 || !Number.isSafeInteger(data.score) || data.score < 0
          || (data.laserCharges != null && (!Number.isSafeInteger(data.laserCharges) || data.laserCharges < 0))
          || typeof data.muted !== 'boolean' || !Array.isArray(data.claimed)
          || data.claimed.length > 90 || !data.claimed.every(id => /^\d-[0-8]-gem$/.test(id))) return null;
      return data;
    } catch {
      return null;
    }
  }

  function save(storage, checkpoint) {
    try {
      storage.setItem('cosmic-defender-v1', JSON.stringify({ ...checkpoint, version: 1, weapon: level(checkpoint.energy)+1 }));
    } catch {
      // Play is independent of persistent storage.
    }
  }

  function battle(checkpoint, emit = () => {}) {
    const stage = checkpoint.stage;
    const config = bosses[stage];
    const players = checkpoint.heroes.map((hero,index,array) => ({
      hero, x: array.length === 1 ? 640 : 320 + index*640, y: 601, hp: 5,
      fire: 0, guard: 0, shield: 0, power: 0, cooldown: 0, turbo: 0, glow: 0
    }));
    const state = {
      stage, players, energy: checkpoint.energy, score: checkpoint.score, time: 0,
      enemies: [], shots: [], bullets: [], drops: [], sparks: [], boss: null,
      laser: null, laserCooldown: 0,
      laserCharges: checkpoint.laserCharges ?? (checkpoint.energy === weapons.at(-1).energy ? 1 : null),
      status: 'fight', wave: 0, notice: '', noticeUntil: 0
    };
    const claimed = new Set(checkpoint.claimed);
    const rewardedWaves = new Set();
    let nextWave = 2;
    const waveCount = stage === 0 ? 3 : 4;
    const dronesPerWave = 7 + Math.floor(stage/3);
    const middleSlot = Math.floor(dronesPerWave/2);
    const waveInterval = stage === 0 ? 8.2 : 6.5;
    const announce = (text,duration = 2) => {
      state.notice = text;
      state.noticeUntil = state.time + duration;
    };
    announce(stage === 0 ? 'Збий шахеди!' : '✦  Етап ' + (stage+1));
    const burst = (x,y,color) => {
      if (state.sparks.length < 65) state.sparks.push({ x,y,color, age: 0 });
    };

    const shielded = player => player.shield > 0 || (player.hero === 0 && player.power > 0);

    function defeatDrone(enemy, carrier, color) {
      enemy.hp = 0;
      burst(enemy.x,enemy.y,color);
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
      player.cooldown = 15;
      player.fire = 0;
      emit('energy');
    }

    function fireLaser(index) {
      const player = players[index];
      if (state.status !== 'fight' || !player?.hp || !state.laserCharges || state.laserCooldown > 0) return;
      const { x,y } = player;
      const inBeam = target => target.y <= y && Math.abs(target.x-x) <= 83;
      state.laser = { x,y, remaining:.45 };
      state.laserCooldown = laserCooldown;
      state.laserCharges--;
      for (const enemy of state.enemies) {
        if (inBeam(enemy)) defeatDrone(enemy,player,'#a9faff');
      }
      state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
      state.bullets = state.bullets.filter(bullet => !inBeam(bullet));
      const boss = state.boss;
      if (boss?.age >= 1.2 && inBeam(boss) && !protectedBoss()) {
        boss.hp -= 70;
        burst(boss.x,boss.y,'#a9faff');
      }
      emit('energy');
    }

    function hit(player) {
      if (!player.hp || player.guard > 0 || shielded(player)) return;
      player.hp--;
      player.guard = 2;
      const rank = level(state.energy);
      if (rank > 0) {
        state.energy = weapons[rank-1].energy;
        announce('Зброя: рівень ' + rank);
      }
      burst(player.x,player.y,'#ff997e');
      emit('cosmicHit');
      if (!players.some(item => item.hp)) state.status = 'lost';
    }

    function reward(drop,player) {
      burst(drop.x,drop.y,'#8effea');
      if (drop.kind === 'gem') {
        claimed.add(drop.id);
        const before = level(state.energy);
        state.score += 100;
        if (state.energy === weapons.at(-1).energy) {
          player.cooldown = Math.max(0,player.cooldown - 2);
          state.laserCharges++;
        } else {
          state.energy++;
          if (state.energy === weapons.at(-1).energy) state.laserCharges ??= 1;
        }
        if (level(state.energy) !== before) {
          for (const item of players) item.glow = 1.5;
          announce(level(state.energy) === weapons.length-1 ? '✦ Суперлазер відкрито!' : '✧  Сильніша зброя!');
          emit('energy');
          return;
        }
      } else if (drop.kind === 'heart') player.hp = Math.min(maxHealth,player.hp+1);
      else if (drop.kind === 'shield') player.shield = 6;
      else if (drop.kind === 'turbo') player.turbo = 8;
      else if (drop.kind === 'bomb') {
        for (const enemy of state.enemies) {
          if (enemy.hp > 0) defeatDrone(enemy,player,'#ffbb78');
        }
        state.enemies = [];
        state.bullets = [];
        const boss = state.boss;
        if (boss?.age >= 1.2 && !protectedBoss()) {
          boss.hp -= 24;
          burst(boss.x,boss.y,'#ffbb78');
        }
        announce('💥 Бомба!');
        emit('energy');
        return;
      }
      emit('flash');
    }

    function volley(player,dt) {
      player.fire -= dt;
      if (player.fire > 0 || state.shots.length > 190) return;
      const weapon = weapons[level(state.energy)];
      const transformed = player.hero === 1 && player.power > 0;
      const angles = transformed ? [-.33,-.17,0,.17,.33] : weapon.angles;
      player.fire += weapon.interval * (player.turbo > 0 ? .62 : 1) * (transformed ? .74 : 1);
      angles.forEach((angle,index) => {
        state.shots.push({
          x: player.x + (index-(angles.length-1)/2)*14, y: player.y-35,
          vx: Math.sin(angle)*650, vy: -Math.cos(angle)*650,
          color: heroes[player.hero].color, size: weapon.size + (transformed ? 4 : 0),
          damage: weapon.damage + (transformed ? 2 : 0)
        });
      });
    }

    function spawnWave() {
      const wave = state.wave++;
      for (let i = 0; i < dronesPerWave; i++) {
        const armored = stage >= 3 && (wave+i)%4 < (stage >= 6 ? 2 : 1);
        const heavy = stage >= 5 && (wave+i)%6 < (stage >= 7 ? 2 : 1);
        const type = heavy ? 4 : armored ? 3 : stage === 0 ? 0 : (wave+i+stage)%3;
        const offset = (i-(dronesPerWave-1)/2)*126;
        const x = 640 + (wave%2 ? -offset : offset);
        state.enemies.push({
          ...enemies[type], hp:enemies[type].hp+(type >= 3 ? (stage-3)*5 : 0), type, x, origin: x, y: -46-(wave%3)*Math.abs(i-middleSlot)*30,
          wave, slot:i,
          age: 0, cooldown: 3+i*.5, warning: 0
        });
      }
      nextWave += waveInterval;
    }

    function bullet(x,y,vx,vy,kind = 'orb') {
      if (state.bullets.length < 130) state.bullets.push({ x,y,vx,vy,kind });
    }

    function planAttack(boss) {
      const alive = players.filter(player => player.hp);
      const target = alive[boss.turn % alive.length];
      const id = config.id;
      const lanes = id === 'sun' ? [target.x, target.x < 640 ? target.x+295 : target.x-295] : [target.x];
      const zones = id === 'bomb' ? [target.x-145,target.x+145].map(x => ({
        x: clamp(x,105,1175), y: clamp(target.y,350,615), r: 100
      })) : [];
      const gaps = players.length === 2 ? [320,960] : [boss.turn%2 ? 960 : 320];
      boss.attack = { age: 0, origin: boss.x, lanes, zones, gaps, fired: 0 };
      boss.turn++;
    }

    function bossStep(dt) {
      const boss = state.boss;
      boss.age += dt;
      const attack = boss.attack;
      const id = config.id;
      const floating = 640 + Math.sin(boss.age*.99)*420;
      boss.x = attack ? attack.origin : floating;
      boss.y = 155;
      if (!attack) {
        boss.timer -= dt;
        if (boss.timer <= 0) planAttack(boss);
        return;
      }
      attack.age += dt;
      const t = attack.age-1;
      if (t < 0) return;
      if (id === 'letter' && t < .64) {
        boss.x = attack.lanes[0];
        boss.y = 155 + Math.sin(t/.64*Math.PI)*485;
        players.filter(player => close(player,boss,83)).forEach(hit);
      }
      if (id === 'bomb' && t < .32) {
        for (const zone of attack.zones) players.filter(player => close(player,zone,zone.r)).forEach(hit);
      }
      if (id === 'sun') {
        const lane = attack.lanes[Math.floor(t/.45)];
        if (lane !== undefined) players.filter(player => Math.abs(player.x-lane) < 51).forEach(hit);
      }
      if (attack.fired === 0) {
        attack.fired++;
        if (id === 'warden') {
          for (let x = 24; x < width; x += 43) {
            if (attack.gaps.every(gap => Math.abs(x-gap) > 125)) bullet(x,200,0,258,'wave');
          }
        }
        if (['double','doubleRival','crab','bones','ghost'].includes(id)) {
          const side = boss.turn%2 ? -1 : 1;
          const origins = id === 'doubleRival' || id === 'crab' ? [-66,66] :
            id !== 'double' ? [0] : boss.hp < boss.max*.3 ? [-52,52] : [side*52];
          const offsets = id === 'doubleRival' ? [-125,0,125] : [-85,0,85];
          for (const dx of origins) {
            const vx = clamp((attack.lanes[0]-boss.x-dx)*.48,-250,250);
            for (const offset of offsets) bullet(boss.x+dx,190,vx+offset,id === 'crab' ? 310 : 265,id === 'bones' ? 'bone' : 'orb');
          }
        }
      }
      if (id === 'doubleRival' && attack.fired === 1 && t >= .45) {
        attack.fired++;
        for (const offset of [-125,0,125]) bullet(boss.x,190,offset,340);
      }
      if (t >= 1) {
        boss.attack = null;
        boss.timer = 2.2;
      }
    }

    function step(dt, inputs = []) {
      if (state.status !== 'fight') return;
      dt = clamp(dt,0,.05);
      state.time += dt;
      state.laserCooldown = Math.max(0,state.laserCooldown-dt);
      if (state.laser) {
        state.laser.remaining -= dt;
        if (state.laser.remaining <= 0) state.laser = null;
      }
      players.forEach((player,index) => {
        for (const timer of ['guard','shield','power','cooldown','turbo','glow']) player[timer] = Math.max(0,player[timer]-dt);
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
      });

      if (state.wave < waveCount && state.time >= nextWave) spawnWave();
      if (!state.boss && state.wave === waveCount && state.time >= nextWave+1) {
        state.enemies = [];
        state.bullets = [];
        const max = Math.round(config.hp*(players.length === 2 ? 1.38 : 1));
        state.boss = { x: 640, y: 155, age: 0, hp: max, max, turn: 0, timer: 2.6, attack: null };
        announce('✦  ' + config.name,2.5);
      }
      if (state.boss) bossStep(dt);
      for (const enemy of state.enemies) {
        enemy.age += dt;
        enemy.y += enemy.speed*dt;
        if (enemy.type === 1) enemy.x = enemy.origin + Math.sin(enemy.age*2.4)*98;
        if (enemy.type >= 2 && enemy.y > 25) {
          enemy.cooldown -= dt;
          enemy.warning = enemy.cooldown < 1 ? 1-enemy.cooldown : 0;
          if (enemy.cooldown <= 0) {
            bullet(enemy.x,enemy.y,0,220);
            enemy.cooldown = 4;
          }
        }
        for (const player of players) {
          if (player.hp && close(player,enemy,enemy.radius+24)) {
            if (shielded(player)) defeatDrone(enemy,player,'#8effea');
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
        shot.x += shot.vx*dt;
        shot.y += shot.vy*dt;
        const enemy = state.enemies.find(item => item.hp > 0 && close(shot,item,item.radius+shot.size));
        const boss = state.boss;
        if (enemy) {
          enemy.hp -= shot.damage;
          shot.y = -100;
          if (enemy.hp <= 0) {
            const carrier = players.filter(player => player.hp).sort((a,b) => Math.abs(a.x-enemy.x)-Math.abs(b.x-enemy.x))[0];
            defeatDrone(enemy,carrier,shot.color);
          } else burst(enemy.x,enemy.y,shot.color);
        } else if (boss && boss.hp > 0 && boss.age >= 1.2 && close(shot,boss,94)) {
          if (!protectedBoss()) {
            boss.hp -= shot.damage;
            burst(shot.x,shot.y,shot.color);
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
      state.shots = state.shots.filter(shot => shot.y > -20 && shot.x > -20 && shot.x < width+20);
      state.bullets = state.bullets.filter(shot => shot.y < 750 && shot.x > -30 && shot.x < width+30);
      state.enemies = state.enemies.filter(enemy => enemy.hp > 0 && enemy.y < 770);
      state.drops = state.drops.filter(drop => drop.age < 18);
      state.sparks = state.sparks.filter(spark => spark.age < .26);
      if (state.boss?.hp <= 0 && state.status === 'fight') {
        state.status = stage === bosses.length-1 ? 'won' : 'cleared';
        state.score += 1000;
        emit('energy');
      }
    }

    function protectedBoss() {
      const boss = state.boss;
      if (!boss) return false;
      return (config.id === 'bones' && !boss.attack && boss.timer > 1.1)
        || (config.id === 'ghost' && !boss.attack && boss.timer < 1.5);
    }

    function skipToBoss() {
      state.wave = waveCount;
      nextWave = state.time-1;
    }

    return { state, step, superpower, fireLaser, protectedBoss, hit, skipToBoss, claimed };
  }

  Cartoon.cosmicCombat = { width, height, heroes, weapons, bosses, laserCooldown, maxHealth, level, defaults, readSave, save, battle };
})();
