// 전투 계산. 게임과 밸런스 검사가 같은 함수를 써서 숫자가 어긋나지 않게 해요.
export const DEF_K = 40;          // 방어력이 이만큼이면 받는 피해가 절반
export const VARIANCE = 0.1;      // 피해 흔들림 ±10%
export const HP_PER_FLOOR = 0.25; // 층마다 몹 체력 +25%, 전투의 도전성은 보존한다
export const DMG_PER_FLOOR = 0.05; // 층마다 몹 피해 +5%, 심층의 급작스러운 즉사를 줄인다

export const defenseMult = def => DEF_K / (DEF_K + def);

// 한 번 때리는 피해: 동작 기본 피해 × 공격력/10 × 흔들림 × 치명타. 반올림은 마지막에 한 번만.
export function hitDamage(baseDmg, st, rand = Math.random, forceCrit = null) {
  const crit = forceCrit ?? (rand() * 100 < st.crit);
  const v = 1 - VARIANCE + rand() * VARIANCE * 2;
  return { dmg: Math.max(1, Math.round(baseDmg * (st.attack / 10) * v * (crit ? 1 + st.critdmg / 100 : 1))), crit };
}
// 평균 피해(검사용): 흔들림은 평균 1, 치명타는 확률로 반영
export const avgHit = (baseDmg, st) => baseDmg * (st.attack / 10) * (1 + (st.crit / 100) * (st.critdmg / 100));

// 받는 피해(방어력 반영). 최소 1.
export const damageTaken = (dmg, def) => Math.max(1, Math.round(dmg * defenseMult(def)));

export const enemyHp = (T, floor) => Math.round(T.hp * (1 + HP_PER_FLOOR * (floor - 1)));
export const enemyDmg = (T, floor) => Math.round(T.dmg * (1 + DMG_PER_FLOOR * (floor - 1)));
