// 층마다 "몇 번에 죽이고, 몇 번 맞으면 죽는지" 표를 만든다(rpg 스킬: 목표와 비교).
// 목표: 일반 몹은 2~4번에 쓰러지고, 플레이어는 일반 몹에게 5~30번 맞으면 죽는다. 보스는 체력 1.6배를 적용해 5~16번 / 플레이어 4~18번.
import { rollItem, rollRarity, computeStats, starterEquip } from '../src/data/items.js';
import { ENEMY_TYPES } from '../src/data/enemies.js';
import { avgHit, damageTaken, enemyHp, enemyDmg } from '../src/data/combat.js';

export const BANDS = { normal: { kill: [2, 4.5], survive: [5, 30] }, elite: { kill: [5, 16], survive: [4, 18] } };
const NORMAL_HIT = (15 + 17) / 2;      // 일반 두 타의 기본 피해(ONE_HAND)

// 그 층까지 가면서 실제로 주웠을 법한 장비를 입은 플레이어(평균).
// 층마다 장비 8개쯤(몹 55%·상자 45%)을 줍고, 칸마다 가장 센 것을 끼고, 시작 장비(녹슨 장검, 나무 방패)에서 출발한다.
const ITEMS_PER_FLOOR = 8;
const score = (it) => { const st = computeStats({ [it.slot]: it }); return st.attack * 3 + st.hp / 5 + st.def * 2 + st.crit + st.critdmg / 5 + st.atkspd; };
export function typicalStats(floor, samples = 120) {
  const sum = {}; let n = 0;
  for (let k = 0; k < samples; k++) {
    const equip = starterEquip();
    for (let f = 1; f <= floor; f++) for (let i = 0; i < ITEMS_PER_FLOOR; i++) {
      const it = rollItem({ floor: f, rarity: rollRarity(Math.random() < 0.45 ? 'chest' : 'mob', f, 0) });
      const cur = equip[it.slot]; if (!cur || score(it) > score(cur)) equip[it.slot] = it;
    }
    for (const slot of ['weapon', 'shield', 'helm', 'armor']) if (equip[slot]) equip[slot].up = Math.min(10, Math.floor(floor * 0.6));   // 강화도 이 정도 했다고 가정
    const st = computeStats(equip); for (const [a, b] of Object.entries(st)) sum[a] = (sum[a] || 0) + b; n++;
  }
  for (const a of Object.keys(sum)) sum[a] /= n;
  return sum;
}

export function table(floors = [1, 2, 3, 5, 8, 10]) {
  const rows = [];
  for (const f of floors) {
    const st = typicalStats(f), hit = avgHit(NORMAL_HIT, st);
    for (const [key, T] of Object.entries(ENEMY_TYPES)) {
      const kind = T.heavy ? 'elite' : 'normal', hp = enemyHp(T, f) * (T.heavy ? 1.6 : 1), d = damageTaken(enemyDmg(T, f), st.def);
      rows.push({ floor: f, enemy: key, kind, playerHp: Math.round(st.hp), hit: +hit.toFixed(1), kill: +(hp / hit).toFixed(1), survive: +(st.hp / d).toFixed(1) });
    }
  }
  return rows;
}

export function outliers(rows) {
  const out = [];
  for (const r of rows) {
    const b = BANDS[r.kind];
    if (r.kill < b.kill[0] || r.kill > b.kill[1]) out.push(`${r.floor}층 ${r.enemy}: 처치 ${r.kill}번 (목표 ${b.kill.join('~')})`);
    if (r.survive < b.survive[0] || r.survive > b.survive[1]) out.push(`${r.floor}층 ${r.enemy}: 버티는 횟수 ${r.survive}번 (목표 ${b.survive.join('~')})`);
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('balance_check.mjs')) {
  const rows = table();
  console.log('층 | 몹 | 종류 | 내 체력 | 평균 한 방 | 몇 번에 죽임 | 몇 번 맞으면 죽음');
  for (const r of rows) console.log(`${r.floor} | ${r.enemy.padEnd(9)} | ${r.kind.padEnd(6)} | ${String(r.playerHp).padStart(4)} | ${String(r.hit).padStart(5)} | ${String(r.kill).padStart(5)} | ${String(r.survive).padStart(5)}`);
  const o = outliers(rows); console.log(o.length ? '\n목표를 벗어난 것 ' + o.length + '개:\n' + o.join('\n') : '\n모두 목표 안');
  process.exit(o.length ? 1 : 0);
}
