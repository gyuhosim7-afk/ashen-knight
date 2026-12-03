// 미니맵 좌표 변환과 던전 칸 판정을 검증한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { N, CELL } from '../world/grid.js';
import { worldToGridCell, cellToCanvas, isGridFloor } from './minimap.mjs';

test('세계 좌표를 중앙 기준의 던전 칸으로 바꾼다', () => {
  assert.deepEqual(worldToGridCell(0, 0), { i: N / 2, j: N / 2, inBounds: true });
  assert.deepEqual(worldToGridCell(-N * CELL / 2, -N * CELL / 2), { i: 0, j: 0, inBounds: true });
  assert.equal(worldToGridCell(N * CELL / 2, 0).inBounds, false);
});

test('미니맵 칸을 정사각형 캔버스 위치로 바꾼다', () => {
  assert.deepEqual(cellToCanvas(0, 0, 180), { x: 0, y: 0, size: 180 / N });
  assert.deepEqual(cellToCanvas(N - 1, N - 1, 180), { x: 180 - 180 / N, y: 180 - 180 / N, size: 180 / N });
  assert.throws(() => cellToCanvas(-1, 0, 180), RangeError);
  assert.throws(() => cellToCanvas(0, 0, 0), RangeError);
});

test('격자 안의 바닥 칸만 바닥으로 판정한다', () => {
  const grid = new Uint8Array(N * N);
  grid[2 * N + 3] = 1;
  assert.equal(isGridFloor(grid, 3, 2), true);
  assert.equal(isGridFloor(grid, 4, 2), false);
  assert.equal(isGridFloor(grid, -1, 2), false);
  assert.equal(isGridFloor(null, 3, 2), false);
});

test('세계 좌표의 잘못된 값은 거부한다', () => {
  assert.throws(() => worldToGridCell(Number.NaN, 0), RangeError);
});
