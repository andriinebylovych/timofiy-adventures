'use strict';

Cartoon.renderer = function renderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D недоступний');
  return function draw(state, time) {
    const width = Math.max(1,canvas.clientWidth);
    const height = Math.max(1,canvas.clientHeight);
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 2, 1920 / width, 1080 / height);
    const w = Math.max(1,Math.round(width*ratio));
    const h = Math.max(1,Math.round(height*ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle = '#111629';
    ctx.fillRect(0,0,w,h);
    const scale = Math.min(w/1280,h/720);
    ctx.setTransform(scale,0,0,scale,(w-1280*scale)/2,(h-720*scale)/2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,1280,720);
    ctx.clip();
    ctx.save();
    Cartoon.backgrounds.get(state.background)(ctx,time,state);
    ctx.restore();
    ctx.translate(640,360);
    ctx.scale(state.camera.zoom,state.camera.zoom);
    ctx.translate(-state.camera.x,-state.camera.y);
    for (const actor of state.actors) {
      if (!actor.visible || !actor.opacity) continue;
      ctx.save();
      ctx.translate(actor.x,actor.y);
      ctx.globalAlpha = actor.opacity;
      Cartoon.ellipse(ctx,0,2,actor.scale*87,actor.scale*14,'#171a356b');
      ctx.translate(0,actor.pose.y);
      ctx.rotate(actor.rotation);
      ctx.scale(actor.scale*actor.direction*actor.pose.squish,actor.scale);
      Cartoon.characters.get(actor.type).draw(ctx,actor,time);
      ctx.restore();
    }
    let budget = 160;
    for (const cue of state.effects) {
      if (budget <= 0) break;
      ctx.save();
      ctx.translate(cue.x ?? 640,cue.y ?? 400);
      budget -= Cartoon.effects.get(cue.id)(ctx,cue,budget);
      ctx.restore();
    }
    for (const cue of state.custom) {
      ctx.save();
      Cartoon.scenes.get(cue.id)(ctx,cue,state);
      ctx.restore();
    }
    ctx.restore();
  };
};
