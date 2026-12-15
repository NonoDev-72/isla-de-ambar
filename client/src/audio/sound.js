// Efectos sintetizados con WebAudio: no hay archivos de sonido.
let ctx = null;
export let muted = localStorage.getItem('ambar.mute') === '1';
export function setMuted(m) { muted = m; localStorage.setItem('ambar.mute', m ? '1' : '0'); }
addEventListener('pointerdown', () => { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); });

function tone(freq, at, len, { type = 'triangle', vol = 0.12, to = freq } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
function knock(at, vol = 0.2, freq = 1400) {
  const t = ctx.currentTime + at, n = ctx.sampleRate * 0.05, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(ctx.destination); s.start(t);
}
const FX = {
  dice() { [0, 0.11, 0.2, 0.34, 0.44, 0.62, 0.8, 0.92].forEach((t, i) => knock(t, 0.5 - i * 0.045, 1100 + Math.random() * 900)); },
  build() { knock(0, 0.6, 420); knock(0.09, 0.5, 620); tone(180, 0, 0.16, { to: 90, vol: 0.2 }); },
  gain() { tone(587, 0, 0.18); tone(784, 0.07, 0.24); },
  turn() { tone(523, 0, 0.3, { type: 'sine' }); tone(784, 0.14, 0.5, { type: 'sine' }); },
  raider() { tone(150, 0, 0.7, { type: 'sawtooth', to: 70, vol: 0.09 }); },
  card() { knock(0, 0.35, 3000); tone(660, 0.05, 0.2, { to: 990, vol: 0.07 }); },
  trade() { tone(880, 0, 0.1); tone(660, 0.1, 0.1); tone(880, 0.2, 0.2); },
  amber() { [659, 831, 988, 1319].forEach((f, i) => tone(f, i * 0.07, 0.5, { type: 'sine', vol: 0.08 })); },
  win() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, i * 0.13, 0.7, { vol: 0.13 })); },
};
export function play(name) { if (!muted && ctx?.state === 'running') FX[name]?.(); }
