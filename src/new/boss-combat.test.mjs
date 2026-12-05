import test from 'node:test';
import assert from 'node:assert/strict';
import { bossPhaseForHealth, capBossHitDamage } from './boss-combat.mjs';

test('보스는 체력 ⅔, ⅓ 지점에서 다음 페이즈로 전환한다', () => {
  assert.equal(bossPhaseForHealth(100, 100), 1);
  assert.equal(bossPhaseForHealth(67, 100), 1);
  assert.equal(bossPhaseForHealth(66, 100), 2);
  assert.equal(bossPhaseForHealth(34, 100), 2);
  assert.equal(bossPhaseForHealth(33, 100), 3);
  assert.equal(bossPhaseForHealth(0, 100), 3);
});

test('보스 단일 타격 피해는 최대 체력의 35% 이내로 제한한다', () => {
  assert.equal(capBossHitDamage(500, 100), 35);
  assert.equal(capBossHitDamage(20, 100), 20);
  assert.equal(capBossHitDamage(0, 100), 0);
  assert.throws(() => capBossHitDamage(1, 0), RangeError);
});
