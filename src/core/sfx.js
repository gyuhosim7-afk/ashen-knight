// 소리(파일 없이 만든 합성음). 버스: 마스터 ← 음악/효과음/UI/분위기. 브라우저는 첫 클릭 뒤에야 소리를 허용한다.
import { sliderToGain, vary, pickVariant, makeVoiceLimiter, makeMusicState } from './audiomath.js';
import { Settings } from './settings.js';

let ctx = null, buses = null, noiseBuf = null, lastVar = {};
const limiter = makeVoiceLimiter({ maxVoices: 24, minGap: 0.035 });
const R = Math.random;

function init() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(), comp = ctx.createDynamicsCompressor();   // 겹쳐도 깨지지 않게 리미터 역할
    comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);
    buses = { master };
    for (const k of ['music', 'sfx', 'ui', 'ambience']) { const g = ctx.createGain(); g.connect(master); buses[k] = g; }
    const n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = R() * 2 - 1;
    applySettings(Settings.get());
    Settings.on(applySettings);
    startAmbience(); startMusic();
  } catch { ctx = null; }
  return ctx;
}
function applySettings(s) {
  if (!buses) return; const t = ctx.currentTime;
  buses.master.gain.setTargetAtTime(sliderToGain(s.master) * 0.9, t, 0.03);
  for (const k of ['music', 'sfx', 'ui', 'ambience']) buses[k].gain.setTargetAtTime(sliderToGain(s[k]), t, 0.03);
}
const ac = () => { if (!ctx) init(); if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; };

function tone(f, t0, dur, { type = 'sine', vol = 0.12, to = null, bus = 'sfx', rate = 1 } = {}) {
  const c = ac(); if (!c) return; const T = c.currentTime + t0;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f * rate, T);
  if (to) o.frequency.exponentialRampToValueAtTime(to * rate, T + dur);
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  o.connect(g).connect(buses[bus]); o.start(T); o.stop(T + dur + 0.05);
}
function noise(t0, dur, { vol = 0.15, bus = 'sfx', lp = 0, hp = 0, rate = 1, sweep = 0 } = {}) {
  const c = ac(); if (!c) return; const T = c.currentTime + t0;
  const s = c.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate; s.loop = true;
  const g = c.createGain(); g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
  let node = s;
  if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; node.connect(f); node = f; }
  if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(lp, T); if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, T + dur); node.connect(f); node = f; }
  node.connect(g).connect(buses[bus]); s.start(T, R() * 1.5); s.stop(T + dur + 0.05);
}
// 막는 키로 같은 소리 폭주 방지 + 변형 고르기
const play = (key, n, fn) => { const c = ac(); if (!c || !limiter.allow(key, c.currentTime)) return; const v = pickVariant(n, lastVar[key], R); lastVar[key] = v; fn(v, vary(R)); };

