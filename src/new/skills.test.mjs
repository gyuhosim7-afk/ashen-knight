// 세 가지 스킬 데이터와 순수 계산 함수의 동작을 검증한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, canUseSkill, calculateSkillDamage, isSkillUnlocked } from './skills.mjs';

test('세 스킬 데이터가 정확하고 변경 불가능하다', () => {
  assert.deepEqual(SKILLS, [
    {
      id: 'spin-slash',
      name: '회전 베기',
      unlockLevel: 1,
      cooldownSeconds: 6,
      manaCost: 20,
      damageMultiplier: 1.5,
    },
    {
      id: 'dash',
      name: '돌진',
      unlockLevel: 3,
      cooldownSeconds: 8,
      manaCost: 15,
      damageMultiplier: 1.2,
    },
    {
      id: 'guard-stance',
      name: '방어 태세',
      unlockLevel: 6,
      cooldownSeconds: 12,
      manaCost: 10,
      damageMultiplier: 0,
      damageReductionFraction: 0.6,
      durationSeconds: 3,
    },
  ]);
  assert.equal(Object.isFrozen(SKILLS), true);
  assert.ok(SKILLS.every(Object.isFrozen));
});

test('마나가 충분하고 쿨다운이 끝난 각 스킬은 사용할 수 있다', () => {
  for (const skill of SKILLS) {
    assert.equal(
      canUseSkill(skill.id, { mana: skill.manaCost, cooldownRemaining: 0, level: skill.unlockLevel }),
      true,
    );
  }
});

test('마나가 부족하거나 쿨다운이 남으면 사용할 수 없다', () => {
  assert.equal(canUseSkill('spin-slash', { mana: 19, cooldownRemaining: 0, level: 2 }), false);
  assert.equal(canUseSkill('dash', { mana: 15, cooldownRemaining: 0.01, level: 5 }), false);
});

test('알 수 없는 스킬과 잘못된 상태는 사용할 수 없다', () => {
  assert.equal(canUseSkill('unknown', { mana: 100, cooldownRemaining: 0, level: 100 }), false);
  for (const state of [null, [], {}, { mana: -1, cooldownRemaining: 0 },
    { mana: Number.NaN, cooldownRemaining: 0, level: 2 },
    { mana: 100, cooldownRemaining: Number.POSITIVE_INFINITY, level: 2 },
    { mana: 100, cooldownRemaining: -1, level: 2 }]) {
    assert.equal(canUseSkill('spin-slash', state), false);
  }
});

test('각 스킬은 요구 레벨부터 해금되고 해금 전에는 쓸 수 없다', () => {
  for (const skill of SKILLS) {
    assert.equal(isSkillUnlocked(skill.id, skill.unlockLevel - 1), false);
    assert.equal(isSkillUnlocked(skill.id, skill.unlockLevel), true);
    assert.equal(canUseSkill(skill.id, { mana: 100, cooldownRemaining: 0, level: skill.unlockLevel - 1 }), false);
    assert.equal(isSkillUnlocked(skill.id, 100), true);
  }
  assert.equal(isSkillUnlocked('unknown', 100), false);
  assert.equal(isSkillUnlocked('spin-slash', 1.5), false);
});

test('피해는 계수를 곱한 뒤 정수로 반올림한다', () => {
  assert.equal(calculateSkillDamage('spin-slash', 9), 14);
  assert.equal(calculateSkillDamage('dash', 9), 11);
  assert.equal(calculateSkillDamage('spin-slash', 0), 0);
  assert.equal(calculateSkillDamage('guard-stance', 100), 0);
});

test('알 수 없는 스킬과 잘못된 기본 피해는 0 피해다', () => {
  assert.equal(calculateSkillDamage('unknown', 10), 0);
  for (const damage of [-1, Number.NaN, Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY, '10', null]) {
    assert.equal(calculateSkillDamage('dash', damage), 0);
  }
});
