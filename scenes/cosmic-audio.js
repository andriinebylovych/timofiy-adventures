'use strict';

(() => {
  // Mixer parameters and text from the supplied audio-pack manifests.
  const effects = {
  "shot": [
    0.32,
    100,
    10
  ],
  "hit": [
    0.4,
    80,
    15
  ],
  "enemy_down": [
    0.55,
    120,
    25
  ],
  "crystal": [
    0.58,
    90,
    35
  ],
  "laser_charge": [
    0.62,
    180,
    40
  ],
  "laser_fire": [
    0.78,
    400,
    65
  ],
  "heal": [
    0.7,
    400,
    50
  ],
  "shield_gain": [
    0.65,
    400,
    50
  ],
  "shield_block": [
    0.7,
    180,
    70
  ],
  "player_hurt": [
    0.75,
    300,
    80
  ],
  "boss_warning": [
    0.85,
    500,
    90
  ],
  "portal_open": [
    0.65,
    900,
    60
  ],
  "victory": [
    0.75,
    1000,
    85
  ],
  "ui_click": [
    0.35,
    70,
    5
  ]
};
  const lines = {
  "game_start": [
    "Пілоте, вирушаймо!",
    55,
    60000,
    false
  ],
  "laser_unlock": [
    "Суперлазер відкрито!",
    70,
    60000,
    false
  ],
  "laser_ready": [
    "Лазер готовий!",
    35,
    40000,
    false
  ],
  "boss_enter": [
    "Увага, бос!",
    90,
    6000,
    true
  ],
  "boss_vulnerable": [
    "Захист знято!",
    60,
    20000,
    false
  ],
  "portal_open": [
    "Портал відкрито!",
    65,
    20000,
    false
  ],
  "heal_awarded": [
    "Здоров’я відновлено!",
    50,
    12000,
    false
  ],
  "shield_awarded": [
    "Щит готовий!",
    50,
    12000,
    false
  ],
  "weapon_upgrade": [
    "Зброю посилено!",
    30,
    12000,
    false
  ],
  "boss_victory": [
    "Чудова робота, пілоте!",
    100,
    6000,
    true
  ],
  "game_over": [
    "Спробуймо ще раз!",
    100,
    6000,
    true
  ]
};
  const voiceEvents = {
    boss_arrival:'boss_enter', boss_exposed:'boss_vulnerable', weapon_up:'weapon_upgrade',
    victory:'boss_victory', lost:'game_over', heal:'heal_awarded', shield_gain:'shield_awarded'
  };
  const accent = { game_start:'ui_click', laser_unlock:'laser_charge', laser_ready:'laser_charge',
    boss_arrival:'boss_warning', boss_exposed:'crystal', weapon_up:'crystal', lost:'player_hurt',
    energy:'laser_charge', flash:'crystal' };

  function settings(storage,legacyMute) {
    let data;
    try { data = JSON.parse(storage.getItem('cosmic-settings-v1')); } catch { /* Optional storage. */ }
    const volume = (value,fallback) => Number.isFinite(value) ? Math.min(1,Math.max(0,value)) : fallback;
    return { effects:data?.effects ?? !legacyMute, voice:data?.voice !== false, auto:data?.auto !== false,
      fxVolume:volume(data?.fxVolume,.35), voiceVolume:volume(data?.voiceVolume,.65) };
  }

  function mixer(assets,config,caption) {
    const active = new Map();
    const recent = new Map();
    const spoken = new Map();
    let line = null;
    let lastSpeech = -Infinity;
    let captionUntil = 0;
    let unlocked = false;

    function refresh() {
      for (const [sample, cue] of active) {
        // Reserve headroom for the other voices and the narration.
        const duck = line && cue.id === 'shot' ? .24 : 1;
        sample.volume = Math.min(.105,config.fxVolume*cue.gain*duck);
      }
      if (line?.sample) line.sample.volume = config.voiceVolume;
    }

    function stopEffects() {
      for (const sample of active.keys()) sample.pause();
      active.clear();
    }
    function stopVoice() {
      const current = line;
      line = null;
      if (current?.sample) current.sample.pause();
      if (current?.utterance) globalThis.speechSynthesis?.cancel();
      refresh();
    }
    function stop() {
      stopEffects();
      stopVoice();
      caption.hidden = true;
    }
    function update() {
      if (!config.effects) stopEffects();
      if (!config.voice || (line && performance.now() >= line.expires)) stopVoice();
      if (performance.now() >= captionUntil) caption.hidden = true;
      refresh();
    }
    function play(id) {
      const key = accent[id] ?? id;
      const spec = effects[key];
      const source = assets['cosmic-'+key];
      const now = performance.now();
      if (!unlocked || !config.effects || !spec || !source || typeof Audio !== 'function') return;
      const [gain,interval,priority] = spec;
      if (now-(recent.get(key) ?? -Infinity) < interval) return;
      if (active.size >= 8) {
        const quietest = Array.from(active).sort((a,b) => a[1].priority-b[1].priority)[0];
        if (quietest[1].priority >= priority) return;
        quietest[0].pause();
        active.delete(quietest[0]);
      }
      recent.set(key,now);
      try {
        const sample = new Audio(source);
        const done = () => active.delete(sample);
        sample.addEventListener('ended',done,{once:true});
        sample.addEventListener('error',done,{once:true});
        active.set(sample,{ gain,priority,id:key });
        refresh();
        sample.play().catch(done);
      } catch { /* Browsers can decline audio output. */ }
    }

    function speak(event) {
      const key = voiceEvents[event] ?? event;
      if (!lines[key]) return;
      const [text,priority,interval,important] = lines[key];
      const now = performance.now();
      if (now-(spoken.get(key) ?? -Infinity) < interval || line && (!important || priority <= line.priority)) return;
      if (!important && now-lastSpeech < 6000) return;
      caption.textContent = text;
      caption.hidden = false;
      captionUntil = now+2400;
      spoken.set(key,now);
      if (!config.voice || !unlocked) return;
      stopVoice();
      const current = {priority,expires:now+4200};
      const done = () => { if (line === current) { line = null; refresh(); } };
      const source = assets['cosmic-voice-'+key];
      try {
        if (source && typeof Audio === 'function') {
          const sample = current.sample = new Audio(source);
          sample.volume = config.voiceVolume;
          sample.addEventListener('ended',done,{once:true});
          sample.addEventListener('error',done,{once:true});
          line = current;
          sample.play().catch(done);
        } else {
          const synthesis = globalThis.speechSynthesis;
          const voice = synthesis?.getVoices().find(item => item.localService && /^uk(?:-|$)/i.test(item.lang));
          if (!voice || !globalThis.SpeechSynthesisUtterance) return;
          const utterance = current.utterance = new SpeechSynthesisUtterance(text);
          utterance.voice = voice;
          utterance.lang = 'uk-UA';
          utterance.volume = config.voiceVolume;
          utterance.onend = done;
          utterance.onerror = done;
          line = current;
          synthesis.speak(utterance);
        }
        lastSpeech = now;
        refresh();
      } catch { done(); }
    }
    return { unlock() { unlocked = true; }, stop, update, emit(id) { play(id); speak(id); } };
  }

  Cartoon.cosmicAudio = {settings,mixer};
})();
