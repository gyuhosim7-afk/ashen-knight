// 무작위 던전 한 층: 방 여러 개 + 복도
import * as THREE from 'three';

export const CELL = 2;
export const N = 44;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function generate(seed) {
  const r = rng(seed);
  const grid = new Uint8Array(N * N); // 0 벽/빈곳, 1 바닥
  const rooms = [];
  for (let tries = 0; tries < 200 && rooms.length < 9; tries++) {
    const w = 5 + Math.floor(r() * 5), h = 5 + Math.floor(r() * 5);
    const x = 2 + Math.floor(r() * (N - w - 4)), y = 2 + Math.floor(r() * (N - h - 4));
    if (rooms.some(o => x < o.x + o.w + 2 && x + w + 2 > o.x && y < o.y + o.h + 2 && y + h + 2 > o.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
  }
  // 가까운 순서로 이어서 길 만들기
  const order = [rooms[0]], left = rooms.slice(1);
  while (left.length) {
    const last = order[order.length - 1];
    left.sort((a, b) => Math.hypot(a.cx - last.cx, a.cy - last.cy) - Math.hypot(b.cx - last.cx, b.cy - last.cy));
    order.push(left.shift());
  }
  for (const o of order) for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) grid[j * N + i] = 1;
  const carve = (i, j) => { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) grid[(j + b) * N + i + a] = 1; };
  for (let k = 1; k < order.length; k++) {
    const a = order[k - 1], b = order[k];
    let i = a.cx, j = a.cy;
    const horizFirst = r() < 0.5;
    if (horizFirst) { while (i !== b.cx) { carve(i, j); i += Math.sign(b.cx - i); } while (j !== b.cy) { carve(i, j); j += Math.sign(b.cy - j); } }
    else { while (j !== b.cy) { carve(i, j); j += Math.sign(b.cy - j); } while (i !== b.cx) { carve(i, j); i += Math.sign(b.cx - i); } }
    carve(i, j);
  }
  return { grid, rooms: order, rand: r };
}

export const toWorld = (i, j) => new THREE.Vector3((i - N / 2 + 0.5) * CELL, 0, (j - N / 2 + 0.5) * CELL);

export function isFloor(grid, x, z) {
  const i = Math.floor(x / CELL + N / 2), j = Math.floor(z / CELL + N / 2);
  if (i < 0 || j < 0 || i >= N || j >= N) return false;
  return grid[j * N + i] === 1;
}

// 반지름 r인 원이 x,z에 설 수 있는지
export function canStand(grid, x, z, r) {
  return isFloor(grid, x - r, z - r) && isFloor(grid, x + r, z - r) && isFloor(grid, x - r, z + r) && isFloor(grid, x + r, z + r);
}

// 소품 충돌(원): 가까워지는 방향으로만 막는다(안쪽에서 시작해도 빠져나올 수 있음)
export const colliders = [];
function blocked(x, z, r, ox, oz) {
  for (const c of colliders) {
    const rs = r + c.r, nd = Math.hypot(x - c.x, z - c.z);
    if (nd < rs && nd < Math.hypot(ox - c.x, oz - c.z)) return true;
  }
  return false;
}
export function moveCircle(grid, pos, dx, dz, r) {
  if (canStand(grid, pos.x + dx, pos.z, r) && !blocked(pos.x + dx, pos.z, r, pos.x, pos.z)) pos.x += dx;
  if (canStand(grid, pos.x, pos.z + dz, r) && !blocked(pos.x, pos.z + dz, r, pos.x, pos.z)) pos.z += dz;
}

// 바닥·벽 재질: Poly Haven (CC0)
const texLoader = new THREE.TextureLoader();
function pbr(name, color) {
  const base = 'assets/textures/' + name;
  const map = texLoader.load(base + '_diff_1k.jpg'); map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = texLoader.load(base + '_nor_gl_1k.jpg');
  const arm = texLoader.load(base + '_arm_1k.jpg');
  for (const t of [map, normalMap, arm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, aoMap: arm, color, roughness: 1, metalness: 0 });
}
let floorMat, wallMat;
const wallTop = new THREE.MeshBasicMaterial({ color: 0x0b0a0c });
export function buildMeshes(d) {
  floorMat ??= pbr('monastery_stone_floor', 0x8a8580);
  wallMat ??= pbr('castle_wall_slates', 0x6e6660);
  const group = new THREE.Group();
  const floors = [], walls = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (d.grid[j * N + i]) { floors.push([i, j]); continue; }
    let near = false;
    for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1; a++) {
      const ii = i + a, jj = j + b;
      if (ii >= 0 && jj >= 0 && ii < N && jj < N && d.grid[jj * N + ii]) { near = true; break; }
    }
    if (near) walls.push([i, j]);
  }
  const fm = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, 0.2, CELL),
    floorMat, floors.length);
  // 카메라 쪽(남쪽) 벽은 낮게 해서 기사를 가리지 않게
  const fl = (i, j) => i >= 0 && j >= 0 && i < N && j < N && d.grid[j * N + i] === 1;
  const tall = [], low = [];
  for (const [i, j] of walls) {
    const floorNorth = fl(i - 1, j - 1) || fl(i, j - 1) || fl(i + 1, j - 1);
    const floorSouth = fl(i - 1, j + 1) || fl(i, j + 1) || fl(i + 1, j + 1);
    (floorNorth && !floorSouth ? low : tall).push([i, j]);
  }
  const mats = [wallMat, wallMat, wallTop, wallMat, wallMat, wallMat];
  const m = new THREE.Matrix4();
  const wallMesh = (list, h) => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, h, CELL), mats, list.length);
    list.forEach(([i, j], k) => { const p = toWorld(i, j); m.makeTranslation(p.x, h / 2 - 0.1, p.z); im.setMatrixAt(k, m); });
    return im;
  };
  const wm = wallMesh(tall, 1.9), lm = wallMesh(low, 0.45);
  floors.forEach(([i, j], k) => { const p = toWorld(i, j); m.makeTranslation(p.x, -0.1, p.z); fm.setMatrixAt(k, m); });
  fm.receiveShadow = true;
  group.add(fm, wm, lm);
  return group;
}
