// 성능: 프레임 시간 기록, 자동 해상도 조절(깜박이지 않게 여유를 둠), F3 표시용 문자열.
export function makeAdaptive({ min = 0.6, max = 1, slowMs = 24, fastMs = 13, slowFor = 2, fastFor = 6, step = 0.1 } = {}) {
  const a = { scale: max, ema: 16, slowT: 0, fastT: 0 };
  a.step = (frameMs, dt) => {
    a.ema += (frameMs - a.ema) * Math.min(1, dt * 3);
    if (a.ema > slowMs) { a.slowT += dt; a.fastT = 0; } else if (a.ema < fastMs) { a.fastT += dt; a.slowT = 0; } else { a.slowT = 0; a.fastT = 0; }
    let changed = false;
    if (a.slowT >= slowFor && a.scale > min) { a.scale = Math.max(min, +(a.scale - step).toFixed(2)); a.slowT = 0; changed = true; }
    else if (a.fastT >= fastFor && a.scale < max) { a.scale = Math.min(max, +(a.scale + step).toFixed(2)); a.fastT = 0; changed = true; }
    return changed;
  };
  return a;
}
// 풀: 만들고 버리는 대신 재사용
export function makePool(create, reset = () => {}) {
  const free = []; let made = 0;
  return { get() { const o = free.pop() || (made++, create()); reset(o); return o; }, put(o) { free.push(o); }, get made() { return made; }, get free() { return free.length; } };
}
