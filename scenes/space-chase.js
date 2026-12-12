'use strict';

(() => {
  const { clamp, curve, ellipse, gradient } = Cartoon;
  const waves = [
    [0,300,43], [3.1,202,33], [6.3,435,57], [9.4,324,48],
    [12.5,188,37], [15.6,394,53], [18.8,295,44], [21.9,466,53]
  ];

  function rocksAt(age) {
    return waves.map(([start,y,radius],index) => ({
      x: 1370 - (age - start) * 248, y, radius, index
    })).filter(rock => rock.x > -rock.radius && rock.x < 1280 + rock.radius);
  }

  function draw(ctx, cue) {
    for (const rock of rocksAt(cue.age)) {
      const { x, y, radius, index } = rock;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(index + cue.age * (index % 2 ? -.42 : .34));
      ctx.beginPath();
      for (let point = 0; point < 10; point++) {
        const angle = point * Math.PI / 5;
        const edge = radius * (.79 + (point * 7 % 5) * .05);
        ctx.lineTo(Math.cos(angle) * edge,Math.sin(angle) * edge);
      }
      ctx.closePath();
      ctx.fillStyle = gradient(ctx,-radius,-radius,radius,radius,['#f3beaa','#a3738b','#594866']);
      ctx.fill();
      ctx.strokeStyle = '#fdcbb476';
      ctx.lineWidth = 2;
      ctx.stroke();
      ellipse(ctx,-radius * .29,-radius * .2,radius * .24,radius * .17,'#694e6a99');
      ellipse(ctx,radius * .28,radius * .35,radius * .16,radius * .13,'#694e6a99');
      ctx.restore();
    }
  }

  draw.interact = (canvas, cue) => {
    const controller = new AbortController();
    const listen = (node,type,handler) => node.addEventListener(type,handler,{ signal: controller.signal });
    const panel = document.createElement('div');
    panel.className = 'flight-controls';
    panel.setAttribute('role','group');
    panel.setAttribute('aria-label','Керування ракетою');
    canvas.after(panel);
    const keys = new Set();
    const pointers = new Map();
    const hit = new Set();
    let drag = null;
    let rocketY = null;
    let velocity = 0;
    let shake = 0;
    let active = true;

    function clearInput() {
      keys.clear();
      pointers.clear();
      drag = null;
    }

    for (const [direction, arrow, label] of [[-1,'↑','Вгору'],[1,'↓','Вниз']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = arrow;
      button.setAttribute('aria-label',label);
      panel.append(button);
      listen(button,'pointerdown',event => {
        if (!active || event.button !== 0) return;
        button.setPointerCapture(event.pointerId);
        pointers.set(event.pointerId,direction);
      });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) {
        listen(button,type,event => pointers.delete(event.pointerId));
      }
      listen(button,'click',event => {
        if (active && event.detail === 0 && rocketY !== null) {
          rocketY = clamp(rocketY + direction * 72,145,610);
        }
      });
    }

    const directions = { ArrowUp: -1, ArrowDown: 1 };
    listen(window,'keydown',event => {
      if (!active || !Object.hasOwn(directions,event.key)) return;
      event.preventDefault();
      keys.add(event.key);
    });
    listen(window,'keyup',event => keys.delete(event.key));
    listen(window,'blur',clearInput);
    const dragScale = () => Math.min(canvas.clientWidth / 1280,canvas.clientHeight / 720);
    listen(canvas,'pointerdown',event => {
      if (!active || drag || event.button !== 0 || rocketY === null) return;
      canvas.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, start: event.clientY, origin: rocketY, target: rocketY };
    });
    listen(canvas,'pointermove',event => {
      if (drag?.id !== event.pointerId) return;
      drag.target = clamp(drag.origin + (event.clientY - drag.start) / dragScale(),145,610);
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      listen(canvas,type,event => { if (drag?.id === event.pointerId) drag = null; });
    }
    canvas.classList.add('flight-input');

    return {
      clearInput,
      setActive(enabled) {
        active = enabled;
        panel.hidden = !enabled;
        canvas.classList.toggle('flight-input',enabled);
      },
      dispose() {
        controller.abort();
        panel.remove();
        canvas.classList.remove('flight-input');
      },
      update(dt) {
        if (rocketY === null) return;
        const held = [...pointers.values(), ...Array.from(keys,key => directions[key])];
        const direction = Number(held.includes(1)) - Number(held.includes(-1));
        const speed = drag ? clamp((drag.target - rocketY) * 12,-570,570) : direction * 280;
        velocity += (speed - velocity) * (1 - Math.exp(-dt * 15));
        rocketY = clamp(rocketY + velocity * dt,145,610);
        shake = Math.max(0,shake - dt);
      },
      apply(scene) {
        const chase = scene.custom.find(item => item.path === cue.path && item.at === cue.at);
        const rocket = scene.actors.find(actor => actor.id === cue.rocket);
        if (!chase || !rocket) return;
        rocketY ??= rocket.y;
        // Hand the rocket back to the scripted trajectory before the cut.
        const blend = curve(clamp((cue.duration - chase.age) / 2));
        const centerY = Cartoon.mix(rocket.y,rocketY,blend);
        for (const rock of rocksAt(chase.age)) {
          const dx = Math.max(0,Math.abs(rocket.x - rock.x) - 53 * rocket.scale);
          const dy = Math.max(0,Math.abs(centerY - 62 * rocket.scale - rock.y) - 21 * rocket.scale);
          if (!hit.has(rock.index) && Math.hypot(dx,dy) < rock.radius * .83) {
            shake = .47;
            hit.add(rock.index);
          }
        }
        rocket.y = centerY + blend * Math.sin(shake * 95) * shake * 19;
        rocket.rotation += blend * (velocity * .00038 + Math.sin(shake * 110) * shake * .23);

        const pursuer = scene.actors.find(actor => actor.id === cue.pursuer);
        if (pursuer) pursuer.y += (rocketY - 360) * .21 * blend;
      }
    };
  };

  Cartoon.scenes.add('spaceChase',draw);
})();

