'use strict';

Cartoon.audio = function audio(assets = {}) {
  let context;
  let master;
  let muted = false;
  let volume = .65;
  const oscillators = new Set();
  const samples = new Map();
  function levels() {
    if (master) master.gain.value = muted ? 0 : volume;
    for (const sample of samples.values()) {
      sample.volume = volume;
      sample.muted = muted;
    }
  }
  function unlock() {
    const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (AudioContext && !context) {
      context = new AudioContext();
      master = context.createGain();
      master.connect(context.destination);
      levels();
    }
    context?.resume().catch(() => {});
  }
  return {
    unlock,
    volume(value) { volume = value; levels(); },
    mute(value) { muted = value; levels(); if (muted) globalThis.speechSynthesis?.cancel(); },
    play(id, offset = 0) {
      if (muted) return;
      if (Object.hasOwn(assets,id)) {
        if (!samples.has(id)) samples.set(id,new Audio(assets[id]));
        const sample = samples.get(id);
        levels();
        sample.currentTime = offset;
        sample.play().catch(() => {});
      } else if (context) {
        for (const [from,to,length,type,level,delay = 0] of Cartoon.sounds.get(id)) {
          const at = context.currentTime + delay;
          const end = at + length;
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(from,at);
          osc.frequency.exponentialRampToValueAtTime(to,end);
          gain.gain.setValueAtTime(.001,at);
          gain.gain.exponentialRampToValueAtTime(level,at + .018);
          gain.gain.exponentialRampToValueAtTime(.001,end);
          osc.connect(gain).connect(master);
          oscillators.add(osc);
          osc.onended = () => { oscillators.delete(osc); osc.disconnect(); gain.disconnect(); };
          osc.start(at);
          osc.stop(end);
        }
      }
    },
    speak(text) {
      if (muted || !globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return;
      const voice = speechSynthesis.getVoices().find(item => item.localService && /^uk(?:[-_]|$)/i.test(item.lang));
      if (!voice) return;
      speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(text);
      speech.voice = voice;
      speech.lang = voice.lang;
      speech.volume = volume;
      speechSynthesis.speak(speech);
    },
    stop() {
      for (const osc of oscillators) osc.stop();
      oscillators.clear();
      for (const sample of samples.values()) sample.pause();
      globalThis.speechSynthesis?.cancel();
    }
  };
};
