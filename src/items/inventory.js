// 가방과 착용 화면(I키). 아이템 상태(금화, 가방, 장비)와 화면을 같이 다룬다.
import { SLOTS, RARITY, describe, itemTitle, baseOf, computeStats, starterEquip, setNextId, nextId, isValidItem } from '../data/items.js';
import { Save } from '../core/save.js';
import { sfx } from '../core/sfx.js';
import { Screens } from '../core/screens.js';
import { MAX_UP, TABLE, cost, failText, tryEnhance, BONUS_PER_UP } from '../data/enhance.js';

const BAG_SIZE = 30;
export const iconOf = b => b.model ? 'assets/icons/' + b.model.replace('.glb', '.webp') : null;
const $ = id => document.getElementById(id);

export const Inv = {
  gold: 0, scrolls: { enh: 0, prot: 0 }, experience: 0, checkpoint: null, lastRoom: null, bag: Array(BAG_SIZE).fill(null), equip: {}, stats: null, enhTarget: null,
  open: false, sel: null,
  onChange: () => {}, onDrop: () => {}, say: () => {}, onToggle: () => {},

  init(opts = {}) {
    Object.assign(this, opts);
    Save.isItem = isValidItem; Save.hooks.warn = t => this.say(t); Save.hooks.error = t => this.say(t);
    const d = Save.load();
    if (d) {
      this.gold = d.gold; this.scrolls = d.scrolls; this.floorBest = d.floorBest; this.experience = d.experience || 0; this.checkpoint = d.checkpoint || null; this.lastRoom = d.lastRoom || null;
      this.bag = d.bag.concat(Array(BAG_SIZE)).slice(0, BAG_SIZE).map(x => x || null);
      this.equip = d.equip;
      setNextId(d.nextId);
    } else {
      this.equip = starterEquip();
    }
    this.stats = computeStats(this.equip);
    this.buildDom();
    this.render();
  },

  floorBest: 1,
  noteFloor(n) { if (n > this.floorBest) { this.floorBest = n; this.save(); } },
  save() { Save.set({ gold: this.gold, scrolls: this.scrolls, floorBest: this.floorBest, experience: this.experience, checkpoint: this.checkpoint, lastRoom: this.lastRoom, bag: this.bag, equip: this.equip, nextId: nextId() }); },
  addScroll(kind, n = 1) { this.scrolls[kind] += n; this.save(); this.renderGold(); if (this.enhTarget) this.renderEnh(); },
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
    sfx.ui(); $('inv').classList.toggle('hidden', !this.open); this.tip(null);
    if (this.open) { this.render(); document.exitPointerLock?.(); Screens.add('inv', () => this.toggle(false)); } else { Screens.remove('inv'); Screens.remove('enh'); }
    this.onToggle(this.open);
  },
  buildDom() {
    const el = document.createElement('div'); el.id = 'inv'; el.className = 'hidden';
    el.innerHTML = `<div class="invbox"><div class="invhead"><b>가방</b><span id="invScrolls"></span><span id="invGold"></span><button id="invClose">닫기 (I)</button></div>
      <div class="invbody"><div class="invleft"><div id="invEquip"></div><div id="invStats"></div></div>
      <div class="invright"><div id="invBag"></div><div id="invAct"></div><div class="invhelp">클릭: 선택 · 우클릭이나 더블클릭: 착용 · 장비 칸 클릭: 벗기, 장비 칸 우클릭: 강화</div></div></div></div><div id="enh" class="hidden"><div class="enhbox"><div id="enhItem"></div><div id="enhInfo"></div><label id="enhProt" class="hidden"><input type="checkbox" id="enhProtCk"> 보호 주문서 사용 (사라지는 것을 막아요)</label><div id="enhMsg"></div><div class="enhbtns"><button id="enhGo">강화하기</button><button id="enhClose">닫기</button></div></div></div><div id="tip" class="hidden"></div>`;
    document.body.appendChild(el);
    $('invClose').onclick = () => this.toggle(false);
    $('enhClose').onclick = () => this.closeEnh();
    $('enhGo').onclick = () => this.doEnhance();
    el.addEventListener('mousedown', e => e.stopPropagation());
    el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { const t = $('tip'); if (!t.classList.contains('hidden')) { t.style.left = Math.min(innerWidth - 260, e.clientX + 16) + 'px'; t.style.top = Math.min(innerHeight - t.offsetHeight - 8, e.clientY + 12) + 'px'; } });
  },
  tip(it, compareTo) {
    const t = $('tip'); if (!it) { t.classList.add('hidden'); return; }
    const r = RARITY[it.rarity];
    const ic = iconOf(baseOf(it));
    let h = (ic ? `<img class="tipimg" src="${ic}" alt="" draggable="false">` : '') + `<div class="tt" style="color:${r.color}">${itemTitle(it)}</div><div class="tr" style="color:${r.color}">${r.mark} ${r.name} ${SLOTS[it.slot].name}</div>`;
    if (it.up) h += `<div class="tl enhl">강화 +${it.up} (기본 능력치 +${Math.round(it.up * BONUS_PER_UP * 100)}%)</div>`;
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
  // ---------- 강화 ----------
  enhItem() { const t = this.enhTarget; if (!t) return null; return t.slot ? this.equip[t.slot] : this.bag[t.bag]; },
  openEnh(t) { this.enhTarget = t; this.busy = false; $('enhMsg').textContent = ''; $('enhMsg').className = ''; $('enhItem').className = ''; $('enh').classList.remove('hidden'); Screens.add('enh', () => this.closeEnh()); this.renderEnh(); },
  closeEnh() { if (this.busy) return; this.enhTarget = null; $('enh').classList.add('hidden'); Screens.remove('enh'); this.render(); },
  renderEnh() {
    const it = this.enhItem(); if (!it) { this.closeEnh(); return; }
    const n = it.up + 1, r = RARITY[it.rarity];
    $('enhItem').innerHTML = `<div class="enhcell">${this.cell(it)}</div><div class="enhname" style="color:${r.color}">${itemTitle(it)}</div>`;
    const go = $('enhGo'), prot = $('enhProt');
    if (n > MAX_UP) { $('enhInfo').innerHTML = '<b>최대 강화예요.</b>'; go.disabled = true; prot.classList.add('hidden'); return; }
    const t = TABLE[n], c = cost(n), risk = t.fail === 'risk';
    const lackGold = this.gold < c, lackScroll = this.scrolls.enh < 1;
    $('enhInfo').innerHTML = `<div class="enhup">+${it.up} → <b>+${n}</b></div><div>성공 확률 <b>${t.rate}%</b> · ${failText(n)}</div>
      <div class="${lackGold ? 'bad' : ''}">금화 ${c.toLocaleString()} (보유 ${this.gold.toLocaleString()})</div><div class="${lackScroll ? 'bad' : ''}">강화 주문서 1장 (보유 ${this.scrolls.enh})</div>`;
    prot.classList.toggle('hidden', !risk);
    if (risk) { $('enhProt').firstChild; $('enhProtCk').disabled = this.scrolls.prot < 1; if (this.scrolls.prot < 1) $('enhProtCk').checked = false; $('enhProt').title = `보호 주문서 ${this.scrolls.prot}장`; }
    go.disabled = lackGold || lackScroll || this.busy;
  },
  doEnhance() {
    const it = this.enhItem(); if (!it || this.busy) return;
    const n = it.up + 1; if (n > MAX_UP) return;
    const c = cost(n), risk = TABLE[n].fail === 'risk', useProt = risk && $('enhProtCk').checked && this.scrolls.prot > 0;
    if (this.gold < c || this.scrolls.enh < 1) return;
    this.busy = true; this.gold -= c; this.scrolls.enh -= 1; if (useProt) this.scrolls.prot -= 1;
    const res = tryEnhance(it.up, useProt, this.rand || Math.random);
    $('enhGo').disabled = true; $('enhMsg').textContent = '강화 중…'; $('enhMsg').className = ''; $('enhItem').className = 'charging'; sfx.charge();
    this.renderGold();
    setTimeout(() => {
      const box = $('enhItem'), msg = $('enhMsg');
      box.className = '';
      if (res.result === 'success') { it.up = res.up; box.className = 'success'; msg.textContent = `성공! +${it.up}`; msg.className = 'ok'; sfx.success(); }
      else if (res.result === 'fail') { box.className = 'fail'; msg.textContent = '실패… 그대로예요'; msg.className = 'no'; sfx.fail(); }
      else if (res.result === 'down' || res.result === 'protected') { it.up = res.up; box.className = 'fail'; msg.textContent = res.result === 'protected' ? `실패… 보호 주문서가 아이템을 지켰어요 (+${it.up})` : `실패… +${it.up}로 내려갔어요`; msg.className = 'no'; sfx.fail(); }
      else if (res.result === 'destroyed') {
        box.className = 'destroyed'; msg.textContent = '아이템이 산산조각 났어요…'; msg.className = 'no'; sfx.destroy();
        const t = this.enhTarget; if (t.slot) this.equip[t.slot] = null; else this.bag[t.bag] = null;
        this.sel = null; this.enhTarget = null; this.busy = false; this.recalc();
        setTimeout(() => { $('enh').classList.add('hidden'); this.render(); }, 1600); this.onEnhance?.(res, it); return;
      }
      this.busy = false; this.recalc(); this.renderEnh(); this.onEnhance?.(res, it);
    }, 1100);
  },
  renderGold() { const t = `금화 ${this.gold.toLocaleString()}`; const sc = $('invScrolls'); if (sc) sc.textContent = `강화 주문서 ${this.scrolls.enh} · 보호 주문서 ${this.scrolls.prot}`; const g = $('invGold'); if (g) g.textContent = t; const h = $('goldHud'); if (h) h.textContent = t; },
  render() {
    if (!$('inv')) return;
    this.renderGold();
    const eq = $('invEquip'); eq.innerHTML = '';
    for (const slot of ['helm', 'weapon', 'armor', 'shield', 'ring', 'amulet']) {
      const it = this.equip[slot]; const c = document.createElement('div'); c.className = `slot s-${slot}`;
      c.innerHTML = it ? this.cell(it) : `<span class="ph">${SLOTS[slot].icon}</span><i>${SLOTS[slot].name}</i>`;
      if (it) { c.onmouseenter = () => this.tip(it); c.onmouseleave = () => this.tip(null); c.onclick = () => { this.tip(null); this.unequip(slot); }; c.oncontextmenu = e => { e.preventDefault(); this.tip(null); this.openEnh({ slot }); }; }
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
      act.innerHTML = `<button id="aEq">착용</button><button id="aEnh">강화</button><button id="aDrop">버리기</button>`;
      $('aEq').onclick = () => this.equipFromBag(i); $('aDrop').onclick = () => this.dropFromBag(i); $('aEnh').onclick = () => this.openEnh({ bag: i });
    }
    const s = this.stats;
    $('invStats').innerHTML = [
      ['공격력', s.attack], ['공격 속도', `+${s.atkspd}% (무기 ${Math.round(s.spd * 100)}%)`], ['치명타', `${s.crit}% / 피해 +${s.critdmg}%`],
      ['최대 체력', s.hp], ['방어력', `${s.def} (피해 -${Math.round(s.def / (s.def + 40) * 100)}%)`], ['이동 속도', `+${s.move}%`],
      ['체력 흡수', `${s.leech}%`], ['금화 / 아이템', `+${s.goldf}% / +${s.itemf}%`],
    ].map(([k, v]) => `<div class="st"><span>${k}</span><b>${v}</b></div>`).join('');
  },
  cell(it) {
    const r = RARITY[it.rarity], b = baseOf(it);
    const inner = b.model ? `<img src="${iconOf(b)}" alt="" draggable="false">` : `<span>${SLOTS[it.slot].icon}</span>`;
    return `<div class="it${it.up >= 7 ? ' up7' : it.up >= 4 ? ' up4' : ''}" style="border-color:${r.color};color:${r.color}">${inner}${r.mark ? `<b class="rm" aria-hidden="true">${r.mark}</b>` : ''}${it.up ? `<em>+${it.up}</em>` : ''}</div>`;
  },
};
