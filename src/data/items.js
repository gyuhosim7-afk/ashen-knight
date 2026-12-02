// 아이템 데이터: 등급, 기본 장비, 옵션, 유니크, 만들기, 능력치 계산.
// 숫자를 고치려면 이 파일만 보면 돼요.

export const RARITY = [
  { id: 'normal', mark: '', name: '일반', color: '#d8d8d8', hex: 0xd8d8d8, affixes: [0, 0], beam: false },
  { id: 'magic', mark: '◆', name: '마법', color: '#6fa8ff', hex: 0x6fa8ff, affixes: [1, 2], beam: true },
  { id: 'rare', mark: '★', name: '희귀', color: '#ffd84a', hex: 0xffd84a, affixes: [3, 4], beam: true },
  { id: 'unique', mark: '✦', name: '유니크', color: '#ff8a2a', hex: 0xff8a2a, affixes: [4, 5], beam: true },
];

export const SLOTS = {
  weapon: { name: '무기', icon: '⚔' }, shield: { name: '방패', icon: '🛡' }, helm: { name: '투구', icon: '⛑' },
  armor: { name: '갑옷', icon: '▣' }, ring: { name: '반지', icon: '◯' }, amulet: { name: '목걸이', icon: '✦' },
};

// 기본 장비. tier가 높을수록 센 기본값(깊은 층에서 많이 나옴).
// 무기: attack(공격력), spd(공격 속도 배율), twoHand(두 손)
const sword = (id, name, tier, model) => ({ id, slot: 'weapon', kind: 'sword', name, tier, model, attack: Math.round((5 + tier * 1.3) * 10) / 10, spd: 1.0 });
const axe = (id, name, tier, model) => ({ id, slot: 'weapon', kind: 'axe', name, tier, model, attack: Math.round((8 + tier * 1.9) * 10) / 10, spd: 0.88, twoHand: true });
const hammer = (id, name, tier, model) => ({ id, slot: 'weapon', kind: 'hammer', name, tier, model, attack: Math.round((9.5 + tier * 2.2) * 10) / 10, spd: 0.78, twoHand: true });
const shieldB = (id, name, tier, model) => ({ id, slot: 'shield', kind: 'shield', name, tier, model, def: Math.round((3 + tier * 1.3) * 10) / 10 });
const helmB = (id, name, tier, model) => ({ id, slot: 'helm', kind: 'helm', name, tier, model, def: Math.round((2 + tier * 0.9) * 10) / 10, hp: 4 + tier * 3 });

export const BASES = [
  ...['녹슨 장검', '흑철 장검', '밤의 검', '그림자 칼날', '심연의 검'].map((n, i) => sword(`blade${i + 1}`, n, i, `weapon_dark-blade-0${i + 1}.glb`)),
  ...['문양 검', '룬 장검', '빛의 검', '성흔의 검', '달빛 검'].map((n, i) => sword(`sigil${i + 6}`, n, i + 1, `weapon_sigil-sword-${String(i + 6).padStart(2, '0')}.glb`)),
  ...['낡은 도끼', '전투 도끼', '유물 도끼', '야만의 도끼', '고대 도끼'].map((n, i) => axe(`axe${i + 1}`, n, i, `weapon_relic-battle-axe-0${i + 1}.glb`)),
  ...['나무 망치', '룬 망치', '전쟁 망치', '대지의 망치', '천둥 망치'].map((n, i) => hammer(`hammer${i + 1}`, n, i, `weapon_runic-war-hammer-0${i + 1}.glb`)),
  ...['나무 방패', '철 방패', '룬 방패', '문장 방패', '강철 방패', '흑철 방패', '성기사 방패', '용린 방패', '심연 방패'].map((n, i) => shieldB(`shield${i + 1}`, n, i, `armor_runic-shield-0${i + 1}.glb`)),
  ...['철 투구', '강철 투구', '룬 투구', '문장 투구', '전쟁 투구', '흑철 투구', '성기사 투구', '용뿔 투구', '심연 투구'].map((n, i) => helmB(`helm${i + 1}`, n, i, `armor_forged-helm-0${i + 1}.glb`)),
  ...['천 갑옷', '가죽 갑옷', '사슬 갑옷', '판금 갑옷', '흑철 갑옷'].map((n, i) => ({ id: `armor${i + 1}`, slot: 'armor', kind: 'armor', name: n, tier: i * 2, def: 4 + i * 2.6, hp: 8 + i * 8 })),
  ...['구리 반지', '은 반지', '금 반지', '룬 반지'].map((n, i) => ({ id: `ring${i + 1}`, slot: 'ring', kind: 'ring', name: n, tier: i * 2 })),
  ...['뼈 목걸이', '은 목걸이', '금 목걸이', '룬 목걸이'].map((n, i) => ({ id: `amulet${i + 1}`, slot: 'amulet', kind: 'amulet', name: n, tier: i * 2 })),
];
const BASE_BY_ID = Object.fromEntries(BASES.map(b => [b.id, b]));
export const baseOf = it => BASE_BY_ID[it.baseId];

