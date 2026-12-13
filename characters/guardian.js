'use strict';

(() => {
  const { ellipse, rounded, gradient } = Cartoon;
  const ivory = {
    '#663c27': '#554747', '#ad733e': '#d6c5ad', '#d09a61': '#fff1d4',
    '#cd995e': '#eee1c7', '#79401f': '#72645b', '#c48950': '#e3d5bb',
    '#ad6f3a': '#cdbba2', '#804421': '#726958', '#724023': '#675951'
  };
  const goldRoof = { '#ee8050': '#ffd66e', '#ad4228': '#b67327', '#a4492b': '#8a5126', '#ad492b': '#a06427', '#8e412b': '#754824', '#f39b67': '#fff0a0' };
  const silverRig = {
    '#663c27': '#3c4c63', '#ad733e': '#879caf', '#d09a61': '#d1e0ee',
    '#cd995e': '#c9dbed', '#79401f': '#53657d', '#c48950': '#a8bfd3',
    '#ad6f3a': '#859ab0', '#804421': '#53657d', '#724023': '#475a73',
    '#ee8050': '#bbccdd', '#ad4228': '#63768e', '#a4492b': '#475a73',
    '#ad492b': '#70859f', '#8e412b': '#44536a', '#f39b67': '#f3faff'
  };
  const reference = {};
  if (typeof Image !== 'undefined') {
    for (const variant of ['gold','bone','silver']) {
      reference[variant] = Object.fromEntries(Object.entries(Cartoon.guardianRigArt).map(([name,part]) => {
        const colors = variant === 'silver' ? silverRig : name === 'cottage' ? (variant === 'gold' ? goldRoof : {}) : variant === 'bone' ? ivory : {};
        const image = new Image();
        image.src = 'data:image/svg+xml,' + encodeURIComponent(part.svg.replace(/#[0-9a-f]{6}/gi,color => colors[color] ?? color));
        return [name,{ image, box: part.box }];
      }));
    }
  }

  function drawReference(ctx,parts,actor,time) {
    const { pose, variant } = actor;
    const silver = variant === 'silver';
    const armored = variant === 'gold' || silver;
    function part(name,x,y,angle = 0) {
      const { image, box } = parts[name];
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      ctx.drawImage(image,...box);
      ctx.restore();
    }
    ctx.scale(.61,.61);
    const hip = -268;
    const bow = pose.bow ?? pose.lean;
    const trim = silver ? '#53657d' : '#784d2d';
    const highlight = silver ? '#eefaff' : '#ffe7a0';
    const armor = gradient(ctx,-90,-190,90,-26,silver
      ? ['#f3faff','#c7daed','#7d96af','#526277']
      : ['#fff1aa','#eeaf43','#a75b24','#865029']);
    function leg(side) {
      const stride = side * pose.stride * .58;
      const knee = .12 + Math.max(0,stride) * .68;
      ctx.save();
      ctx.translate(side * 28,hip);
      ctx.rotate(stride - knee / 2);
      part('thigh',0,0);
      if (armored) {
        rounded(ctx,-28,12,56,89,16,armor,trim);
        rounded(ctx,-16,21,9,61,4,highlight);
      }
      ctx.translate(0,116);
      ctx.rotate(knee);
      part('shin',0,0);
      if (armored) rounded(ctx,-24,2,48,77,15,armor,trim);
      ctx.translate(0,126);
      part('foot',0,0,-stride-knee/2);
      if (armored) {
        ctx.rotate(-stride-knee/2);
        rounded(ctx,-16,1,65,24,10,armor,trim);
      }
      ctx.restore();
    }
    function arm(side) {
      const swing = side === 1 ? pose.arms + pose.stride * .7 - .12 : -.26 - pose.stride * .7 - pose.arms * .14;
      const elbow = -.32 - Math.abs(pose.arms) * (side === 1 ? .22 : .04);
      ctx.save();
      ctx.translate(side * 66,-192);
      ctx.rotate(swing);
      part('upper-arm',0,0);
      if (armored) rounded(ctx,-27,6,54,69,18,armor,trim);
      ctx.translate(0,100);
      ctx.rotate(elbow);
      part('forearm',0,0);
      if (armored) rounded(ctx,-29,8,58,88,16,armor,trim);
      part('hand',0,108,Math.PI);
      ctx.restore();
    }
    leg(-1);
    leg(1);
    ctx.translate(0,hip);
    part('pelvis',0,0);
    ctx.rotate(bow);
    arm(-1);
    part('torso',0,-192);
    if (armored) {
      const chestTrim = silver ? trim : '#885425';
      rounded(ctx,-110,-218,65,66,22,armor,chestTrim);
      rounded(ctx,45,-218,65,66,22,armor,chestTrim);
      rounded(ctx,-74,-181,148,91,25,armor,chestTrim);
      rounded(ctx,-54,-101,108,21,8,silver ? '#95adc5' : '#b97b30',chestTrim);
      rounded(ctx,-52,-75,104,20,7,armor,chestTrim);
      rounded(ctx,-46,-51,92,18,7,armor,chestTrim);
      ellipse(ctx,0,-146,20,22,silver ? trim : '#9b602d');
      ellipse(ctx,0,-147,13,15,silver ? '#e3f9ff' : '#fff2a3');
      ellipse(ctx,-24,-166,20,3,silver ? '#f0faff8c' : '#fff6c28c');
    }
    arm(1);
    ctx.translate(0,-201);
    ctx.rotate(-bow * .83 + pose.head + Math.sin(time * 2.2) * .012);
    part('cottage',0,0);
    for (const side of [-1,1]) {
      const x = side * 81;
      const eye = armored ? (silver ? '#aeeeff' : '#fff284') : '#ff9175';
      if (!armored) {
        ctx.save();
        ctx.translate(x,-102);
        ctx.rotate(side * -.28);
        rounded(ctx,-21,-10,42,13,5,'#563346');
        ctx.restore();
      }
      ctx.shadowColor = eye;
      ctx.shadowBlur = armored ? 18 : 5;
      ellipse(ctx,x,-96,11,8,eye);
      ctx.shadowBlur = 0;
      ellipse(ctx,x + pose.head * 17,-96,4,5,armored ? (silver ? trim : '#ad6f29') : '#5e293c');
    }
  }

  function limb(ctx, x, y, angle, length, width, color, end) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    rounded(ctx,-width / 2,0,width,length,width / 2,color,'#342843');
    ellipse(ctx,0,length * .53,width * .33,width * .28,'#fff3cf78');
    end(ctx,length);
    ctx.restore();
  }

  Cartoon.characters.add('guardianSkeleton', {
    draw(ctx, actor, time) {
      const { pose, variant } = actor;
      const parts = reference[variant];
      if (parts && Object.values(parts).every(({ image }) => image.complete && image.naturalWidth)) {
        drawReference(ctx,parts,actor,time);
        return;
      }
      const silver = variant === 'silver';
      const gold = variant === 'gold' || silver;
      const frost = variant === 'frost';
      const bone = frost ? '#acd9f3' : '#eee0c8';
      const metal = gradient(ctx,-64,-110,64,0,silver ? ['#f3faff','#c7daed','#617b98'] : ['#fff3ab','#fbc253','#a75b26']);
      const armor = gold ? metal : bone;
      const eye = gold ? (silver ? '#aeeeff' : '#fff27a') : frost ? '#5dfce4' : '#ff907b';
      for (const side of [-1,1]) {
        limb(ctx,side * 38,-198,side * pose.stride,179,gold ? 36 : 23,armor,(c,y) => {
          rounded(c,-24,y-4,55,24,10,armor,'#342843');
        });
      }
      ctx.translate(0,-193);
      ctx.rotate(pose.bow ?? pose.lean ?? 0);
      limb(ctx,-73,-123,-pose.arms * .34 + pose.stride,134,28,armor,(c,y) => ellipse(c,0,y,18,21,armor));
      rounded(ctx,-49,-17,98,33,12,armor,'#342843');
      if (gold) {
        rounded(ctx,-69,-149,138,128,30,metal,'#50344b');
        ellipse(ctx,0,-88,28,30,silver ? '#53657d' : '#9e592f');
        ellipse(ctx,0,-90,19,21,silver ? '#e3f9ff' : '#fff4a4');
        ctx.fillStyle = '#ffffffa0';
        ctx.fillRect(-44,-127,10,83);
      } else {
        rounded(ctx,-12,-147,24,137,10,bone,'#342843');
        for (let row = 0; row < 5; row++) {
          const width = 128 - row * 12;
          rounded(ctx,-width / 2,-146 + row * 23,width,14,7,bone,'#342843');
        }
      }
      limb(ctx,70,-122,pose.arms + pose.stride + .17,135,gold ? 38 : 27,armor,(c,y) => ellipse(c,0,y,24,23,armor));
      ellipse(ctx,70,-122,30,26,armor);
      ctx.translate(0,-186);
      ctx.rotate(pose.head - (pose.bow ?? 0) * .72);
      ctx.scale(1 - Math.abs(pose.head) * .25,1);
      if (gold || frost) {
        ctx.fillStyle = gold ? (silver ? '#a1b9d1' : '#e7a33b') : '#6698ca';
        ctx.beginPath();
        ctx.moveTo(-65,-5); ctx.lineTo(-68,-93); ctx.lineTo(-34,-70);
        ctx.lineTo(0,-105); ctx.lineTo(33,-70); ctx.lineTo(66,-94);
        ctx.lineTo(65,-5); ctx.fill();
      }
      rounded(ctx,-57,-72,115,94,34,bone,'#342843');
      rounded(ctx,-36,5,72,26,9,bone,'#342843');
      for (let tooth = -2; tooth <= 2; tooth++) rounded(ctx,tooth * 12 - 3,12,6,10,2,'#8b7b81');
      for (const side of [-1,1]) {
        ellipse(ctx,side * 26,-27,20,17,'#302237');
        ctx.shadowColor = eye;
        ctx.shadowBlur = gold ? 18 : 7;
        ellipse(ctx,side * 26 + pose.head * 14,-27,9,10,eye);
        ctx.shadowBlur = 0;
      }
      ellipse(ctx,0,-8,7,5,'#766578');
    }
  });

  Cartoon.characters.add('soupResident', {
    draw(ctx, actor) {
      const { pose, color = '#45b4ab' } = actor;
      const seated = pose.seated ?? 0;
      ctx.translate(0,seated * 8);
      for (const side of [-1,1]) {
        limb(ctx,side * 13,-45,side * pose.stride + seated * .9,41,15,'#39466a',(c,y) => ellipse(c,6,y,12,6,'#29324d'));
      }
      rounded(ctx,-25,-96,50,58,16,color,'#483c57');
      limb(ctx,20,-86,pose.arms + pose.stride - .43,36,12,color,(c,y) => {
        ellipse(c,0,y,8,8,'#f4bb94');
        if (seated > .5) {
          rounded(c,-2,y,4,19,2,'#b8dbdf');
          if (actor.variant === 'pasta') {
            for (const x of [-4,0,4]) rounded(c,x-1,y+13,2,9,1,'#e8fbf8');
          } else {
            ellipse(c,0,y + 19,6,8,'#e8fbf8');
          }
        }
      });
      ctx.translate(0,-105);
      ctx.rotate(pose.head);
      ellipse(ctx,0,-14,23,26,'#573547');
      ellipse(ctx,3,-5,21,22,'#f4bb94');
      for (const x of [-4,12]) ellipse(ctx,x,-8,2.8,4,'#332b47');
      ellipse(ctx,6,4,5,2 + pose.mouth * 4,'#9c4d55');
    }
  });

  Cartoon.characters.add('guardianLetter', {
    draw(ctx,actor,time) {
      const { pose } = actor;
      const color = actor.color ?? '#62637d';
      for (const side of [-1,1]) {
        limb(ctx,side * 25,-44,side * pose.stride,37,15,color,(c,y) => ellipse(c,5,y,15,9,'#424a69'));
        limb(ctx,side * 32,-120,side * .58 + pose.arms * side,60,13,color,(c,y) => ellipse(c,0,y,12,12,'#9291ac'));
      }
      ctx.save();
      ctx.translate(0,-11);
      Cartoon.characters.get('pillarMonster').draw(ctx,actor,time);
      ctx.restore();
      ctx.font = '900 45px system-ui';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#25263e';
      ctx.strokeText('Ф',0,-42);
      ctx.fillStyle = actor.eyeColor ?? '#ffa56a';
      ctx.fillText('Ф',0,-42);
    }
  });

  Cartoon.characters.add('gardenVisitor', {
    draw(ctx, actor, time) {
      const { variant, pose } = actor;
      const hue = '#a391cd';
      const floating = variant === 'sun';
      if (!floating) {
        for (const side of [-1,1]) {
          limb(ctx,side * 29,-67,side * pose.stride,58,17,hue,(c,y) => ellipse(c,8,y,19,9,'#554365'));
          limb(ctx,side * 56,-130,side * .52 + pose.arms * side,56,14,hue,(c,y) => ellipse(c,0,y,12,13,hue));
        }
      }
      const eye = (x,y,r = 11) => {
        ellipse(ctx,x,y,r,r * .85,'#fff9e4');
        ellipse(ctx,x - 2,y,r * .43,r * .54,'#382747');
      };
      if (floating) {
        ctx.translate(0,-113);
        ctx.save();
        ctx.rotate(time * .45 + (pose.spin ?? 0));
        for (let ray = 0; ray < 12; ray++) {
          ctx.rotate(Math.PI / 6);
          rounded(ctx,-9,-111,18,34,8,'#ffd059');
        }
        ctx.restore();
        ellipse(ctx,0,0,83,83,'#f2994b');
        ellipse(ctx,0,-4,75,74,'#ffd15c');
        for (let index = 0; index < 10; index++) {
          const angle = index * Math.PI / 5;
          eye(Math.cos(angle) * 51,Math.sin(angle) * 51);
        }
        ellipse(ctx,0,11,19,8,'#a74f53');
      } else if (variant === 'puff') {
        rounded(ctx,-56,-174,112,118,52,'#55477b','#242140');
        rounded(ctx,-23,-186,46,18,6,'#8e7bb4');
        ellipse(ctx,-6,-191,10,8,'#ffa976');
        eye(-23,-131); eye(18,-131);
        ellipse(ctx,-2,-103,pose.fear ? 12 : 8,pose.fear ? 19 : 5,'#242140');
        if (pose.fear) {
          ellipse(ctx,-46,-139,5,13,'#b3eef4');
          ellipse(ctx,43,-148,5,11,'#b3eef4');
        }
      }
    }
  });

  Cartoon.animations.add('soupEat', t => ({ seated: 1, arms: -.83 - Math.sin(t * 4) * .8 }));
  function bow(amount) {
    return { bow: amount * 1.51, y: amount * 30 };
  }
  Cartoon.animations.add('guardianBow', t => ({ ...bow(Cartoon.curve(Cartoon.clamp(t / .8))), head: Math.sin(t * 5) * .07 }));
  Cartoon.animations.add('guardianWindowTalk', t => ({ ...bow(1), head: Math.sin(t * 5) * .08 }));
  Cartoon.animations.add('guardianStraighten', t => bow(1 - Cartoon.curve(Cartoon.clamp(t / .95))));
  Cartoon.animations.add('gardenFear', t => ({ fear: 1, arms: -1.4, y: Math.sin(t * 30) * 4 }));
  Cartoon.animations.add('gardenFlee', t => ({ ...Cartoon.animations.get('run')(t), fear: 1 }));
})();
