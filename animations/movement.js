'use strict';

(() => {
  const cycle = (time, speed) => Math.sin(time * speed);
  const leap = (time, duration) => Math.sin(Math.PI * Cartoon.clamp(time / duration));
  const poses = {
    idle: t => ({ y: cycle(t, 3) * 3, head: cycle(t, 2) * .07 }),
    walk: t => ({ y: -Math.abs(cycle(t, 9)) * 7, stride: cycle(t, 9) * .5 }),
    run: t => ({ y: -Math.abs(cycle(t, 15)) * 15, stride: cycle(t, 15) * .94, lean: .2 }),
    jump: (t, d) => ({ y: -leap(t, d) * 155, arms: -leap(t, d) * 1.2, stride: leap(t, d) * .4 }),
    drive: t => ({ y: cycle(t, 28) * 2, wheel: t * 15 }),
    stop: t => ({ lean: Math.exp(-t * 8) * .18 }),
    look: t => ({ head: cycle(t, 4) * .24 }),
    turn: (t, d) => ({ squish: .2 + Math.abs(Math.cos(Math.PI * Cartoon.clamp(t / d))) * .8 }),
    talk: t => ({ head: cycle(t, 7) * .08, mouth: Math.abs(cycle(t, 17)) }),
    transform: (t, d) => ({ y: -leap(t, d) * 35 }),
    attack: (t, d) => ({ lean: leap(t, d) * .3, arms: -leap(t, d) * 1.65 }),
    tongueLash: (t, d) => {
      const reach = leap(t, d) ** 2;
      return { tongue: reach, mouth: reach, lean: reach * .1 };
    },
    bite: (t, d) => {
      const phase = Cartoon.clamp(t / d);
      return {
        reach: Math.sin(Math.PI * phase),
        mouth: Cartoon.curve(Cartoon.clamp(phase * 5)) * (1 - Cartoon.curve(Cartoon.clamp((phase - .46) * 10)))
      };
    },
    breakApart: (t, d) => ({ damage: Cartoon.curve(Cartoon.clamp(t / d)) }),
    broken: () => ({ damage: 1 }),
    defend: (t, d) => ({ arms: -1.25 * leap(t, d), lean: -.12 * leap(t, d) }),
    dodge: (t, d) => ({ lean: -.4 * leap(t, d), y: 25 * leap(t, d) }),
    fall: (t, d) => ({ lean: 1.3 * Cartoon.curve(Cartoon.clamp(t / d)), y: 18 * Cartoon.clamp(t / d) }),
    getUp: (t, d) => ({ lean: 1.3 * (1 - Cartoon.curve(Cartoon.clamp(t / d))) }),
    celebrate: t => ({ y: -Math.abs(cycle(t, 7)) * 26, arms: -1.4 + cycle(t, 7) * .25 }),
    wait: t => ({ y: cycle(t, 2) * 2 })
  };
  for (const [id, pose] of Object.entries(poses)) Cartoon.animations.add(id, pose);
})();