// ----- 분위기(앰비언스): 낮은 웅웅거림 + 가끔 물방울 -----
function startAmbience() {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; const g = ctx.createGain(); g.gain.value = 0.18;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 90; lfo.connect(lg).connect(lp.frequency); lfo.start();
  s.connect(lp).connect(g).connect(buses.ambience); s.start();
  const drip = () => { const c = ac(); if (c && c.state === 'running') { tone(1800 + R() * 900, 0, 0.12, { type: 'sine', vol: 0.03, to: 700, bus: 'ambience' }); } setTimeout(drip, 3000 + R() * 6000); };
  setTimeout(drip, 4000);
}
// ----- 음악: 어두운 화음 두 겹 + 전투 때 낮은 북소리 -----
let musicG = null, combatG = null;
const music = makeMusicState();
function startMusic() {
  musicG = ctx.createGain(); musicG.gain.value = 0.5; musicG.connect(buses.music);
  for (const [f, v] of [[55, 0.30], [82.4, 0.2], [110.5, 0.12], [164.8, 0.06]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f; g.gain.value = v;
    l.frequency.value = 0.05 + R() * 0.08; lg.gain.value = v * 0.5; l.connect(lg).connect(g.gain); l.start();
    o.connect(g).connect(musicG); o.start();
  }
  combatG = ctx.createGain(); combatG.gain.value = 0; combatG.connect(buses.music);
  let beat = 0;
  setInterval(() => {
    if (!ctx || ctx.state !== 'running' || combatG.gain.value < 0.02) return;
    const T = ctx.currentTime, strong = beat++ % 4 === 0;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(strong ? 90 : 70, T); o.frequency.exponentialRampToValueAtTime(38, T + 0.25);
    g.gain.setValueAtTime(strong ? 0.5 : 0.3, T); g.gain.exponentialRampToValueAtTime(0.0001, T + 0.3); o.connect(g).connect(combatG); o.start(T); o.stop(T + 0.35);
  }, 500);
}

export const sfx = {
  unlock() { ac(); },
  // 전투 중인 몹 수를 알려주면 음악이 알아서 바뀐다
  setCombat(dt, chasers) { if (!ctx) return; const m = music.step(dt, chasers); const t = ctx.currentTime; combatG?.gain.setTargetAtTime(m === 'combat' ? 1 : 0, t, 0.8); musicG?.gain.setTargetAtTime(m === 'combat' ? 0.35 : 0.5, t, 1.2); },
  // 전투
  swing(heavy) { play('swing', 3, (v, p) => noise(0, heavy ? 0.28 : 0.18, { vol: heavy ? 0.16 : 0.1, hp: 500 + v * 250, lp: 5000, sweep: 900, rate: p.rate })); },
  hit(big) { play('hit', 3, (v, p) => { noise(0, 0.14, { vol: 0.2 * p.vol, lp: 3200 - v * 500, sweep: 400, rate: p.rate }); tone(big ? 110 : 150 + v * 20, 0, 0.16, { type: 'square', vol: 0.09 * p.vol, to: 55, rate: p.rate }); }); },
  block() { play('block', 2, (v, p) => { tone(900 + v * 150, 0, 0.12, { type: 'square', vol: 0.06, to: 500, rate: p.rate }); noise(0, 0.08, { vol: 0.1, hp: 1500 }); }); },
  parry() { play('parry', 1, () => { tone(1500, 0, 0.35, { type: 'triangle', vol: 0.12, to: 1100 }); tone(2250, 0, 0.25, { type: 'sine', vol: 0.06 }); noise(0, 0.06, { vol: 0.12, hp: 2500 }); }); },
  hurt() { play('hurt', 2, (v, p) => { tone(190 + v * 30, 0, 0.22, { type: 'sawtooth', vol: 0.1 * p.vol, to: 90, rate: p.rate }); noise(0, 0.12, { vol: 0.12, lp: 1200 }); }); },
  enemyDie() { play('edie', 2, (v, p) => { tone(130, 0, 0.5, { type: 'sawtooth', vol: 0.09, to: 45, rate: p.rate }); noise(0, 0.35, { vol: 0.1, lp: 900, sweep: 150 }); }); },
  roll() { play('roll', 1, () => noise(0, 0.2, { vol: 0.07, hp: 300, lp: 1800 })); },
  chest() { play('chest', 1, () => { noise(0, 0.25, { vol: 0.1, lp: 1500 }); tone(520, 0.12, 0.3, { type: 'triangle', vol: 0.08, to: 780 }); }); },
  // UI
  ui() { play('ui', 2, (v) => tone(700 + v * 120, 0, 0.05, { type: 'triangle', vol: 0.06, bus: 'ui' })); },
  // 강화
  charge() { tone(180, 0, 1.1, { type: 'sawtooth', vol: 0.05, to: 520, bus: 'ui' }); tone(90, 0, 1.1, { type: 'sine', vol: 0.08, to: 260, bus: 'ui' }); },
  success() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.5, { type: 'triangle', vol: 0.13, bus: 'ui' })); },
  fail() { tone(220, 0, 0.35, { type: 'sawtooth', vol: 0.1, to: 90, bus: 'ui' }); noise(0, 0.25, { vol: 0.08, bus: 'ui' }); },
  destroy() { noise(0, 0.6, { vol: 0.25, bus: 'ui' }); tone(140, 0, 0.7, { type: 'square', vol: 0.1, to: 40, bus: 'ui' }); },
  // 줍기
  pick() { play('pick', 1, () => { tone(880, 0, 0.08, { type: 'triangle', vol: 0.08 }); tone(1320, 0.06, 0.1, { type: 'triangle', vol: 0.08 }); }); },
  coin() { play('coin', 3, (v, p) => tone(1568, 0, 0.06, { type: 'square', vol: 0.04, rate: p.rate })); },
};
