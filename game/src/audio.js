// Lantern Cove — every sound is synthesized with WebAudio: no files, no network.
// A soft plucked-string feel for UI, water noises for casts and splashes, a
// rising creak for line tension and a little pentatonic jingle for a catch.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, freq = 800, q = 0.8, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
  if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.35, { gain: 0.12, freq: 500, slide: 900, q: 2 }); },
  splash(big = 1) { noise(0.28, { gain: 0.16 * big, freq: 900, slide: -500 }); tone(220, 0.18, { gain: 0.05, slide: -120 }); },
  nibble() { tone(660, 0.09, { type: 'triangle', gain: 0.08 }); },
  bite()   { tone(1180, 0.16, { type: 'triangle', gain: 0.22 }); tone(1560, 0.22, { type: 'triangle', gain: 0.18, delay: 0.07 }); noise(0.2, { gain: 0.14, freq: 1200, slide: -600 }); },
  hook()   { tone(520, 0.14, { type: 'square', gain: 0.06, slide: 300 }); noise(0.25, { gain: 0.18, freq: 1000, slide: -700 }); },
  reel()   { noise(0.05, { gain: 0.05, freq: 2400, q: 6 }); },
  creak(tension) { tone(90 + tension * 1.6, 0.12, { type: 'sawtooth', gain: 0.015 + tension * 0.0006 }); },
  snap()   { noise(0.12, { gain: 0.25, freq: 3000, q: 3 }); tone(300, 0.4, { gain: 0.12, slide: -220 }); },
  escape() { noise(0.4, { gain: 0.14, freq: 800, slide: -500 }); tone(392, 0.3, { type: 'triangle', gain: 0.1, slide: -140 }); },
  coin()   { tone(1320, 0.12, { type: 'triangle', gain: 0.14 }); tone(1760, 0.2, { type: 'triangle', gain: 0.12, delay: 0.06 }); },
  buy()    { sfx.coin(); tone(880, 0.18, { type: 'triangle', gain: 0.1, delay: 0.12 }); },
  denied() { tone(196, 0.2, { type: 'square', gain: 0.05 }); },
  catchJingle(rarity = 1) {
    const scale = [523, 587, 659, 784, 880, 1046, 1174];
    const notes = 3 + Math.min(4, rarity);
    for (let i = 0; i < notes; i++) tone(scale[i % scale.length] * (i >= scale.length ? 2 : 1), 0.32, { type: 'triangle', gain: 0.16, delay: i * 0.09 });
    noise(0.5, { gain: 0.1, freq: 700, slide: -300 });
  },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.16, delay: i * 0.13 })); },
};
