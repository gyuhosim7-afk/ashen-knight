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

export function moveCircle(grid, pos, dx, dz, r) {
  if (canStand(grid, pos.x + dx, pos.z, r)) pos.x += dx;
  if (canStand(grid, pos.x, pos.z + dz, r)) pos.z += dz;
}

function stoneTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = rng(kind === 'floor' ? 7 : 13);
  g.fillStyle = kind === 'floor' ? '#3a3632' : '#2d2a28'; g.fillRect(0, 0, 256, 256);
  const tiles = kind === 'floor' ? [[0, 0, 128, 128], [128, 0, 128, 128], [0, 128, 128, 128], [128, 128, 128, 128]]
    : [[0, 0, 160, 64], [160, 0, 96, 64], [0, 64, 90, 64], [90, 64, 166, 64], [0, 128, 140, 64], [140, 128, 116, 64], [0, 192, 70, 64], [70, 192, 186, 64]];
  for (const [x, y, w, h] of tiles) {
    const v = 50 + r() * 12;
    g.fillStyle = `rgb(${v + 6},${v + 2},${v - 2})`; g.fillRect(x + 3, y + 3, w - 6, h - 6);
    for (let k = 0; k < 90; k++) {
      const d = (r() - 0.5) * 22; g.fillStyle = `rgba(${v + d},${v + d - 3},${v + d - 6},0.5)`;
      g.fillRect(x + 3 + r() * (w - 10), y + 3 + r() * (h - 10), 2 + r() * 6, 2 + r() * 6);
    }
    if (r() < 0.5) { // 금
      g.strokeStyle = 'rgba(15,12,10,0.7)'; g.lineWidth = 1.5; g.beginPath();
      let px = x + r() * w, py = y + r() * h; g.moveTo(px, py);
      for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 40; py += (r() - 0.5) * 40; g.lineTo(px, py); }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

let floorTex, wallTex;
export function buildMeshes(d) {
  floorTex ??= stoneTexture('floor'); wallTex ??= stoneTexture('wall');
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
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92, color: 0xb8b0a6 }), floors.length);
  const WALL_H = 1.7;
  const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, WALL_H, CELL),
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95, color: 0x9a9088 }), walls.length);
  const m = new THREE.Matrix4();
  floors.forEach(([i, j], k) => { const p = toWorld(i, j); m.makeTranslation(p.x, -0.1, p.z); fm.setMatrixAt(k, m); });
  walls.forEach(([i, j], k) => { const p = toWorld(i, j); m.makeTranslation(p.x, WALL_H / 2 - 0.1, p.z); wm.setMatrixAt(k, m); });
  fm.receiveShadow = true;
  group.add(fm, wm);
  return group;
}
