'use strict';

(() => {
  const { ellipse, rounded, gradient, clamp } = Cartoon;
  function shape(ctx, color, draw) {
    ctx.beginPath();
    draw();
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  Cartoon.animations.add('rocketFlight', () => ({ thrust: 1, legs: 0, hatch: 0 }));
  Cartoon.animations.add('rocketLand', (age, duration) => ({ thrust: 1 - clamp(age / duration), legs: 0, hatch: 0 }));
  Cartoon.animations.add('rocketDeploy', (age, duration) => ({
    thrust: 0, legs: Cartoon.curve(clamp(age / duration)), hatch: 0
  }));
  Cartoon.animations.add('rocketStand', () => ({ thrust: 0, legs: 1, hatch: 0 }));
  Cartoon.animations.add('rocketBoard', () => ({ thrust: 0, legs: 1, hatch: 1 }));
  Cartoon.animations.add('rocketWalk', age => ({
    thrust: 0, legs: 1, hatch: 0, stride: Math.sin(age * 10), y: -5 * Math.abs(Math.sin(age * 10))
  }));
  Cartoon.animations.add('rocketStow', (age, duration) => {
    const phase = Cartoon.curve(clamp(age / duration));
    return { thrust: phase, legs: 1 - phase, hatch: 0 };
  });

  Cartoon.characters.add('rocket', {
    animations: ['idle','rocketFlight','rocketLand','rocketDeploy','rocketStand','rocketBoard','rocketWalk','rocketStow'],
    draw(ctx, actor, time) {
      const { thrust = 0, legs = 0, hatch = 0, stride } = actor.pose;
      if (legs > 0) {
        for (const side of [-1, 1]) {
          const hip = side * 44;
          const foot = hip + stride * side * 25 * legs;
          const bottom = -36 + 39 * legs;
          ctx.beginPath();
          ctx.moveTo(hip,-39);
          ctx.lineTo((hip + foot) / 2 + 7,-39 + 25 * legs);
          ctx.lineTo(foot,bottom);
          ctx.strokeStyle = side < 0 ? '#567293' : '#91c0d5';
          ctx.lineWidth = 13;
          ctx.lineJoin = 'round';
          ctx.stroke();
          rounded(ctx,foot - 14,bottom - 4,29,9,4,'#f8ba53');
        }
      }
      ctx.save();
      ctx.translate(0,-62);
      if (thrust > 0) {
        const tip = -86 - thrust * (74 + Math.sin(time * 51) * 16 + Math.sin(time * 83) * 8);
        shape(ctx,gradient(ctx,tip,0,-83,0,['#ff663600','#ff763f','#ffd475']),() => {
          ctx.moveTo(-82,-18); ctx.quadraticCurveTo(tip + 22,-24,tip,2);
          ctx.quadraticCurveTo(tip + 24,19,-82,17);
        });
        ellipse(ctx,-92 - thrust * 13,0,21 + thrust * 12,8,'#fff3ad');
      }
      rounded(ctx,-90,-22,23,44,8,'#536987');
      shape(ctx,'#ff6a52',() => {
        ctx.moveTo(-39,13); ctx.lineTo(-80,44); ctx.lineTo(-55,44); ctx.lineTo(19,21);
      });
      shape(ctx,gradient(ctx,0,-39,0,34,['#ffffff','#d7f1ef','#83b5cf']),() => {
        ctx.moveTo(-74,-23); ctx.bezierCurveTo(-23,-49,59,-39,96,0);
        ctx.bezierCurveTo(63,36,-18,43,-74,23);
      });
      shape(ctx,'#ff6a52',() => {
        ctx.moveTo(57,-25); ctx.quadraticCurveTo(80,-18,96,0); ctx.quadraticCurveTo(80,18,57,25);
        ctx.quadraticCurveTo(68,0,57,-25);
      });
      ellipse(ctx,23,-4,28,26,'#335371');
      ellipse(ctx,23,-4,22,20,'#194463');
      for (const [x, color] of [[15,'#8ff3df'],[30,'#ffce77']]) {
        ellipse(ctx,x,0,8,9,color);
        ellipse(ctx,x + 1,-2,6,5,'#233856');
        ellipse(ctx,x + 3,-3,2,1.5,'#e5ffff');
      }
      rounded(ctx,-53,-18,38,36,9,hatch > .5 ? '#182d4a' : '#81afc5','#466789');
      rounded(ctx,-49,-15,33 * (1 - hatch * .8),30,7,'#c8e7e9');
      ellipse(ctx,-22 + hatch * 9,0,2.5,3,'#ffb65e');
      ctx.restore();
    }
  });

  Cartoon.characters.add('astronaut', {
    animations: ['idle','walk','run','look','celebrate','wait'],
    draw(ctx, actor) {
      const { stride, arms, head } = actor.pose;
      const accent = actor.color ?? '#ffe095';
      for (const side of [-1,1]) {
        const foot = side * (9 + stride * 18);
        rounded(ctx,foot - 6,-26,12,23,5,'#cce1ed');
        rounded(ctx,foot - 7,-9,17,9,4,accent);
      }
      rounded(ctx,-23,-52,18,29,7,'#6587a3');
      rounded(ctx,-16,-55,32,34,12,'#f2fafa');
      rounded(ctx,-12,-34,24,7,3,accent);
      ctx.save();
      ctx.translate(12,-48);
      ctx.rotate(arms + stride * .8);
      rounded(ctx,-2,0,11,23,5,'#cce1ed');
      ellipse(ctx,4,20,6,6,accent);
      ctx.restore();
      ctx.save();
      ctx.translate(head * 13,-65);
      ellipse(ctx,0,0,23,22,'#f2fafa');
      ellipse(ctx,4,-1,17,14,'#375977');
      ellipse(ctx,7,0,12,10,'#ffcc9d');
      ellipse(ctx,6,-2,1.5,2.2,'#252b48');
      ellipse(ctx,14,-2,1.5,2.2,'#252b48');
      ctx.beginPath();
      ctx.arc(10,2,4,.18,Math.PI - .18);
      ctx.strokeStyle = '#853e56';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  });
})();
