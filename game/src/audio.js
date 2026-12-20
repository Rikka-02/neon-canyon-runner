// audio.js — every sound synthesised with WebAudio, no audio files.
// One job: engine hum that follows the throttle, plus short cues for
// rings, near misses, damage, refuelling and touchdown.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master);
    engineOsc.start();
    return true;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    setEngine(speedRatio, boosting, flying) {
      if (!ctx || !engineOsc) return;
      const target = flying ? 0.05 + speedRatio * 0.06 + (boosting ? 0.03 : 0) : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(
        54 + speedRatio * 92 + (boosting ? 26 : 0), ctx.currentTime, 0.12);
    },
    ring(combo) {
      const base = 660 + Math.min(combo, 12) * 45;
      tone(base, 0.16, 'sine', 0.22);
      tone(base * 1.5, 0.22, 'sine', 0.16);
    },
    nearMiss() { tone(1180, 0.14, 'triangle', 0.14, 520); },
    damage() { tone(140, 0.3, 'square', 0.2, 55); },
    refuel() { tone(440, 0.14, 'sine', 0.18); tone(880, 0.24, 'sine', 0.18); },
    touchdown() { tone(196, 0.35, 'triangle', 0.22, 98); },
    mission() { [523, 659, 784].forEach((f, i) =>
      setTimeout(() => tone(f, 0.2, 'sine', 0.18), i * 90)); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
  };
}
