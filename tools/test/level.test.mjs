// level-design 스킬의 확인 항목: 리듬 검사(pacing_problems), 길 막힘(출구에 갈 수 있는지), 시작 방 안전
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBeats, pacingProblems, enemyCount, poolFor, eliteFor } from '../../src/world/beats.js';
import { generate } from '../../src/world/grid.js';
import { ENEMY_TYPES } from '../../src/data/enemies.js';

test('모든 층·방 수 조합에서 리듬 문제가 없다', () => {
  for (let floor = 1; floor <= 12; floor++) for (let n = 3; n <= 9; n++) for (let k = 0; k < 20; k++) {
    const b = makeBeats(n, floor), p = pacingProblems(b);
    assert.deepEqual(p, [], `${floor}층 방 ${n}개: ${p.join(', ')}`);
    assert.equal(b[0].type, 'teach'); assert.equal(b[n - 1].type, 'climax'); assert.equal(b[n - 2].type, 'rest');
  }
});

test('검사가 진짜 문제를 잡아낸다(강한 방 3연속, 보스 앞 휴식 없음)', () => {
  const bad = [{ room: 0, type: 'teach', intensity: 0.1 }, { room: 1, type: 'gauntlet', intensity: 0.8 }, { room: 2, type: 'gauntlet', intensity: 0.8 }, { room: 3, type: 'gauntlet', intensity: 0.8 }, { room: 4, type: 'climax', intensity: 1 }];
  const p = pacingProblems(bad); assert.ok(p.some(x => x.includes('연속')) && p.some(x => x.includes('휴식')));
});

test('500개 던전: 시작 방에는 몹이 없고, 모든 몹 종류가 실제로 있는 몹이다', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const d = generate(seed * 104729), floor = 1 + (seed % 10), b = makeBeats(d.rooms.length, floor);
    assert.equal(enemyCount(b[0], floor, d.rooms[0].w * d.rooms[0].h), 0, '시작 방에 몹');
    for (const key of [...poolFor(floor), ...eliteFor(floor)]) assert.ok(ENEMY_TYPES[key], `없는 몹: ${key}`);
  }
});

test('1층에는 정예(뿔 악마, 심연 수호자)가 나오지 않고 2층부터 출구 수호방에 나온다', () => {
  for (let f = 1; f <= 12; f++) { const names = [...poolFor(f)]; assert.ok(!names.includes('abyssal') && !names.includes('guardian')); }
  assert.ok(!eliteFor(1).some(k => ENEMY_TYPES[k].hp >= 200));
  assert.ok(eliteFor(2).some(k => ENEMY_TYPES[k].hp >= 200));
});

test('몹 수는 강도에 비례하고 방이 좁으면 줄어든다', () => {
  const g = { type: 'gauntlet', intensity: 0.8 }, c = { type: 'combat', intensity: 0.5 };
  assert.ok(enemyCount(g, 3, 30) > enemyCount(c, 3, 30));
  assert.ok(enemyCount(g, 10, 9) <= 4);
  assert.equal(enemyCount({ type: 'rest', intensity: 0.15 }, 5, 30), 0);
});
