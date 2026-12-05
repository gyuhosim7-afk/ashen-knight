import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_KITS, bossMovesForPhase, pickBossMove } from './bosses.js';
import { bossAttackHits, bossPhaseForHealth, capBossHitDamage } from '../new/boss-combat.mjs';

const expected = ['chainwraith', 'hurberus', 'mutant', 'warpgolem', 'lucifer', 'abyssal', 'guardian', 'vvarkhun', 'velite'];

test('아홉 보스 모두 3개 페이즈와 고유 패턴을 가진다', () => {
  assert.deepEqual(Object.keys(BOSS_KITS).sort(), [...expected].sort());
  for (const [key, kit] of Object.entries(BOSS_KITS)) {
    assert.equal(kit.phases.length, 3, key);
    assert.ok(kit.phases[2].speedMultiplier > kit.phases[0].speedMultiplier, `${key} must enrage by phase 3`);
    const ids = new Set(Object.keys(kit.abilities));
    for (const phase of kit.phases) {
      assert.ok(phase.moveIds.length >= 1, `${key} phase is empty`);
      for (const id of phase.moveIds) assert.ok(ids.has(id), `${key} missing ${id}`);
    }
    for (const move of Object.values(kit.abilities)) {
      assert.ok(move.wind >= 0.95, `${key}/${move.id} telegraph too short`);
      assert.ok(move.dmgK <= 0.6, `${key}/${move.id} damage too high`);
      assert.ok(move.tell.length > 10 && move.dodge.length > 10, `${key}/${move.id} needs readable tell and dodge help`);
    }
  }
  for (const key of ['chainwraith', 'hurberus', 'mutant']) assert.ok(Object.keys(BOSS_KITS[key].abilities).length >= 2, `${key} needs early-game patterns`);
  for (const key of ['abyssal', 'guardian', 'vvarkhun', 'velite']) assert.equal(Object.keys(BOSS_KITS[key].abilities).length, 5, `${key} should have about five late-game patterns`);
});

test('보스의 페이즈 능력 선택은 단계별로 바뀌고 쿨다운 능력은 제외한다', () => {
  const phase1 = bossMovesForPhase('lucifer', 1).map(move => move.id);
  const phase2 = bossMovesForPhase('lucifer', 2).map(move => move.id);
  assert.notDeepEqual(phase1, phase2);
  assert.equal(pickBossMove('chainwraith', 1, 11, {}, () => 0), null);
  const move = pickBossMove('chainwraith', 1, 8, { chainwraith_chain_sweep: 10 }, () => 0);
  assert.equal(move, null);
});

test('원·고리·선·부채꼴 경고와 타격 판정에서 피해 판정이 분명하다', () => {
  const player = { x: 0, z: 0 }, origin = { x: 0, z: -5 }, target = { x: 0, z: 0 };
  assert.equal(bossAttackHits({ shape: 'circle', radius: 2 }, { origin, target, player }), true);
  assert.equal(bossAttackHits({ shape: 'circle', radius: 2 }, { origin, target, player: { x: 5, z: 0 } }), false);
  assert.equal(bossAttackHits({ shape: 'ring', radius: 4 }, { origin, target: origin, player: { x: 0, z: -1.8 } }), true);
  assert.equal(bossAttackHits({ shape: 'ring', radius: 4 }, { origin, target: origin, player: origin }), false);
  assert.equal(bossAttackHits({ shape: 'line', radius: 1 }, { origin, target, player: { x: 0.5, z: -2 } }), true);
  assert.equal(bossAttackHits({ shape: 'line', radius: 1 }, { origin, target, player: { x: 3, z: -2 } }), false);
  assert.equal(bossAttackHits({ shape: 'line', radius: 1 }, { origin, target, player: { x: 0, z: 1 } }), true);
  assert.equal(bossAttackHits({ shape: 'cone', radius: 4, halfAngle: 0.6 }, { origin, target, aim: 0, player: { x: 0, z: -2 } }), true);
  assert.equal(bossAttackHits({ shape: 'cone', radius: 4, halfAngle: 0.6 }, { origin, target, aim: 0, player: { x: 3, z: -2 } }), false);
});

test('페이즈 경계와 보스 단일타격 상한을 유지한다', () => {
  assert.equal(bossPhaseForHealth(67, 100), 1);
  assert.equal(bossPhaseForHealth(66, 100), 2);
  assert.equal(bossPhaseForHealth(33, 100), 3);
  assert.equal(capBossHitDamage(500, 100), 35);
});
