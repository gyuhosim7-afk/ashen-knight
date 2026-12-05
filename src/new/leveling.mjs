// 레벨, 경험치, 레벨업 보너스를 계산하는 순수 모듈이다.

export const LEVEL_CAP = 100;
export const KILLS_PER_MINUTE = 8;

/** 층당 약 1.5레벨씩 오르는 HUD 권장 레벨. 67층부터 레벨 상한에 고정한다. */
export function recommendedLevelForFloor(floor) {
  if (!Number.isInteger(floor) || floor < 1) throw new RangeError('floor must be a positive integer');
  return Math.min(LEVEL_CAP, Math.max(1, Math.ceil(floor * 1.5)));
}

const XP_BASE = 10;
const XP_PER_ENEMY_LEVEL = 4;
const BONUS_PER_LEVEL = Object.freeze({ maxHp: 8, attack: 1, defense: 1, maxMana: 4 });

function assertLevel(level, name = 'level') {
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_CAP) {
    throw new RangeError(`${name} must be an integer from 1 to ${LEVEL_CAP}`);
  }
}

function assertNonNegativeFinite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
}

/** 동레벨 몬스터의 기본 경험치는 10 + 4 * (레벨 - 1)이다. */
export function xpForMonsterKill(enemyLevel, multiplier = 1) {
  assertLevel(enemyLevel, 'enemyLevel');
  assertNonNegativeFinite(multiplier, 'multiplier');
  return Math.round((XP_BASE + XP_PER_ENEMY_LEVEL * (enemyLevel - 1)) * multiplier);
}

/** 목표 시간은 4분에서 45분까지 레벨에 따라 제곱 곡선으로 늘어난다. */
export function targetMinutesForLevel(level) {
  assertLevel(level);
  return 4 + 41 * (((level - 1) / 99) ** 2);
}

/** 해당 레벨에서 다음 레벨로 오르는 경험치다. 레벨 상한에서는 0이다. */
export function xpThresholdForLevel(level) {
  assertLevel(level);
  if (level === LEVEL_CAP) return 0;
  const equalLevelXp = XP_BASE + XP_PER_ENEMY_LEVEL * (level - 1);
  return Math.round(targetMinutesForLevel(level) * KILLS_PER_MINUTE * equalLevelXp);
}

/** 지정 레벨에 도달할 때까지 필요한 누적 경험치다. */
export function totalXpForLevel(level) {
  assertLevel(level);
  let total = 0;
  for (let current = 1; current < level; current += 1) {
    total += xpThresholdForLevel(current);
  }
  return total;
}

/** 총 경험치를 현재 레벨과 해당 레벨 안의 진행도로 바꾼다. */
export function resolveExperience(totalXp) {
  assertNonNegativeFinite(totalXp, 'totalXp');
  let level = 1;
  let xpIntoLevel = totalXp;

  while (level < LEVEL_CAP) {
    const threshold = xpThresholdForLevel(level);
    if (xpIntoLevel < threshold) break;
    xpIntoLevel -= threshold;
    level += 1;
  }

  if (level === LEVEL_CAP) {
    return { level, xpIntoLevel: 0, xpToNextLevel: 0, progress: 1 };
  }

  const xpToNextLevel = xpThresholdForLevel(level);
  return {
    level,
    xpIntoLevel,
    xpToNextLevel,
    progress: xpIntoLevel / xpToNextLevel,
  };
}

/** 이전 레벨 다음부터 새 레벨까지 얻는 스탯 보너스를 합산한다. */
export function levelUpBonuses(oldLevel, newLevel) {
  assertLevel(oldLevel, 'oldLevel');
  assertLevel(newLevel, 'newLevel');
  if (newLevel < oldLevel) throw new RangeError('newLevel must not be below oldLevel');
  const attainedLevels = newLevel - oldLevel;
  return {
    maxHp: BONUS_PER_LEVEL.maxHp * attainedLevels,
    attack: BONUS_PER_LEVEL.attack * attainedLevels,
    defense: BONUS_PER_LEVEL.defense * attainedLevels,
    maxMana: BONUS_PER_LEVEL.maxMana * attainedLevels,
  };
}

/** 기본으로 1~99레벨의 목표 시간과 경험치 표를 만든다. */
export function generateExperienceTable(startLevel = 1, endLevel = LEVEL_CAP - 1) {
  assertLevel(startLevel, 'startLevel');
  assertLevel(endLevel, 'endLevel');
  if (endLevel >= LEVEL_CAP) throw new RangeError('endLevel must be below the level cap');
  if (startLevel > endLevel) throw new RangeError('startLevel must not exceed endLevel');

  return Array.from({ length: endLevel - startLevel + 1 }, (_, index) => {
    const level = startLevel + index;
    return {
      level,
      xpToNextLevel: xpThresholdForLevel(level),
      targetMinutes: targetMinutesForLevel(level),
      cumulativeXp: totalXpForLevel(level),
    };
  });
}
