// 몹 공격 패턴(화면 라이브러리 없이 쓰는 순수 모듈).
// clip = 몹 GLB 안의 동작 이름(뼈대 넣을 때 같은 이름으로 넣는다), at = 그 동작 안에서 타격하는 초(손발이 가장 빠른 순간을 잰 값),
// wind = 게임에서 시작부터 타격까지 걸리는 초(짧을수록 피하기 어렵다), recover = 타격 뒤 멈춰 있는 초,
// kind: melee(앞 부채꼴) · heavy(큰 한 방, 바닥 경고) · spin(주위 전체) · leap(뛰어들기) · combo(두 번 타격) · kick(밀치기)
//       bolt(투사체) · nova(플레이어 발밑 폭발, 바닥 경고)
// dmgK = 기본 피해 배율, range/minRange = 쓸 수 있는 거리(m), radius = 범위 공격 반경(m), cd = 이 패턴만의 대기(초), w = 고를 가중치
export const MOVES = {
  // 칼·방패 팩
  sw_slash:   { clip: 'sw_slash',   at: 0.6,  wind: 0.55, recover: 0.35, kind: 'melee', dmgK: 1.0, range: 2.0, cd: 0,   w: 3 },
  sw_slash5:  { clip: 'sw_slash_5', at: 0.6,  wind: 0.5,  recover: 0.35, kind: 'melee', dmgK: 1.0, range: 2.0, cd: 0,   w: 2 },
  sw_combo:   { clip: 'sw_slash_4', at: 0.7,  at2: 1.45, wind: 0.6, recover: 0.4, kind: 'combo', dmgK: 0.8, range: 2.2, cd: 5, w: 2 },
  sw_heavy:   { clip: 'sw_attack_2', at: 0.6, wind: 0.85, recover: 0.5,  kind: 'heavy', dmgK: 1.7, range: 2.4, radius: 2.0, cd: 6, w: 1.5 },
  sw_kick:    { clip: 'sw_kick',    at: 0.4,  wind: 0.4,  recover: 0.3,  kind: 'kick',  dmgK: 0.6, range: 1.7, cd: 4,   w: 1 },
  // 도끼·망치 팩
  axe_down:   { clip: 'axe_melee_attack_downward',   at: 0.83, wind: 0.75, recover: 0.5, kind: 'heavy', dmgK: 1.4, range: 2.6, radius: 1.8, cd: 0, w: 3 },
  axe_horiz:  { clip: 'axe_melee_attack_horizontal', at: 1.0,  wind: 0.7,  recover: 0.4, kind: 'melee', dmgK: 1.1, range: 2.6, cd: 0, w: 2 },
  axe_spin:   { clip: 'axe_melee_attack_360_high',   at: 1.07, wind: 0.9,  recover: 0.5, kind: 'spin',  dmgK: 1.3, range: 2.8, radius: 3.0, cd: 7, w: 1.5 },
  axe_combo:  { clip: 'axe_melee_combo_attack_ver_3', at: 1.03, at2: 1.9, wind: 0.75, recover: 0.5, kind: 'combo', dmgK: 0.9, range: 2.6, cd: 6, w: 1.5 },
  axe_leap:   { clip: 'axe_melee_run_jump_attack',   at: 1.7,  wind: 1.0,  recover: 0.6, kind: 'leap',  dmgK: 1.5, range: 8.0, minRange: 3.5, radius: 2.2, cd: 9, w: 2 },
  axe_kick:   { clip: 'axe_melee_attack_kick_ver_2', at: 0.6,  wind: 0.45, recover: 0.3, kind: 'kick',  dmgK: 0.6, range: 1.8, cd: 4, w: 1 },
  // 마법 팩
  mag_bolt:   { clip: 'mag_1h_magic_attack_01',      at: 0.8,  wind: 0.6,  recover: 0.4, kind: 'bolt',  dmgK: 1.0, range: 10, cd: 0, w: 3 },
  mag_bolt2:  { clip: 'mag_2h_magic_attack_01',      at: 1.13, wind: 0.8,  recover: 0.5, kind: 'bolt',  dmgK: 1.4, range: 11, cd: 4, w: 1.5, big: true },
  mag_nova:   { clip: 'mag_2h_magic_area_attack_01', at: 1.27, wind: 1.1,  recover: 0.6, kind: 'nova',  dmgK: 1.6, range: 9, radius: 2.4, cd: 8, w: 1.5 },
  mag_blast:  { clip: 'mag_2h_magic_area_attack_02', at: 1.8,  wind: 1.0,  recover: 0.6, kind: 'spin',  dmgK: 1.2, range: 3.0, radius: 3.2, cd: 7, w: 2 },   // 붙으면 주변 폭발
  // 괴물 팩
  mut_swipe:  { clip: 'mut_swiping',     at: 1.3,  wind: 0.8, recover: 0.45, kind: 'melee', dmgK: 1.1, range: 2.4, cd: 0, w: 3 },
  mut_punch:  { clip: 'mut_punch',       at: 0.3,  wind: 0.35, recover: 0.3, kind: 'kick',  dmgK: 0.8, range: 1.9, cd: 3, w: 2 },
  mut_leap:   { clip: 'mut_jump_attack', at: 1.55, wind: 1.0, recover: 0.6, kind: 'leap',  dmgK: 1.5, range: 8.0, minRange: 3.5, radius: 2.4, cd: 8, w: 2 },
  mut_roar:   { clip: 'mut_roaring',     at: 1.6,  wind: 1.1, recover: 0.6, kind: 'spin',  dmgK: 0.9, range: 3.2, radius: 3.6, cd: 10, w: 1 },
  // 좀비 팩
  zom_hit:    { clip: 'zom_attack',  at: 1.0,  wind: 0.75, recover: 0.4, kind: 'melee', dmgK: 1.0, range: 1.8, cd: 0, w: 3 },
  zom_bite:   { clip: 'zom_neck_bite', at: 0.77, wind: 0.5, recover: 0.6, kind: 'melee', dmgK: 1.4, range: 1.5, cd: 5, w: 1.5 },
  zom_scream: { clip: 'zom_scream',  at: 0.93, wind: 0.9,  recover: 0.5, kind: 'spin',  dmgK: 0.7, range: 3.0, radius: 3.4, cd: 9, w: 1 },
  // 뼈대 없는 몹(코드로 흔드는 몹)용
  body_bite:  { clip: null, at: 0, wind: 0.6,  recover: 0.35, kind: 'melee', dmgK: 1.0, range: 1.9, cd: 0, w: 3 },
  body_slam:  { clip: null, at: 0, wind: 0.95, recover: 0.5,  kind: 'heavy', dmgK: 1.6, range: 2.4, radius: 2.2, cd: 6, w: 1.5 },
  body_pounce:{ clip: null, at: 0, wind: 0.8,  recover: 0.5,  kind: 'leap',  dmgK: 1.3, range: 7.5, minRange: 3.0, radius: 2.0, cd: 7, w: 2 },
  body_spit:  { clip: null, at: 0, wind: 0.6,  recover: 0.4,  kind: 'bolt',  dmgK: 1.0, range: 10, cd: 0, w: 3 },
  body_burst: { clip: null, at: 0, wind: 1.2,  recover: 0.4,  kind: 'spin',  dmgK: 2.0, range: 2.2, radius: 3.0, cd: 99, w: 5 },   // 폭탄형: 터진다
};

