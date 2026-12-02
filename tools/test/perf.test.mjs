import test from 'node:test';
import assert from 'node:assert/strict';
import { makeAdaptive, makePool } from '../../src/core/perf.js';

test('느리면 해상도를 내리고, 빨라지면 천천히 올린다', () => {
  const a = makeAdaptive(); let changes = 0;
  for (let k = 0; k < 600; k++) if (a.step(40, 0.04)) changes++;
  assert.ok(a.scale < 1 && a.scale >= 0.6 && changes >= 1);
  const low = a.scale;
  for (let k = 0; k < 1500; k++) a.step(8, 0.01);
  assert.ok(a.scale > low);
});
test('경계 근처에서 오르락내리락하지 않는다', () => {
  const a = makeAdaptive(); let flips = 0;
  for (let k = 0; k < 3000; k++) if (a.step(16 + (k % 2) * 4, 0.016)) flips++;   // 16~20ms: 중간 구간
  assert.equal(flips, 0);
});
test('풀은 반납한 것을 다시 쓴다', () => {
  const p = makePool(() => ({})); const a = p.get(); p.put(a); const b = p.get(); assert.equal(a, b); assert.equal(p.made, 1);
});
