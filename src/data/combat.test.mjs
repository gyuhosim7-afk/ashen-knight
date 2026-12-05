import test from 'node:test';
import assert from 'node:assert/strict';
import { DMG_PER_FLOOR, HP_PER_FLOOR, enemyDmg, enemyHp } from './combat.js';

test('심층의 적 피해 성장은 체력 성장보다 완만해 급격한 즉사를 줄인다', () => {
  const boss = { hp: 250, dmg: 40 };
  assert.equal(enemyHp(boss, 1), 250);
  assert.equal(enemyDmg(boss, 1), 40);
  assert.equal(enemyHp(boss, 30), 2063);
  assert.equal(enemyDmg(boss, 30), 98);
  assert.ok(DMG_PER_FLOOR < HP_PER_FLOOR);
});
