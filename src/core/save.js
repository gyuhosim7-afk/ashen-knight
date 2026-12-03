// 저장: 버전 번호, 이전 저장본(.bak) 보관, 불러올 때 검사·이주. 지금은 브라우저(localStorage)에 저장하고,
// 계정 저장(서버)은 Save.remote에 연결해요.
export const SAVE_VERSION = 5;
const KEY = 'ashen.save';

// 버전 N → N+1로 바꾸는 함수들. 한 번 만든 이주는 지우지 않아요(옛 저장본이 남아 있을 수 있어서).
export const MIGRATIONS = {
  1: d => { d.scrolls = { enh: 0, prot: 0, ...(d.scrolls || {}) }; d.floorBest = d.floorBest || 1; return d; },   // 1→2: 주문서, 최고 층
  2: d => { d.experience = Number.isFinite(d.experience) ? d.experience : 0; return d; },
  3: d => { d.checkpoint = d.checkpoint ?? null; return d; },
  4: d => {
    const previousRoom = d.lastRoom ?? d.checkpoint ?? null;
    const floorStart = d.checkpoint ?? previousRoom;
    d.lastRoom = previousRoom;
    d.checkpoint = floorStart ? { ...floorStart, roomIndex: 0 } : null;
    return d;
  },
};

export function migrate(data) {
  let v = Number.isInteger(data.v) ? data.v : 1;
  if (v > SAVE_VERSION) return { error: 'newer', v };
  while (v < SAVE_VERSION) { data = MIGRATIONS[v](data); v += 1; data.v = v; }
  return { data };
}

const num = (x, lo, hi, dflt) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt);

// 불러온 데이터를 검사하고 고친다. isItem(it)이 거짓인 아이템은 버린다(저장 전체를 버리지 않음).
export function validate(d, isItem = () => true) {
  const out = { v: SAVE_VERSION, gold: Math.floor(num(d.gold, 0, 1e12, 0)), floorBest: Math.floor(num(d.floorBest, 1, 999, 1)), nextId: Math.floor(num(d.nextId, 1, 1e12, 1)), experience: Math.floor(num(d.experience, 0, 1e12, 0)) };
  const validLocation = (location, floorStart = false) => location && Number.isInteger(location.floor) && location.floor >= 1 && location.floor <= 999 &&
    Number.isInteger(location.seed) && location.seed >= 0 && location.seed <= 0xffffffff &&
    Number.isInteger(location.roomIndex) && location.roomIndex >= 0 && location.roomIndex < 9 && (!floorStart || location.roomIndex === 0)
    ? { floor: location.floor, seed: location.seed, roomIndex: location.roomIndex } : null;
  out.checkpoint = validLocation(d.checkpoint, true);
  out.lastRoom = validLocation(d.lastRoom);
  out.scrolls = { enh: Math.floor(num(d.scrolls?.enh, 0, 99999, 0)), prot: Math.floor(num(d.scrolls?.prot, 0, 99999, 0)) };
  let dropped = 0;
  out.bag = (Array.isArray(d.bag) ? d.bag : []).slice(0, 30).map(it => (it && isItem(it) ? it : (it ? (dropped++, null) : null)));
  out.equip = {};
  for (const [k, it] of Object.entries(d.equip && typeof d.equip === 'object' ? d.equip : {})) { if (it && isItem(it)) out.equip[k] = it; else if (it) dropped++; }
  out.dropped = dropped;
  return out;
}

// storage는 getItem/setItem/removeItem이 있으면 돼요(시험에서는 가짜를 넣어요).
export function createSave(storage, hooks = {}) {
  const S = {
    data: null, remote: null, blocked: false, hooks, isItem: () => true,
    // 불러오기: 본 저장본 → 이전 저장본 → 쓰다 만 임시본 순서로 시도
    load() {
      this.data = null; this.blocked = false;
      for (const [key, label] of [[KEY, ''], [KEY + '.bak', 'bak'], [KEY + '.tmp', 'tmp'], ['ashen.save.v1', '']]) {   // 마지막은 예전 이름
        let raw = null;
        try { raw = storage.getItem(key); } catch { continue; }
        if (!raw) continue;
        let parsed; try { parsed = JSON.parse(raw); } catch { continue; }
        if (!parsed || typeof parsed !== 'object') continue;
        const m = migrate(parsed);
        if (m.error === 'newer') { this.blocked = true; this.hooks.warn?.(`더 새로운 버전(${m.v})의 저장이에요. 이 버전에서는 덮어쓰지 않고 새 게임으로 시작해요.`); return null; }
        const v = validate(m.data, this.isItem);
        if (v.dropped) this.hooks.warn?.(`저장에서 고장 난 아이템 ${v.dropped}개를 뺐어요.`);
        if (label) this.hooks.warn?.('저장 파일이 손상돼서 이전 저장본을 불러왔어요.');
        this.data = v; return v;
      }
      return null;
    },
    set(data) {
      this.data = { ...data, v: SAVE_VERSION };
      clearTimeout(this._t); this._t = setTimeout(() => this.flush(), 400);   // 잦은 저장은 모아서
    },
    // 임시 파일에 쓰고 → 이전 저장본을 .bak으로 보관 → 본 파일 교체
    flush() {
      if (!this.data || this.blocked) return false;
      clearTimeout(this._t);
      try {
        const json = JSON.stringify({ ...this.data, savedAt: Date.now() });
        storage.setItem(KEY + '.tmp', json);
        const prev = storage.getItem(KEY); if (prev) storage.setItem(KEY + '.bak', prev);
        storage.setItem(KEY, json); storage.removeItem(KEY + '.tmp');
        if (this.remote) this.remote.save(this.data).catch(() => this.hooks.error?.('서버 저장에 실패했어요'));
        return true;
      } catch (e) { this.hooks.error?.('저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요.'); return false; }
    },
  };
  return S;
}

const hasLS = typeof localStorage !== 'undefined';
export const Save = createSave(hasLS ? localStorage : { getItem: () => null, setItem() {}, removeItem() {} });
if (typeof addEventListener === 'function') {
  addEventListener('beforeunload', () => Save.flush());
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Save.flush(); });
}
