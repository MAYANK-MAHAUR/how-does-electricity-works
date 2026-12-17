// Simple Web Audio cartoon sound effects (no external audio files needed)
(function () {
  let ctx = null;
  let enabled = true;
  let lastHumAt = 0;

  function audioCtx() {
    if (!enabled) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function beep(fromHz, toHz, dur, type = "triangle", vol = 0.12, delay = 0) {
    const c = audioCtx();
    if (!c) return;

    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, start);
    if (toHz !== fromHz) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), start + dur);
    }

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  window.SoundFX = {
    isEnabled: () => enabled,
    setEnabled: (next) => { enabled = Boolean(next); },
    playPop: (hz = 520) => beep(hz, hz * 1.35, 0.08),
    playSwitch: (on) => beep(on ? 260 : 360, on ? 520 : 180, 0.09, "square", 0.08),
    playNudge: () => beep(340, 720, 0.16, "sine", 0.14),
    playStartChord: () => [440, 554, 659, 880].forEach((n, i) => beep(n, n * 1.02, 0.18, "triangle", 0.1, i * 0.065)),
    playZapPop: () => {
      beep(420, 90, 0.28, "sawtooth", 0.13);
      beep(160, 70, 0.22, "triangle", 0.11, 0.07);
    },
    playQuiz: (ok) => ok
      ? (beep(523, 523, 0.12), beep(659, 784, 0.22, "triangle", 0.13, 0.095))
      : beep(240, 180, 0.2, "sawtooth", 0.09),
    pulseHum: (level) => {
      const now = performance.now();
      if (now - lastHumAt < 80) return;
      lastHumAt = now;
      const v = Math.max(0, Math.min(1, level));
      if (v > 0.02) beep(75 + v * 180, 75 + v * 180, 0.13, "triangle", 0.02 + v * 0.045);
    },
  };
})();