// 옵션. min~max는 아이템 레벨 0 기준, 아이템 레벨이 오를수록 per만큼 커져요.
const W = ['weapon'], A = ['shield', 'helm', 'armor'], ALL = ['weapon', 'shield', 'helm', 'armor', 'ring', 'amulet'];
export const AFFIXES = {
  attack: { label: v => `공격력 +${v}`, min: 1, max: 3, per: 0.45, slots: ['weapon', 'ring', 'amulet'], prefix: '예리한' },
  atkspd: { label: v => `공격 속도 +${v}%`, min: 3, max: 8, per: 0.25, slots: ['weapon', 'ring', 'amulet', 'helm'], prefix: '날랜' },
  crit: { label: v => `치명타 확률 +${v}%`, min: 2, max: 5, per: 0.25, slots: ['weapon', 'ring', 'amulet', 'helm'], prefix: '날카로운' },
  critdmg: { label: v => `치명타 피해 +${v}%`, min: 10, max: 25, per: 1.2, slots: ['weapon', 'amulet', 'ring'], prefix: '잔혹한' },
  hp: { label: v => `최대 체력 +${v}`, min: 8, max: 20, per: 2.2, slots: [...A, 'ring', 'amulet'], prefix: '튼튼한' },
  def: { label: v => `방어력 +${v}`, min: 1, max: 3, per: 0.4, slots: [...A, 'ring', 'amulet'], prefix: '단단한' },
  move: { label: v => `이동 속도 +${v}%`, min: 2, max: 6, per: 0.15, slots: ['helm', 'armor', 'ring', 'amulet'], prefix: '가벼운' },
  leech: { label: v => `체력 흡수 +${v}%`, min: 1, max: 2, per: 0.06, slots: ['weapon', 'ring', 'amulet'], prefix: '흡혈의' },
  goldf: { label: v => `금화 획득 +${v}%`, min: 6, max: 18, per: 0.8, slots: ['ring', 'amulet', 'helm', 'armor'], prefix: '탐욕스러운' },
  itemf: { label: v => `아이템 발견 +${v}%`, min: 5, max: 15, per: 0.6, slots: ['ring', 'amulet', 'helm', 'armor'], prefix: '행운의' },
};

