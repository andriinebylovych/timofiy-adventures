'use strict';

(() => {
  const { ellipse, rounded, gradient } = Cartoon;

  function polygon(ctx, color, points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fill();
  }

  function windowFrame(ctx, x, y, width, height) {
    rounded(ctx,x-7,y-7,width+14,height+14,8,'#854b57');
    rounded(ctx,x,y,width,height,4,gradient(ctx,x,y,x,y+height,['#495b82','#ddac86']));
    ctx.fillStyle = '#f3d09b';
    ctx.fillRect(x + width / 2 - 3,y,6,height);
    ctx.fillRect(x,y + height / 2,width,5);
  }

  Cartoon.backgrounds.add('guardianGarden',(ctx,time,state) => {
    ctx.fillStyle = gradient(ctx,0,0,0,625,['#333062','#a66c93','#ffd0a0']);
    ctx.fillRect(0,0,1280,720);
    ellipse(ctx,1060,145,80,80,'#ffdcb48c');
    for (let index = 0; index < 20; index++) {
      const x = (index * 221 + 26) % 1280;
      const y = 28 + index * 47 % 203;
      ellipse(ctx,x,y,2,2,'#fff2d2a0');
    }
    for (let hill = 0; hill < 6; hill++) {
      ellipse(ctx,hill * 300 - (state.camera.x - 640) * .12,490 + hill % 3 * 33,275,155,'#5f627c');
      ellipse(ctx,hill * 280 + 90,573,241,112,'#6d8a82');
    }
    ctx.save();
    ctx.translate(640,360);
    ctx.scale(state.camera.zoom,state.camera.zoom);
    ctx.translate(-state.camera.x,-state.camera.y);
    ctx.fillStyle = gradient(ctx,0,545,0,720,['#55796d','#264c58']);
    ctx.fillRect(-1200,552,3800,800);
    ellipse(ctx,576,632,570,29,'#d3aa7b80');
    for (let index = 0; index < 76; index++) {
      const x = index * 97 % 1540 - 100;
      const y = index * 137 % 155 + 565;
      ellipse(ctx,x,y,4 + index % 8,2,index % 5 ? '#82a894' : '#eac585');
    }
    rounded(ctx,151,411,324,203,15,'#ebae78','#633a52');
    for (let y = 445; y < 606; y += 22) {
      ctx.fillStyle = '#9b574034';
      ctx.fillRect(155,y,316,3);
    }
    rounded(ctx,222,315,36,84,4,'#a26464');
    polygon(ctx,'#663b65',[[121,427],[304,282],[502,427]]);
    polygon(ctx,'#a75d78',[[140,413],[304,291],[479,413]]);
    for (let row = 0; row < 6; row++) {
      const y = 321 + row * 17;
      ctx.fillStyle = '#79415f';
      ctx.fillRect(304 - (y - 291) * 1.29,y,(y - 291) * 2.66,3);
    }
    rounded(ctx,193,493,65,119,21,'#734f67');
    ellipse(ctx,243,557,4,4,'#ffd082');
    windowFrame(ctx,320,455,125,94);
    rounded(ctx,313,550,139,11,5,'#784b61');
    ctx.restore();
  });

  Cartoon.backgrounds.add('guardianKitchen',(ctx,time,state) => {
    ctx.fillStyle = '#984e62';
    ctx.fillRect(0,0,1280,720);
    ctx.save();
    ctx.translate(640,360);
    ctx.scale(state.camera.zoom,state.camera.zoom);
    ctx.translate(-state.camera.x,-state.camera.y);
    ctx.fillStyle = gradient(ctx,0,0,0,530,['#a96070','#ffcd9b']);
    ctx.fillRect(-300,-250,1900,800);
    ctx.fillStyle = '#a16766';
    ctx.fillRect(-300,517,1900,400);
    for (let index = 0; index < 15; index++) {
      polygon(ctx,'#74476177',[[index*88,517],[index*108-110,780],[index*108-106,780],[index*88+3,517]]);
    }
    windowFrame(ctx,852,164,246,264);
    rounded(ctx,831,426,288,14,5,'#77445b');
    for (const [x,y] of [[881,206],[956,248],[1036,196],[1069,270]]) ellipse(ctx,x,y,2,2,'#fff0d1');
    rounded(ctx,114,205,204,108,11,'#874d65');
    rounded(ctx,123,214,186,89,6,'#ffd59d');
    polygon(ctx,'#997e90',[[127,298],[174,241],[220,298],[252,249],[304,298]]);
    ellipse(ctx,264,235,15,15,'#df956d');
    rounded(ctx,549,-94,8,251,4,'#6f4b61');
    ellipse(ctx,553,190,99,55,'#ffe7ae40');
    polygon(ctx,'#a65c68',[[520,135],[586,135],[621,180],[485,180]]);
    ellipse(ctx,553,180,68,11,'#ffe6b3');
    for (const x of [410,570,730]) {
      rounded(ctx,x-29,389,58,141,12,'#795168');
      rounded(ctx,x-31,486,62,15,6,'#603d5a');
    }
    rounded(ctx,344,484,38,91,10,'#70475b');
    rounded(ctx,766,484,38,91,10,'#70475b');
    ctx.restore();
  });

  Cartoon.scenes.add('soupTable',(ctx,cue) => {
    ellipse(ctx,575,489,282,47,'#70475b');
    ellipse(ctx,575,480,282,39,'#c98a70');
    for (const x of [435,595,755]) {
      ellipse(ctx,x,481,30,12,'#73475f');
      ellipse(ctx,x,475,30,11,'#fff0bd');
      ellipse(ctx,x,476,21,7,'#df913c');
      if (cue.meal === 'pasta') {
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#ffe2a0';
        for (let noodle = 0; noodle < (cue.lastServing ? 3 : 6); noodle++) {
          const offset = noodle * 3;
          ctx.beginPath();
          ctx.moveTo(x - 12 + offset,475 - noodle % 2 * 3);
          ctx.bezierCurveTo(x - 17 + offset,467,x - 3 + offset,483,x + offset,474);
          ctx.stroke();
        }
      }
      for (let index = 0; index < 3; index++) {
        ellipse(ctx,x - 10 + index * 10 + Math.sin(cue.age * 2 + index) * 4,457 - index * 6,3,8,'#fff1d17a');
      }
    }
  });
})();
