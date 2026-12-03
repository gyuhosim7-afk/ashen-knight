// 던전 칸 계산(화면 라이브러리 없이 쓰는 순수 모듈): 방·복도 만들기, 바닥 판정, 시야 검사.
export const CELL = 3;      // 한 칸 = 3m (조각 크기에 맞춤)
export const N = 72;        // 72칸 × 3m = 216m 사방. 디아블로처럼 한 층을 크게
export const ROOMS = 9;     // 한 층의 넓은 구역 수(디아블로식: 방이 아니라 탁 트인 구역)
export const LOOPS = 3;     // 길 순서와 별개로 더 잇는 샛길 수
export const HALL = [10, 18]; // 구역 한 변의 칸 수 범위(30~54m)
export const PATH_W = 3;    // 통로 폭(칸). 넓은 통로 = 열린 느낌

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function generate(seed) {
  const r = rng(seed);
  const grid = new Uint8Array(N * N); // 0 벽/빈곳, 1 바닥
  const rooms = [];
  const carve = (x0, y0, w, h) => { for (let j = Math.max(1, y0); j < Math.min(N - 1, y0 + h); j++) for (let i = Math.max(1, x0); i < Math.min(N - 1, x0 + w); i++) grid[j * N + i] = 1; };
  for (let tries = 0; tries < 3000 && rooms.length < ROOMS; tries++) {
    const span = HALL[1] - HALL[0] + 1, w = HALL[0] + Math.floor(r() * span), h = HALL[0] + Math.floor(r() * span);
    const x = 2 + Math.floor(r() * (N - w - 4)), y = 2 + Math.floor(r() * (N - h - 4));
    if (rooms.some(o => x < o.x + o.w + 3 && x + w + 3 > o.x && y < o.y + o.h + 3 && y + h + 3 > o.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
  }
  // 가까운 순서로 이어서 길 만들기
  const order = [rooms[0]], left = rooms.slice(1);
  while (left.length) {
    const last = order[order.length - 1];
    left.sort((a, b) => Math.hypot(a.cx - last.cx, a.cy - last.cy) - Math.hypot(b.cx - last.cx, b.cy - last.cy));
    order.push(left.shift());
  }
  for (const o of order) {
    carve(o.x, o.y, o.w, o.h);
    // 모서리를 깎아 네모 반듯하지 않은 동굴 모양으로(구역 밖으로는 안 나감)
    for (let k = 0; k < 4; k++) {
      const cw = 2 + Math.floor(r() * 4), ch = 2 + Math.floor(r() * 4);
      const cxn = k % 2 ? o.x + o.w - cw : o.x, cyn = k < 2 ? o.y : o.y + o.h - ch;
      if (r() < 0.6) for (let j = cyn; j < cyn + ch; j++) for (let i = cxn; i < cxn + cw; i++) grid[j * N + i] = 0;
    }
    // 구역 안 기둥 덩어리(엄폐물). 가운데 십자는 비워 둬서 항상 지나갈 수 있게
    const blocks = Math.floor(o.w * o.h / 90);
    for (let k = 0; k < blocks; k++) {
      const bw = 1 + Math.floor(r() * 2), bh = 1 + Math.floor(r() * 2);
      const bx = o.x + 2 + Math.floor(r() * Math.max(1, o.w - bw - 4)), by = o.y + 2 + Math.floor(r() * Math.max(1, o.h - bh - 4));
      if (Math.abs(bx - o.cx) < 3 || Math.abs(by - o.cy) < 3) continue;
      for (let j = by; j < by + bh; j++) for (let i = bx; i < bx + bw; i++) grid[j * N + i] = 0;
    }
  }
  const half = PATH_W >> 1;
  const road = (a, b, horizFirst) => {
    let i = a.cx, j = a.cy;
    const dig = () => carve(i - half, j - half, PATH_W, PATH_W);
    const stepI = () => { while (i !== b.cx) { dig(); i += Math.sign(b.cx - i); } };
    const stepJ = () => { while (j !== b.cy) { dig(); j += Math.sign(b.cy - j); } };
    if (horizFirst) { stepI(); stepJ(); } else { stepJ(); stepI(); }
    dig();
  };
  for (let k = 1; k < order.length; k++) road(order[k - 1], order[k], r() < 0.5);
  // 샛길: 길 순서상 멀지만 실제로는 가까운 구역끼리 더 잇는다
  for (let k = 0, tries = 0; k < LOOPS && tries < 60; tries++) {
    const ai = Math.floor(r() * order.length), a = order[ai];
    let best = null, bd = 1e9;
    order.forEach((b, bi) => { if (Math.abs(bi - ai) < 3) return; const d = Math.hypot(a.cx - b.cx, a.cy - b.cy); if (d < bd) { bd = d; best = b; } });
    if (!best || bd > 34) continue;
    road(a, best, r() < 0.5); k++;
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
