// 간단한 소리(파일 없이 만든 효과음). 브라우저는 첫 클릭 뒤에야 소리를 허용해요.
let ctx = null, muted = false;
const ac = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {} return ctx; };
function tone(f, t0, dur, type = 'sine', vol = 0.12, f2 = null) {
  const c = ac(); if (!c || muted) return;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, c.currentTime + t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + t0 + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + t0); g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  o.connect(g).connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.05);
}
function noise(t0, dur, vol = 0.15) {
  const c = ac(); if (!c || muted) return;
  const n = c.sampleRate * dur, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = vol; s.connect(g).connect(c.destination); s.start(c.currentTime + t0);
}
export const sfx = {
  charge() { tone(180, 0, 1.1, 'sawtooth', 0.05, 520); tone(90, 0, 1.1, 'sine', 0.08, 260); },
  success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, 'triangle', 0.13)); },
  fail() { tone(220, 0, 0.35, 'sawtooth', 0.1, 90); noise(0, 0.25, 0.08); },
  destroy() { noise(0, 0.6, 0.25); tone(140, 0, 0.7, 'square', 0.1, 40); },
  pick() { tone(880, 0, 0.08, 'triangle', 0.08); tone(1320, 0.06, 0.1, 'triangle', 0.08); },
  coin() { tone(1568, 0, 0.06, 'square', 0.04); },
};
