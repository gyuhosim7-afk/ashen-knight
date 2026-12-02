// 세 가지 스킬의 불변 데이터와 순수 판정 함수를 제공한다.
const skillRows = [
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
];

/** 스킬 표와 각 행은 변경할 수 없다. */
export const SKILLS = Object.freeze(
  skillRows.map((skill) => Object.freeze(skill)),
);

const isFiniteNonnegative = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const findSkill = (skillId) => SKILLS.find((skill) => skill.id === skillId);

/** 스킬의 해금 레벨에 도달했는지 확인한다. */
export function isSkillUnlocked(skillId, level) {
  const skill = findSkill(skillId);
  return Boolean(skill && Number.isInteger(level) && level >= skill.unlockLevel && level <= 100);
}

/** 스킬 해금 레벨에 도달했고 마나가 충분하며 쿨다운이 끝났는지 확인한다. */
export function canUseSkill(skillId, state) {
  const skill = findSkill(skillId);
  if (!skill || state === null || typeof state !== 'object' || Array.isArray(state)) {
    return false;
  }

  const { mana, cooldownRemaining, level } = state;
  return (
    isSkillUnlocked(skillId, level) &&
    isFiniteNonnegative(mana) &&
    isFiniteNonnegative(cooldownRemaining) &&
    mana >= skill.manaCost &&
    cooldownRemaining === 0
  );
}

/** 기본 피해에 계수를 곱하고 가장 가까운 정수로 반올림한다. */
export function calculateSkillDamage(skillId, baseDamage) {
  const skill = findSkill(skillId);
  if (!skill || !isFiniteNonnegative(baseDamage)) return 0;
  return Math.round(baseDamage * skill.damageMultiplier);
}
