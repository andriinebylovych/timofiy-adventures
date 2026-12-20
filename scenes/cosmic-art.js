'use strict';

(() => {
  const { ellipse, rounded, gradient } = Cartoon;
  const { bosses, heroes, level } = Cartoon.cosmicCombat;
  const palettes = ['#7255c0','#3151a0','#7a465a','#a45641','#207068','#51488a','#a26b32','#276959','#873e79'];
  const pose = { stride: 0, arms: 0, head: 0, mouth: 0, wheel: 0, lean: 0, reach: 0 };
  function ring(ctx,x,y,rx,ry,fill,stroke) {
    ellipse(ctx,x,y,rx,ry,fill);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  const stars = Array.from({ length: 96 }, (_,i) => ({
    x: i*473.7%1280, y: i*137.9%720, size: 1+i%4*.6
  }));
  const crystal = (ctx,x,y,r,color) => {
    ctx.beginPath();
    ctx.moveTo(x,y-r);
    ctx.lineTo(x+r*.65,y);
    ctx.lineTo(x,y+r);
    ctx.lineTo(x-r*.65,y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#efffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  function sprite(ctx,id,x,y,scale,actor,time) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    Cartoon.characters.get(id).draw(ctx,{ pose,...actor },time);
    ctx.restore();
  }

  function drawPilot(ctx,player,time) {
    const color = heroes[player.hero].color;
    if (!player.hp) {
      crystal(ctx,player.x,player.y,19+Math.sin(time*7)*5,'#e5fdff');
      return;
    }
    const x = player.x;
    const y = player.y;
    const morph = player.hero === 1 && player.power > 0;
    const flame = 16+Math.sin(time*21)*7;
    ellipse(ctx,x,y+21,30,15,'#164b7677');
    ellipse(ctx,x,y+23,10,flame,color);
    if (player.guard > 0 || player.shield > 0 || player.glow > 0 || player.power > 0) {
      const r = player.hero === 0 && player.power > 0 ? 81 : 50;
      ring(ctx,x,y,r,r,color+'28',color);
    }
    if (!player.hero) sprite(ctx,'guardianSkeleton',x,y+30,.27,{ variant:'gold' },time);
    else if (morph) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(-Math.PI/2);
      sprite(ctx,'rocket',0,0,.55,{ color, pose:{ ...pose, thrust:1 } },time);
      ctx.restore();
    } else sprite(ctx,'transformer',x,y+26,.4,{ color },time);
  }

  function arena(ctx,game) {
    const { stage, time } = game;
    const tint = palettes[stage];
    ctx.fillStyle = gradient(ctx,0,0,1280,720,['#0c122d',tint,'#0b1430']);
    ctx.fillRect(0,0,1280,720);
    for (const star of stars) ellipse(ctx,star.x,(star.y+time*(22+star.size*12))%720,star.size,star.size*1.8,'#d9f5ff92');
    ellipse(ctx,1030,198,126,126,gradient(ctx,940,90,1120,310,[tint,'#161936']));
    ctx.save();
    ctx.translate(1030,198);
    ctx.rotate(-.27);
    ctx.strokeStyle = '#e5cdff55';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0,0,182,36,0,0,Math.PI*2);
    ctx.stroke();
    ctx.restore();
  }

  function hazard(ctx,boss,id) {
    const a = boss.attack;
    if (!a) return;
    const live = a.age >= 1;
    const warning = live ? '#fff2aa' : '#ffbd76';
    const lane = (x,w,y = 0) => {
      ctx.fillStyle = live ? '#ffe8af9c' : '#ff815b44';
      ctx.fillRect(x-w/2,y,w,720-y);
      ctx.strokeStyle = warning;
      ctx.lineWidth = 3;
      ctx.strokeRect(x-w/2,y,w,720-y);
    };
    if (id === 'letter' && !live) lane(a.lanes[0],168,142);
    if (id === 'sun') {
      if (!live) a.lanes.forEach(x => lane(x,102,155));
      else if (a.lanes[Math.floor((a.age-1)/.45)] !== undefined) lane(a.lanes[Math.floor((a.age-1)/.45)],102,155);
    }
    if (id === 'warden' && !live) {
      let edge = 0;
      for (const gap of a.gaps) {
        lane((edge+gap-125)/2,gap-125-edge,198);
        ctx.fillStyle = '#83ffe44a';
        ctx.fillRect(gap-125,198,250,522);
        edge = gap+125;
      }
      lane((edge+1280)/2,1280-edge,198);
    }
    for (const zone of a.zones) {
      if (a.age > 1.32) continue;
      ring(ctx,zone.x,zone.y,zone.r,zone.r,live ? '#ffae6cab' : '#ff83512f',warning);
      if (!live) ellipse(ctx,zone.x,zone.y,Math.max(1,zone.r*a.age),Math.max(1,zone.r*a.age),'#ffad6960');
    }
    if (['double','doubleRival','crab','bones','ghost'].includes(id) && !live) {
      ring(ctx,boss.x,boss.y,88+a.age*22,85+a.age*22,'#ff9c4329',warning);
    }
  }

  function drawBoss(ctx,boss,config,game,shield) {
    const { id,color } = config;
    const { x,y } = boss;
    if (shield && id === 'bones') ring(ctx,x,y,94,93,'#9feeff38','#a4f6ff');
    ctx.save();
    if (shield && id === 'ghost') ctx.globalAlpha = .21+.08*Math.sin(game.time*5);
    if (id === 'letter' || id === 'double' || id === 'doubleRival') {
      if (id === 'letter') sprite(ctx,'guardianLetter',x,y+72,.9,{ color, heads: 1 },game.time);
      else {
        for (const dx of [-50,50]) sprite(ctx,'guardianLetter',x+dx,y+70,id === 'doubleRival' ? .88 : .72,{ color, heads: 1, eyeColor: dx < 0 ? '#ffde85' : '#79edff' },game.time);
      }
    } else if (id === 'bones' || id === 'ghost') {
      sprite(ctx,'guardianSkeleton',x,y+83,.65,{ variant: id === 'ghost' ? 'frost' : 'bone' },game.time);
    } else {
      ctx.translate(x,y);
      if (id === 'sun') {
        for (let i = 0; i < 16; i++) {
          ctx.save();
          ctx.rotate(i*Math.PI/8 + game.time*.13);
          ellipse(ctx,0,-75,10,24,'#ff9e5c');
          ctx.restore();
        }
        ellipse(ctx,0,0,69,69,gradient(ctx,-50,-60,35,60,['#fff39d',color,'#c86345']));
        for (let i = 0; i < 10; i++) {
          const angle = i*Math.PI/5;
          const lit = boss.attack && (i === boss.turn%10 || i === (boss.turn+4)%10);
          ellipse(ctx,Math.cos(angle)*47,Math.sin(angle)*47,8,11,lit ? '#fffde5' : '#743b74');
        }
        ellipse(ctx,0,15,17,10,'#853d5d');
      } else if (id === 'crab') {
        for (const side of [-1,1]) {
          ctx.save();
          ctx.scale(side,1);
          for (let i = 0; i < 3; i++) rounded(ctx,24,6+i*14,62,11,5,'#315967',color);
          ring(ctx,71,-21,29,23,'#386773',color);
          rounded(ctx,63,-51,17,24,7,color);
          ctx.restore();
        }
        ring(ctx,0,0,59,45,'#244052',color);
        for (const dx of [-19,19]) ellipse(ctx,dx,-9,7,9,'#e2fff2');
        crystal(ctx,0,23,13,color);
      } else if (id === 'warden') {
        rounded(ctx,-67,-13,134,80,15,'#162d43','#68b6b8',3);
        for (const side of [-1,1]) {
          rounded(ctx,side*64-21,-18,42,82,10,'#29465f',color,3);
          ctx.save();
          ctx.scale(side,1);
          rounded(ctx,36,-62,40,19,5,color);
          rounded(ctx,55,-79,22,22,4,color);
          ctx.restore();
        }
        rounded(ctx,-49,-63,98,62,10,'#25475c','#66b4b9',4);
        for (const dx of [-26,26]) rounded(ctx,dx-9,-43,18,11,3,color);
        for (const dx of [-21,0,21]) rounded(ctx,dx-5,9,10,36,3,color);
      } else {
        for (const dx of [-64,64]) {
          ring(ctx,dx,19,22,22,'#5d4776',color);
          ellipse(ctx,dx,-7,7,9,'#ffdd8d');
        }
        ring(ctx,0,0,57,60,'#463b6c',color);
        ctx.strokeStyle = '#f0a364';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(6,-55);
        ctx.quadraticCurveTo(11,-82,39,-78);
        ctx.stroke();
        crystal(ctx,44,-77,16,'#ffb369');
        for (const dx of [-21,21]) ellipse(ctx,dx,-12,9,13,'#ffdc9c');
        rounded(ctx,-16,16,32,12,6,'#241b3b');
      }
    }
    ctx.restore();
  }

  function draw(ctx,game) {
    arena(ctx,game);
    const { boss } = game;
    const config = bosses[game.stage];
    if (boss) hazard(ctx,boss,config.id);
    for (const enemy of game.enemies) {
      ctx.save();
      ctx.translate(enemy.x,enemy.y);
      ctx.scale(1.6,1.6);
      const colors = ['#8df1b3','#bba8ff','#ff957b','#f5c660','#ff9070'];
      const color = colors[enemy.type];
      if (enemy.warning > 0) ring(ctx,0,0,35+enemy.warning*8,35+enemy.warning*8,'#ffaf422a',color);
      const span = [25,30,34,35,40][enemy.type];
      ctx.beginPath();
      ctx.moveTo(0,24);
      ctx.lineTo(-span,-13);
      ctx.lineTo(-span,-22);
      ctx.lineTo(-10,-17);
      ctx.lineTo(10,-17);
      ctx.lineTo(span,-22);
      ctx.lineTo(span,-13);
      ctx.closePath();
      ctx.fillStyle = ['#314357','#473858','#55404b','#465a72','#39404d'][enemy.type];
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (enemy.type >= 3) {
        rounded(ctx,-16,-19,32,34,6,'#28354b',color);
        for (const side of [-1,1]) rounded(ctx,side*20-5,-15,10,15,3,'#a1b8ca');
      }
      if (enemy.type === 4) {
        for (const side of [-1,1]) {
          rounded(ctx,side*26-6,-22,12,25,3,'#c2ccdc',color);
        }
        rounded(ctx,-12,-16,24,30,4,'#6a4141',color);
      }
      rounded(ctx,-5,-22,10,35,4,'#8295a8');
      rounded(ctx,-span*.55,-24,span*1.1,3,1.5,color);
      for (const side of [-1,1]) {
        ellipse(ctx,side*(span-5),-14,3,3,color);
        if (enemy.type === 2) rounded(ctx,side*14-3,-12,6,15,2,color);
      }
      ctx.restore();
    }
    if (boss) drawBoss(ctx,boss,config,game,game.shield);
    if (game.laser) {
      const { x,y,remaining } = game.laser;
      ctx.save();
      ctx.globalAlpha = remaining/.45;
      ctx.fillStyle = gradient(ctx,x-83,0,x+83,0,['#50dfff25','#e9ffff','#50dfff25']);
      ctx.fillRect(x-83,0,166,y);
      ctx.fillStyle = '#f5ffff';
      ctx.fillRect(x-10,0,20,y);
      ctx.restore();
    }
    for (const shot of game.shots) {
      if (level(game.energy) === 5) ellipse(ctx,shot.x,shot.y+16,shot.size*.6,24,shot.color+'55');
      ellipse(ctx,shot.x,shot.y,shot.size*.65,shot.size+4,shot.color);
      ellipse(ctx,shot.x,shot.y-2,shot.size*.28,shot.size*.64,'#f8ffff');
    }
    for (const bullet of game.bullets) {
      if (bullet.kind === 'wave') ring(ctx,bullet.x,bullet.y,25,7,'#64e9e3','#d4ffff');
      else if (bullet.kind === 'bone') {
        rounded(ctx,bullet.x-5,bullet.y-11,10,22,4,'#ffe5ba');
        for (const dx of [-4,4]) for (const dy of [-8,8]) ellipse(ctx,bullet.x+dx,bullet.y+dy,5,5,'#ffe5ba');
      } else ring(ctx,bullet.x,bullet.y,10,10,'#ff846b','#ffdeb3');
    }
    for (const drop of game.drops) {
      if (drop.kind === 'gem') crystal(ctx,drop.x,drop.y,17+Math.sin(game.time*7)*2,'#73f9e9');
      else {
        const bomb = drop.kind === 'bomb';
        const radius = bomb ? 32 : 27;
        ring(ctx,drop.x,drop.y,radius,radius,bomb ? '#7a3c29' : '#35265c',bomb ? '#ffd383' : '#fdedff');
        ctx.font = 'bold 32px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = drop.kind === 'heart' ? '#ff879f' : '#ffcaaa';
        ctx.fillText({ heart:'♥', shield:'⬟', turbo:'ϟ', bomb:'💣' }[drop.kind],drop.x,drop.y+10);
      }
    }
    game.players.forEach((player,i) => {
      if (game.players.length === 2) {
        const color = i ? '#e9acff' : '#95ffd7';
        ring(ctx,player.x,player.y,41,43,color+'30',color);
        ctx.fillStyle = color;
        ctx.font = '900 23px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(String(i+1),player.x,player.y+54);
      }
      drawPilot(ctx,player,game.time);
    });
    for (const spark of game.sparks) {
      ctx.globalAlpha = 1-spark.age/.26;
      for (let i = 0; i < 6; i++) {
        const angle = i*Math.PI/3;
        const r = 10+120*spark.age;
        ellipse(ctx,spark.x+Math.cos(angle)*r,spark.y+Math.sin(angle)*r,3,3,spark.color);
      }
    }
    ctx.globalAlpha = 1;
  }

  Cartoon.cosmicArt = { draw, drawPilot };
})();
