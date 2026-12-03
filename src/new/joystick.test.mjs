import test from 'node:test';
import assert from 'node:assert/strict';
import { joystickVector } from './joystick.mjs';

test('짧은 이동은 정확한 방향과 비율을 유지한다', () => {
  const v = joystickVector(100, 100, 127.5, 72.5);
  assert.ok(Math.abs(v.x - 0.5) < 1e-12);
  assert.ok(Math.abs(v.y + 0.5) < 1e-12);
  assert.equal(v.offsetX, 27.5);
  assert.equal(v.offsetY, -27.5);
});

test('조이스틱을 반경 밖으로 끌어도 입력은 단위원 안에 제한된다', () => {
  const v = joystickVector(0, 0, 100, 100, 50);
  assert.ok(Math.abs(Math.hypot(v.x, v.y) - 1) < 1e-12);
  assert.ok(Math.abs(Math.hypot(v.offsetX, v.offsetY) - 50) < 1e-12);
});

test('손가락이 중심에 있으면 정지 입력을 반환한다', () => {
  assert.deepEqual(joystickVector(42, 91, 42, 91), { x: 0, y: 0, offsetX: 0, offsetY: 0 });
});
