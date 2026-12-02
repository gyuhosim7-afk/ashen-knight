// 가방과 착용 화면(I키). 아이템 상태(금화, 가방, 장비)와 화면을 같이 다룬다.
import { SLOTS, RARITY, describe, itemTitle, baseOf, computeStats, starterEquip, setNextId, nextId } from '../data/items.js';
import { Save } from '../core/save.js';

const BAG_SIZE = 30;
const $ = id => document.getElementById(id);

export const Inv = {
  gold: 0, bag: Array(BAG_SIZE).fill(null), equip: {}, stats: null,
  open: false, sel: null,
  onChange: () => {}, onDrop: () => {}, say: () => {}, onToggle: () => {},

  init(opts = {}) {
    Object.assign(this, opts);
    const d = Save.load();
    if (d) {
      this.gold = d.gold | 0;
      this.bag = (d.bag || []).concat(Array(BAG_SIZE)).slice(0, BAG_SIZE).map(x => x || null);
      this.equip = d.equip || {};
      setNextId(d.nextId || 1);
    } else {
      this.equip = starterEquip();
    }
    this.stats = computeStats(this.equip);
    this.buildDom();
    this.render();
  },

  save() { Save.set({ gold: this.gold, bag: this.bag, equip: this.equip, nextId: nextId() }); },
  recalc() { this.stats = computeStats(this.equip); this.onChange(this.stats); this.save(); this.render(); },
  bagFree() { return this.bag.findIndex(x => !x); },

  addGold(n) { this.gold += n; this.save(); this.renderGold(); },
  addItem(it) {
    const i = this.bagFree(); if (i < 0) { this.say('가방이 가득 찼어요'); return false; }
    this.bag[i] = it; this.save(); this.render(); return true;
  },
  // 가방의 i번 아이템을 착용
  equipFromBag(i) {
    const it = this.bag[i]; if (!it) return;
    const slot = it.slot, b = baseOf(it);
    if (slot === 'shield' && this.equip.weapon && baseOf(this.equip.weapon).twoHand) { this.say('두 손 무기를 들면 방패를 못 껴요'); return; }
    const old = this.equip[slot] || null;
    const shieldMoved = (slot === 'weapon' && b.twoHand && this.equip.shield) ? this.equip.shield : null;
    this.bag[i] = old; this.equip[slot] = it;
    if (shieldMoved) {
      const k = this.bagFree();
      if (k < 0) { this.equip[slot] = old; this.bag[i] = it; this.say('방패를 둘 가방 칸이 없어요'); return; }
      this.bag[k] = shieldMoved; this.equip.shield = null;
    }
    this.sel = null; this.recalc();
  },
  unequip(slot) {
    const it = this.equip[slot]; if (!it) return;
    const i = this.bagFree(); if (i < 0) { this.say('가방이 가득 찼어요'); return; }
    this.bag[i] = it; this.equip[slot] = null; this.recalc();
  },
  dropFromBag(i) {
    const it = this.bag[i]; if (!it) return;
    this.bag[i] = null; this.sel = null; this.save(); this.render(); this.onDrop(it);
  },

  // ---------- 화면 ----------
  toggle(force) {
    this.open = force === undefined ? !this.open : force;
    $('inv').classList.toggle('hidden', !this.open); this.tip(null);
    if (this.open) { this.render(); document.exitPointerLock?.(); }
    this.onToggle(this.open);
  },
  buildDom() {
    const el = document.createElement('div'); el.id = 'inv'; el.className = 'hidden';
    el.innerHTML = `<div class="invbox"><div class="invhead"><b>가방</b><span id="invGold"></span><button id="invClose">닫기 (I)</button></div>
      <div class="invbody"><div class="invleft"><div id="invEquip"></div><div id="invStats"></div></div>
      <div class="invright"><div id="invBag"></div><div id="invAct"></div><div class="invhelp">클릭: 선택 · 우클릭이나 더블클릭: 착용 · 장비 칸 클릭: 벗기</div></div></div></div><div id="tip" class="hidden"></div>`;
    document.body.appendChild(el);
    $('invClose').onclick = () => this.toggle(false);
    el.addEventListener('mousedown', e => e.stopPropagation());
    el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { const t = $('tip'); if (!t.classList.contains('hidden')) { t.style.left = Math.min(innerWidth - 260, e.clientX + 16) + 'px'; t.style.top = Math.min(innerHeight - t.offsetHeight - 8, e.clientY + 12) + 'px'; } });
  },
  tip(it, compareTo) {
    const t = $('tip'); if (!it) { t.classList.add('hidden'); return; }
    const r = RARITY[it.rarity];
    let h = `<div class="tt" style="color:${r.color}">${itemTitle(it)}</div><div class="tr" style="color:${r.color}">${r.name} ${SLOTS[it.slot].name}</div>`;
    for (const l of describe(it)) h += `<div class="tl ${l.c}">${l.t}</div>`;
    if (compareTo) {
      const ne = { ...this.equip, [it.slot]: it }; if (it.slot === 'weapon' && baseOf(it).twoHand) ne.shield = null;
      const a = this.stats, b = computeStats(ne);
      const rows = [['attack', '공격력'], ['def', '방어력'], ['hp', '최대 체력'], ['crit', '치명타'], ['atkspd', '공격 속도']];
      let c = ''; for (const [k, n] of rows) { const d = Math.round((b[k] - a[k]) * 10) / 10; if (d) c += `<div class="tl ${d > 0 ? 'up' : 'down'}">${n} ${d > 0 ? '+' : ''}${d}</div>`; }
      if (c) h += `<div class="tsep">착용하면</div>` + c;
    }
    t.innerHTML = h; t.classList.remove('hidden');
  },
  renderGold() { const t = `금화 ${this.gold.toLocaleString()}`; const g = $('invGold'); if (g) g.textContent = t; const h = $('goldHud'); if (h) h.textContent = t; },
  render() {
    if (!$('inv')) return;
    this.renderGold();
    const eq = $('invEquip'); eq.innerHTML = '';
    for (const slot of ['helm', 'weapon', 'armor', 'shield', 'ring', 'amulet']) {
      const it = this.equip[slot]; const c = document.createElement('div'); c.className = `slot s-${slot}`;
      c.innerHTML = it ? this.cell(it) : `<span class="ph">${SLOTS[slot].icon}</span><i>${SLOTS[slot].name}</i>`;
      if (it) { c.onmouseenter = () => this.tip(it); c.onmouseleave = () => this.tip(null); c.onclick = () => { this.tip(null); this.unequip(slot); }; }
      eq.appendChild(c);
    }
    const bag = $('invBag'); bag.innerHTML = '';
    this.bag.forEach((it, i) => {
      const c = document.createElement('div'); c.className = 'cell' + (this.sel === i ? ' sel' : '');
      if (it) {
        c.innerHTML = this.cell(it);
        c.onmouseenter = () => this.tip(it, true); c.onmouseleave = () => this.tip(null);
        c.onclick = () => { this.sel = this.sel === i ? null : i; this.render(); };
        c.ondblclick = () => { this.tip(null); this.equipFromBag(i); };
        c.oncontextmenu = e => { e.preventDefault(); this.tip(null); this.equipFromBag(i); };
      }
      bag.appendChild(c);
    });
    const act = $('invAct'); act.innerHTML = '';
    if (this.sel !== null && this.bag[this.sel]) {
      const i = this.sel;
      act.innerHTML = `<button id="aEq">착용</button><button id="aDrop">버리기</button>`;
      $('aEq').onclick = () => this.equipFromBag(i); $('aDrop').onclick = () => this.dropFromBag(i);
    }
    const s = this.stats;
    $('invStats').innerHTML = [
      ['공격력', s.attack], ['공격 속도', `+${s.atkspd}% (무기 ${Math.round(s.spd * 100)}%)`], ['치명타', `${s.crit}% / 피해 +${s.critdmg}%`],
      ['최대 체력', s.hp], ['방어력', `${s.def} (피해 -${Math.round(s.def / (s.def + 40) * 100)}%)`], ['이동 속도', `+${s.move}%`],
      ['체력 흡수', `${s.leech}%`], ['금화 / 아이템', `+${s.goldf}% / +${s.itemf}%`],
    ].map(([k, v]) => `<div class="st"><span>${k}</span><b>${v}</b></div>`).join('');
  },
  cell(it) {
    const r = RARITY[it.rarity];
    return `<div class="it" style="border-color:${r.color};color:${r.color}"><span>${SLOTS[it.slot].icon}</span>${it.up ? `<em>+${it.up}</em>` : ''}</div>`;
  },
};
