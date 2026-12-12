'use strict';

(() => {
  const { ellipse, gradient, rounded } = Cartoon;
  const blocks = Array.from({ length: 21 }, (_, i) => ({
    x: i * 86 - 210, w: 60 + i * 67 % 28, height: 120 + i * 87 % 205
  }));
  function cloud(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.fillStyle = gradient(ctx,0,-35,0,24,['#fff0db','#e59cb0']);
    ctx.beginPath();
    ctx.moveTo(-87,14);
    ctx.bezierCurveTo(-100,-2,-69,-19,-47,-12);
    ctx.bezierCurveTo(-31,-56,28,-56,44,-19);
    ctx.bezierCurveTo(77,-29,98,-3,85,14);
    ctx.bezierCurveTo(68,29,-71,26,-87,14);
    ctx.fill();
    ctx.restore();
  }
  let cityLayer;
  function drawBuildings(ctx) {
    for (const block of blocks) {
      const y = 470 - block.height * .73;
      ctx.fillStyle = '#726a9c';
      ctx.fillRect(block.x * 1.13,y,block.w,470-y);
      ctx.fillStyle = '#b69abe';
      ctx.fillRect(block.x * 1.13 + 7,y+10,3,90);
    }
    for (const [i,{x,w,height}] of blocks.entries()) {
      const y = 470-height;
      const shade = ['#564e80','#584a74','#49466f','#7d557c'][i%4];
      ctx.fillStyle = gradient(ctx,x,y,x+w,y,['#b583a5',shade,'#373b62']);
      ctx.fillRect(x,y,w,height);
      rounded(ctx,x-4,y-4,w+8,10,3,'#d094a7');
      if (i%4 === 2) {
        ctx.fillStyle = '#61466e';
        ctx.fillRect(x+w*.65,y-39,13,40);
        ellipse(ctx,x+w*.65+7,y-39,4,4,'#ffd191');
      }
      for(let row = y+20; row < 445; row += 30) {
        for(let col = x+11; col < x+w-14; col += 19) {
          const lit = (i+col+row)%5 < 3;
          rounded(ctx,col,row,10,17,3,lit ? '#ffc888' : '#433f69');
          if (lit) ctx.fillRect(col+4,row,1,17);
        }
      }
      rounded(ctx,x+w/2-13,434,26,36,8,'#3a365d');
    }
    ctx.fillStyle = '#b7828d';
    ctx.fillRect(-600,457,2480,43);
    ctx.fillStyle = gradient(ctx,0,493,0,730,['#535874','#262e48']);
    ctx.fillRect(-600,495,2480,450);
    ctx.fillStyle = '#f1b7a3';
    ctx.fillRect(-600,492,2480,6);
    ctx.fillStyle = '#cfacc0';
    ctx.fillRect(-600,639,2480,4);
    for (let x = -500; x < 1800; x += 104) rounded(ctx,x,593,62,5,2,'#f9ce8c');
    for (let x = 1060; x < 1220; x += 24) ctx.fillRect(x,611,12,24);
  }

  Cartoon.backgrounds.add('city', (ctx, time, scene) => {
    ctx.fillStyle = gradient(ctx,0,0,0,520,['#263c75','#896eaa','#ffd2a4']);
    ctx.fillRect(0,0,1280,720);
    ellipse(ctx,1005,155,99,99,'#ffdc9c25');
    ellipse(ctx,1005,155,74,74,'#ffdc9c45');
    ellipse(ctx,1005,155,57,57,'#fff0bb');
    for (let i = 0; i < 6; i++) cloud(ctx,(i*263+time*(9+i))%1580-130,76+i*29%160,.6+i*.09);

    ctx.save();
    const { camera } = scene;
    ctx.translate(640,360);
    ctx.scale(camera.zoom,camera.zoom);
    ctx.translate(-camera.x,-camera.y);
    if (!cityLayer && typeof OffscreenCanvas === 'function') {
      cityLayer = new OffscreenCanvas(2080,720);
      const layer = cityLayer.getContext('2d');
      layer.translate(400,0);
      drawBuildings(layer);
    }
    if (cityLayer) ctx.drawImage(cityLayer,-400,0);
    else drawBuildings(ctx);
    for (let x = -80; x < 1550; x += 275) {
      ctx.beginPath();
      ctx.moveTo(x,479);
      ctx.lineTo(x,346);
      ctx.quadraticCurveTo(x,330,x+26,332);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#333756';
      ctx.stroke();
      ellipse(ctx,x+27,333,23+Math.sin(time*3+x)*2,13,'#ffe0a04c');
      rounded(ctx,x+14,329,27,7,4,'#ffe7a6');
      rounded(ctx,x+44,456,49,16,5,'#453952');
      ellipse(ctx,x+67,442,25,20,'#77648b');
      ellipse(ctx,x+53,442,13,12,'#a37f9e');
    }
    if (scene.traffic) {
      const drawCar = Cartoon.characters.get('car').draw;
      for (let i = 0; i < 7; i++) {
        const lane = i % 2;
        const x = (time * (82+i*6) + i*315) % 1930 - 310;
        ctx.save();
        ctx.translate(lane ? 1280-x : x, lane ? 624 : 551);
        ellipse(ctx,0,-1,47,7,'#161c36a0');
        ctx.scale(lane ? -.49 : .39,lane ? .49 : .39);
        drawCar(ctx,{ color: ['#e7678b','#8c79e4','#43b8a1','#ffb875'][i%4],pose:{ wheel: time*14 } });
        ctx.restore();
      }
    }
    ctx.restore();
    if (scene.weather === 'rain') {
      ctx.strokeStyle = '#c1e3ff70';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 85; i++) {
        const x = ((i*277 + time*71) % 1330) - 25;
        const y = ((i*193 + time*(440+i%12*7)) % 760) - 30;
        ctx.moveTo(x,y);
        ctx.lineTo(x+6,y+23);
      }
      ctx.stroke();
    }
  });
})();
