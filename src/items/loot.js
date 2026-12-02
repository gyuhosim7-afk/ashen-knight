// 바닥에 떨어진 아이템과 금화, 보물상자. (보이는 것 + 주워지는 것)
import * as THREE from 'three';
import { RARITY, rollItem, rollRarity, baseOf, itemTitle } from '../data/items.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));

// 빛줄기 재질(아래가 진하고 위로 흐려짐)
function beamTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c);
}

export const Loot = {
  items: [], golds: [], chests: [], prompt: null,
  ctx: null,

  // ctx: { scene, camera, labels, loadModel(file), canStand(x,z,r), floatText, spark, say, Inv, getFloor(), stats(), playerPos() }
  init(ctx) {
    this.ctx = ctx; this.beamTex = beamTexture();
    this.beamGeo = new THREE.CylinderGeometry(0.09, 0.12, 3.2, 10, 1, true).translate(0, 1.6, 0);
    this.coinTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.45, '#f2b830'); gr.addColorStop(1, 'rgba(120,70,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  },
  clear() {
    for (const o of [...this.items, ...this.golds, ...this.chests]) { this.ctx.scene.remove(o.obj); o.label?.remove(); }
    this.items = []; this.golds = []; this.chests = []; this.prompt = null;
  },

  spot(pos, spread = 1.0) {
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * 6.283, d = rnd(0.3, spread), x = pos.x + Math.cos(a) * d, z = pos.z + Math.sin(a) * d;
      if (this.ctx.canStand(x, z, 0.25)) return new THREE.Vector3(x, 0, z);
    }
    return pos.clone().setY(0);
  },

  // ---- 금화 ----
  dropGold(pos, amount, kind = 'gold') {
    const p = this.spot(pos, 1.2);
    const tint = kind === 'enh' ? 0x7fc0ff : kind === 'prot' ? 0x6fffa0 : 0xffffff;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.coinTex, color: tint, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.setScalar(kind === 'gold' ? 0.45 : 0.7); s.position.copy(p).setY(0.3); this.ctx.scene.add(s);
    this.golds.push({ obj: s, amount, kind, t: 0, vy: 2.5 });
  },

  // ---- 아이템 ----
  dropItem(pos, item, spread = 1.0) {
    const p = this.spot(pos, spread), r = RARITY[item.rarity];
    const g = new THREE.Group(); g.position.copy(p);
    const holder = new THREE.Group(); g.add(holder);
    const b = baseOf(item);
    // 모양: 무기·방패·투구는 실제 모델, 나머지는 작은 보석
    if (b.model) {
      this.ctx.loadModel(b.model).then(m => {
        const o = m.clone(); const box = new THREE.Box3().setFromObject(o); const sz = box.getSize(new THREE.Vector3());
        const k = (b.slot === 'weapon' ? 0.9 : b.slot === 'shield' ? 0.5 : 0.55) / Math.max(sz.y, 0.5) * (b.slot === 'weapon' ? 1.2 : 1);
        o.scale.setScalar(k);
        if (b.slot === 'weapon') { o.rotation.x = -Math.PI / 2; o.position.y = 0.08; }
        else if (b.slot === 'shield') { o.rotation.x = -Math.PI / 2; o.position.y = 0.12; }
        else { o.position.y = 0.02; }
        holder.add(o);
      });
    } else {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: r.hex, emissive: r.hex, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.5 }));
      gem.position.y = 0.3; holder.add(gem); holder.userData.gem = gem;
    }
    let beam = null;
    if (r.beam) {
      beam = new THREE.Mesh(this.beamGeo, new THREE.MeshBasicMaterial({ map: this.beamTex, color: r.hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      g.add(beam);
    }
    this.ctx.scene.add(g);
    const label = document.createElement('div'); label.className = 'ilabel'; label.style.color = r.color; label.textContent = (r.mark ? r.mark + ' ' : '') + itemTitle(item);
    this.ctx.labels.appendChild(label);
    const e = { obj: g, item, holder, beam, label, t: Math.random() * 6 };
    this.items.push(e);
    if (item.rarity >= 2) this.ctx.spark(p.clone().setY(0.6), r.hex, 2.2);
    return e;
  },

  // 몹이 죽을 때
  dropFrom(enemy) {
    const st = this.ctx.stats(), floor = this.ctx.getFloor(), pos = enemy.pos;
    const big = enemy.maxHp >= 95 ? 2.2 : 1;
    if (Math.random() < 0.7) this.dropGold(pos, Math.max(1, Math.round(rint(2, 6) * (0.8 + floor * 0.35) * big * (1 + st.goldf / 100))));
    if (Math.random() < 0.07 * big) this.dropGold(pos, 1, 'enh');
    if (Math.random() < 0.012 * big) this.dropGold(pos, 1, 'prot');
    if (Math.random() < 0.13 * big * (1 + st.itemf / 100)) this.dropItem(pos, rollItem({ floor, rarity: rollRarity('mob', floor, st.itemf) }));
  },

  // ---- 보물상자 ----
  addChest(pos, rot = 0) {
    this.ctx.loadModel('env_treasure_chest.glb').then(m => {
      const o = m.clone(); o.scale.setScalar(1.5); o.position.copy(pos); o.rotation.y = rot; this.ctx.scene.add(o);
      const label = document.createElement('div'); label.className = 'ilabel chest'; label.textContent = '보물상자'; this.ctx.labels.appendChild(label);
      this.chests.push({ obj: o, opened: false, label, pos: pos.clone() });
    });
  },
  openChest(c) {
    c.opened = true; c.label.remove(); c.label = null; this.ctx.sfx?.chest();
    const floor = this.ctx.getFloor(), st = this.ctx.stats();
    const n = 1 + (Math.random() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++) this.dropItem(c.pos, rollItem({ floor, rarity: rollRarity('chest', floor, st.itemf), src: 'chest' }), 1.6);
    this.dropGold(c.pos, 1, 'enh'); if (Math.random() < 0.45) this.dropGold(c.pos, 1, 'enh'); if (Math.random() < 0.18) this.dropGold(c.pos, 1, 'prot');
    for (let i = 0; i < 4; i++) this.dropGold(c.pos, Math.round(rint(4, 10) * (0.8 + floor * 0.4) * (1 + st.goldf / 100)));
    this.ctx.spark(c.pos.clone().setY(0.6), 0xffd060, 2.6);
    c.obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.45); } });
  },

  // F키: 가장 가까운 것을 줍거나 연다
  interact() {
    const t = this.nearest(); if (!t) return;
    if (t.kind === 'chest') { this.openChest(t.e); return; }
    const e = t.e;
    if (this.ctx.Inv.addItem(e.item)) {
      const r = RARITY[e.item.rarity];
      this.ctx.floatText(this.ctx.playerPos(), itemTitle(e.item), e.item.rarity >= 2 ? 'crit' : '');
      this.ctx.say(`${itemTitle(e.item)} 획득`, r.color);
      this.ctx.scene.remove(e.obj); e.label.remove(); this.items.splice(this.items.indexOf(e), 1);
    }
  },
  nearest() {
    const pp = this.ctx.playerPos(); let best = null, bd = 2.3;
    for (const e of this.items) { const d = Math.hypot(e.obj.position.x - pp.x, e.obj.position.z - pp.z); if (d < bd) { bd = d; best = { kind: 'item', e }; } }
    for (const c of this.chests) { if (c.opened) continue; const d = Math.hypot(c.pos.x - pp.x, c.pos.z - pp.z); if (d < bd + 0.3) { bd = d; best = { kind: 'chest', e: c }; } }
    return best;
  },

  update(dt, elapsed, showAll, camera) {
    const pp = this.ctx.playerPos();
    // 금화: 가까이 가면 날아와서 먹힘
    for (let i = this.golds.length - 1; i >= 0; i--) {
      const g = this.golds[i]; g.t += dt;
      if (g.vy) { g.obj.position.y += g.vy * dt; g.vy -= 12 * dt; if (g.obj.position.y < 0.3) { g.obj.position.y = 0.3; g.vy = 0; } }
      const dx = pp.x - g.obj.position.x, dz = pp.z - g.obj.position.z, d = Math.hypot(dx, dz);
      if (d < 3.2 && g.t > 0.4) { const sp = 9 * dt / Math.max(d, 0.01); g.obj.position.x += dx * Math.min(1, sp); g.obj.position.z += dz * Math.min(1, sp); }
      if (d < 0.7 && g.t > 0.4) {
        if (g.kind === 'gold') { this.ctx.Inv.addGold(g.amount); this.ctx.floatText(pp, `+${g.amount} 금화`, 'info'); this.ctx.sfx?.coin(); }
        else { this.ctx.Inv.addScroll(g.kind, g.amount); const nm = g.kind === 'enh' ? '강화 주문서' : '보호 주문서'; this.ctx.floatText(pp, `${nm} +1`, 'crit'); this.ctx.say(`${nm} 획득`, g.kind === 'enh' ? '#7fc0ff' : '#6fffa0'); this.ctx.sfx?.pick(); }
        this.ctx.scene.remove(g.obj); this.golds.splice(i, 1);
      }
    }
    const near = this.nearest(); this.prompt = near ? (near.kind === 'chest' ? '[F] 상자 열기' : `[F] ${itemTitle(near.e.item)}`) : null;
    const v = new THREE.Vector3();
    const place = (el, pos, show, strong) => {
      v.copy(pos).project(camera);
      if (v.z > 1 || !show) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
      el.classList.toggle('near', !!strong);
    };
    for (const e of this.items) {
      e.t += dt; const d = Math.hypot(e.obj.position.x - pp.x, e.obj.position.z - pp.z);
      if (e.beam) e.beam.material.opacity = 0.6 + Math.sin(e.t * 3) * 0.2;
      if (e.holder.userData.gem) { e.holder.userData.gem.rotation.y += dt * 1.5; e.holder.userData.gem.position.y = 0.3 + Math.sin(e.t * 2) * 0.05; }
      const isNear = near && near.e === e;
      place(e.label, e.obj.position.clone().setY(0.55), showAll || isNear || d < 5 || (e.item.rarity >= 2 && d < 20), isNear);
    }
    for (const c of this.chests) {
      if (c.opened || !c.label) continue;
      const d = Math.hypot(c.pos.x - pp.x, c.pos.z - pp.z); const isNear = near && near.e === c;
      place(c.label, c.pos.clone().setY(1.1), showAll || isNear || d < 9, isNear);
    }
  },
};
