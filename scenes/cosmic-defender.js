'use strict';

(() => {
  const { width,height,heroes,weapons,bosses,laserCooldown,maxHealth,level,defaults,readSave,save,battle } = Cartoon.cosmicCombat;
  Cartoon.sounds.add('cosmicHit', [[240,128,.14,'sine',.26]]);

  function draw(ctx,cue) {
    if (cue.game) Cartoon.cosmicArt.draw(ctx,cue.game);
  }

  draw.launchInPlace = true;
  draw.interact = (canvas,cue,controls) => {
    const screen = canvas.parentElement;
    const main = screen.closest('main');
    const abort = new AbortController();
    const on = (target,event,handler) => target.addEventListener(event,handler,{ signal: abort.signal });
    let storage;
    try { storage = window.localStorage; } catch { /* Optional. */ }
    let checkpoint = readSave(storage);
    let muted = checkpoint?.muted ?? false;
    let selection = checkpoint?.heroes.slice() ?? [0];
    let game = null;
    let paused = false;
    let renderedStatus = '';
    const touches = new Map();
    const keys = new Set();
    const developer = new URLSearchParams(location.search).has('cosmic-dev');
    let debugStage = 0;
    let debugEnergy = 0;

    main.classList.add('cosmic-mode');
    canvas.tabIndex = 0;
    const hud = document.createElement('div');
    hud.className = 'cosmic-hud';
    const panel = document.createElement('div');
    panel.className = 'cosmic-panel';
    screen.append(hud,panel);

    const element = (tag,label,parent,className) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      node.textContent = label;
      parent.append(node);
      return node;
    };
    const button = (parent,label,action,className) => {
      const node = element('button',label,parent,className);
      node.type = 'button';
      node.onclick = action;
      return node;
    };
    const toolbar = element('div','',hud,'cosmic-tools');
    const pauseButton = button(toolbar,'Ⅱ',() => setPause(true));
    pauseButton.setAttribute('aria-label','Пауза');
    const sound = button(toolbar,'',() => {
      muted = !muted;
      unlockAudio();
      if (checkpoint) {
        checkpoint = { ...checkpoint, muted };
        save(storage,checkpoint);
      }
      updateSound();
    });
    const full = button(toolbar,'⛶',async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await main.requestFullscreen();
      } catch {
        // Fullscreen is optional on embedded and local viewers.
      }
    });
    full.setAttribute('aria-label','Повний екран');
    const readout = element('div','',hud,'cosmic-readout');
    const weaponText = element('strong','',readout);
    const weaponBar = element('progress','',readout);
    weaponBar.setAttribute('aria-label','Енергія до наступного рівня зброї');
    const bossReadout = element('div','',hud,'cosmic-boss');
    const bossName = element('strong','',bossReadout);
    const bossBar = element('progress','',bossReadout);
    bossBar.setAttribute('aria-label','Здоров’я боса');
    const notice = element('div','',hud,'cosmic-notice');
    const pilotHud = element('div','',hud,'cosmic-pilots');
    const pilots = [0,1].map(index => {
      const card = element('div','',pilotHud,'cosmic-pilot');
      const hp = element('span','',card,'cosmic-hearts');
      hp.setAttribute('role','img');
      const actions = element('div','',card,'cosmic-abilities');
      const power = button(actions,'',() => {
        if (!paused) game?.superpower(index);
      });
      const laser = button(actions,'✦ Лазер',() => {
        if (!paused) game?.fireLaser(index);
      },'cosmic-laser');
      laser.setAttribute('aria-label','Суперлазер: Гравець '+(index+1));
      return { card,hp,power,laser };
    });

    function updateSound() {
      sound.textContent = muted ? '🔇' : '🔊';
      sound.setAttribute('aria-label',muted ? 'Увімкнути звук' : 'Вимкнути звук');
      sound.setAttribute('aria-pressed',String(!muted));
    }

    function unlockAudio() {
      if (!muted) {
        try { controls.unlockAudio(); } catch { /* Audio is optional. */ }
      }
    }

    const audio = id => {
      if (!muted) {
        try { controls.playSound(id); } catch { /* Audio is optional. */ }
      }
    };

    function clearInput() {
      for (const pointer of touches.keys()) {
        if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      }
      touches.clear();
      keys.clear();
    }

    function start(data,persist = true) {
      unlockAudio();
      debugRun = !persist;
      clearInput();
      if (persist) {
        checkpoint = { ...data, muted };
        save(storage,checkpoint);
      }
      selection = data.heroes.slice();
      game = battle(data,audio);
      paused = false;
      renderedStatus = '';
      renderPanel();
    }

    function showMenu() {
      clearInput();
      game = null;
      paused = false;
      renderPanel();
    }

    function setPause(value) {
      if (game?.state.status !== 'fight') return;
      clearInput();
      paused = value;
      if (!paused) unlockAudio();
      renderPanel();
    }

    function menu() {
      element('h1','Космічний захисник',panel);
      const modes = element('div','',panel,'cosmic-row');
      [1,2].forEach(count => {
        const mode = button(modes,count === 1 ? '👤 Один гравець' : '👥 Двоє гравців',() => {
          selection = count === 1 ? [selection[0]] : [selection[0],selection[1] ?? 1];
          renderPanel();
        });
        mode.setAttribute('aria-pressed',String(selection.length === count));
      });
      const choices = element('div','',panel,'cosmic-choices');
      selection.forEach((current,index) => {
        const group = element('div','',choices);
        if (selection.length === 2) element('strong','Гравець '+(index+1),group);
        const row = element('div','',group,'cosmic-row');
        heroes.forEach((hero,id) => {
          const card = button(row,'',() => {
            selection[index] = id;
            renderPanel();
          },'cosmic-hero');
          const portrait = element('canvas','',card);
          portrait.width = 110;
          portrait.height = 82;
          portrait.setAttribute('aria-hidden','true');
          const ctx = portrait.getContext('2d');
          ctx.translate(55,52);
          ctx.scale(.85,.85);
          Cartoon.cosmicArt.drawPilot(ctx,{ x:0,y:0,hero:id,hp:5 },0);
          element('span',hero.name,card);
          card.setAttribute('aria-pressed',String(current === id));
        });
      });
      if (developer) {
        const debug = element('div','',panel,'cosmic-row');
        const stage = element('select','',debug);
        stage.setAttribute('aria-label','Бос');
        bosses.forEach((boss,index) => { element('option',boss.name,stage).value = index; });
        stage.value = debugStage;
        stage.onchange = () => { debugStage = Number(stage.value); };
        const energy = element('select','',debug);
        energy.setAttribute('aria-label','Рівень зброї');
        weapons.forEach((weapon,index) => { element('option','Зброя '+(index+1),energy).value = weapon.energy; });
        energy.value = debugEnergy;
        energy.onchange = () => { debugEnergy = Number(energy.value); };
        button(debug,'Тест боса',() => {
          start({ ...defaults(), heroes: selection, stage: debugStage, energy: debugEnergy },false);
          // Advance just the wave schedule; boss and hazards still run normally.
          game.skipToBoss();
        });
      }
      const actions = element('div','',panel,'cosmic-row');
      button(actions,'▶ Грати',() => start({ ...defaults(), heroes: selection }), 'cosmic-primary');
      if (checkpoint) button(actions,'↪ Продовжити',() => start(checkpoint));
    }

    function renderPanel() {
      panel.replaceChildren();
      const status = game?.state.status ?? 'menu';
      const show = paused || status !== 'fight';
      panel.hidden = !show;
      screen.classList.toggle('cosmic-menu',status === 'menu');
      screen.classList.toggle('cosmic-overlay',show);
      pauseButton.hidden = show;
      renderedStatus = status;
      if (status === 'menu') {
        menu();
        return;
      }
      if (!show) {
        if (panel.contains(document.activeElement)) document.activeElement.blur();
        canvas.focus({ preventScroll:true });
        return;
      }
      const text = paused ? 'Пауза' : { lost:'Спробуємо ще!', cleared:'Етап пройдено!', won:'Космос урятовано!' }[status];
      element('h2',text,panel);
      const actions = element('div','',panel,'cosmic-row');
      const state = game.state;
      const next = {
        stage: state.stage, energy: state.energy, score: state.score, laserCharges:state.laserCharges,
        heroes: state.players.map(player => player.hero), muted, claimed:[...game.claimed]
      };
      if (paused) button(actions,'▶ Продовжити',() => setPause(false),'cosmic-primary');
      else if (status === 'lost') button(actions,'↻ Повторити етап',() => start(next,!debugRun),'cosmic-primary');
      else if (status === 'cleared') button(actions,'▶ Наступний етап',() => start({ ...next, stage: next.stage+1, claimed:[] },!debugRun),'cosmic-primary');
      else button(actions,'✦ Новий політ',() => start({ ...defaults(), heroes:next.heroes }),'cosmic-primary');
      button(actions,'‹ Вибір героїв',showMenu);
      if (!paused) element('p','✦ '+state.score,panel);
    }

    let debugRun = false;
    function updateHud() {
      const state = game?.state;
      const live = state?.status === 'fight' && !paused;
      readout.hidden = !state;
      bossReadout.hidden = !state?.boss;
      pilotHud.hidden = !live;
      notice.hidden = !live || state.time >= state.noticeUntil;
      if (!state) return;
      const rank = level(state.energy);
      const next = weapons[rank+1];
      weaponText.textContent = '◆ Зброя '+(rank+1)+' · '+state.score;
      weaponBar.max = next ? next.energy-weapons[rank].energy : 1;
      weaponBar.value = next ? state.energy-weapons[rank].energy : 1;
      if (state.boss) {
        bossName.textContent = bosses[state.stage].name;
        bossBar.max = state.boss.max;
        bossBar.value = Math.max(0,state.boss.hp);
      }
      notice.textContent = state.notice;
      pilots.forEach(({card,hp,power,laser},index) => {
        const player = state.players[index];
        card.hidden = !player;
        if (!player) return;
        const hearts = '♥'.repeat(player.hp)+'♡'.repeat(maxHealth-player.hp);
        const rowLength = maxHealth/2;
        hp.textContent = player.hp ? hearts.slice(0,rowLength)+'\n'+hearts.slice(rowLength) : '✦ Іскра';
        hp.setAttribute('aria-label',player.hp ? 'Життя: '+player.hp+' з '+maxHealth : 'Іскра');
        power.textContent = heroes[player.hero].icon;
        power.setAttribute('aria-label','Суперсила: Гравець '+(index+1));
        power.disabled = !player.hp || player.cooldown > 0;
        laser.hidden = state.laserCharges === null;
        laser.textContent = '✦ Лазер '+(state.laserCharges ?? 0);
        laser.disabled = !player.hp || !state.laserCharges || state.laserCooldown > 0;
        laser.style.setProperty('--charge',Math.round((1-state.laserCooldown/laserCooldown)*100)+'%');
        power.style.setProperty('--charge',Math.round((1-player.cooldown/15)*100)+'%');
      });
    }

    function pointerPoint(event) {
      const rect = canvas.getBoundingClientRect();
      const scale = Math.min(rect.width/width,rect.height/height);
      return {
        x: (event.clientX-rect.left-(rect.width-width*scale)/2)/scale,
        y: (event.clientY-rect.top-(rect.height-height*scale)/2)/scale
      };
    }
    on(canvas,'pointerdown',event => {
      const state = game?.state;
      if (paused || state?.status !== 'fight' || event.button !== 0) return;
      const point = pointerPoint(event);
      const occupied = new Set(Array.from(touches.values(),touch => touch.index));
      let index = -1;
      let nearest = Infinity;
      state.players.forEach((player,candidate) => {
        if (!player.hp || occupied.has(candidate)) return;
        const distance = Math.hypot(point.x-player.x,point.y-47-player.y);
        if (distance < nearest) {
          index = candidate;
          nearest = distance;
        }
      });
      if (index === -1) return;
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      touches.set(event.pointerId,{ index,x:point.x,y:point.y-47 });
    });
    on(canvas,'pointermove',event => {
      const touch = touches.get(event.pointerId);
      if (touch) {
        const point = pointerPoint(event);
        touch.x = point.x;
        touch.y = point.y-47;
      }
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) {
      on(canvas,event,({pointerId}) => touches.delete(pointerId));
    }
    const bindings = [
      ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'],
      ['KeyA','KeyD','KeyW','KeyS']
    ];
    on(window,'keydown',event => {
      if (game?.state.status !== 'fight') return;
      if (['Escape','KeyP'].includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) setPause(!paused);
        return;
      }
      if (!paused && ['KeyL','KeyF'].includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) game.fireLaser(event.code === 'KeyL' ? 0 : 1);
        return;
      }
      if (paused || (['Enter','Space'].includes(event.code) && event.target.closest?.('button, select, a'))) return;
      if (bindings.flat().includes(event.code) || ['Enter','Space'].includes(event.code)) {
        event.preventDefault();
        keys.add(event.code);
        if (!event.repeat && event.code === 'Enter') game.superpower(0);
        if (!event.repeat && event.code === 'Space') game.superpower(1);
      }
    });
    on(window,'keyup',event => keys.delete(event.code));
    on(window,'blur',clearInput);
    on(document,'visibilitychange',() => {
      if (document.hidden) setPause(true);
    });

    function update(dt) {
      if (game && !paused && game.state.status === 'fight') {
        const state = game.state;
        const inputs = state.players.map((player,index) => {
          const touch = Array.from(touches.values()).find(item => item.index === index);
          if (touch) return touch;
          const [left,right,up,down] = bindings[index];
          const dx = Number(keys.has(right))-Number(keys.has(left));
          const dy = Number(keys.has(down))-Number(keys.has(up));
          if (dx || dy) return { x:player.x+dx*100, y:player.y+dy*100 };
        });
        game.step(dt,inputs);
        if (!debugRun && state.status === 'fight' && (checkpoint.energy !== state.energy || checkpoint.score !== state.score || checkpoint.laserCharges !== state.laserCharges)) {
          checkpoint = { ...checkpoint, energy:state.energy, score:state.score, laserCharges:state.laserCharges, claimed:[...game.claimed] };
          save(storage,checkpoint);
        }
        if (renderedStatus !== state.status) {
          clearInput();
          if (state.status === 'cleared' && !debugRun) {
            checkpoint = {
              heroes: selection.slice(), stage: state.stage+1, energy: state.energy, score: state.score, laserCharges:state.laserCharges, muted, claimed:[]
            };
            save(storage,checkpoint);
          } else if (state.status === 'won' && !debugRun) {
            checkpoint = null;
            try { storage.removeItem('cosmic-defender-v1'); } catch { /* Optional. */ }
          } else if (state.status === 'lost' && !debugRun) {
            checkpoint = { heroes:selection.slice(), stage:state.stage, energy:state.energy, score:state.score, laserCharges:state.laserCharges, muted, claimed:[...game.claimed] };
            save(storage,checkpoint);
          }
          renderPanel();
        }
      }
      updateHud();
    }

    updateSound();
    renderPanel();
    updateHud();
    return {
      update, clearInput, setActive(enabled) { if (!enabled) setPause(true); },
      apply(state) {
        const clip = state.custom.find(item => item.id === cue.id);
        if (clip && game) clip.game = { ...game.state, shield:game.protectedBoss() };
      },
      dispose() {
        clearInput();
        abort.abort();
        hud.remove();
        panel.remove();
        main.classList.remove('cosmic-mode');
        screen.classList.remove('cosmic-menu','cosmic-overlay');
      }
    };
  };

  Cartoon.scenes.add('cosmicDefender',draw);
})();
