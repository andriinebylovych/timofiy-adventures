'use strict';

(() => {
  const { clamp, curve, mix } = Cartoon;
  const poseDefaults = { y: 0, head: 0, stride: 0, arms: 0, lean: 0, wheel: 0, mouth: 0, squish: 1 };
  const easing = { linear: t => t, smooth: curve, out: t => 1 - (1 - t) ** 3 };
  function poseAt(actor, time) {
    const { clip } = actor;
    const age = time - clip.at;
    const next = { ...poseDefaults, ...Cartoon.animations.get(clip.id)(age, clip.duration) };
    if (!clip.from || age >= .16) return next;
    return Object.fromEntries(Object.keys(next).map(key =>
      [key, mix(clip.from[key] ?? 0, next[key], curve(clamp(age / .16)))]
    ));
  }
  function createActor(spec) {
    return {
      x: 640, y: 580, zIndex: 0, rotation: 0, direction: 1, scale: 1, opacity: 1, visible: true,
      morph: spec.form === 'car' ? 1 : 0,
      ...spec, clip: { id: spec.state ?? 'idle', at: 0, duration: 1 }
    };
  }

  Cartoon.evaluate = function evaluate(story, time, limit = story.cues.length) {
    const actors = new Map(story.characters.map(spec => [spec.id, createActor(spec)]));
    const camera = { x: 640, y: 360, zoom: 1 };
    const effects = [];
    const custom = [];
    let caption = null;
    let background = story.background;
    let traffic = true;
    let weather = story.weather ?? 'clear';
    let follow;
    let shakeX = 0;
    let shakeY = 0;
    for (let index = 0; index < limit; index++) {
      const cue = story.cues[index];
      if (cue.at > time) break;
      const age = time - cue.at;
      const actor = actors.get(cue.target);
      const fraction = cue.duration ? clamp(age / cue.duration) : 1;
      const t = easing[cue.easing ?? 'smooth'](fraction);
      switch (cue.action) {
        case 'spawn': actors.set(cue.character.id, createActor(cue.character)); break;
        case 'remove': actors.delete(cue.target); break;
        case 'move':
          for (const key of Object.keys(cue.to)) actor[key] = mix(cue.from[key], cue.to[key], t);
          break;
        case 'set': Object.assign(actor, cue.values); break;
        case 'animate':
          actor.clip = age >= cue.duration
            ? { id: cue.after ?? 'idle', at: cue.at + cue.duration, duration: 1, from: cue.finalPose }
            : { id: cue.animation, at: cue.at, duration: cue.duration, from: cue.fromPose };
          break;
        case 'transform': actor.morph = mix(cue.fromMorph, cue.into === 'car' ? 1 : 0, t); break;
        case 'effect': if (age < cue.duration) effects.push({ ...cue, age }); break;
        case 'dialogue': if (age < cue.duration) caption = cue; break;
        case 'background':
          background = cue.id;
          weather = cue.weather ?? 'clear';
          break;
        case 'traffic': traffic = cue.enabled; break;
        case 'camera':
          for (const key of Object.keys(cue.to ?? {})) camera[key] = mix(cue.from[key], cue.to[key], t);
          if (cue.reset || cue.to || cue.follow) follow = cue.follow ? { cue, t } : null;
          if (cue.shake && fraction < 1) {
            shakeX += Math.sin(age * 71) * cue.shake * (1 - fraction);
            shakeY += Math.sin(age * 91) * cue.shake * (1 - fraction) * .6;
          }
          break;
        case 'custom': if (age < cue.duration) custom.push({ ...cue, age }); break;
      }
    }
    if (follow && actors.has(follow.cue.follow)) {
      const actor = actors.get(follow.cue.follow);
      camera.x = mix(follow.cue.from.x, actor.x, follow.t);
      camera.y = mix(follow.cue.from.y, actor.y - 155, follow.t);
    }
    camera.x += shakeX;
    camera.y += shakeY;
    for (const actor of actors.values()) actor.pose = poseAt(actor, time);
    return { actors: [...actors.values()].sort((a, b) => a.zIndex - b.zIndex), camera, effects, caption, background, traffic, weather, custom };
  };

  Cartoon.compile = function compile(source) {
    const fail = message => { throw new Error(message); };
    const require = (ok, message) => { if (!ok) fail(message); };
    const word = value => typeof value === 'string' && value.trim().length > 0;
    const number = Number.isFinite;
    const record = value => value && typeof value === 'object' && !Array.isArray(value);
    const asset = value => typeof value === 'string' && (/^assets\/[\w./-]+$/.test(value) || /^data:audio\/[\w.+-]+;base64,[\w+/]+=*$/.test(value));
    const transforms = ['x','y','zIndex','scale','rotation','direction','opacity'];
    const actorValues = [...transforms,'visible'];
    const validValue = (key, value) => {
      if (key === 'visible') return typeof value === 'boolean';
      return number(value) && (key !== 'scale' || value > 0) &&
        (key !== 'opacity' || value >= 0 && value <= 1) &&
        (key !== 'direction' || [-1,1].includes(value));
    };
    const validFields = (obj, keys) => record(obj) && Object.keys(obj).every(key => keys.includes(key) && validValue(key,obj[key]));
    const validAnimation = (type, id) => {
      const component = Cartoon.characters.get(type);
      return Cartoon.animations.has(id) && (!component.animations || component.animations.includes(id)) && !component.excludes?.includes(id);
    };
    require(record(source) && source.version === 1 && typeof source.id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(source.id) && word(source.title), 'Потрібні version: 1, id та title');
    const validWeather = value => value === undefined || ['clear','rain'].includes(value);
    require(validWeather(source.weather), 'weather: очікується clear або rain');
    require(Cartoon.backgrounds.has(source.background), 'Невідома декорація: ' + source.background);
    require(Array.isArray(source.characters) && Array.isArray(source.timeline), 'characters та timeline мають бути масивами');
    require(source.audio === undefined || record(source.audio) && Object.values(source.audio).every(asset), 'audio: потрібні шляхи assets/ або audio Data URI');
    const ids = new Set();
    function character(spec, label) {
      require(record(spec) && word(spec.id) && Cartoon.characters.has(spec.type), label + ': потрібні id та зареєстрований type');
      require(!ids.has(spec.id), label + ': повторний id персонажа ' + spec.id);
      require(actorValues.every(key => !(key in spec) || validValue(key,spec[key])) &&
        (spec.heads === undefined || Number.isInteger(spec.heads) && spec.heads >= 1 && spec.heads <= 3) &&
        (spec.form === undefined || spec.type === 'transformer' && ['car','robot'].includes(spec.form)), label + ': некоректні властивості персонажа');
      require(validAnimation(spec.type, spec.state ?? 'idle'), label + ': недоступна початкова анімація ' + spec.state);
      ids.add(spec.id);
    }
    source.characters.forEach((spec, i) => character(spec, 'characters[' + i + ']'));
    const cues = [];
    const timed = new Set(['move','animate','transform','dialogue','wait','effect','custom']);
    const supported = new Set([...timed,'spawn','remove','sound','camera','background','traffic','set','waitForTap','end']);
    let expanded = 0;
    function expand(actions, start, label, depth, parallel = false, concurrent = false) {
      require(Array.isArray(actions) && depth <= 20, label + ': некоректний або надто вкладений список actions');
      let end = start;
      actions.forEach((cue, i) => {
        const path = label + '[' + i + ']';
        require(++expanded <= 10000, 'Забагато розгорнутих дій');
        require(record(cue), path + ': потрібен об’єкт дії');
        const at = parallel ? start : end;
        let next = at;
        if (['sequence','parallel','repeat'].includes(cue.action)) {
          const count = cue.action === 'repeat' ? cue.count : 1;
          require(Number.isInteger(count) && count > 0 && count <= 100, path + ': count має бути 1–100');
          for (let n = 0; n < count; n++) {
            next = expand(cue.actions, next, path + '.actions', depth + 1, cue.action === 'parallel', concurrent || cue.action === 'parallel');
          }
        } else {
          const { action } = cue;
          require(supported.has(action), path + ': невідома дія ' + action);
          require(cue.waitForCompletion === undefined || action === 'custom' &&
            typeof cue.waitForCompletion === 'boolean' && (!cue.waitForCompletion || !concurrent),
          path + ': waitForCompletion доступний лише для послідовної custom-сцени');
          require(!concurrent || !['waitForTap','end'].includes(action), path + ': ' + action + ' не можна вкладати в parallel');
          require(!timed.has(action) || number(cue.duration) && cue.duration > 0, path + ': потрібна додатна duration');
          require(cue.duration === undefined || number(cue.duration) && cue.duration >= 0, path + ': некоректна duration');
          require(cue.easing === undefined || Object.hasOwn(easing,cue.easing), path + ': невідомий easing');
          next += cue.duration ?? 0;
          if (action !== 'wait') cues.push({ ...cue, at, path, duration: cue.duration ?? 0 });
        }
        end = Math.max(end, next);
      });
      return end;
    }
    let duration = expand(source.timeline, 0, 'timeline', 0);
    require(number(duration) && duration > 0, 'Мультфільм повинен мати скінченну додатну тривалість');
    cues.sort((a, b) => a.at - b.at);
    const story = { ...source, cues, duration };
    const available = new Map(source.characters.map(actor => [actor.id, actor.type]));
    for (const [index,cue] of cues.entries()) {
      const { action, target, path } = cue;
      const type = available.get(target);
      const check = (ok, message) => require(ok, path + ': ' + message);
      if (['move','animate','transform','set','remove'].includes(action) || (action === 'dialogue' && target !== undefined)) {
        check(type, 'персонаж не існує в цей момент: ' + target);
      }
      if (action === 'spawn') {
        character(cue.character,path);
        available.set(cue.character.id,cue.character.type);
      }
      if (action === 'remove') available.delete(target);
      if (action === 'set') check(validFields(cue.values,actorValues), 'некоректні values');
      if (action === 'dialogue') check(word(cue.text), 'потрібен текст репліки');
      if (action === 'effect') {
        check(Cartoon.effects.has(cue.id), 'невідомий ефект ' + cue.id);
        check(['x','y','size','intensity'].every(key => cue[key] === undefined || number(cue[key]) && (!['size','intensity'].includes(key) || cue[key] > 0)), 'некоректні параметри ефекту');
      }
      if (action === 'sound') check(Cartoon.sounds.has(cue.id) || source.audio && Object.hasOwn(source.audio,cue.id), 'невідомий звук ' + cue.id);
      if (action === 'background') {
        check(Cartoon.backgrounds.has(cue.id), 'невідома декорація ' + cue.id);
        check(validWeather(cue.weather), 'weather: очікується clear або rain');
      }
      if (action === 'traffic') check(typeof cue.enabled === 'boolean', 'enabled має бути boolean');
      if (action === 'custom') {
        check(Cartoon.scenes.has(cue.id), 'невідома спеціальна сцена ' + cue.id);
        check(!cue.waitForCompletion || typeof Cartoon.scenes.get(cue.id).interact === 'function',
          'waitForCompletion потребує інтерактивного компонента');
      }
      if (action === 'end') {
        story.duration = cue.at;
        story.cues = cues.slice(0,index);
        break;
      }
      if (!['move','animate','transform','camera'].includes(action)) continue;
      const before = Cartoon.evaluate(story, cue.at, index);
      const actor = before.actors.find(item => item.id === target);
      if (action === 'move') {
        check(validFields(cue.to,transforms.filter(key => key !== 'direction')) && Object.keys(cue.to).length, 'потрібні числові координати або властивості to');
        cue.from = actor;
      }
      if (action === 'animate') {
        check(validAnimation(type,cue.animation) && validAnimation(type,cue.after ?? 'idle'), 'анімація недоступна: ' + cue.animation);
        cue.fromPose = actor.pose;
        cue.finalPose = { ...poseDefaults, ...Cartoon.animations.get(cue.animation)(cue.duration,cue.duration) };
      }
      if (action === 'transform') {
        check(Cartoon.characters.get(type).transforms && ['car','robot'].includes(cue.into), 'персонаж не підтримує цю трансформацію');
        cue.fromMorph = actor.morph;
      }
      if (action === 'camera') {
        check(!cue.follow || available.has(cue.follow), 'персонаж для стеження не існує: ' + cue.follow);
        if (cue.reset) cue.to = { x: 640,y: 360,zoom: 1 };
        check(cue.to === undefined || validFields(cue.to,['x','y','zoom']) && (cue.to.zoom ?? 1) >= .75 && (cue.to.zoom ?? 1) <= 2.5, 'некоректні координати чи zoom камери');
        check(cue.shake === undefined || number(cue.shake) && cue.shake >= 0 && cue.duration > 0, 'shake потребує додатної тривалості');
        cue.from = before.camera;
      }
    }
    require(story.duration > 0, 'end не може завершити історію на нульовій секунді');
    return story;
  };
})();