Cartoon.scenes.add('spaceFade',(ctx,cue) => {
  ctx.globalAlpha = Math.sin(Math.PI * cue.age / cue.duration) ** 2;
  ctx.fillStyle = '#090d25';
  ctx.fillRect(0,0,1280,720);
});

Cartoon.scenes.add('earthAhead',(ctx,cue) => {
  const phase = Cartoon.curve(cue.age / cue.duration);
  ctx.save();
  ctx.translate(1170 - phase * 98,435);
  ctx.scale(.45 + phase * .52,.45 + phase * .52);
  const { ellipse, gradient } = Cartoon;
  ellipse(ctx,0,0,121,121,'#60c6ff30');
  ellipse(ctx,0,0,113,113,gradient(ctx,-90,-70,105,80,['#83e6ff','#3585db','#263f95']));
  ctx.beginPath();
  ctx.arc(0,0,110,0,Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#7bda9a';
  ctx.beginPath();
  ctx.moveTo(-116,-35);
  ctx.bezierCurveTo(-93,-89,-56,-100,-35,-75);
  ctx.lineTo(-8,-65); ctx.lineTo(-22,-37); ctx.lineTo(-62,-26);
  ctx.lineTo(-43,4); ctx.lineTo(-75,15); ctx.lineTo(-105,-11);
  ctx.closePath();
  ctx.moveTo(-68,19);
  ctx.quadraticCurveTo(-11,9,-21,39);
  ctx.lineTo(-48,92); ctx.lineTo(-64,74);
  ctx.closePath();
  ctx.moveTo(13,-61);
  ctx.quadraticCurveTo(73,-96,124,-25);
  ctx.lineTo(94,27); ctx.lineTo(59,11); ctx.lineTo(45,-13); ctx.lineTo(22,-17);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx,52,62,20,10,'#82d2a0');
  ellipse(ctx,32,99,67,8,'#deeff7bd');
  ctx.restore();
});
