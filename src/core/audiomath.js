// 소리 계산(오디오 장치 없이 시험 가능한 순수 모듈).
export const sliderToGain = v => { const x = Math.min(1, Math.max(0, v)); return x * x; };   // 슬라이더는 제곱: 귀에는 이게 자연스럽다
export const dbToGain = db => Math.pow(10, db / 20);

// 같은 소리를 연달아 똑같이 내지 않도록: 피치·볼륨을 조금 흔든다
export function vary(rand, pitch = 0.08, vol = 0.12) { return { rate: 1 + (rand() * 2 - 1) * pitch, vol: 1 - rand() * vol }; }
// 변형 N개 중 바로 전과 다른 것을 고른다
export function pickVariant(n, last, rand) { if (n < 2) return 0; let k = Math.floor(rand() * n); if (k === last) k = (k + 1) % n; return k; }

// 동시에 너무 많이 울리지 않게: 같은 소리 최소 간격 + 동시 개수 제한
export function makeVoiceLimiter({ maxVoices = 24, minGap = 0.04 } = {}) {
  const lastAt = new Map(); const live = [];
  return {
    allow(key, now, dur = 0.3) {
      while (live.length && live[0] <= now) live.shift();
      if (live.length >= maxVoices) return false;
      if (now - (lastAt.get(key) ?? -1e9) < minGap) return false;
      lastAt.set(key, now); live.push(now + dur); live.sort((a, b) => a - b); return true;
    },
    get count() { return live.length; },
  };
}

// 전투 음악 전환: 들어갈 땐 바로, 나갈 땐 몇 초 기다려서 깜박이지 않게
export function makeMusicState({ exitDelay = 4, minHold = 2 } = {}) {
  const s = { mode: 'calm', t: 0, quiet: 0 };
  s.step = (dt, chasers) => {
    s.t += dt;
    if (chasers > 0) s.quiet = 0; else s.quiet += dt;
    if (s.mode === 'calm' && chasers > 0) { s.mode = 'combat'; s.t = 0; }
    else if (s.mode === 'combat' && s.t >= minHold && s.quiet >= exitDelay) { s.mode = 'calm'; s.t = 0; }
    return s.mode;
  };
  return s;
}