// 유니크: 이름과 기본 장비, 고정 옵션(범위는 [최소, 최대]).
export const UNIQUES = [
  { name: '잿빛 기사의 검', baseId: 'blade5', fixed: { attack: [7, 10], crit: [8, 12], leech: [2, 3], atkspd: [6, 10] } },
  { name: '불타는 성채의 도끼', baseId: 'axe5', fixed: { attack: [9, 13], critdmg: [30, 50], hp: [20, 30], crit: [6, 9] } },
  { name: '심연을 두드리는 망치', baseId: 'hammer5', fixed: { attack: [10, 15], critdmg: [35, 60], leech: [2, 3], hp: [25, 40] } },
  { name: '무너진 성당의 방패', baseId: 'shield9', fixed: { def: [9, 13], hp: [40, 60], move: [4, 6], leech: [1, 2] } },
  { name: '타락한 왕의 투구', baseId: 'helm9', fixed: { def: [6, 9], hp: [35, 55], itemf: [20, 30], goldf: [20, 35] } },
  { name: '밤을 부르는 반지', baseId: 'ring4', fixed: { attack: [5, 8], atkspd: [8, 12], crit: [8, 12], leech: [1, 2] } },
];

const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
let _id = 1;
export const setNextId = n => { _id = Math.max(_id, n); };
export const nextId = () => _id;

// 등급 확률: 원천(몹, 상자, 보스)과 층, 아이템 발견(%)에 따라
const RARITY_W = {
  mob: [70, 24, 5.2, 0.8],
  chest: [28, 44, 24, 4],
  boss: [0, 30, 55, 15],
};
export function rollRarity(src = 'mob', floor = 1, itemFind = 0) {
  const w = RARITY_W[src].slice();
  const bonus = 1 + (floor - 1) * 0.08 + itemFind / 100;
  w[1] *= bonus; w[2] *= bonus * 1.1; w[3] *= bonus * 1.2;
  let t = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { t -= w[i]; if (t <= 0) return i; }
  return 0;
}

function pickBase(slot, ilvl) {
  const list = BASES.filter(b => b.slot === slot);
  const target = Math.min(ilvl * 0.55, 8);
  const ok = list.filter(b => b.tier <= target + 1.2 && b.tier >= target - 3);
  return pick(ok.length ? ok : list);
}

function rollAffix(slot, ilvl, used) {
  const keys = Object.keys(AFFIXES).filter(k => AFFIXES[k].slots.includes(slot) && !used.has(k));
  if (!keys.length) return null;
  const k = pick(keys); const a = AFFIXES[k];
  const v = Math.round(rnd(a.min, a.max) + ilvl * a.per);
  used.add(k); return { k, v };
}

const RARE_A = ['피의', '어둠의', '분노의', '재의', '서리', '폭풍의', '저주받은', '잿빛'];
const RARE_B = ['송곳니', '숨결', '일격', '파멸', '맹세', '그림자', '울음', '불꽃'];

export function rollItem({ floor = 1, rarity = 0, slot = null, src = 'mob' } = {}) {
  const ilvl = floor + rint(0, 2);
  if (rarity === 3) {
    const u = pick(UNIQUES.filter(x => !slot || BASE_BY_ID[x.baseId].slot === slot));
    if (u) {
      const base = BASE_BY_ID[u.baseId];
      const affixes = Object.entries(u.fixed).map(([k, [a, b]]) => ({ k, v: Math.round(rnd(a, b) + ilvl * AFFIXES[k].per * 0.5) }));
      return { id: _id++, baseId: base.id, slot: base.slot, rarity: 3, ilvl, name: u.name, affixes, up: 0 };
    }
    rarity = 2;
  }
  const slots = ['weapon', 'weapon', 'shield', 'helm', 'armor', 'ring', 'amulet'];
  const s = slot || pick(slots);
  const base = pickBase(s, ilvl);
  const used = new Set(); const affixes = [];
  const [lo, hi] = RARITY[rarity].affixes;
  const n = rarity === 0 ? 0 : rint(lo, hi);
  for (let i = 0; i < n; i++) { const a = rollAffix(s, ilvl, used); if (a) affixes.push(a); }
  // 반지·목걸이는 기본 능력이 없어서 일반 등급이면 옵션 1개를 준다
  if (rarity === 0 && (s === 'ring' || s === 'amulet')) { const a = rollAffix(s, ilvl, used); if (a) affixes.push(a); }
  let name = base.name;
  if (rarity === 1 && affixes[0]) name = `${AFFIXES[affixes[0].k].prefix} ${base.name}`;
  if (rarity === 2) name = `${pick(RARE_A)} ${pick(RARE_B)} ${base.name}`;
  return { id: _id++, baseId: base.id, slot: s, rarity, ilvl, name, affixes, up: 0 };
}

