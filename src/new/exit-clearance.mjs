// 출구 중심에 겹쳐서 플레이어 이동을 막는 충돌체를 제거한다.
import { N } from '../world/grid.js';

export function collidersOutsideExit(colliders, center, clearRadius, playerRadius = 0.42) {
  if (!Array.isArray(colliders) || !center || !Number.isFinite(center.x) || !Number.isFinite(center.z)) {
    throw new TypeError('colliders and finite center coordinates are required');
  }
  if (!Number.isFinite(clearRadius) || clearRadius < 0 || !Number.isFinite(playerRadius) || playerRadius < 0) {
    throw new RangeError('radii must be finite and non-negative');
  }
  return colliders.filter(c => {
    if (!c || !Number.isFinite(c.x) || !Number.isFinite(c.z) || !Number.isFinite(c.r) || c.r < 0) return false;
    return Math.hypot(c.x - center.x, c.z - center.z) > clearRadius + playerRadius + c.r;
  });
}

// 방 경계의 바닥 칸 중 바깥쪽 복도와 맞닿은 문턱 칸을 찾는다.
export function findDoorwayCells(grid, rooms, size = N) {
  if (!grid || grid.length !== size * size || !Array.isArray(rooms) || !Number.isInteger(size) || size < 1) {
    throw new TypeError('grid, rooms, and a positive grid size are required');
  }
  const doors = new Map();
  const addDoor = (i, j, oi, oj) => {
    if (i < 0 || j < 0 || i >= size || j >= size || oi < 0 || oj < 0 || oi >= size || oj >= size) return;
    if (grid[j * size + i] === 1 && grid[oj * size + oi] === 1) doors.set(`${i},${j}`, { i, j });
  };
  for (const room of rooms) {
    for (let i = room.x; i < room.x + room.w; i += 1) {
      addDoor(i, room.y, i, room.y - 1);
      addDoor(i, room.y + room.h - 1, i, room.y + room.h);
    }
    for (let j = room.y; j < room.y + room.h; j += 1) {
      addDoor(room.x, j, room.x - 1, j);
      addDoor(room.x + room.w - 1, j, room.x + room.w, j);
    }
  }
  return [...doors.values()];
}
