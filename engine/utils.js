'use strict';

Object.assign(Cartoon, {
  clamp: (value, min = 0, max = 1) => Math.max(min, Math.min(max, value)),
  mix: (a, b, t) => a + (b - a) * t,
  curve: t => t * t * (3 - 2 * t),
  rounded(ctx, x, y, w, h, radius, color, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  },
  ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  },
  gradient(ctx, x, y, endX, endY, colors) {
    const gradient = ctx.createLinearGradient(x, y, endX, endY);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    return gradient;
  }
});
