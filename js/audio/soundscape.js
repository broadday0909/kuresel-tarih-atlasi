// Procedural Web Audio API Soundscape & Tactile UI Tone Synthesizer (Zero external assets)
(function () {
  let ctx = null;
  let ambientNodes = null;
  let activePreset = 'off';
  let masterVol = 0.22;

  const PRESETS = [
    { id: 'off', icon: '🔇', name_tr: 'Sessiz (Yalnızca Tıklama Efektleri)', name_en: 'Silent (UI Effects Only)', freqs: [] },
    { id: 'ottoman', icon: '🕌', name_tr: 'Hicaz & Anadolu Medeniyet Akustiği', name_en: 'Anatolian & Silk Road Resonance', freqs: [146.83, 220.0, 293.66, 369.99] },
    { id: 'renaissance', icon: '🏛️', name_tr: 'Klasik Rönesans & İlahi Armoni', name_en: 'Renaissance & Classical Harmony', freqs: [130.81, 196.0, 261.63, 329.63] },
    { id: 'cosmos', icon: '🌌', name_tr: 'Usturlap & Derin Uzay Rezonansı', name_en: 'Astrolabe & Deep Cosmos Drone', freqs: [110.0, 164.81, 220.0, 277.18] }
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(type = 'click') {
    const store = window.AtlasCore;
    if (store && !store.state.soundEnabled) return;
    const c = ensureCtx();
    if (!c) return;

    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);

    if (type === 'select') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === 'battle') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(196, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.24);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.27);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.06);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  }

  function stopAmbient() {
    if (!ambientNodes) return;
    try {
      ambientNodes.oscs.forEach(o => { try { o.stop(); } catch {} });
      ambientNodes.gain.disconnect();
    } catch { /* ignore */ }
    ambientNodes = null;
  }

  function setPreset(id) {
    activePreset = id;
    stopAmbient();
    const preset = PRESETS.find(p => p.id === id);
    if (!preset || !preset.freqs.length) return;
    const store = window.AtlasCore;
    if (store && !store.state.soundEnabled) return;

    const c = ensureCtx();
    if (!c) return;
    const master = c.createGain();
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    master.gain.setValueAtTime(0.001, c.currentTime);
    master.gain.linearRampToValueAtTime(masterVol * 0.14, c.currentTime + 1.1);
    filter.connect(master);
    master.connect(c.destination);

    const oscs = preset.freqs.map((f, idx) => {
      const o = c.createOscillator();
      o.type = idx % 2 === 0 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (idx - 1.5) * 4;
      o.connect(filter);
      o.start();
      return o;
    });
    ambientNodes = { oscs, gain: master };
  }

  function setVolume(v) {
    masterVol = Math.max(0, Math.min(1, Number(v) || 0));
    if (ambientNodes && ctx) {
      ambientNodes.gain.gain.setTargetAtTime(masterVol * 0.14, ctx.currentTime, 0.1);
    }
  }

  window.AtlasAudio = {
    PRESETS,
    playTone,
    setPreset,
    stopAmbient,
    setVolume,
    getPreset: () => activePreset,
    getVolume: () => masterVol
  };
})();
