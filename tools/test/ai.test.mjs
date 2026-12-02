import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, N, cellCenter } from '../../src/world/grid.js';
import { astarCells, findPath, makeTokens, makePerception, makeStuck, wideClear } from '../../src/ai/pathfind.js';

function dijkstra(grid, si, sj, gi, gj) {
  const dist = new Float64Array(N * N).fill(Infinity); dist[sj * N + si] = 0;
  const q = [[0, si, sj]];
  while (q.length) {
    q.sort((a, b) => a[0] - b[0]); const [d, i, j] = q.shift();
    if (d > dist[j * N + i]) continue;
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
      const ni = i + dx, nj = j + dz;
      if (ni < 0 || nj < 0 || ni >= N || nj >= N || grid[nj * N + ni] !== 1) continue;
      if (dx && dz && !(grid[j * N + i + dx] === 1 && grid[(j + dz) * N + i] === 1)) continue;
      const w = dx && dz ? Math.SQRT2 : 1;
      if (d + w < dist[nj * N + ni]) { dist[nj * N + ni] = d + w; q.push([d + w, ni, nj]); }
    }
  }
  return dist[gj * N + gi];
}

test('A* 비용 = 다익스트라 비용 (여러 던전, 무작위 쌍)', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const { grid } = generate(seed * 977);
    const floors = []; for (let k = 0; k < N * N; k++) if (grid[k]) floors.push(k);
    for (let n = 0; n < 15; n++) {
      const a = floors[(n * 37 + seed * 11) % floors.length], b = floors[(n * 91 + seed * 53 + 7) % floors.length];
      const r = astarCells(grid, a % N, (a / N) | 0, b % N, (b / N) | 0);
      assert.ok(r, 'connected');
      assert.ok(Math.abs(r.cost - dijkstra(grid, a % N, (a / N) | 0, b % N, (b / N) | 0)) < 1e-3);
    }
  }
});

test('벽 칸이나 막힌 곳이면 null', () => {
  const { grid } = generate(5); const wall = grid.indexOf(0);
  assert.equal(astarCells(grid, wall % N, (wall / N) | 0, 5, 5), null);
});

test('다듬은 길: 각 구간이 몸 크기까지 뚫려 있고 끝점이 도착점', () => {
  const { grid, rooms } = generate(4242);
  const a = cellCenter(rooms[0].cx, rooms[0].cy), b = cellCenter(rooms.at(-1).cx, rooms.at(-1).cy);
  const p = findPath(grid, a.x, a.z, b.x, b.z, 0.4);
  assert.ok(p && p.length >= 1);
  assert.deepEqual([p.at(-1).x, p.at(-1).z], [b.x, b.z]);
  let cur = a; for (const q of p) { assert.ok(wideClear(grid, cur.x, cur.z, q.x, q.z, 0.4), '구간이 막힘'); cur = q; }
});

test('공격 자리표는 최대 인원을 넘지 않는다', () => {
  const t = makeTokens(2);
  assert.ok(t.take(1)); assert.ok(t.take(2)); assert.ok(!t.take(3)); assert.ok(t.take(1));
  t.give(1); assert.ok(t.take(3)); assert.equal(t.size, 2);
});

test('인식: 반응 지연, 깜박임 없음, 멀어지면 포기', () => {
  const p = makePerception(); const pos = { x: 0, z: 0 };
  p.step(0.1, true, 8, pos); assert.equal(p.state, 'idle');           // 아직 반응 전
  p.step(0.3, true, 8, pos); assert.equal(p.state, 'chase');
  // 경계(10.5~11.5m)를 오가도 추격이 풀리지 않는다
  let flips = 0, prev = p.state;
  for (let k = 0; k < 200; k++) { const d = 10.5 + (k % 2); p.step(0.05, d < 11, d, pos); if (p.state !== prev) { flips++; prev = p.state; } }
  assert.equal(flips, 0);
  for (let k = 0; k < 100; k++) p.step(0.05, false, 20, pos);
  assert.equal(p.state, 'idle');
});

test('막힘 감지', () => {
  const s = makeStuck(1, 0.3); let hit = false;
  for (let k = 0; k < 30; k++) hit = s.step(0.1, 0, 0, true) || hit;
  assert.ok(hit);
  const m = makeStuck(1, 0.3); let hit2 = false;
  for (let k = 0; k < 30; k++) hit2 = m.step(0.1, k * 0.2, 0, true) || hit2;
  assert.ok(!hit2);
});
