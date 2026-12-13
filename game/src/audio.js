// All sound is synthesized with WebAudio — no audio files, fully offline.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.12, from = 1200, to = 300, delay = 0 } = {}) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.45, { gain: 0.10, from: 500, to: 2400 }); },
  splash() { noise(0.35, { gain: 0.16, from: 1800, to: 400 }); tone(320, 0.18, { slideTo: 140, gain: 0.08 }); },
  nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.07 }); },
  bite()   { tone(1320, 0.12, { type: 'square', gain: 0.10 }); tone(1760, 0.16, { type: 'square', gain: 0.10, delay: 0.09 }); },
  reel()   { tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.025 }); },
  surge()  { noise(0.5, { gain: 0.14, from: 700, to: 180 }); },
  snap()   { noise(0.12, { gain: 0.2, from: 3000, to: 900 }); tone(220, 0.4, { slideTo: 70, gain: 0.12, delay: 0.05 }); },
  escape() { tone(520, 0.35, { slideTo: 240, gain: 0.10 }); },
  perfect(){ [784, 988, 1319].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.12, delay: i * 0.07 })); },
  catch(rarity) {
    const scales = {
      common:    [523, 659, 784],
      rare:      [523, 659, 784, 1047],
      epic:      [587, 740, 880, 1175, 1479],
      legendary: [659, 784, 988, 1319, 1568, 2093],
    };
    (scales[rarity] || scales.common).forEach((f, i) =>
      tone(f, 0.28, { type: 'triangle', gain: 0.14, delay: i * 0.09 }));
  },
};
