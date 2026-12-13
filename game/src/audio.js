// audio.js — every sound is synthesized with WebAudio: sonar pings,
// ice crunch, splashes, reel clicks, the snap of a lost line, market
// coins, and the aurora surge chime. No audio files, no network.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, volume, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(master);
  source.start(t0);
}

export const sfx = {
  sonarPing() { tone(1180, 1160, 0.5, 'sine', 0.16); tone(2360, 2320, 0.3, 'sine', 0.05); },
  sonarBlip(depth) { tone(1500 - depth * 700, 1400 - depth * 700, 0.12, 'sine', 0.07); },
  drill() { noiseBurst(0.35, 700, 0.3); noiseBurst(0.25, 1400, 0.18, 0.12); },
  splash() { noiseBurst(0.3, 900, 0.22); tone(320, 140, 0.22, 'sine', 0.08); },
  hook() { tone(520, 880, 0.14, 'triangle', 0.18); },
  chainAdd(n) { tone(600 + n * 90, 900 + n * 110, 0.12, 'triangle', 0.15); },
  reelClick() { noiseBurst(0.03, 2600, 0.05); },
  warning() { tone(196, 185, 0.16, 'square', 0.06); },
  snap() { noiseBurst(0.12, 3200, 0.3); tone(900, 120, 0.35, 'sawtooth', 0.12); },
  slip() { tone(700, 300, 0.3, 'sine', 0.14); },
  burst() { noiseBurst(0.45, 1100, 0.3); tone(240, 520, 0.3, 'sine', 0.1); },
  coin() { tone(1320, 1320, 0.09, 'square', 0.07); tone(1760, 1760, 0.16, 'square', 0.07, 0.08); },
  buy() { sfx.coin(); tone(880, 1174, 0.18, 'triangle', 0.12, 0.16); },
  denied() { tone(220, 196, 0.18, 'square', 0.08); },
  surge() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.7, 'sine', 0.1, i * 0.13));
  },
  newSpecies() { [784, 988, 1174].forEach((f, i) => tone(f, f, 0.35, 'triangle', 0.12, i * 0.1)); },
  nightEnd() { [392, 330, 262].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.12, i * 0.18)); },
};