// 아이템 설명(툴팁용): [{t, c}] c = 'base' | 'affix' | 'dim'
export function describe(it) {
  const b = baseOf(it); const L = [];
  const mul = 1 + (it.up || 0) * 0.1;
  if (b.attack) L.push({ t: `공격력 ${fmt(b.attack * mul)}`, c: 'base' });
  if (b.spd && b.kind !== 'sword') L.push({ t: `공격 속도 ${Math.round(b.spd * 100)}%`, c: 'dim' });
  if (b.twoHand) L.push({ t: '두 손 무기', c: 'dim' });
  if (b.def) L.push({ t: `방어력 ${fmt(b.def * mul)}`, c: 'base' });
  if (b.hp) L.push({ t: `최대 체력 +${Math.round(b.hp * mul)}`, c: 'base' });
  for (const a of it.affixes) L.push({ t: AFFIXES[a.k].label(a.v), c: 'affix' });
  L.push({ t: `아이템 레벨 ${it.ilvl}`, c: 'dim' });
  return L;
}
const fmt = n => (Math.round(n * 10) / 10).toString();
export const itemTitle = it => (it.up ? `+${it.up} ` : '') + it.name;

// 장비로 능력치 계산
export const BASE_STATS = { attack: 5, atkspd: 0, crit: 5, critdmg: 50, hp: 100, def: 0, move: 0, leech: 0, goldf: 0, itemf: 0, spd: 1 };
export function computeStats(equip) {
  const s = { ...BASE_STATS };
  for (const slot of Object.keys(SLOTS)) {
    const it = equip[slot]; if (!it) continue;
    const b = baseOf(it); const mul = 1 + (it.up || 0) * 0.1;
    if (b.attack) s.attack += b.attack * mul;
    if (b.def) s.def += b.def * mul;
    if (b.hp) s.hp += b.hp * mul;
    if (slot === 'weapon') s.spd = b.spd;
    for (const a of it.affixes) s[a.k] += a.v;
  }
  s.attack = Math.round(s.attack * 10) / 10; s.def = Math.round(s.def * 10) / 10; s.hp = Math.round(s.hp);
  return s;
}

// 처음 시작 장비
export function starterEquip() {
  return {
    weapon: { id: _id++, baseId: 'blade1', slot: 'weapon', rarity: 0, ilvl: 1, name: '녹슨 장검', affixes: [], up: 0 },
    shield: { id: _id++, baseId: 'shield1', slot: 'shield', rarity: 0, ilvl: 1, name: '나무 방패', affixes: [], up: 0 },
  };
}

// 저장에서 불러온 아이템이 쓸 수 있는 모양인지 검사(고장 난 것은 버림)
export function isValidItem(it) {
  if (!it || typeof it !== 'object' || !BASE_BY_ID[it.baseId] || !SLOTS[it.slot] || BASE_BY_ID[it.baseId].slot !== it.slot) return false;
  if (!Number.isInteger(it.rarity) || it.rarity < 0 || it.rarity >= RARITY.length) return false;
  if (!Number.isFinite(it.id) || !Number.isFinite(it.ilvl) || typeof it.name !== 'string') return false;
  if (!Number.isInteger(it.up ?? 0) || (it.up ?? 0) < 0 || (it.up ?? 0) > 10) return false;
  return Array.isArray(it.affixes) && it.affixes.every(a => a && AFFIXES[a.k] && Number.isFinite(a.v));
}
