'use strict';

(() => {
  const { clamp, curve, mix, ellipse, rounded } = Cartoon;
  const scannerY = 221;
  const targetY = 475;
  const pose = (id, age, duration = 1) => Cartoon.animations.get(id)(age,duration);
  const waves = [
    { id: 'letter', name: 'Літера Ф', speed: 136, entrance: 'hop', approach: 830 },
    { id: 'sun', name: 'Десятиоке Сонце', speed: 156, entrance: 'sky', approach: 880 },
    { id: 'double', name: 'Двоголова Ф', speed: 191, entrance: 'dash', approach: 850 },
    { id: 'frost', name: 'Крижаний Скелет Бог', speed: 103, entrance: 'mist', approach: 950 }
  ];
  const instructions = {
    duel: 'Стань між хатою та велетнем. Відбий удар або створи ворота.',
    defense: 'Підійди ближче й натисни «Удар» (пробіл).',
    finish: 'Натисни «Удар», щоб прогнати велетня.',
    patrol: 'Патрулюй стежку та зустрічай гостей, поки вони не дісталися хати.',
    scan: 'Увімкни сканер. Спрямуй промінь дотиком, стрілками ↑ ↓ або кнопками прицілу.'
  };

  function draw(ctx,cue) {
    if (!cue.beam) return;
    const { x, y, angle, found, enemyX } = cue.beam;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    const light = ctx.createLinearGradient(0,0,820,0);
    light.addColorStop(0,'#ffffadbd');
    light.addColorStop(.65,'#7affe865');
    light.addColorStop(1,'#7affe800');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.arc(0,0,820,-.11,.11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4ffe478';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0,0); ctx.lineTo(770,0); ctx.stroke();
    ellipse(ctx,0,0,13,11,'#fff9a5');
    ctx.restore();
    if (found > 0 && found < 1) {
      ctx.strokeStyle = '#b0ffe3';
      ctx.setLineDash([9,7]);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(enemyX,483,61,66,0,0,Math.PI * 2);
      ctx.stroke();
    }
  }

  draw.interact = (canvas,cue,player) => {
    const { phase } = cue;
    const controller = new AbortController();
    const listen = (node,type,handler) => node.addEventListener(type,handler,{ signal: controller.signal });
    const panel = document.createElement('div');
    panel.className = 'guardian-controls';
    panel.setAttribute('role','group');
    panel.setAttribute('aria-label','Керування захисником');
    const hint = document.createElement('p');
    hint.className = 'guardian-hint';
    hint.setAttribute('role','status');
    const row = document.createElement('div');
    panel.append(hint,row);
    canvas.after(panel);
    const held = new Map();
    let active = true;
    let age = 0;
    let lastInput = 0;
    let heroX = phase === 'scan' ? 619 : 658;
    let enemyX = phase === 'scan' ? 1004 : phase === 'patrol' ? 1330 : 986;
    let facing = 1;
    let moving = false;
    let attack = 0;
    let enemyAttack = 0;
    let enemyTimer = 1.8;
    let stepAt = 0;
    let impact = 0;
    let waveIndex = 0;
    let waveAge = 0;
    let retreat = 0;
    let scanner = false;
    let aim = .38;
    let beamAngle = .38;
    let reveal = 0;
    let aimPointer = null;
    let ending = 0;
    let hitX = 900;
    let hits = 0;
    let enemyOpacity = 1;
    let enemyStepAt = 0;

    const clearInput = () => { held.clear(); aimPointer = null; };
    function button(symbol,label,action,hold = false) {
      const node = document.createElement('button');
      node.type = 'button';
      node.textContent = symbol;
      node.setAttribute('aria-label',label);
      node.title = label;
      row.append(node);
      if (hold) {
        listen(node,'pointerdown',event => {
          if (!active || event.button !== 0) return;
          node.setPointerCapture(event.pointerId);
          held.set(event.pointerId,action);
          input(action);
        });
        for (const type of ['pointerup','pointercancel','lostpointercapture']) {
          listen(node,type,event => held.delete(event.pointerId));
        }
      }
      listen(node,'click',event => {
        if (active && (!hold || event.detail === 0)) input(action);
      });
      return node;
    }

    function strike() {
      if (attack > 0) return;
      attack = .65;
      if (phase === 'defense') {
        if (enemyOpacity < .65 || enemyX - heroX > 232) {
          player.playSound('energy');
          return;
        }
        hits++;
        enemyX += 57;
        enemyAttack = 0;
        enemyTimer = age + 1.25;
        hitX = (heroX + enemyX) / 2;
        impact = .52;
        player.playSound('hit');
        if (hits === 3) {
          retreat = .001;
          player.playSound('flash');
        }
        return;
      }
      player.playSound('hit');
      if (phase === 'finish') return;
      if (Math.abs(enemyX - heroX) < 235) {
        enemyX += 83;
        hitX = (heroX + enemyX) / 2;
        impact = .52;
      }
    }

    function input(action) {
      lastInput = age;
      if (ending || retreat && phase === 'defense') return;
      if (action === 'left' || action === 'right') {
        facing = action === 'right' ? 1 : -1;
        heroX = clamp(heroX + facing * 16,560,1055);
      }
      if (action === 'up' || action === 'down') aim = clamp(aim + (action === 'up' ? -.085 : .085),-.12,1.55);
      if (action === 'hit') strike();
      if (action === 'gate') {
        ending = .85;
        player.playSound('mechanism');
      }
      if (action === 'scan' && !scanner) {
        scanner = true;
        player.playSound('guardianScan');
      }
      if (action === 'auto') player.setAutomatic(!player.isAutomatic());
    }

    const bindings = {};
    if (phase !== 'finish') {
      button('←','Рух ліворуч','left',true);
      button('→','Рух праворуч','right',true);
      Object.assign(bindings,{ ArrowLeft: 'left', ArrowRight: 'right' });
    }
    if (phase === 'duel' || phase === 'finish' || phase === 'defense') {
      button('✦ Удар','Удар','hit');
      Object.assign(bindings,{ ' ': 'hit' });
    }
    if (phase === 'duel') {
      button('▥ Ворота','Створити високі ворота','gate');
      bindings.KeyG = 'gate';
    }
    if (phase === 'scan') {
      button('⌁ Сканер','Сканер','scan');
      button('↗','Підняти промінь','up',true);
      button('↘','Опустити промінь','down',true);
      Object.assign(bindings,{ KeyS: 'scan', ArrowUp: 'up', ArrowDown: 'down' });
    }
    const auto = button('▶ Авто','Автоматичний режим','auto');

    listen(window,'keydown',event => {
      const action = bindings[event.key] ?? bindings[event.code];
      if (!active || !action || event.target.closest?.('button') && event.key === ' ') return;
      event.preventDefault();
      if (event.repeat) return;
      if (['left','right','up','down'].includes(action)) held.set(event.code,action);
      input(action);
    });
    listen(window,'keyup',event => held.delete(event.code));
    listen(window,'blur',clearInput);

    function aimAt(event) {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(rect.width / 1280,rect.height / 720);
      const x = (event.clientX - rect.left - rect.width / 2) / scale + 640;
      const y = (event.clientY - rect.top - rect.height / 2) / scale + 360;
      facing = x >= heroX ? 1 : -1;
      aim = clamp(Math.atan2(y - scannerY,Math.max(35,Math.abs(x - heroX))),-.12,1.55);
      lastInput = age;
    }
    if (phase === 'scan') {
      canvas.classList.add('flight-input');
      listen(canvas,'pointerdown',event => {
        if (!active || event.button !== 0) return;
        aimPointer = event.pointerId;
        canvas.setPointerCapture(aimPointer);
        aimAt(event);
      });
      listen(canvas,'pointermove',event => { if (aimPointer === event.pointerId) aimAt(event); });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        listen(canvas,type,event => { if (aimPointer === event.pointerId) aimPointer = null; });
      }
    }

    function updateDuel(dt) {
      if (enemyAttack > 0) {
        enemyAttack = Math.max(0,enemyAttack - dt);
        if (enemyAttack <= .3 && enemyAttack + dt > .3 && Math.abs(enemyX - heroX) < 255) {
          heroX = Math.max(560,heroX - 54);
          enemyX = Math.min(1240,enemyX + 22);
          hitX = (heroX + enemyX) / 2;
          impact = .52;
          player.playSound('hit');
        }
      } else {
        enemyX = Math.max(heroX + 152,enemyX - 104 * dt);
        if (age >= enemyTimer && enemyX - heroX < 238) {
          enemyAttack = .74;
          enemyTimer = age + 2.1;
          player.playSound('step');
        }
      }
      if (player.isAutomatic()) {
        if (age > 4.4) input('gate');
        else if (enemyX - heroX < 221 && age > 1.3) strike();
      }
    }

    function updateDefense(dt) {
      if (retreat) {
        retreat += dt;
        enemyX += 350 * dt;
        enemyOpacity = 1 - curve(clamp((retreat - .25) / .8));
        heroX = mix(heroX,658,clamp(dt * 7));
        facing = 1;
        return retreat >= 1.1;
      }
      enemyOpacity = cue.invisible ? curve(clamp(.46 + Math.cos(age * 2.2))) : 1;
      enemyX = Math.max(heroX + 147,enemyX - (cue.invisible ? 115 : 91) * dt);
      if (age >= enemyStepAt) {
        enemyStepAt = age + .57;
        player.playSound('guardianStomp');
      }
      if (enemyAttack > 0) {
        enemyAttack = Math.max(0,enemyAttack - dt);
        if (enemyAttack <= .3 && enemyAttack + dt > .3 && enemyX - heroX < 216) {
          heroX = Math.max(560,heroX - 50);
          hitX = heroX + 105;
          impact = .52;
          player.playSound('hit');
        }
      } else if (age >= enemyTimer && enemyX - heroX < 215 && enemyOpacity > .65) {
        enemyAttack = .74;
        enemyTimer = age + 2.1;
      }
      if (player.isAutomatic() && enemyX - heroX <= 232 && enemyOpacity >= .65) strike();
      return false;
    }

    function updatePatrol(dt) {
      const wave = waves[waveIndex];
      waveAge += dt;
      if (retreat) {
        retreat += dt;
        enemyX += 355 * dt;
        if (retreat < 1.35) return;
        waveIndex++;
        if (waveIndex === waves.length) { ending = .5; return; }
        enemyX = 1330;
        waveAge = 0;
        retreat = 0;
        return;
      }
      const rush = wave.entrance === 'dash' ? 1 + .65 * Math.sin(waveAge * 6) : 1;
      enemyX = Math.max(wave.approach,enemyX - wave.speed * rush * dt);
      if (waveAge > .6 && Math.abs(enemyX - heroX) < 145) {
        retreat = dt || .001;
        hitX = (enemyX + heroX) / 2;
        impact = .52;
        player.playSound('energy');
      }
    }

    function updateScan(dt) {
      if (player.isAutomatic() && age > .7) input('scan');
      if (player.isAutomatic()) {
        facing = 1;
        aim = Math.atan2(targetY - scannerY,enemyX - heroX);
      }
      enemyX = 1004 + 33 * Math.sin(age * .9);
      beamAngle += (aim + Math.sin(age * 2) * .085 - beamAngle) * (1 - Math.exp(-dt * 8));
      const distance = (enemyX - heroX) * facing;
      const matched = scanner && distance > 18 && Math.abs(Math.atan2(targetY - scannerY,distance) - beamAngle) < .21;
      reveal = clamp(reveal + (matched ? dt * 1.32 : -dt * 1.5));
      if (reveal >= 1) {
        ending = .4;
        player.playSound('flash');
      }
    }

    return {
      clearInput,
      setActive(enabled) {
        active = enabled;
        panel.hidden = !enabled;
        if (phase === 'scan') canvas.classList.toggle('flight-input',enabled);
      },
      dispose() {
        controller.abort();
        canvas.classList.remove('flight-input');
        panel.remove();
      },
      update(dt) {
        age += dt;
        impact = Math.max(0,impact - dt);
        attack = Math.max(0,attack - dt);
        if (ending) {
          ending -= dt;
          heroX = mix(heroX,phase === 'scan' ? 619 : 658,clamp(dt * 7));
          if (phase === 'scan') enemyX = mix(enemyX,1004,clamp(dt * 7));
          return ending <= 0;
        }
        const directions = [...held.values()];
        let horizontal = Number(directions.includes('right')) - Number(directions.includes('left'));
        if (phase === 'patrol' && player.isAutomatic()) {
          horizontal = Math.abs(826 - heroX) > 15 ? Math.sign(826 - heroX) : 0;
        }
        if (phase === 'duel' && player.isAutomatic() && age < 1.8) horizontal = 1;
        if (phase === 'defense') {
          if (player.isAutomatic() && enemyX - heroX > 212) horizontal = 1;
          if (retreat) horizontal = 0;
        }
        if (horizontal) {
          facing = horizontal;
          heroX = clamp(heroX + horizontal * dt * 265,560,phase === 'defense' ? Math.min(1055,enemyX - 147) : 1055);
        }
        moving = Boolean(horizontal);
        if (moving && age >= stepAt) {
          stepAt = age + .39;
          player.playSound('step');
        }
        aim = clamp(aim + (Number(directions.includes('down')) - Number(directions.includes('up'))) * dt, -.12,1.55);
        if (phase === 'duel') updateDuel(dt);
        if (phase === 'defense' && updateDefense(dt)) return true;
        if (phase === 'finish' && player.isAutomatic() && age > .9 && !attack) strike();
        if (phase === 'finish' && attack > 0 && attack <= .3) {
          ending = .35;
          impact = .52;
          hitX = 825;
        }
        if (phase === 'patrol') updatePatrol(dt);
        if (phase === 'scan') updateScan(dt);
        const wave = waves[waveIndex];
        const message = phase === 'defense' ?
          (retreat ? 'Хату врятовано!' : `${cue.invisible && enemyOpacity < .65 ? 'Прислухайся до кроків. Зачекай, поки скелет з’явиться.' : instructions.defense} Влучання: ${hits}/3.`) :
          player.isAutomatic() ? 'Автоматичний перегляд' :
          age - lastInput > 5 ? instructions[phase] :
          phase === 'patrol' && wave ? wave.name :
          phase === 'scan' && scanner ? 'Наведи промінь на невидимого гостя' : instructions[phase];
        if (hint.textContent !== message) hint.textContent = message;
        hint.classList.toggle('guardian-reminder',!player.isAutomatic() && age - lastInput > 5);
        auto.setAttribute('aria-pressed',String(player.isAutomatic()));
        return false;
      },
      apply(state) {
        const hero = state.actors.find(actor => actor.id === (phase === 'defense' ? cue.hero : 'gold'));
        const enemyId = phase === 'defense' ? cue.enemy :
          phase === 'scan' ? 'puff' : phase === 'patrol' ? waves[waveIndex]?.id : 'bones';
        const enemy = state.actors.find(actor => actor.id === enemyId);
        const clip = state.custom.find(item => item.id === cue.id && item.at === cue.at);
        const action = attack ? pose('attack',.65 - attack,.65) : moving ? pose('walk',age) : pose('idle',age);
        if (phase === 'duel' && !attack) action.stride = (action.stride ?? 0) * .7;
        Object.assign(hero,{ x: heroX, direction: facing });
        Object.assign(hero.pose,action);
        if (phase === 'duel' || phase === 'finish') {
          enemy.x = phase === 'finish' ? 895 : enemyX;
          Object.assign(enemy.pose,enemyAttack ? pose('attack',.74 - enemyAttack,.74) : pose('walk',age));
        }
        if (phase === 'defense') {
          const enemyPose = retreat ? 'run' : enemyAttack ? 'attack' : 'walk';
          Object.assign(enemy,{ x: enemyX, opacity: enemyOpacity, direction: retreat ? 1 : -1 });
          Object.assign(enemy.pose,pose(enemyPose,enemyAttack && !retreat ? .74 - enemyAttack : age,.74));
        }
        if (phase === 'patrol' && enemy) {
          const wave = waves[waveIndex];
          const entrance = curve(clamp(waveAge / 1.1));
          Object.assign(enemy,{ x: enemyX, visible: true, opacity: Math.max(.05,entrance), direction: retreat ? 1 : -1 });
          Object.assign(enemy.pose,pose(retreat ? 'run' : 'walk',waveAge));
          if (wave.entrance === 'sky') {
            enemy.y -= (1 - entrance) * 365 + 35 + Math.sin(age * 3) * 25;
            enemy.pose.spin = waveAge * .65;
          }
          if (wave.entrance === 'hop') enemy.y -= Math.abs(Math.sin(waveAge * 5)) * 51;
          if (wave.entrance === 'dash') enemy.rotation = Math.sin(age * 6) * .13;
          if (wave.entrance === 'mist' && waveAge < 1.2) {
            state.effects.push({ id: 'smoke', x: enemy.x, y: 466, age: waveAge, duration: 1.2, size: 255, intensity: 2 });
          }
        }
        if (phase === 'patrol' && retreat) {
          for (const actor of state.actors.filter(actor => actor.type === 'soupResident')) {
            Object.assign(actor.pose,pose('celebrate',Math.min(retreat,.8)));
          }
        }
        if (phase === 'scan') {
          enemy.x = enemyX;
          enemy.opacity = reveal * .98;
          hero.pose.head = Math.sin(age * 2) * .14;
          if (scanner && clip) clip.beam = { x: heroX + facing * 54, y: scannerY, angle: facing === 1 ? beamAngle : Math.PI - beamAngle, found: reveal, enemyX };
        }
        if (impact > 0) {
          state.camera.x += Math.sin(age * 78) * impact * 17;
          state.effects.push(
            { id: 'flash', x: hitX, y: 375, duration: .52, age: .52 - impact, size: 310 },
            { id: 'sparks', x: hitX, y: 375, duration: .52, age: .52 - impact, size: 190 }
          );
        }
      }
    };
  };
  Cartoon.scenes.add('guardianTask',draw);

  Cartoon.scenes.add('guardianGate',(ctx,cue) => {
    const rise = curve(clamp(cue.age / 1.05));
    const height = 465 * rise;
    if (height < 2) return;
    ctx.translate(972,608);
    ctx.shadowColor = '#ffbf75';
    ctx.shadowBlur = 15;
    for (const x of [-110,110]) {
      rounded(ctx,x-23,-height,46,height,14,'#bb6b65','#ffe6a3');
      for (let y = -45; y > -height + 13; y -= 48) {
        const pulse = .65 + Math.sin(cue.age * 12 + y * .06) * .35;
        ellipse(ctx,x,y,19,15,'#782c5e');
        ellipse(ctx,x,y,14,11,pulse > .6 ? '#fff09b' : '#f69561');
        ellipse(ctx,x-3,y-3,4,3,'#fffdf0');
      }
    }
    if (rise > .65) {
      rounded(ctx,-134,-height,268,28,13,'#f2af66','#fff0b3');
      for (let x = -85; x <= 85; x += 34) ellipse(ctx,x,-height+14,10,9,'#fff69d');
      for (let y = -66; y > -height + 38; y -= 58) {
        for (const x of [-65,-32,0,32,65]) {
          const glow = Math.sin(cue.age * 13 + y * .04 + x * .05);
          rounded(ctx,x-10,y-13,20,26,7,glow > 0 ? '#ffea97' : '#ec8568','#a24769');
          ellipse(ctx,x,y-2,4,5,'#fff8b7');
        }
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = .29 + Math.sin(cue.age * 7) * .09;
    rounded(ctx,-87,-height+1,174,height-1,15,'#ffbc6e');
  });

  Cartoon.scenes.add('guardianCloud',(ctx,cue) => {
    const spread = curve(clamp(cue.age / .77));
    ctx.globalAlpha = spread * (1 - curve(clamp((cue.age - .45) / (cue.duration - .45))));
    for (let index = 0; index < 31; index++) {
      const x = mix(cue.x ?? 920,40 + index * 223 % 1200,spread);
      const y = mix(430,45 + index * 157 % 635,spread);
      ellipse(ctx,x,y,70 + spread * 104,43 + spread * 63,index % 3 ? '#a78dac' : '#c3aec3');
    }
  });

  Cartoon.scenes.add('guardianFade',(ctx,cue) => {
    ctx.globalAlpha = Math.sin(Math.PI * cue.age / cue.duration) ** 2;
    ctx.fillStyle = '#352847';
    ctx.fillRect(-1900,-1500,4800,3400);
  });

  Cartoon.scenes.add('guardianEnd',(ctx) => {
    rounded(ctx,503,74,274,86,24,'#302547db');
    ctx.fillStyle = '#fff1cd';
    ctx.font = '800 55px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Кінець',640,135);
  });

  Cartoon.sounds.add('guardianBurst',[[132,28,.72,'triangle',.57],[370,52,.36,'sawtooth',.17],[810,170,.2,'triangle',.17,.04]]);
  Cartoon.sounds.add('guardianScan',[[410,840,.36,'sine',.23],[820,540,.47,'sine',.19,.23]]);
  Cartoon.sounds.add('guardianGardenTone',[[392,392,1.18,'sine',.075],[494,494,1.3,'sine',.065,.38],[587,587,1.45,'sine',.06,.76]]);
  Cartoon.sounds.add('guardianStomp',[[112,35,.24,'triangle',.72],[75,28,.16,'sine',.6,.035]]);
  Cartoon.sounds.add('guardianPhone',[[440,440,.25,'sine',.2],[520,520,.25,'sine',.16],
    [440,440,.25,'sine',.2,.62],[520,520,.25,'sine',.16,.62]]);
  Cartoon.sounds.add('guardianFork',[[940,735,.09,'sine',.17],[1210,980,.08,'triangle',.11,.14]]);

  Cartoon.scenes.add('guardianCall',(ctx,cue) => {
    ctx.translate(cue.x,cue.y);
    ctx.rotate(.22);
    rounded(ctx,-9,-16,18,32,4,'#3d3559','#ffe0a7');
    rounded(ctx,-6,-11,12,19,2,'#a8efdd');
    ellipse(ctx,0,12,2,2,'#ffe0a7');
  });
})();
