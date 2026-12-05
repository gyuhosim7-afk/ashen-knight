// 레벨·경험치 계산의 공식과 경계 조건을 확인한다.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVEL_CAP,
  KILLS_PER_MINUTE,
  recommendedLevelForFloor,
  xpForMonsterKill,
  targetMinutesForLevel,
  xpThresholdForLevel,
  totalXpForLevel,
  resolveExperience,
  levelUpBonuses,
  generateExperienceTable,
} from './leveling.mjs';

test('층별 권장 레벨은 진행에 따라 오르고 100레벨에서 멈춘다', () => {
  assert.equal(recommendedLevelForFloor(1), 2);
  assert.equal(recommendedLevelForFloor(10), 15);
  assert.equal(recommendedLevelForFloor(30), 45);
  assert.equal(recommendedLevelForFloor(99), LEVEL_CAP);
  assert.throws(() => recommendedLevelForFloor(0), RangeError);
});

test('몬스터 처치 경험치는 동레벨 기본값과 배율을 적용한다', () => {
  assert.equal(xpForMonsterKill(1), 10);
  assert.equal(xpForMonsterKill(5), 26);
  assert.equal(xpForMonsterKill(5, 1.5), 39);
  assert.equal(xpForMonsterKill(1, 0), 0);
});

test('초반과 후반 목표 시간 및 경험치 문턱값이 모델을 따른다', () => {
  assert.equal(KILLS_PER_MINUTE, 8);
  assert.equal(targetMinutesForLevel(1), 4);
  assert.ok(targetMinutesForLevel(1) >= 3 && targetMinutesForLevel(1) <= 5);
  assert.ok(targetMinutesForLevel(5) >= 3 && targetMinutesForLevel(5) <= 5);
  assert.ok(targetMinutesForLevel(99) >= 30 && targetMinutesForLevel(99) <= 60);
  assert.equal(xpThresholdForLevel(1), 320);
  assert.equal(xpThresholdForLevel(LEVEL_CAP), 0);
  assert.equal(xpThresholdForLevel(1), Math.round(4 * 8 * 10));
});

test('레벨 누적 경험치와 경험치 해석은 경계에서 일치한다', () => {
  const levelTwoXp = totalXpForLevel(2);
  assert.equal(levelTwoXp, xpThresholdForLevel(1));
  assert.deepEqual(resolveExperience(levelTwoXp - 1), {
    level: 1,
    xpIntoLevel: 319,
    xpToNextLevel: 320,
    progress: 319 / 320,
  });
  assert.deepEqual(resolveExperience(levelTwoXp), {
    level: 2,
    xpIntoLevel: 0,
    xpToNextLevel: xpThresholdForLevel(2),
    progress: 0,
  });
  const capXp = totalXpForLevel(LEVEL_CAP);
  assert.deepEqual(resolveExperience(capXp), {
    level: LEVEL_CAP,
    xpIntoLevel: 0,
    xpToNextLevel: 0,
    progress: 1,
  });
  assert.equal(resolveExperience(capXp + 999).level, LEVEL_CAP);
});

test('레벨업 보너스는 획득 레벨 수만큼 합산되고 상한을 넘지 않는다', () => {
  assert.deepEqual(levelUpBonuses(1, 1), { maxHp: 0, attack: 0, defense: 0, maxMana: 0 });
  assert.deepEqual(levelUpBonuses(1, 4), { maxHp: 24, attack: 3, defense: 3, maxMana: 12 });
  assert.deepEqual(levelUpBonuses(99, 100), { maxHp: 8, attack: 1, defense: 1, maxMana: 4 });
});

test('표는 레벨 1~99의 목표 시간, 다음 문턱, 누적 경험치를 담는다', () => {
  const table = generateExperienceTable();
  assert.equal(table.length, 99);
  assert.equal(table[0].level, 1);
  assert.equal(table[0].targetMinutes, 4);
  assert.equal(table[0].xpToNextLevel, 320);
  assert.equal(table[0].cumulativeXp, 0);
  assert.equal(table.at(-1).level, 99);
  assert.equal(table.at(-1).cumulativeXp, totalXpForLevel(99));
});

test('잘못된 레벨, 경험치, 배율, 범위는 거부한다', () => {
  assert.throws(() => xpForMonsterKill(0), RangeError);
  assert.throws(() => xpForMonsterKill(1, -1), RangeError);
  assert.throws(() => xpForMonsterKill(1, Infinity), RangeError);
  assert.throws(() => xpThresholdForLevel(1.5), RangeError);
  assert.throws(() => totalXpForLevel(LEVEL_CAP + 1), RangeError);
  assert.throws(() => resolveExperience(-1), RangeError);
  assert.throws(() => resolveExperience(NaN), RangeError);
  assert.throws(() => levelUpBonuses(5, 4), RangeError);
  assert.throws(() => generateExperienceTable(99, 100), RangeError);
  assert.throws(() => generateExperienceTable(8, 7), RangeError);
});
