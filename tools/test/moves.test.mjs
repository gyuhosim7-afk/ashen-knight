// 몹 공격 패턴 표와 고르기 규칙을 검사한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES, pickMove, maxReach, clipsOf, TELEGRAPHED } from '../../src/data/moves.js';
import { ENEMY_TYPES, ACTS, actFiles } from '../../src/data/enemies.js';

test('모든 몹의 패턴이 표에 있고, 몹마다 가까이서 쓸 기본 패턴(대기 0)이 하나는 있다', () => {
  for (const [k, T] of Object.entries(ENEMY_TYPES)) {
    assert.ok(T.moves?.length, `${k}: 패턴 없음`);
    for (const m of T.moves) assert.ok(MOVES[m], `${k}: 없는 패턴 ${m}`);
    assert.ok(T.moves.some(m => !MOVES[m].cd || MOVES[m].cd >= 99), `${k}: 대기 없는 기본 패턴 없음`);
  }
});

test('범위 공격(경고 원)에는 반경이 있고, 타격 준비 시간은 0.35초 이상이라 구르기로 피할 수 있다', () => {
  for (const [k, m] of Object.entries(MOVES)) {
    if (TELEGRAPHED.has(m.kind)) assert.ok(m.radius > 0, `${k}: 반경 없음`);
    assert.ok(m.wind >= 0.35, `${k}: 너무 빠름`);
    if (m.at2) assert.ok(m.at2 > m.at, `${k}: 두 번째 타격이 먼저`);
  }
});

test('거리와 대기시간에 맞는 패턴만 고른다', () => {
  const keys = ['axe_down', 'axe_spin', 'axe_leap'];
  for (let i = 0; i < 200; i++) {
    const k = pickMove(keys, 5, {}, Math.random);
    assert.equal(k, 'axe_leap');                                  // 5m면 뛰어들기만 닿는다
  }
  assert.equal(pickMove(keys, 2, { axe_spin: 3 }, () => 0.999), 'axe_down');   // 회전은 대기 중
  assert.equal(pickMove(keys, 20, {}), null);                     // 너무 멀면 없음
  assert.equal(pickMove(keys, 1, {}, () => 0), 'axe_down');       // 가까우면 뛰어들기 빼고
});

test('가중치대로 고른다(1만 번)', () => {
  const n = {}; let s = 1;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 10000; i++) { const k = pickMove(['sw_slash', 'sw_kick'], 1.5, {}, rand); n[k] = (n[k] || 0) + 1; }
  assert.ok(Math.abs(n.sw_slash / 10000 - 0.75) < 0.03, JSON.stringify(n));
});

test('다가갈 거리는 뛰어들기를 빼고 잰다, 필요한 동작 이름 목록에 겹침이 없다', () => {
  assert.equal(maxReach(['axe_down', 'axe_leap']), 2.6);
  assert.deepEqual(clipsOf(['sw_slash', 'sw_slash', 'body_bite']), ['sw_slash']);
});

test('막마다 보통 몹과 정예가 있고, 막의 파일 목록이 실제 몹 파일을 가리킨다', () => {
  assert.equal(ACTS.length, 6);
  for (const a of ACTS) {
    assert.ok(a.pool.length >= 3 && a.heavy.length >= 1);
    for (const k of [...a.pool, ...a.heavy]) assert.ok(ENEMY_TYPES[k], k);
    for (const k of a.heavy) assert.ok(ENEMY_TYPES[k].heavy && ENEMY_TYPES[k].hp >= 200, k);
  }
  assert.ok(actFiles(1).includes('rig_undead_rotwalker.glb'));
  assert.ok(!actFiles(1).includes('rig_inferno_ash-imp.glb'));
});
