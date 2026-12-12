'use strict';

Cartoon.scenes.add('signal', (ctx, cue) => {
  const phase = cue.age / cue.duration;
  const x = cue.x ?? 640;
  const y = cue.y ?? 270;
  ctx.translate(x,y);
  ctx.rotate(phase * Math.PI / 2);
  ctx.globalAlpha *= Math.sin(Math.PI * phase);
  ctx.fillStyle = '#fff0a0';
  ctx.beginPath();
  ctx.moveTo(0,-54);
  ctx.quadraticCurveTo(8,-7,54,0);
  ctx.quadraticCurveTo(8,7,0,54);
  ctx.quadraticCurveTo(-8,7,-54,0);
  ctx.quadraticCurveTo(-8,-7,0,-54);
  ctx.fill();
});
