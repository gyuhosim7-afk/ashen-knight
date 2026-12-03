// 층의 리듬(level-design 스킬): 방마다 역할(beat)과 강도(0~1)를 주고, 그에 맞게 몹과 상자를 놓는다.
// 방 순서는 generate()가 준 길 순서(처음=시작 방, 마지막=출구 방)예요.
import { ENEMY_TYPES, actOf, FLOORS_PER_ACT } from '../data/enemies.js';
export const TYPES = { teach: '안전한 시작', combat: '전투', gauntlet: '도전', rest: '휴식', climax: '출구 수호' };
const MIDDLE = ['combat', 'combat', 'gauntlet', 'rest'];   // 가운데 방들의 반복 순서(톱니 모양 긴장)
const BASE = { teach: 0.1, combat: 0.5, gauntlet: 0.8, rest: 0.15, climax: 1.0 };

export function makeBeats(roomCount, floor = 1, rand = Math.random) {
  const beats = [];
  for (let i = 0; i < roomCount; i++) {
    let type;
    if (i === 0) type = 'teach';
    else if (i === roomCount - 1) type = 'climax';
    else if (i === roomCount - 2) type = 'rest';                  // 보스 앞에서는 꼭 숨 돌릴 곳
    else type = MIDDLE[(i - 1 + (floor % 2)) % MIDDLE.length];   // 층마다 시작 순서를 조금 바꿈
    // 두 방 연속 도전이 되지 않게(높은 강도 3연속 방지)
    if (type === 'gauntlet' && beats.length && beats[beats.length - 1].intensity >= 0.7) type = 'combat';
    const jitter = type === 'teach' || type === 'climax' ? 0 : (rand() - 0.5) * 0.1;
    beats.push({ room: i, type, intensity: Math.round((BASE[type] + jitter) * 100) / 100 });
  }
  return beats;
}

// 문제 목록(비어 있으면 통과). 스킬의 기본 기준: 시작은 teach, 높은 강도 3연속 금지, 보스 직전은 휴식.
export function pacingProblems(beats, high = 0.7, maxHighRun = 2) {
  const out = []; let run = 0;
  beats.forEach((b, i) => {
    run = b.intensity >= high ? run + 1 : 0;
    if (run > maxHighRun) out.push(`${b.room}번 방: 강한 방이 ${run}번 연속`);
    if (b.type === 'climax' && (i === 0 || beats[i - 1].type !== 'rest') && beats.length > 2) out.push(`${b.room}번 방: 출구 수호 직전이 휴식이 아님`);
  });
  if (beats.length && beats[0].type !== 'teach') out.push('첫 방이 안전한 시작이 아님');
  if (beats.length && beats[0].intensity > 0.2) out.push('첫 방 강도가 높음');
  return out;
}

// 층 번호별 몹 구성: 5층마다 한 막(드라이브 몹 팩 하나), 정예(heavy)는 출구 수호방에서만.
export function poolFor(floor) { return [...actOf(floor).pool]; }
export function eliteFor(floor, rand = Math.random) {
  const a = actOf(floor), inAct = (floor - 1) % FLOORS_PER_ACT;
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  // 막의 첫 층: 그 막의 보통 몹 중 센 것들. 그 뒤로는 정예 1마리 + 호위, 막의 마지막 층은 정예 2마리.
  const strong = [...new Set(a.pool)].sort((x, y) => ENEMY_TYPES[y].hp - ENEMY_TYPES[x].hp);
  if (inAct === 0) return [strong[0], strong[0], strong[1] || strong[0]];
  if (inAct === FLOORS_PER_ACT - 1) return [pick(a.heavy), pick(a.heavy), strong[0]];
  return [pick(a.heavy), strong[0], pick(a.pool)];
}

// 방의 크기와 강도로 몹 수 정하기
export function enemyCount(beat, floor, roomCells) {
  if (beat.type === 'teach' || beat.type === 'rest') return 0;
  const big = Math.max(1, roomCells / 30);                     // 넓은 구역일수록 몹 무리가 많다(디아블로식)
  const n = Math.round((1 + beat.intensity * (3 + floor * 0.3)) * big);
  return Math.max(1, Math.min(n, Math.floor(roomCells * 0.5), 24));
}
export const chestChance = type => ({ teach: 1, rest: 1, combat: 0.25, gauntlet: 0.5, climax: 0 }[type] ?? 0);
