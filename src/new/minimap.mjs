// 던전 미니맵에 쓸 세계 좌표와 격자 좌표를 바꾼다.
import { CELL, N } from '../world/grid.js';

export function worldToGridCell(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new RangeError('x and z must be finite numbers');
  }
  const i = Math.floor(x / CELL + N / 2);
  const j = Math.floor(z / CELL + N / 2);
  return { i, j, inBounds: i >= 0 && j >= 0 && i < N && j < N };
}

export function cellToCanvas(i, j, pixels) {
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= N || j >= N) {
    throw new RangeError(`cell must be inside the ${N} by ${N} grid`);
  }
  if (!Number.isFinite(pixels) || pixels <= 0) throw new RangeError('pixels must be positive');
  const size = pixels / N;
  return { x: i * size, y: j * size, size };
}

export function isGridFloor(grid, i, j) {
  if (!grid || grid.length !== N * N || !Number.isInteger(i) || !Number.isInteger(j)) return false;
  return i >= 0 && j >= 0 && i < N && j < N && grid[j * N + i] === 1;
}
