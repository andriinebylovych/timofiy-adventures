'use strict';

(async () => {
  const get = id => document.getElementById(id);
  try {
    const data = get('story');
    const source = data.textContent.trim() ? JSON.parse(data.textContent) : await loadStory(data.dataset.src);
    const story = Cartoon.compile(source);
    const audio = Cartoon.audio(story.audio);
    const canvas = document.querySelector('canvas');
    const draw = Cartoon.renderer(canvas);
    const intro = get('intro');
    const caption = get('caption');
    const advance = get('continue');
    const play = get('play');
    const restart = get('restart');
    const autoStart = get('auto-start');
    const progress = get('progress');
    const sound = get('sound');
    const fullscreen = get('fullscreen');
    let mode = 'ready';
    let time = 0;
    let cursor = 0;
    let frame = null;
    let lastStamp = null;
    let lastCaption = null;
    let muted = false;
    let interaction = null;
    let automatic = false;
    let resumeAfterSeek = null;
    const hasTasks = story.cues.some(cue => cue.action === 'custom' && cue.waitForCompletion);
    const launchInPlace = story.cues.some(cue => cue.action === 'custom' &&
      Cartoon.scenes.get(cue.id).launchInPlace);
    get('title').textContent = story.title;
    document.title = story.title + ' · Cartoon Engine';
    progress.max = story.duration;

    function paint() {
      const gate = mode === 'waiting' ? cursor - 1 : story.cues.findIndex((cue,index) => index >= cursor && cue.action === 'waitForTap' && cue.at === time);
      const scene = Cartoon.evaluate(story,time,gate >= 0 ? gate : story.cues.length);
      interaction?.apply(scene);
      draw(scene,time);
      if (lastCaption !== scene.caption) {
        caption.textContent = scene.caption?.text ?? '';
        caption.hidden = !scene.caption;
        lastCaption = scene.caption;
      }
      progress.value = time;
    }
    function controls(next) {
      mode = next;
      interaction?.setActive(mode === 'playing');
      intro.hidden = mode !== 'ready' && mode !== 'ended';
      autoStart.hidden = !hasTasks;
      advance.hidden = mode !== 'waiting';
      play.disabled = ['ready','waiting','ended'].includes(mode);
      restart.disabled = mode === 'ready';
      play.textContent = mode === 'playing' ? 'Ⅱ' : '▶';
      play.setAttribute('aria-label',mode === 'playing' ? 'Пауза' : 'Продовжити');
      get('start').textContent = mode === 'ended' ? '↺  Переглянути ще раз' : '▶  Дивитися';
    }
    function halt(next) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastStamp = null;
      audio.stop();
      interaction?.clearInput();
      controls(next);
    }
    function startInteraction(cue, enabled = true) {
      resetInteraction();
      interaction = Cartoon.scenes.get(cue.id).interact(canvas,cue,{
        playSound: audio.play,
        audioAssets: story.audio,
        unlockAudio: audio.unlock,
        isAutomatic: () => automatic,
        setAutomatic: enabled => { automatic = enabled; }
      });
      interaction.end = cue.at + cue.duration;
      interaction.blocking = cue.waitForCompletion === true;
      interaction.setActive(enabled);
    }
    function step(stamp) {
      frame = null;
      const elapsed = lastStamp === null ? 0 : Math.max(0,(stamp - lastStamp) / 1000);
      lastStamp = stamp;
      const dt = Math.min(elapsed,.05);
      if (interaction?.blocking) {
        if (interaction.update(dt) === true) {
          time = interaction.end;
          resetInteraction();
        } else {
          paint();
          frame = requestAnimationFrame(step);
          return;
        }
      }
      let next = Math.min(time + elapsed,story.duration);
      while (cursor < story.cues.length && story.cues[cursor].at <= next) {
        const cue = story.cues[cursor++];
        if (cue.action === 'custom') {
          const start = Cartoon.scenes.get(cue.id).interact;
          if (start && (cue.waitForCompletion || next < cue.at + cue.duration)) {
            startInteraction(cue);
            if (interaction.blocking) next = cue.at;
          }
        }
        if (cue.action === 'waitForTap') {
          time = cue.at;
          halt('waiting');
          paint();
          return;
        }
        if (cue.action === 'sound') audio.play(cue.id);
        if (cue.action === 'dialogue' && cue.speak) audio.speak(cue.text);
      }
      if (interaction && next >= interaction.end) resetInteraction();
      if (interaction && !interaction.blocking) interaction.update(dt);
      time = next;
      paint();
      if (time >= story.duration) halt('ended');
      else frame = requestAnimationFrame(step);
    }
    function resume() {
      if (mode === 'playing') return;
      audio.unlock();
      controls('playing');
      const voice = story.cues.slice(0,cursor).findLast(cue =>
        cue.action === 'dialogue' && cue.at < time && time < cue.at + cue.duration);
      if (voice) {
        const sample = story.cues.find(cue => cue.action === 'sound' &&
          cue.at === voice.at && Object.hasOwn(story.audio ?? {},cue.id));
        if (sample) audio.play(sample.id,time - voice.at);
      }
      frame = requestAnimationFrame(step);
    }
    function begin() {
      resumeAfterSeek = null;
      halt('ready');
      resetInteraction();
      time = 0;
      cursor = 0;
      paint();
      resume();
    }
    function seek() {
      if (resumeAfterSeek === null) resumeAfterSeek = mode === 'playing' || mode === 'ready';
      halt('paused');
      resetInteraction();
      time = Number(progress.value);
      const clip = story.cues.findLast(cue => cue.action === 'custom' && cue.at < time &&
        time < cue.at + cue.duration && Cartoon.scenes.get(cue.id).interact);
      if (clip?.waitForCompletion) time = clip.at;
      else if (clip) startInteraction(clip,false);
      cursor = story.cues.findIndex(cue => cue.at >= time);
      if (cursor === -1) cursor = story.cues.length;
      if (time >= story.duration) controls('ended');
      paint();
    }
    function resetInteraction() {
      interaction?.dispose();
      interaction = null;
    }
    get('start').addEventListener('click',() => { automatic = false; begin(); });
    autoStart.addEventListener('click',() => { automatic = true; begin(); });
    restart.addEventListener('click',begin);
    play.addEventListener('click',() => mode === 'playing' ? halt('paused') : resume());
    advance.addEventListener('click',resume);
    progress.addEventListener('input',seek);
    progress.addEventListener('change',() => {
      if (resumeAfterSeek === null) seek();
      const shouldResume = resumeAfterSeek;
      resumeAfterSeek = null;
      if (shouldResume && mode !== 'ended') resume();
    });
    sound.addEventListener('click',() => {
      muted = !muted;
      audio.mute(muted);
      sound.setAttribute('aria-pressed',String(!muted));
      sound.textContent = muted ? 'Без звуку' : 'Звук';
      if (!muted) audio.unlock();
    });
    get('volume').addEventListener('input',event => audio.volume(Number(event.target.value)));
    fullscreen.hidden = !document.fullscreenEnabled;
    fullscreen.addEventListener('click',async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.querySelector('main').requestFullscreen();
      } catch {
        // Local-file viewers may expose the API but deny the request.
      }
    });
    document.addEventListener('visibilitychange',() => {
      if (!launchInPlace && document.hidden && mode === 'playing') halt('paused');
    });
    if (globalThis.ResizeObserver) new ResizeObserver(paint).observe(document.querySelector('canvas'));
    else window.addEventListener('resize',paint);
    controls('ready');
    if (launchInPlace) {
      controls('playing');
      step(performance.now());
    } else paint();
  } catch (error) {
    const notice = get('error');
    notice.textContent = 'Не вдалося відкрити мультфільм: ' + error.message;
    notice.hidden = false;
    get('start').disabled = true;
    console.error(error);
  }
  async function loadStory(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Сценарій не знайдено');
    return response.json();
  }
})();