// 범위 공격(바닥에 경고 원을 그리는 것)
export const TELEGRAPHED = new Set(['heavy', 'spin', 'leap', 'nova']);
export const isRanged = m => m.kind === 'bolt' || m.kind === 'nova';

// 지금 거리와 각 패턴 대기시간으로 쓸 수 있는 패턴 하나 고르기(가중치 무작위). 없으면 null.
export function pickMove(keys, dist, cds = {}, rand = Math.random) {
  const ok = keys.map(k => [k, MOVES[k]]).filter(([k, m]) => m && dist <= m.range && dist >= (m.minRange || 0) && !((cds[k] || 0) > 0));
  if (!ok.length) return null;
  let sum = 0; for (const [, m] of ok) sum += m.w;
  let x = rand() * sum;
  for (const [k, m] of ok) { x -= m.w; if (x <= 0) return k; }
  return ok[ok.length - 1][0];
}

// 이 몹이 가장 멀리서 쓸 수 있는 거리(다가갈지 정할 때). 뛰어들기·투사체는 따로 계산.
export const maxReach = keys => Math.max(...keys.map(k => MOVES[k]?.kind === 'leap' ? 0 : MOVES[k]?.range || 0));
// 이 몹이 쓰는 동작 이름들(뼈대 넣을 때 필요한 목록)
export const clipsOf = keys => [...new Set(keys.map(k => MOVES[k]?.clip).filter(Boolean))];
