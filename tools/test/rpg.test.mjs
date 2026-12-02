// rpg 스킬의 확인 항목: 밸런스 표가 목표 안인지, 장비를 끼고 빼면 능력치가 정확히 돌아오는지, 피해 공식이 안전한지
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASES, SLOTS, computeStats, rollItem, starterEquip } from '../../src/data/items.js';
import { hitDamage, avgHit, damageTaken, defenseMult, VARIANCE } from '../../src/data/combat.js';
import { table, outliers } from '../balance_check.mjs';

// 시험이 매번 같은 결과를 내도록 난수를 고정
function seeded(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

test('밸런스 표: 모든 층·몹이 목표(처치 횟수, 버티는 횟수) 안이다', () => {
  const real = Math.random; Math.random = seeded(20261202);
  try { const o = outliers(table([1, 2, 3, 5, 8, 10])); assert.deepEqual(o, [], '목표를 벗어난 것:\n' + o.join('\n')); } finally { Math.random = real; }
});

test('모든 기본 장비를 끼고 빼면 능력치가 원래 값으로 정확히 돌아온다', () => {
  const base = starterEquip(), before = computeStats(base);
  for (const b of BASES) {
    for (let r = 0; r < 4; r++) {
      const it = rollItem({ floor: 5, rarity: r, slot: b.slot }); it.baseId = b.id; it.up = r * 2;
      const withIt = { ...base, [b.slot]: it }; const mid = computeStats(withIt);
      assert.ok(Object.values(mid).every(Number.isFinite), `${b.id}: 능력치에 NaN`);
      const back = { ...withIt, [b.slot]: base[b.slot] }; if (!base[b.slot]) delete back[b.slot];
      assert.deepEqual(computeStats(back), before, `${b.id}를 뺀 뒤 능력치가 달라짐`);
    }
  }
});

test('피해 공식: 흔들림은 ±10%, 치명타는 정해진 배율, 반올림은 마지막에 한 번', () => {
  const st = { attack: 10, crit: 0, critdmg: 50 };
  for (let i = 0; i < 2000; i++) { const { dmg } = hitDamage(100, st, Math.random, false); assert.ok(dmg >= 90 && dmg <= 110, `흔들림 범위 밖: ${dmg}`); }
  assert.equal(hitDamage(100, st, () => 0.5, true).dmg, 150);                       // 치명타 1.5배
  assert.equal(hitDamage(15, { ...st, attack: 20 }, () => 0.5, false).dmg, 30);    // 공격력 20이면 2배
  assert.equal(VARIANCE, 0.1);
});

test('방어력은 받는 피해를 줄이지만 0으로 만들지는 못한다(최소 1)', () => {
  let prev = Infinity;
  for (const def of [0, 10, 40, 100, 500, 5000]) { const d = damageTaken(30, def); assert.ok(d >= 1); assert.ok(d <= prev); prev = d; }
  assert.equal(defenseMult(40), 0.5);                                                // 방어력 40 = 피해 절반
});

test('피해를 크게 키우는 옵션도 평균 피해 계산과 어긋나지 않는다', () => {
  const st = { attack: 20, crit: 20, critdmg: 100 };
  const real = Math.random; Math.random = seeded(7); let sum = 0, n = 20000;
  try { for (let i = 0; i < n; i++) sum += hitDamage(16, st).dmg; } finally { Math.random = real; }
  assert.ok(Math.abs(sum / n / avgHit(16, st) - 1) < 0.02, `평균 ${sum / n} vs ${avgHit(16, st)}`);
});
