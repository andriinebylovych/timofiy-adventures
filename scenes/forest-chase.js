'use strict';

(() => {
  const {clamp, mix, curve, rounded, ellipse, gradient} = Cartoon;
  const roads = ['Лісова стежка','Місячні пагорби','Дорога додому'];
  const events = [.27,.45,.66,.84];
  Cartoon.sounds.add('roadPush', [[155,380,.14,'triangle',.11]]);
  Cartoon.sounds.add('roadBoost', [[360,1100,.42,'sine',.09]]);
  Cartoon.sounds.add('roadLand', [[195,62,.24,'triangle',.24]]);
  Cartoon.sounds.add('roadWin', [523,659,784,1047].map((f,i)=>[f,f,.36,'sine',.13,i*.14]));

  function race(level, sound) {
    const s = {level, length:1100+level*100, distance:0, gap:85, time:0, extra:0,
      pulse:1, turbo:0, flight:0, landing:0, event:0, finish:0, mode:'run', voice:null};
    let repeat = 0;
    function push() {
      if (s.mode !== 'run' || s.pulse < .12) return;
      s.extra = Math.min(17,s.extra+3.2);
      s.pulse = 0;
      repeat = .3;
      sound('roadPush');
    }
    function step(dt,held) {
      if (s.mode === 'garage') {
        s.finish += dt;
        if (s.finish >= 2.6) { s.mode = 'won'; sound('roadWin'); }
        return;
      }
      if (s.mode !== 'run') return;
      s.time += dt;
      s.pulse += dt;
      repeat -= dt;
      if (held && repeat <= 1e-8) push();
      s.turbo = Math.max(0,s.turbo-dt);
      s.landing = Math.max(0,s.landing-dt);
      if (s.flight > 0) {
        s.flight = Math.max(0,s.flight-dt);
        if (!s.flight) { s.landing = .48; sound('roadLand'); }
      }
      if (s.voice && s.time-s.voice.at > 3) s.voice = null;
      const decay = Math.exp(-.6*dt);
      const travel = (8+(s.turbo ? 9 : 0))*dt + s.extra*(1-decay)/.6;
      s.extra *= decay;
      s.distance += travel;
      s.gap = clamp(s.gap+travel-(s.time<5 ? 8 : 11.5)*dt,0,120);
      if (s.distance >= s.length) s.mode = 'garage';
      else if (!s.gap) s.mode = 'lost';
      else if (s.distance >= events[s.event]*s.length) {
        const turbo = s.event++ % 2 === 0;
        if (turbo) { s.turbo = 2.6; sound('roadBoost'); }
        else s.flight = 1.2;
        s.voice = {at:s.time, id:turbo?'chaseTurbo':'chaseJump',
          text:turbo?'Турбо! Тримайся міцніше!':'Оце так стрибок!'};
        sound(s.voice.id);
      }
    }
    return {s,push,update(dt,held) {
      // Keep repeats and threshold crossings stable at low frame rates.
      const count = Math.ceil(dt*120);
      for (let i=0;i<count;i++) step(dt/count,held);
    }};
  }

  function draw(c,cue) {
    const s = cue.game;
    if (!s) return;
    const ink = '#192044', cream = '#fff3cd', gold = '#ffcb42';
    const box = (...args)=>rounded(c,...args);
    const oval = (...args)=>ellipse(c,...args);
    function path(color,width,...points) {
      c.beginPath();
      for (let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
      if (width) { c.strokeStyle=color; c.lineWidth=width; c.stroke(); }
      else { c.fillStyle=color; c.fill(); }
    }
    c.lineCap = c.lineJoin = 'round';
    const enter = curve(clamp(s.finish/1.55));
    const scroll = s.distance*14+enter*405;
    const pulse = Math.sin(Math.PI*clamp((s.pulse+s.finish)/.29));
    const lift = 420*s.flight*(1.2-s.flight);
    const car = 790+48*s.extra/17+24*pulse+enter*130;
    const sky = [['#19265e','#916bb1','#ffc798'],['#102350','#378cc0','#baf7ef'],['#401d61','#e37488','#ffe39b']][s.level];
    box(0,0,1280,720,0,gradient(c,0,0,0,485,sky));
    for(let i=0;i<66;i++) oval(i*379%1280,i*i*61%294,2+i%2,2+i%2,cream);
    const moon = 1100-s.level*450;
    for(const r of [98,78,58]) oval(moon,141,r,r,r===58?cream:'#fff6bf22');
    for(let j=0;j<3;j++) {
      const color = ['#66568f','#364775','#1b3456'][j];
      const spacing = 240-j*68;
      for(let i=-2;i<16;i++) {
        const x = i*spacing-scroll*[.07,.21,.52][j]%(spacing*3);
        const y = 330+j*51+38*Math.sin(i*2*Math.PI/3);
        oval(x,y+100,spacing*1.45,126,color);
        if(j) {
          box(x-6,y-65,12,155,0,color);
          for(let k=0;k<3;k++) path(color,0,x,y-148+k*48,x-47-k*10,y-27+k*48,x+47+k*10,y-27+k*48);
        }
      }
    }
    box(0,470,1280,250,0,gradient(c,0,470,0,720,['#73729a','#353657','#1b2448']));
    box(0,470,1280,9,0,'#b1e5cf');
    for(let i=-1;i<9;i++) box(i*195-scroll%195,614,116,12,6,'#ffecae');
    const garage = 1030+Math.max(0,s.length-s.distance)*14-enter*405;
    box(garage,193,637,383,18,'#cf5755');
    box(garage+20,217,595,359,8,ink);
    path('#ffb957',0,garage-28,198,garage+312,86,garage+660,198);
    box(garage-28,192,688,23,10,cream);
    const ahead = (events[s.event]*s.length-s.distance)*14;
    if(ahead<420) {
      const x = car+162+ahead;
      if(s.event%2) path(gold,0,x-145,561,x,507,x,561);
      else {
        oval(x,465,62,62,'#ffde5544');
        oval(x,465,47,47,gold);
        path(cream,0,x+12,424,x-26,471,x-4,471,x-13,505,x+28,455,x+6,455);
      }
    }

    // Rudyk: a ginger tabby in a teal racing scarf.
    const stride = s.mode==='ready' ? .77 : Math.sin((s.time+s.finish)*13);
    const cat = mix(car-327-2.65*s.gap,472,enter);
    oval(cat,566,117,14,'#16183377');
    c.save();
    c.translate(cat,548-14*Math.abs(stride));
    const fur = '#ff873a', stripe = '#ad402f';
    path(fur,26,-33,-82,-109,-75,-132,-114,-120,-144);
    path(cream,25,-126,-132,-120,-144);
    for(const side of [-1,1]) {
      const swing = stride*side;
      path(side===1?fur:stripe,27,0,-80,24+36*swing,-42,84*swing,-8-26*Math.max(0,-swing));
      oval(84*swing+7,-8-26*Math.max(0,-swing),24,14,cream);
    }
    oval(0,-105,50,68,fur);
    oval(19,-100,29,47,cream);
    path('#13c6bf',22,13,-157,-80,-172,-131,-157);
    for(const side of [-1,1]) {
      const reach = side===1 ? clamp(1-s.gap/38) : 0;
      const x = mix(22+side*stride*79,137,reach)-pulse*28;
      const y = mix(-94+side*stride*35,-76,reach)-pulse*36;
      path(fur,23,1,-135,x*.5,-111,x,y);
      oval(x,y,21,18,cream);
    }
    for(const side of [-1,1]) {
      const x = 17+side*51;
      path(fur,0,x-29,-225,x+side*23,-289,x+29,-217);
    }
    oval(17,-208,82,66,fur);
    for(const x of [-9,14,37]) path(stripe,0,x-8,-270,x+7,-270,x,-242);
    for(const x of [-4,56]) {
      oval(x,-215,18,22,cream);
      oval(x+7,-214,9,15,ink);
      oval(x+10,-220,3,4,'white');
      oval(x+4,-180,29,20,cream);
    }
    path(ink,0,18,-196,41,-196,30,-184);
    path(ink,4,9,-179,19,-174,30,-183,42,-174,53,-179);
    c.restore();

    oval(car,567,224,21,'#15193788');
    c.save();
    c.translate(car,505-lift);
    c.rotate(-.055*pulse+.13*Math.sin(s.flight*5.24));
    if(s.mode==='run' && (s.pulse<.3 || s.turbo)) {
      for(let i=0;i<5;i++) {
        const a = (s.time*3+i*.21)%1;
        oval(-185-a*176,34-i*8,9+a*22,8+a*13,'#ffd9bd66');
        path(s.turbo?gold:cream,6,-230,-35-i*19,-260-a*143,-35-i*19);
      }
    }
    c.save();
    c.translate(0,-11*pulse+17*s.landing*Math.sin(s.landing*22)+3*Math.sin(scroll*.04));
    box(-192,-218,340,193,61,'#ffb82e');
    box(-180,-205,316,162,48,'#215477');
    for(let i=0;i<3;i++) {
      c.save();
      c.translate(-125+i*101+12*pulse,-102-22*pulse-10*lift/151);
      c.rotate(.23*pulse);
      const skin = ['#ffce99','#bc7045','#ffdcac'][i];
      const shirt = ['#fe666b','#3cdaca','#ae93ff'][i];
      box(-35,1,74,74,26,shirt);
      if(s.flight || s.finish) for(const d of [-1,1]) path(skin,13,d*24,20,d*44,-26);
      oval(0,-34,39,42,['#69324c','#301f36','#bf522d'][i]);
      oval(4,-25,35,34,skin);
      oval(-12,-57,24,12,i===1?ink:'#793746');
      for(const x of [-6,20]) oval(x,-29,4,6,ink);
      path(ink,4,2,-15,10,-10,18,-15);
      c.restore();
    }
    box(-211,-73,426,108,34,'#e16b29');
    box(-210,-88,429,99,35,s.turbo?'#fff178':'#ffbd24');
    box(-204,-52,411,12,6,cream);
    box(-219,-55,33,30,10,'#fe5047');
    box(182,-72,39,35,13,cream);
    path(ink,10,-20,-67,5,-46,-20,-25);
    c.restore();
    for(const x of [-132,136]) {
      c.save(); c.translate(x,14); c.rotate(scroll/48);
      oval(0,0,51,51,ink); oval(0,0,32,32,'#bcdfee');
      for(let i=0;i<5;i++) { c.rotate(Math.PI*2/5); oval(21,0,5,6,'#46668a'); }
      oval(0,0,11,11,gold); c.restore();
    }
    c.restore();
    const shutter = 359*curve(clamp((s.finish-1.55)/.93));
    if(shutter) {
      box(garage+20,217,595,shutter,0,'#4686a8');
      for(let y=24;y<shutter;y+=32) box(garage+20,217+y,595,5,2,'#33668b');
      box(garage+20,210+shutter,595,10,4,gold);
    }
  }

  draw.race = race;
  draw.launchInPlace = true;
  draw.interact = (canvas,cue,controls) => {
    const main = canvas.closest('main');
    const header = main.querySelector('header');
    const footer = main.querySelector('footer');
    const play = main.querySelector('#play');
    const abort = new AbortController();
    const on = (node,type,fn)=>node.addEventListener(type,fn,{signal:abort.signal});
    main.classList.add('road-mode');
    header.append(play);
    const hud = document.createElement('div');
    hud.className = 'road-hud';
    hud.innerHTML = '<strong></strong><progress max="1" aria-label="До гаража"></progress><span></span>';
    canvas.parentElement.before(hud);
    const [title,progress,status] = hud.children;
    const action = document.createElement('button');
    action.className = 'road-action';
    footer.append(action);
    let game = race(0,controls.playSound);
    game.s.mode = 'ready';
    let active = true;
    let pointer = null;
    let space = false;
    function clearInput() { pointer = null; space = false; }
    function ui() {
      const s = game.s;
      const running = s.mode === 'run';
      const label = !active ? 'Пауза' : ({
        ready:'Втеча від кота Рудика', lost:'Спробуй ще!', won:'Ми втекли!'
      })[s.mode] ?? roads[s.level];
      if (title.textContent !== label) title.textContent = label;
      progress.hidden = !running && s.mode !== 'garage';
      progress.value = Math.min(1,s.distance/s.length);
      const hint = s.mode==='ready' ? 'Натискай на людей або тримай кнопку' :
        running ? (s.gap<28?'Кіт близько!':s.gap<80?'Кіт позаду':'Кіт далеко') : '';
      if (status.textContent !== hint) status.textContent = hint;
      const button = !active?'Продовжити':running?'Поштовх!':s.mode==='ready'?'Поїхали!':
        s.mode==='won' && s.level<2?'Наступна дорога':'Ще раз!';
      if(action.textContent!==button) action.textContent = button;
      action.disabled = active && s.mode==='garage';
      action.style.visibility = action.disabled?'hidden':'';
      play.hidden = !running && s.mode!=='garage';
    }
    function start() {
      controls.unlockAudio();
      if (!active) { play.click(); return; }
      const {mode,level} = game.s;
      if(mode==='garage' || mode==='run') return;
      clearInput();
      game = race(mode==='won'?(level+1)%3:level,controls.playSound);
      ui();
    }
    // A release after crossing the finish line must not start the next road.
    let pressedDuringRun = false;
    on(action,'pointerdown',()=>{ pressedDuringRun = active && game.s.mode==='run'; });
    on(action,'click',e=>{
      if(!e.detail || !pressedDuringRun) start();
    });
    function press(e) {
      if(!active || game.s.mode!=='run' || pointer!==null || e.button!==0) return;
      if(e.currentTarget===canvas) {
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX-rect.left)/rect.width;
        const y = (e.clientY-rect.top)/rect.height;
        if(x<.41 || x>.91 || y<.13 || y>.84) return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      game.push();
    }
    for(const node of [canvas,action]) {
      on(node,'pointerdown',press);
      for(const type of ['pointerup','pointercancel','lostpointercapture']) {
        on(node,type,e=>{ if(pointer===e.pointerId) pointer=null; });
      }
    }
    on(window,'keydown',e=>{
      if(e.code!=='Space' || e.target.matches?.('input,a')) return;
      e.preventDefault();
      if(e.repeat || !active) return;
      if(game.s.mode!=='run') start();
      if(game.s.mode==='run') { space=true; game.push(); }
    });
    on(window,'keyup',e=>{ if(e.code==='Space') space=false; });
    function pause() {
      clearInput();
      if(active && !play.hidden) play.click();
    }
    on(window,'blur',pause);
    on(document,'visibilitychange',()=>{ if(document.hidden) pause(); });
    ui();
    return {
      update(dt) {
        if(!active) return;
        game.update(dt,space || pointer!==null);
        ui();
      },
      clearInput,
      setActive(enabled) {
        active = enabled;
        if(!enabled) clearInput();
        else if(game.s.voice) controls.playSound(game.s.voice.id,game.s.time-game.s.voice.at);
        ui();
      },
      apply(state) {
        const clip = state.custom.find(item=>item.id===cue.id);
        if(clip) clip.game = game.s;
        state.caption = game.s.voice;
      },
      dispose() {
        abort.abort();
        hud.remove();
        action.remove();
        play.hidden = false;
        footer.prepend(play);
        main.classList.remove('road-mode');
      }
    };
  };
  Cartoon.scenes.add('forestChase',draw);
})();
