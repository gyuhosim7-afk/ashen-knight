// 던전 칸 계산(화면 라이브러리 없이 쓰는 순수 모듈): 방·복도 만들기, 바닥 판정, 시야 검사.
export const CELL = 3;      // 한 칸 = 3m (조각 크기에 맞춤)
export const N = 72;        // 72칸 × 3m = 216m 사방. 디아블로처럼 한 층을 크게
export const ROOMS = 24;    // 한 층의 방 개수 목표
export const LOOPS = 4;     // 길 순서와 별개로 더 잇는 샛길 수(되돌아가지 않아도 되게)

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function generate(seed) {
  const r = rng(seed);
  const grid = new Uint8Array(N * N); // 0 벽/빈곳, 1 바닥
  const rooms = [];
  for (let tries = 0; tries < 2500 && rooms.length < ROOMS; tries++) {
    const big = r() < 0.2;                                         // 가끔 넓은 홀
    const w = 3 + Math.floor(r() * (big ? 7 : 4)), h = 3 + Math.floor(r() * (big ? 7 : 4));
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
  for (let k = 1; k < order.length; k++) {
    const a = order[k - 1], b = order[k];
    let i = a.cx, j = a.cy;
    const horizFirst = r() < 0.5;
    const stepI = () => { while (i !== b.cx) { grid[j * N + i] = 1; i += Math.sign(b.cx - i); } };
    const stepJ = () => { while (j !== b.cy) { grid[j * N + i] = 1; j += Math.sign(b.cy - j); } };
    if (horizFirst) { stepI(); stepJ(); } else { stepJ(); stepI(); }
    grid[j * N + i] = 1;
  }
  // 샛길: 길 순서상 멀지만 실제로는 가까운 방끼리 몇 개 더 잇는다(막다른 길만 있는 미로가 되지 않게)
  for (let k = 0, tries = 0; k < LOOPS && tries < 60; tries++) {
    const ai = Math.floor(r() * order.length), a = order[ai];
    let best = null, bd = 1e9;
    order.forEach((b, bi) => { if (Math.abs(bi - ai) < 4) return; const d = Math.hypot(a.cx - b.cx, a.cy - b.cy); if (d < bd) { bd = d; best = b; } });
    if (!best || bd > 18) continue;
    let i = a.cx, j = a.cy;
    while (i !== best.cx) { grid[j * N + i] = 1; i += Math.sign(best.cx - i); }
    while (j !== best.cy) { grid[j * N + i] = 1; j += Math.sign(best.cy - j); }
    k++;
  }
  return { grid, rooms: order, rand: r };
}

export const cellCenter = (i, j) => ({ x: (i - N / 2 + 0.5) * CELL, z: (j - N / 2 + 0.5) * CELL });
export const cellOf = (x, z) => ({ i: Math.floor(x / CELL + N / 2), j: Math.floor(z / CELL + N / 2) });

export function isFloor(grid, x, z) {
  const i = Math.floor(x / CELL + N / 2), j = Math.floor(z / CELL + N / 2);
  if (i < 0 || j < 0 || i >= N || j >= N) return false;
  return grid[j * N + i] === 1;
}

// 반지름 r인 원이 x,z에 설 수 있는지
export function canStand(grid, x, z, r) {
  return isFloor(grid, x - r, z - r) && isFloor(grid, x + r, z - r) && isFloor(grid, x - r, z + r) && isFloor(grid, x + r, z + r);
}

// 두 점 사이가 뚫려 있는지(벽 너머는 못 봄). 0.4m마다 바닥인지 확인.
export function losClear(grid, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(d / 0.4));
  for (let k = 1; k < n; k++) if (!isFloor(grid, ax + dx * k / n, az + dz * k / n)) return false;
  return true;
}
