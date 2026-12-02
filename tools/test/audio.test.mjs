import test from 'node:test';
import assert from 'node:assert/strict';
import { sliderToGain, dbToGain, vary, pickVariant, makeVoiceLimiter, makeMusicState } from '../../src/core/audiomath.js';

test('슬라이더는 제곱: 0, 1은 그대로 / 50%는 25%', () => {
  assert.equal(sliderToGain(0), 0); assert.equal(sliderToGain(1), 1); assert.equal(sliderToGain(0.5), 0.25); assert.equal(sliderToGain(9), 1); assert.equal(sliderToGain(-1), 0);
});
test('-6dB는 약 절반', () => assert.ok(Math.abs(dbToGain(-6) - 0.5) < 0.01));
test('변주는 범위 안, 같은 변형이 연달아 나오지 않는다', () => {
  for (let k = 0; k < 200; k++) { const v = vary(Math.random, 0.08, 0.12); assert.ok(v.rate >= 0.92 && v.rate <= 1.08 && v.vol <= 1 && v.vol >= 0.88); }
  let last = -1; for (let k = 0; k < 500; k++) { const n = pickVariant(3, last, Math.random); assert.notEqual(n, last); assert.ok(n >= 0 && n < 3); last = n; }
});
test('동시 소리 제한과 같은 소리 최소 간격', () => {
  const l = makeVoiceLimiter({ maxVoices: 3, minGap: 0.05 });
  assert.ok(l.allow('a', 0)); assert.ok(!l.allow('a', 0.01)); assert.ok(l.allow('b', 0.01)); assert.ok(l.allow('c', 0.02)); assert.ok(!l.allow('d', 0.03));
  assert.ok(l.allow('d', 0.5));
});
test('음악 전환: 바로 들어가고, 한참 조용해야 나온다, 깜박임 없음', () => {
  const m = makeMusicState({ exitDelay: 4, minHold: 2 });
  assert.equal(m.step(0.1, 1), 'combat');
  let flips = 0, prev = m.mode;
  for (let k = 0; k < 400; k++) { m.step(0.05, k % 10 < 3 ? 1 : 0); if (m.mode !== prev) { flips++; prev = m.mode; } }
  assert.equal(flips, 0);
  for (let k = 0; k < 200; k++) m.step(0.05, 0);
  assert.equal(m.mode, 'calm');
});
