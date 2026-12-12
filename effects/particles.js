'use strict';

(() => {
  function particles(ctx, cue, budget, mode) {
    const count = Math.min(budget, Math.round(17 * (cue.intensity ?? 1)));
    const p = cue.age / cue.duration;
    const radius = cue.size ?? 145;
    const hot = mode === 'sparks' || mode === 'energy' || mode === 'trail';
    ctx.globalAlpha *= (1-p) * (hot ? 1 : .42);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996;
      const distance = radius * (.22 + i * 31 % 61 / 100) * (p + .04);
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance + p*p*(hot ? 34 : -45);
      if (hot) {
        ctx.strokeStyle = i % 3 === 0 ? '#fff8d2' : cue.color ?? '#ffc777';
        ctx.lineWidth = 2 + i % 3;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x + Math.cos(angle)*(5+i%15),y + Math.sin(angle)*(5+i%15));
        ctx.stroke();
      } else {
        const size = (6+i%11)*(1+p);
        Cartoon.ellipse(ctx,x,y,size,size*.72,cue.color ?? (mode === 'smoke' ? '#aba6c8' : '#ffd7a5'));
      }
    }
    return count;
  }
  for (const id of ['sparks','energy','trail','smoke','dust']) {
    Cartoon.effects.add(id,(ctx, cue, budget) => particles(ctx,cue,budget,id));
  }
  for (const id of ['flash','glow','shockwave']) {
    Cartoon.effects.add(id,(ctx,cue,budget) => {
      if (!budget) return 0;
      const p = cue.age / cue.duration;
      const size = (cue.size ?? 112) * (.2 + p);
      const strength = Cartoon.clamp(cue.intensity ?? 1);
      ctx.globalAlpha *= strength * (1-p);
      if (id === 'shockwave') {
        ctx.lineWidth = 4 * (1-p) + 1;
        ctx.strokeStyle = cue.color ?? '#ffe9a3';
        ctx.beginPath();
        ctx.arc(0,0,size,0,Math.PI*2);
        ctx.stroke();
      } else {
        const light = ctx.createRadialGradient(0,0,0,0,0,size);
        light.addColorStop(0,id === 'flash' ? '#fffdeb' : cue.color ?? '#91eeff');
        light.addColorStop(.25,cue.color ?? '#fbb879');
        light.addColorStop(1,'transparent');
        Cartoon.ellipse(ctx,0,0,size,size,light);
      }
      return 1;
    });
  }
})();
