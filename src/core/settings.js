// 설정 저장(화면 라이브러리 없이 쓰는 모듈). 설정은 게임 저장과 따로 둔다.
const KEY = 'ashen.settings';
export const DEFAULTS = { shake: 1, reduceFlash: false, master: 0.8, music: 0.6, sfx: 1, ui: 1, ambience: 0.7, uiScale: 1 };
const listeners = new Set();
let cur = { ...DEFAULTS };
try { const raw = globalThis.localStorage?.getItem(KEY); if (raw) cur = { ...DEFAULTS, ...JSON.parse(raw) }; } catch { /* 저장소 없음: 기본값 */ }
const clamp01 = v => Math.min(1, Math.max(0, Number(v) || 0));
export const Settings = {
  get: () => cur,
  set(patch) {
    const n = { ...cur, ...patch };
    for (const k of ['shake', 'master', 'music', 'sfx', 'ui', 'ambience']) n[k] = clamp01(n[k]);
    n.uiScale = Math.min(2, Math.max(1, Number(n.uiScale) || 1));
    n.reduceFlash = !!n.reduceFlash;
    cur = n;
    try { globalThis.localStorage?.setItem(KEY, JSON.stringify(cur)); } catch { /* 무시 */ }
    listeners.forEach(f => f(cur));
  },
  on(f) { listeners.add(f); return () => listeners.delete(f); },
};
