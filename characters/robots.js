'use strict';

(() => {
  const { ellipse, gradient, rounded, mix } = Cartoon;
  const ink = '#171b35';
  function panel(ctx, points, color, shine = '#f5ffff') {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    const ys = points.map(point => point[1]);
    ctx.fillStyle = gradient(ctx, 0, Math.min(...ys), 0, Math.max(...ys), [color, color, '#282943']);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    ctx.lineTo(...points[1]);
    ctx.strokeStyle = shine + '85';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  function joint(ctx, x, y, angle, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    draw();
    ctx.restore();
  }
  function wheel(ctx, x, y, angle, radius = 23) {
    joint(ctx, x, y, angle, () => {
      ellipse(ctx, 0, 0, radius, radius, ink);
      ellipse(ctx, 0, 0, radius * .8, radius * .8, '#3e4760');
      ctx.strokeStyle = '#a2b6cf';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(radius * .63, 0);
        ctx.stroke();
      }
      ellipse(ctx, 0, 0, radius * .25, radius * .25, '#f7b756');
    });
  }
  function car(ctx, actor, alpha = 1, wheels = true) {
    const color = actor.color ?? '#269cf5';
    ctx.save();
    ctx.globalAlpha *= alpha;
    panel(ctx, [[-73,-42],[-51,-73],[23,-77],[63,-49],[100,-45],[113,-29],[102,-13],[-104,-13],[-110,-31]], color);
    panel(ctx, [[-60,-46],[-42,-67],[17,-70],[46,-46]], '#91e9ed');
    ctx.fillStyle = '#3c7093';
    ctx.fillRect(-10, -67, 4, 21);
    rounded(ctx, -27,-36,19,4,2,'#eca454');
    rounded(ctx, 77,-40,29,10,4,'#fff4b4');
    rounded(ctx, -105,-39,18,8,4,'#ff856e');
    if (wheels) {
      wheel(ctx, -67,-16,actor.pose.wheel,21);
      wheel(ctx, 67,-16,actor.pose.wheel,21);
    }
    ctx.restore();
  }
  function mechanical(ctx, actor, time, heavy = false) {
    const { pose } = actor;
    const morph = actor.morph ?? 0;
    const color = actor.color ?? (heavy ? '#686985' : '#299df5');
    const eye = actor.eyeColor ?? (heavy ? '#ff8b65' : '#a5fff4');
    const accent = heavy ? '#a49bbb' : '#ffd26c';
    const damage = pose.damage ?? 0;
    if (morph >= 1) return car(ctx, actor);
    ctx.save();
    ctx.globalAlpha *= 1 - Cartoon.curve(Cartoon.clamp((morph - .7) / .3));
    joint(ctx, 0, mix(-143,-43,morph), pose.lean * (1-morph) + morph * .35, () => {
      for (const side of [-1, 1]) {
        joint(ctx, side * mix(29,57,morph), 25, side * (pose.stride + morph * 1.3), () => {
          ellipse(ctx, 0, 8, 21, 22, ink);
          panel(ctx, [[-20,1],[19,1],[24,36],[16,53],[-19,50],[-24,22]], '#7e8db0');
          joint(ctx, 0, 46, -Math.max(0, side * pose.stride) * .8 - side * morph * 1.8, () => {
            panel(ctx, [[-23,-3],[21,-3],[26,47],[-26,48]], color);
            rounded(ctx, -12,10,24,6,3,accent);
            for (let slot = 0; slot < 3; slot++) rounded(ctx,-12,27+slot*5,24,2,1,ink);
            joint(ctx, 0, 43, -side * pose.stride * .23, () => {
              panel(ctx, [[-21,-6],[17,-6],[35,7],[33,24],[-29,24],[-28,9]], '#586784');
            });
          });
        });
        joint(ctx, side * (mix(57,79,morph) + damage * 28), -44 + damage * 58,
          side * (pose.stride * .65 - morph * 1.35 - damage * .8) + pose.arms * (side === 1 ? 1 : -.45), () => {
          if (morph <= .55) wheel(ctx, side * 9, 0, pose.wheel + side * morph * 2, heavy ? 27 : 22);
          joint(ctx, 0, 3, side * morph * .45, () => {
            panel(ctx, [[-24,-18],[23,-18],[32,5],[18,24],[-23,27],[-30,9]], color);
          });
          joint(ctx, 0, 30, side * (pose.arms * .35 + morph * 1.2), () => {
            panel(ctx, [[-14,-4],[15,-4],[23,19],[15,46],[-19,43],[-24,14]], color);
            rounded(ctx, -11,9,22,7,3,accent);
            joint(ctx, 0, 42, side * pose.arms * .16, () => rounded(ctx,-17,-3,34,23,8,'#8599b8',ink));
          });
        });
      }
      panel(ctx, [[-44,-61],[45,-61],[60,-44],[53,-5],[29,33],[-32,33],[-54,-5],[-60,-44]], color);
      panel(ctx, [[-35,-49],[35,-49],[26,-16],[-25,-16]], heavy ? '#35374f' : '#75dcec');
      rounded(ctx, -13,-7,26,20,6,accent,ink);
      for (const x of [-31, 31]) {
        ellipse(ctx,x,-40,3,3,accent);
        ellipse(ctx,x,15,3,3,'#7f99b4');
      }
      ctx.strokeStyle = heavy ? '#a49bbb' : '#d0fff3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-21,-29);
      ctx.lineTo(-8,-29);
      ctx.lineTo(-2,-37);
      ctx.lineTo(5,-23);
      ctx.lineTo(11,-29);
      ctx.lineTo(21,-29);
      ctx.stroke();
      for (const x of [-36, 24]) rounded(ctx, x,-2,12,11,3,damage > .5 ? '#39465e' : eye);
      if (damage > .25) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(12,-58);
        ctx.lineTo(2,-39);
        ctx.lineTo(16,-31);
        ctx.lineTo(7,-12);
        ctx.stroke();
      }
      const heads = heavy ? actor.heads ?? 2 : 1;
      for (let i = 0; i < heads; i++) {
        const offset = (i - (heads - 1) / 2) * 61;
        joint(ctx, offset, mix(-67,-27,morph), pose.head * (i % 2 ? -.85 : 1.25) + Math.sin(time * (2 + i * .8)) * .09, () => {
          rounded(ctx,-15,-11,30,22,5,'#6f7e9d',ink);
          panel(ctx, [[-20,-68],[21,-68],[31,-52],[33,-19],[18,-7],[-18,-7],[-32,-20],[-34,-49]], color);
          if (heavy) panel(ctx, [[-30,-52],[-15,-55],[-26,-78],[-35,-67]], accent);
          else rounded(ctx,-4,-76,8,16,3,accent,ink);
          rounded(ctx,-25,-48,50,24,9,'#1a253d',ink);
          ctx.shadowColor = eye;
          ctx.shadowBlur = 11;
          for (const x of [-16, 6]) rounded(ctx,x,-41,10,10,4,damage > .5 ? '#465579' : eye);
          ctx.shadowBlur = 0;
          rounded(ctx,-10,-19,21,4 + pose.mouth * 6,2,accent);
        });
      }
    });
    ctx.restore();
    const shell = Cartoon.curve(Cartoon.clamp((morph - .54) / .46));
    if (shell > 0) {
      ctx.save();
      ctx.scale(mix(.64,1,shell),1);
      ctx.translate(0,-21*(1-shell));
      car(ctx, actor, shell, false);
      ctx.restore();
    }
    if (morph > .55) {
      const axle = Cartoon.curve((morph - .55) / .45);
      for (const side of [-1, 1]) {
        wheel(ctx, side * mix(74,67,axle), mix(-125,-16,axle), pose.wheel + side * (1-axle) * 2,21);
      }
    }
  }

  function pillar(ctx, actor, time) {
    const { pose } = actor;
    const color = actor.color ?? '#696481';
    const eye = actor.eyeColor ?? '#ffab6e';
    const glide = Math.abs(pose.stride);
    ellipse(ctx,0,-4,49,7,glide > .05 ? '#ffad704d' : '#181a36');
    panel(ctx,[[-47,-23],[47,-23],[56,-10],[44,1],[-44,1],[-56,-10]],'#424a69');
    panel(ctx,[[-22,-162],[22,-162],[40,-136],[32,-52],[47,-26],[34,-14],[-34,-14],[-47,-26],[-32,-52],[-40,-136]],color);
    panel(ctx,[[-15,-151],[15,-151],[23,-118],[14,-45],[-14,-45],[-23,-118]],'#353b57');
    for (let i = 0; i < 4; i++) {
      rounded(ctx,-12,-112+i*16,24,5,2,i > 1 && glide > .1 ? eye : '#b79abe');
    }
    const heads = actor.heads ?? 2;
    for (let i = 0; i < heads; i++) {
      const front = i === heads - 1;
      const reach = front ? pose.reach ?? 0 : 0;
      const tongue = front ? pose.tongue ?? 0 : 0;
      const angle = pose.head * (front ? .55 : -.75) + Math.sin(time * (2 + i)) * .06;
      const stagger = heads - 1 - i;
      joint(ctx,(24 - stagger * 46) + reach * 43,-163 - stagger * 40 + reach * 27,angle,() => {
        rounded(ctx,-24,0,48,19,7,'#9291ac',ink);
        panel(ctx,[[-30,-65],[21,-65],[37,-49],[42,-23],[34,0],[-22,0],[-35,-19],[-39,-48]],color);
        panel(ctx,[[-30,-54],[-17,-56],[-24,-75],[-36,-68]],'#ad96ba');
        rounded(ctx,-24,-49,52,20,6,'#25263e',ink);
        for (const x of [-14,9]) rounded(ctx,x,-43,11,9,3,eye);
        const jaw = 4 + pose.mouth * (front ? 20 : 7);
        rounded(ctx,-10,-22,45,jaw + 7,4,'#23152e',ink);
        rounded(ctx,-9,-16+jaw,46,8,4,'#8a789e',ink);
        if (jaw > 8) {
          for (const x of [2,13,24]) rounded(ctx,x,-22,7,5,2,'#fff5cd');
        }
        if (tongue > .02) {
          const length = tongue * 135;
          ctx.beginPath();
          ctx.moveTo(27,-12);
          ctx.bezierCurveTo(31+length*.28,-22,29+length*.68,8,28+length,-5);
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#7d2b66';
          ctx.lineWidth = 17;
          ctx.stroke();
          ctx.strokeStyle = '#fa81ad';
          ctx.lineWidth = 11;
          ctx.stroke();
        }
      });
    }
  }

  Cartoon.characters.add('car', { draw: (ctx, actor) => car(ctx, actor), animations: ['idle','drive','stop','wait','turn'] });
  const jawPoses = ['tongueLash','bite'];
  Cartoon.characters.add('robot', { draw: mechanical, excludes: ['drive','transform',...jawPoses] });
  Cartoon.characters.add('transformer', { draw: mechanical, transforms: true, excludes: jawPoses });
  Cartoon.characters.add('monster', {
    draw: (ctx, actor, time) => mechanical(ctx, actor, time, true),
    excludes: ['drive','transform',...jawPoses]
  });
  Cartoon.characters.add('pillarMonster', {
    draw: pillar,
    animations: ['idle','walk','stop','look','talk','dodge','celebrate','wait',...jawPoses]
  });
})();
