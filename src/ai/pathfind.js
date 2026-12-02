// 길찾기(화면 라이브러리 없이 쓰는 순수 모듈): 칸 단위 A*, 대각선 이동, 길 다듬기.
import { N, CELL, cellOf, cellCenter, isFloor, losClear } from '../world/grid.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, -1, Math.SQRT2]];
const open = (grid, i, j) => i >= 0 && j >= 0 && i < N && j < N && grid[j * N + i] === 1;

// 칸 좌표로 최단 거리(비용)와 칸 목록. 못 가면 null.
export function astarCells(grid, si, sj, gi, gj) {
  if (!open(grid, si, sj) || !open(grid, gi, gj)) return null;
  const g = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), done = new Uint8Array(N * N);
  const h = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz); };
  const heap = [[h(si, sj), si, sj]];
  g[sj * N + si] = 0;
  const push = (e) => { heap.push(e); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  while (heap.length) {
    const [, i, j] = pop(), id = j * N + i;
    if (done[id]) continue; done[id] = 1;
    if (i === gi && j === gj) {
      const out = []; for (let c = id; c !== -1; c = from[c]) out.push([c % N, (c / N) | 0]);
      return { cost: g[id], cells: out.reverse() };
    }
    for (const [dx, dz, w] of DIRS) {
      const ni = i + dx, nj = j + dz; if (!open(grid, ni, nj)) continue;
      if (dx && dz && !(open(grid, i + dx, j) && open(grid, i, j + dz))) continue; // 모서리 가로지르기 금지
      const nid = nj * N + ni, ng = g[id] + w;
      if (ng < g[nid]) { g[nid] = ng; from[nid] = id; push([ng + h(ni, nj), ni, nj]); }
    }
  }
  return null;
}

// 몸 크기(r)를 감안해 두 점 사이를 곧장 갈 수 있는지
export function wideClear(grid, ax, az, bx, bz, r) {
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz) || 1, nx = -dz / d * r, nz = dx / d * r;
  return losClear(grid, ax, az, bx, bz) && losClear(grid, ax + nx, az + nz, bx + nx, bz + nz) && losClear(grid, ax - nx, az - nz, bx - nx, bz - nz);
}

// 월드 좌표 → 월드 좌표 길(꺾이는 점들). 다듬기까지 해서 지그재그를 없앤다.
export function findPath(grid, ax, az, bx, bz, r = 0.4) {
  const a = cellOf(ax, az), b = cellOf(bx, bz);
  const res = astarCells(grid, a.i, a.j, b.i, b.j);
  if (!res) return null;
  const pts = res.cells.map(([i, j]) => cellCenter(i, j));
  pts[0] = { x: ax, z: az }; pts[pts.length - 1] = { x: bx, z: bz };
  const out = [pts[0]]; let k = 0;
  while (k < pts.length - 1) {
    let far = k + 1;
    for (let m = pts.length - 1; m > k + 1; m--) if (wideClear(grid, pts[k].x, pts[k].z, pts[m].x, pts[m].z, r)) { far = m; break; }
    out.push(pts[far]); k = far;
  }
  return out.slice(1); // 첫 점(자기 자리)은 뺀다
}

// 공격 자리표: 한꺼번에 가까이서 때리는 몹 수를 제한한다(둘러싸여 한 번에 맞는 일 방지).
export function makeTokens(max = 2) {
  const held = new Set();
  return {
    max,
    take(id) { if (held.has(id)) return true; if (held.size >= max) return false; held.add(id); return true; },
    give(id) { held.delete(id); },
    has(id) { return held.has(id); },
    get size() { return held.size; },
    clear() { held.clear(); },
  };
}

// 인식 상태 기계(깜박임 방지): 보이면 반응 지연 뒤 추격, 멀어지면 포기까지 여유.
export const AI = { SIGHT: 11, GIVE_UP: 15, REACT: 0.35, MIN_STATE: 0.4, LOSE_SIGHT_MEMORY: 4 };
export function makePerception(o = {}) {
  const c = { ...AI, ...o };
  const s = { state: 'idle', t: 0, react: 0, lost: 0, last: null };
  // seen: 지금 시야에 보이는가, dist: 거리, pos: 플레이어 위치 {x,z}
  s.step = (dt, seen, dist, pos, forced = false) => {
    s.t += dt;
    const inSight = (seen && dist < c.SIGHT) || forced;
    if (inSight && pos) { s.last = { x: pos.x, z: pos.z }; s.lost = 0; } else s.lost += dt;
    if (s.state === 'idle') {
      if (inSight) { s.react += dt; if (s.react >= c.REACT || forced) { s.state = 'chase'; s.t = 0; } } else s.react = 0;
    } else if (s.state === 'chase') {
      if (s.t >= c.MIN_STATE && (dist > c.GIVE_UP || s.lost > c.LOSE_SIGHT_MEMORY)) { s.state = 'idle'; s.t = 0; s.react = 0; s.last = null; }
    }
    return s.state;
  };
  return s;
}

// 막힘 감지: 가려고 하는데 1초 동안 거의 못 움직였나
export function makeStuck(window = 1, minMove = 0.3) {
  const s = { t: 0, x: 0, z: 0, init: false };
  s.step = (dt, x, z, wantMove) => {
    if (!wantMove) { s.t = 0; s.init = false; return false; }
    if (!s.init) { s.x = x; s.z = z; s.t = 0; s.init = true; return false; }
    s.t += dt;
    if (s.t >= window) { const moved = Math.hypot(x - s.x, z - s.z); s.t = 0; s.x = x; s.z = z; return moved < minMove; }
    return false;
  };
  return s;
}
