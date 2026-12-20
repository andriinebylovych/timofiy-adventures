'use strict';

(() => {
  const { width,height,heroes,weapons,bosses,laserConfig,maxHealth,level,defaults,readSave,save,battle } = Cartoon.cosmicCombat;
  const { modules,rewards,options,choose,combos,giant } = Cartoon.cosmicUpgrades;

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
    let pending = null;
    const settings = Cartoon.cosmicAudio.settings(storage,checkpoint?.muted);
    let selection = checkpoint?.heroes.slice() ?? [0];
    let game = null;
    let paused = false;
    let renderedStatus = '';
    const touches = new Map();
    const keys = new Set();
    const developer = new URLSearchParams(location.search).has('cosmic-dev');
    let debugStage = 0;
    let debugEnergy = 0;
    let debugPhase = 0;
    const debugModules = {};
    let debugEncounter = 'boss';
    let debugGiant = false;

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
      node.onclick = () => { mixer.unlock(); mixer.emit('ui_click'); action(); };
      return node;
    };
    const toolbar = element('div','',hud,'cosmic-tools');
    const pauseButton = button(toolbar,'Ⅱ',() => setPause(true));
    pauseButton.setAttribute('aria-label','Пауза');
    const audioCaption = element('output','',hud,'cosmic-voice-caption');
    audioCaption.hidden = true;
    const mixer = Cartoon.cosmicAudio.mixer(controls.audioAssets ?? {},settings,audioCaption);
    const settingsPanel = element('div','',hud,'cosmic-settings');
    settingsPanel.hidden = true;
    const settingsButton = button(toolbar,'⚙',() => {
      settingsPanel.hidden = !settingsPanel.hidden;
      settingsButton.setAttribute('aria-expanded',String(!settingsPanel.hidden));
    });
    settingsButton.setAttribute('aria-label','Налаштування');
    settingsButton.setAttribute('aria-expanded','false');
    function configure() {
      if (game) game.state.autoLaser = settings.auto;
      try { storage.setItem('cosmic-settings-v1',JSON.stringify(settings)); } catch { /* Optional. */ }
      mixer.update();
    }
    for (const [key,title] of [['auto','Автолазер'],['effects','Звуки'],['voice','Голос']]) {
      const row = element('label','',settingsPanel);
      const toggle = element('input','',row);
      toggle.type = 'checkbox';
      toggle.checked = settings[key];
      element('span',title,row);
      on(toggle,'change',() => { settings[key] = toggle.checked; configure(); });
      if (key === 'auto') continue;
      const volumeKey = key === 'effects' ? 'fxVolume' : 'voiceVolume';
      const volume = element('input','',row);
      volume.type = 'range';
      volume.max = 1;
      volume.step = .05;
      volume.value = settings[volumeKey];
      volume.setAttribute('aria-label',title+': гучність');
      on(volume,'input',() => { settings[volumeKey] = Number(volume.value); configure(); });
    }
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
    const laserStatus = element('small','',readout);
    const laserTime = element('span','',readout,'cosmic-laser-ring');
    laserTime.setAttribute('role','progressbar');
    laserTime.setAttribute('aria-label','Готовність лазера');
    const supportStatus = element('small','',readout);
    const weaponBar = element('progress','',readout);
    weaponBar.setAttribute('aria-label','Енергія до наступного рівня зброї');
    const moduleRow = element('div','',readout,'cosmic-module-row');
    const moduleIcons = Object.entries(modules).map(([id,spec]) => {
      const item = element('span',spec.icon,moduleRow);
      item.title = spec.name;
      return [id,spec.icon,item];
    });
    const giantBar = element('progress','',readout,'cosmic-giant');
    giantBar.max = giant.duration;
    giantBar.setAttribute('aria-label','Час гігантської сили');
    const bossReadout = element('div','',hud,'cosmic-boss');
    const bossName = element('strong','',bossReadout);
    const bossMeter = element('div','',bossReadout,'cosmic-boss-meter');
    const bossBar = element('progress','',bossMeter);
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
        if (!paused && game?.fireLaser(index)) saveLive();
      },'cosmic-laser');
      laser.setAttribute('aria-label','Суперлазер: Гравець '+(index+1));
      return { card,hp,power,laser };
    });

    function supplies(state) {
      return {laserCharges:state.laserCharges,laserDelay:state.laserDelay,
        support:state.support,supportShield:state.supportShield,legacyOverflow:state.legacyOverflow};
    }

    function saveLive() {
      if (!game || !checkpoint || pending || debugRun || game.state.status !== 'fight') return;
      const state = game.state;
      checkpoint = { ...checkpoint,...supplies(state),energy:state.energy,score:state.score,
        activeTime:state.activeTime,giantAt:state.giantAt,health:state.players.map(pilot => pilot.hp),claimed:[...game.claimed] };
      save(storage,checkpoint);
    }

    function clearInput() {
      for (const pointer of touches.keys()) {
        if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      }
      touches.clear();
      keys.clear();
    }

    function start(data,persist = true) {
      mixer.stop();
      mixer.unlock();
      settingsPanel.hidden = true;
      debugRun = !persist;
      pending = null;
      clearInput();
      if (persist) {
        const { boost,newCombo,...persistent } = data;
        checkpoint = { ...persistent };
        save(storage,checkpoint);
      }
      selection = data.heroes.slice();
      game = battle({...data,autoLaser:settings.auto},mixer.emit);
      if (!data.activeTime) mixer.emit('game_start');
      paused = false;
      renderedStatus = '';
      renderPanel();
    }

    function showMenu() {
      saveLive();
      mixer.stop();
      clearInput();
      pending = null;
      game = null;
      paused = false;
      renderPanel();
    }

    function setPause(value) {
      if (game?.state.status !== 'fight') return;
      clearInput();
      paused = value;
      if (paused) { saveLive(); mixer.stop(); }
      else mixer.unlock();
      renderPanel();
    }

    function menu() {
      element('h1','Космічний захисник',panel);
      const voiceNote = element('small','Голос залежить від українського голосу на пристрої.',panel);
      voiceNote.className = 'cosmic-voice-note';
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
        const phase = element('select','',debug);
        phase.setAttribute('aria-label','Фаза');
        [0,1,2].forEach(i => { element('option','Фаза '+(i+1),phase).value = i; });
        phase.value = debugPhase;
        phase.onchange = () => { debugPhase = Number(phase.value); };
        for (const [id,spec] of Object.entries(modules)) {
          const control = element('select','',debug);
          control.setAttribute('aria-label',spec.name);
          for (const rank of [0,1,2,3]) element('option',spec.icon+' '+rank,control).value = rank;
          control.value = debugModules[id] ?? 0;
          control.onchange = () => { debugModules[id] = Number(control.value); };
        }
        const encounter = element('select','',debug);
        encounter.setAttribute('aria-label','Подія');
        for (const [id,label] of Object.entries({boss:'Бос',shield:'Захисник',portal:'Портал',wave:'Хвилі'})) {
          element('option',label,encounter).value = id;
        }
        encounter.value = debugEncounter;
        encounter.onchange = () => { debugEncounter = encounter.value; };
        const gold = button(debug,'✦ Золотий бонус',() => {
          debugGiant = !debugGiant;
          gold.setAttribute('aria-pressed',String(debugGiant));
        });
        gold.setAttribute('aria-pressed',String(debugGiant));
        button(debug,'Тест боса',() => {
          start({ ...defaults(), heroes:selection, stage:debugStage, energy:debugEnergy, modules:{...debugModules} },false);
          if (debugEncounter === 'boss') game.skipToBoss(debugPhase);
          else game.debugEncounter(debugEncounter);
          if (debugGiant) game.grantGiant();
        });
      }
      const actions = element('div','',panel,'cosmic-row');
      button(actions,'▶ Грати',() => start({ ...defaults(), heroes: selection }), 'cosmic-primary');
      if (checkpoint) button(actions,'↪ Продовжити',() => {
        if (checkpoint.offer) {
          debugRun = false;
          pending = checkpoint;
          renderPanel();
        } else start(checkpoint);
      });
    }

    function renderPanel() {
      panel.replaceChildren();
      const status = pending ? 'choose' : game?.state.status ?? 'menu';
      const show = paused || status !== 'fight';
      panel.hidden = !show;
      screen.classList.toggle('cosmic-menu',status === 'menu');
      screen.classList.toggle('cosmic-overlay',show);
      pauseButton.hidden = show;
      renderedStatus = status;
      if (status === 'choose') {
        element('h2','Обери покращення',panel);
        const row = element('div','',panel,'cosmic-row');
        const offer = pending;
        for (const id of offer.offer) {
          const config = modules[id] ?? rewards[id];
          const card = button(row,'',() => {
            if (pending !== offer) return;
            const { offer:discarded,...next } = offer;
            if (Object.hasOwn(rewards,id)) next.boost = id;
            else {
              const before = combos(next.modules);
              next.modules = choose(next.modules,id);
              next.newCombo = combos(next.modules).filter(key => !before.includes(key));
            }
            start(next,!debugRun);
          },'cosmic-module');
          card.dataset.module = id;
          element('span',config.icon,card,'cosmic-module-icon');
          element('strong',config.name,card);
          const rank = offer.modules?.[id] ?? 0;
          element('span',Object.hasOwn(rewards,id) ? 'Взяти' : rank ? 'Посилити '+rank+' → '+(rank+1) : 'Додати',card);
        }
        button(panel,'‹ Вибір героїв',showMenu);
        return;
      }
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
        stage: state.stage, energy: state.energy, score: state.score, ...supplies(state), modules:state.modules, activeTime:state.activeTime, giantAt:state.giantAt,
        heroes: state.players.map(player => player.hero), muted:!settings.effects, claimed:[...game.claimed]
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
      for (const [id,icon,item] of moduleIcons) {
        const grade = state.modules[id] ?? 0;
        item.textContent = icon+' '+(grade || '–');
        item.classList.toggle('cosmic-unowned',!grade);
      }
      const rank = level(state.energy);
      const unlocked = state.laserCharges !== null;
      const timer = state.autoLaser ? state.laserDelay : state.laserCooldown;
      const delay = state.autoLaser ? laserConfig.auto : laserConfig.manual;
      laserStatus.textContent = unlocked ? '✦ ×'+state.laserCharges+' · '+(state.autoLaser ? 'Авто' : 'Вручну')+
        (timer > 0 ? '' : !state.laserCharges ? ' · Потрібен кристал' : !game.laserAim() ? ' · Шукає ціль' : ' · Готовий') :
        'Лазер відкриється на рівні '+weapons.length;
      laserTime.hidden = !unlocked;
      laserTime.setAttribute('aria-valuemax',String(delay));
      laserTime.setAttribute('aria-valuenow',String(Math.floor(delay-timer)));
      laserTime.style.setProperty('--readiness',((delay-timer)/delay*100)+'%');
      supportStatus.hidden = !unlocked;
      supportStatus.textContent = '♥ '+state.support+'/'+laserConfig.support+(state.supportShield ? ' · 🛡' : '');
      const next = weapons[rank+1];
      weaponText.textContent = '◆ Зброя '+(rank+1)+' · '+state.score;
      const remaining = Math.max(...state.players.map(player => player.giant));
      giantBar.hidden = remaining <= 0;
      giantBar.value = remaining;
      weaponBar.max = next ? next.energy-weapons[rank].energy : 1;
      weaponBar.value = next ? state.energy-weapons[rank].energy : 1;
      if (state.boss) {
        bossName.textContent = bosses[state.stage].name;
        bossBar.max = state.boss.max;
        bossBar.value = Math.max(0,state.boss.hp);
        bossMeter.style.setProperty('--cut-a',(state.boss.cuts[0]*100)+'%');
        bossMeter.style.setProperty('--cut-b',((state.boss.cuts[1] ?? -1)*100)+'%');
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
        laser.textContent = '✦ ×'+(state.laserCharges ?? 0);
        laser.title = 'Ручний постріл: перезарядка 12 с';
        laser.disabled = !player.hp || !state.laserCharges || state.laserCooldown > 0 || state.laserIntro > 0 || !game.laserAim(index);
        laser.style.setProperty('--charge',Math.round((1-state.laserCooldown/laserConfig.manual)*100)+'%');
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
        if (!event.repeat && game.fireLaser(event.code === 'KeyL' ? 0 : 1)) saveLive();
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
    on(window,'pagehide',saveLive);
    on(document,'visibilitychange',() => {
      if (document.hidden) { setPause(true); mixer.stop(); }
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
        if (!debugRun && checkpoint && (checkpoint.energy !== state.energy || checkpoint.score !== state.score ||
          checkpoint.laserCharges !== state.laserCharges || checkpoint.support !== state.support ||
          checkpoint.supportShield !== state.supportShield || checkpoint.legacyOverflow !== state.legacyOverflow ||
          checkpoint.health?.some((hp,i) => hp !== state.players[i].hp) ||
          checkpoint.giantAt !== state.giantAt || state.activeTime-(checkpoint.activeTime ?? 0) >= 5)) saveLive();
        if (renderedStatus !== state.status) {
          clearInput();
          if (state.status === 'cleared') {
            pending = {
              heroes:selection.slice(), stage:state.stage+1, energy:state.energy, score:state.score,
              ...supplies(state), muted:!settings.effects, claimed:[], modules:state.modules,
              activeTime:state.activeTime, giantAt:state.giantAt, offer:options(state.stage,state.modules)
            };
            if (!debugRun) {
              checkpoint = pending;
              save(storage,checkpoint);
            }
          } else if (state.status === 'won' && !debugRun) {
            checkpoint = null;
            try { storage.removeItem('cosmic-defender-v1'); } catch { /* Optional. */ }
          } else if (state.status === 'lost' && !debugRun) {
            checkpoint = { heroes:selection.slice(), stage:state.stage, energy:state.energy, score:state.score, ...supplies(state), muted:!settings.effects, modules:state.modules, activeTime:state.activeTime, giantAt:state.giantAt, claimed:[...game.claimed] };
            save(storage,checkpoint);
          }
          renderPanel();
        }
      }
      updateHud();
      mixer.update();
    }
    renderPanel();
    updateHud();
    return {
      update, clearInput, setActive(enabled) { if (!enabled) setPause(true); },
      apply(state) {
        const clip = state.custom.find(item => item.id === cue.id);
        if (clip && game) clip.game = { ...game.state, shield:game.protectedBoss(), protector:game.protector };
      },
      dispose() {
        saveLive();
        mixer.stop();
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
