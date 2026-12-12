'use strict';

(() => {
  const { ellipse, gradient } = Cartoon;
  const stars = Array.from({ length: 120 }, (_, i) => ({
    x: (i * 487.13) % 1280, y: (i * 157.67) % 720,
    size: 1 + (i % 5) * .38, speed: 18 + (i % 5) * 28
  }));

  function sky(ctx, time, moving) {
    ctx.fillStyle = gradient(ctx,0,0,1280,720,['#0b102d','#202451','#091a34']);
    ctx.fillRect(0,0,1280,720);
    for (const star of stars) {
      const x = ((star.x - time * (moving ? star.speed : 3)) % 1280 + 1280) % 1280;
      const light = .5 + .24 * Math.sin(time * 2 + star.x);
      ctx.globalAlpha = light;
      ellipse(ctx,x,star.y,star.size * (moving ? 1.8 : 1),star.size,'#e4efff');
    }
    ctx.globalAlpha = 1;
  }

  Cartoon.backgrounds.add('starflight',(ctx,time) => {
    sky(ctx,time,true);
    const x = 1120 - (time * 9) % 1450;
    ellipse(ctx,x,135,118,118,gradient(ctx,x - 90,25,x + 100,225,['#fac39b','#a95c8f','#332853']));
    ctx.save();
    ctx.translate(x,135);
    ctx.rotate(-.27);
    ctx.beginPath();
    ctx.ellipse(0,0,179,38,0,0,Math.PI * 2);
    ctx.strokeStyle = '#f3b8bd91';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();
    ellipse(ctx,175,525,43,43,gradient(ctx,145,490,207,563,['#a8f0df','#396c99']));
  });

  function landscape(ctx,time,earth) {
    sky(ctx,time,false);
    ellipse(ctx,1025,143,82,82,earth ? '#ffe8a5' : '#c7a4eb');
    ellipse(ctx,1000,122,14,10,earth ? '#fff0b4' : '#af88da');
    ctx.fillStyle = earth ? '#286d73' : '#68517f';
    ctx.beginPath();
    ctx.moveTo(0,510);
    ctx.bezierCurveTo(245,245,425,531,650,438);
    ctx.bezierCurveTo(900,345,1080,493,1280,363);
    ctx.lineTo(1280,720); ctx.lineTo(0,720);
    ctx.fill();
    ctx.fillStyle = gradient(ctx,0,500,0,720,earth ? ['#69bb8c','#1d5862'] : ['#af819a','#5a416d']);
    ctx.beginPath();
    ctx.moveTo(0,535);
    ctx.bezierCurveTo(365,497,920,500,1280,528);
    ctx.lineTo(1280,720); ctx.lineTo(0,720);
    ctx.fill();
    for (let i = 0; i < 17; i++) {
      const x = (i * 281 + 30) % 1280;
      const y = 561 + (i * 53) % 154;
      ellipse(ctx,x,y,13 + i % 6 * 5,4 + i % 4,earth ? '#398079' : '#795674');
    }
  }
  Cartoon.backgrounds.add('violetPlanet',(ctx,time) => landscape(ctx,time,false));
  Cartoon.backgrounds.add('earthHome',(ctx,time) => landscape(ctx,time,true));
})();
