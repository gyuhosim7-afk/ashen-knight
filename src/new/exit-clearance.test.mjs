// 출구 안전 반경 안의 충돌체만 제거되는지 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { collidersOutsideExit, findDoorwayCells } from './exit-clearance.mjs';

test('출구 착지 반경에 닿는 충돌체는 제거하고 먼 충돌체는 보존한다', () => {
  const near = { x: 2, z: 0, r: 0.5 };
  const far = { x: 4, z: 0, r: 0.5 };
  const kept = collidersOutsideExit([near, far], { x: 0, z: 0 }, 1.2, 0.4);
  assert.deepEqual(kept, [far]);
});

test('반경 경계에 맞닿는 충돌체도 안전 구역에서 제외한다', () => {
  const boundary = { x: 2.1, z: 0, r: 0.5 };
  assert.deepEqual(collidersOutsideExit([boundary], { x: 0, z: 0 }, 1.2, 0.4), []);
});

test('잘못된 입력은 거부하고 형식이 망가진 충돌체는 제외한다', () => {
  assert.deepEqual(collidersOutsideExit([{ x: NaN, z: 0, r: 1 }], { x: 0, z: 0 }, 1), []);
  assert.throws(() => collidersOutsideExit([], { x: 0, z: 0 }, -1), RangeError);
  assert.throws(() => collidersOutsideExit(null, { x: 0, z: 0 }, 1), TypeError);
});

test('연결 복도와 맞닿은 각 방의 문턱 칸을 찾아 중복 없이 돌려준다', () => {
  const size = 10, grid = new Uint8Array(size * size);
  const rooms = [{ x: 1, y: 1, w: 3, h: 3 }, { x: 5, y: 1, w: 3, h: 3 }];
  for (const room of rooms) for (let j = room.y; j < room.y + room.h; j += 1) {
    for (let i = room.x; i < room.x + room.w; i += 1) grid[j * size + i] = 1;
  }
  grid[2 * size + 4] = 1;
  assert.deepEqual(findDoorwayCells(grid, rooms, size), [{ i: 3, j: 2 }, { i: 5, j: 2 }]);
});

test('문턱 탐색은 잘못된 격자 입력을 거부한다', () => {
  assert.throws(() => findDoorwayCells(null, [], 10), TypeError);
});
