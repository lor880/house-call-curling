// Tiny WebAudio rink sounds: granite clicks, release whoosh, score chime.
let ctx = null;
let enabled = true;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setSoundEnabled(on) {
  enabled = on;
  return enabled;
}

export function soundEnabled() {
  return enabled;
}

function tone(freq, seconds, gain, type = 'sine', slideTo = null) {
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export function playRelease() {
  tone(320, 0.28, 0.05, 'triangle', 140);
}

export function playStoneHit(strength) {
  tone(1150 + strength * 700, 0.09, 0.04 + strength * 0.1, 'square');
  tone(240, 0.12, 0.05 + strength * 0.08, 'triangle');
}

export function playSweepTick() {
  tone(1900, 0.04, 0.012, 'sawtooth', 1300);
}

export function playScore(points) {
  for (let i = 0; i < Math.max(1, points); i++) {
    setTimeout(() => tone(620 + i * 160, 0.22, 0.06, 'triangle'), i * 130);
  }
}
