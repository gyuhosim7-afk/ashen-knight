// 강화 규칙. 숫자를 고치려면 이 파일만 보면 돼요.
export const MAX_UP = 10;

// 목표 단계(+n으로 올리기)마다: 성공 확률(%), 실패하면?
//  'none' = 그대로, 'down' = 한 단계 내려감, 'risk' = 40% 확률로 사라짐(아니면 한 단계 내려감, 보호 주문서가 있으면 사라지지 않음)
export const TABLE = {
  1: { rate: 100, fail: 'none' }, 2: { rate: 95, fail: 'none' }, 3: { rate: 90, fail: 'none' }, 4: { rate: 85, fail: 'none' }, 5: { rate: 80, fail: 'none' },
  6: { rate: 70, fail: 'down' }, 7: { rate: 62, fail: 'down' }, 8: { rate: 55, fail: 'down' },
  9: { rate: 40, fail: 'risk' }, 10: { rate: 25, fail: 'risk' },
};
export const DESTROY_CHANCE = 40;
export const BONUS_PER_UP = 0.1;   // 한 단계마다 기본 능력치(공격력·방어력·체력) +10%

export const cost = n => Math.round(20 * Math.pow(1.55, n - 1));   // 금화. 주문서는 별도로 1장

export function failText(n) {
  const f = TABLE[n].fail;
  return f === 'none' ? '실패해도 그대로' : f === 'down' ? '실패하면 한 단계 내려가요' : `실패하면 ${DESTROY_CHANCE}% 확률로 아이템이 사라져요`;
}

// 한 번 강화해 보기. 결과: 'success' | 'fail' | 'down' | 'destroyed' | 'protected'
export function tryEnhance(up, useProtect = false, rand = Math.random) {
  const n = up + 1, t = TABLE[n];
  if (!t) return { result: 'max', up };
  if (rand() * 100 < t.rate) return { result: 'success', up: n };
  if (t.fail === 'none') return { result: 'fail', up };
  if (t.fail === 'down') return { result: 'down', up: up - 1 };
  // risk
  if (rand() * 100 < DESTROY_CHANCE) return useProtect ? { result: 'protected', up: up - 1 } : { result: 'destroyed', up: -1 };
  return { result: 'down', up: up - 1 };
}
