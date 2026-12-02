// 던전 생성이 늘 이어진 한 덩어리인지, 모든 방이 시작 방에서 닿는지 검사(길 막힘 방지).
import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, N } from '../../src/world/grid.js';

function reach(grid, si, sj) {
  const seen = new Set([sj * N + si]), q = [[si, sj]];
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= N || y >= N || !grid[y * N + x] || seen.has(y * N + x)) continue; seen.add(y * N + x); q.push([x, y]); } }
  return seen;
}
test('500개 층: 모든 방이 시작 방에서 닿고, 방이 3개 이상이다', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const d = generate(seed * 7919);
    assert.ok(d.rooms.length >= 3, `seed ${seed}: 방 ${d.rooms.length}개`);
    const seen = reach(d.grid, d.rooms[0].cx, d.rooms[0].cy);
    for (const r of d.rooms) assert.ok(seen.has(r.cy * N + r.cx), `seed ${seed}: 방 (${r.cx},${r.cy})에 못 감`);
    let floors = 0; for (const v of d.grid) floors += v;
    assert.equal(seen.size, floors, `seed ${seed}: 떨어진 바닥이 있음`);
  }
});
