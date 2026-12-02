import test from 'node:test';
import assert from 'node:assert/strict';
import { makeJuice, TIERS } from '../../src/core/juice.js';

test('흔들림은 trauma²: 절반이면 4분의 1', () => {
  const j = makeJuice(); j.addTrauma(1); const a = j.shake(); j.trauma = 0.5; assert.ok(Math.abs(j.shake() - a / 4) < 1e-9);
});
test('trauma는 1을 넘지 않고 실제 시간에 따라 줄어든다', () => {
  const j = makeJuice(); j.addTrauma(5); assert.equal(j.trauma, 1);
  for (let k = 0; k < 100; k++) j.update(0.01); assert.equal(j.trauma, 0); // 1초 뒤 완전히 가라앉음
});
test('설정 0%면 흔들림 0', () => {
  const j = makeJuice(() => 0); j.addTrauma(1); const o = j.offset(); assert.equal(o.x, 0); assert.equal(o.y, 0); assert.equal(o.roll, 0);
});
test('히트스톱은 정지 중 겹쳐 걸리지 않고 끝나면 배율 1로 돌아온다', () => {
  const j = makeJuice(); assert.ok(j.stop(0.1)); assert.ok(!j.stop(0.1));
  let s = j.update(0.05); assert.ok(s < 0.1); s = j.update(0.06); assert.ok(s < 0.1); s = j.update(0.016); assert.equal(s, 1);
});
test('크기별 반응: 클수록 세다', () => {
  assert.ok(TIERS.small.trauma < TIERS.medium.trauma && TIERS.medium.trauma < TIERS.large.trauma);
  assert.ok(TIERS.small.stop < TIERS.medium.stop && TIERS.medium.stop < TIERS.large.stop);
});
test('흔들림 값은 상한 안', () => {
  const j = makeJuice(); j.addTrauma(1); for (let k = 0; k < 500; k++) { j.t = k * 0.013; const o = j.offset(); assert.ok(Math.abs(o.x) <= j.MAX_OFFSET + 1e-9 && Math.abs(o.y) <= j.MAX_OFFSET + 1e-9); }
});
