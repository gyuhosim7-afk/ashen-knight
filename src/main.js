// Ashen Knight 맛보기판
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { Knight, KNIGHT_HEIGHT, mountSword } from './knight.js';
import { Inv } from './items/inventory.js';
import { Loot } from './items/loot.js';
import { sfx } from './core/sfx.js';
import { makeJuice } from './core/juice.js';
import { Settings } from './core/settings.js';
import { Screens } from './core/screens.js';
import { makeAdaptive, makePool } from './core/perf.js';
import { SettingsPanel } from './ui/settingsPanel.js';
import { HelpPanel } from './ui/helpPanel.js';
import { baseOf } from './data/items.js';
import { hitDamage, damageTaken, enemyHp, enemyDmg } from './data/combat.js';
import { ENEMY_TYPES, actFiles, actOf } from './data/enemies.js';
import { MOVES, TELEGRAPHED, isRanged, maxReach, pickMove } from './data/moves.js';
import { BOSS_KITS, pickBossMove } from './data/bosses.js';
import { makeBeats, poolFor, eliteFor, enemyCount, chestChance } from './world/beats.js';
import { losClear, N } from './world/grid.js';
import { findPath, makeTokens, makePerception, makeStuck } from './ai/pathfind.js';
import { generate, buildMeshes, toWorld, moveCircle, cullChunks, canStand, CELL, colliders, cut } from './dungeon.js';
import { LEVEL_CAP, levelUpBonuses, recommendedLevelForFloor, resolveExperience, totalXpForLevel, xpForMonsterKill } from './new/leveling.mjs';
import { bossAttackHits, bossPhaseForHealth, capBossHitDamage } from './new/boss-combat.mjs';
import { calculateSkillDamage, canUseSkill, SKILLS } from './new/skills.mjs';
import { cellToCanvas, isGridFloor, worldToGridCell } from './new/minimap.mjs';
import { collidersOutsideExit, findDoorwayCells } from './new/exit-clearance.mjs';
import { startAutoUpdate } from './new/auto-update.mjs';
import { joystickVector } from './new/joystick.mjs';
import { Save } from './core/save.js';
import { createTownWorld } from './town-world.js';

const $ = id => document.getElementById(id);
const MODEL_DIR = 'assets/models/';
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ---------- 렌더러 ----------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));   // 아래 frame에서 자동 조절
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = !isTouch;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
let sceneMode = 'dungeon', cullT = 0;
let townWorld = null;
let townReturnPortal = null, townReturnPos = null;
scene.background = new THREE.Color(0x0b0a0c);
scene.fog = new THREE.Fog(0x0b0a0c, 12, 32);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
const sceneHemisphere = new THREE.HemisphereLight(0x8890b8, 0x1a1414, 0.8); scene.add(sceneHemisphere);
const moon = new THREE.DirectionalLight(0x9aa6c8, 0.58); moon.position.set(-4, 10, 3); moon.castShadow = !isTouch;
moon.shadow.mapSize.set(isTouch ? 256 : 1024, isTouch ? 256 : 1024); moon.shadow.camera.left = -22; moon.shadow.camera.right = 22; moon.shadow.camera.top = 22; moon.shadow.camera.bottom = -22; moon.shadow.bias = -0.00018; moon.shadow.normalBias = 0.025; scene.add(moon);
const torch = new THREE.PointLight(0xffe2c4, 22, 15, 1.3); scene.add(torch);
const lightPool = [];
for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa868, 0, 12, 1.4); scene.add(l); lightPool.push(l); }
function applySceneLighting(mode) {
  const inTown = mode === 'town';
  renderer.shadowMap.enabled = !isTouch;
  renderer.toneMappingExposure = inTown ? 1.28 : 0.95;
  sceneHemisphere.intensity = inTown ? 0.38 : 0.82;
  moon.intensity = inTown ? 0.12 : 0.58; moon.castShadow = !inTown && !isTouch;
  if (townWorld?.sun) townWorld.sun.castShadow = inTown && !isTouch;
  if (townWorld?.ambient) townWorld.ambient.intensity = inTown ? 0.92 : 0;
  torch.intensity = inTown ? 0 : 22;
  if (inTown) { scene.background = new THREE.Color(0x3a4258); scene.fog = new THREE.FogExp2(0x3a4258, 0.007); }
  else { scene.background = new THREE.Color(0x0b0a0c); scene.fog = new THREE.Fog(0x0b0a0c, 12, 32); }
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- 자잘한 텍스처 ----------
function radialTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const shadowTex = radialTex([[0, 'rgba(0,0,0,0.7)'], [0.6, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0)']]);
const fireTex = radialTex([[0, 'rgba(255,240,200,1)'], [0.25, 'rgba(255,160,60,0.9)'], [0.6, 'rgba(200,50,10,0.35)'], [1, 'rgba(0,0,0,0)']]);
const redTex = radialTex([[0, 'rgba(255,220,220,1)'], [0.3, 'rgba(230,40,40,0.9)'], [1, 'rgba(80,0,0,0)']]);
const portalTex = radialTex([[0, 'rgba(255,120,80,0.9)'], [0.5, 'rgba(180,20,20,0.4)'], [1, 'rgba(0,0,0,0)']]);
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
function blob(size) { const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.setScalar(size); m.position.y = 0.02; return m; }
function glowSprite(tex, size, color = 0xffffff) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.setScalar(size); return s;
}

// ---------- 모델 불러오기 ----------
const PROPS = [
  ['prop_ones-before_mountain-of-bones.glb', 1.6], ['prop_ones-before_shattered-knight.glb', 1.0],
  ['prop_ones-before_dismantled-expedition.glb', 1.0], ['prop_ones-before_coalbound-remains.glb', 1.0],
  ['prop_summoners_skullbound-obelisk.glb', 1.0], ['prop_cryptids_eyebound-totem.glb', 1.0],
];
const HERO = 'hero_knight.glb';
const ENV = ['brazier', 'stone-column', 'sarcophagus', 'wine_barrel_01', 'wooden_crate_01', 'wooden_crate_02', 'wooden_bucket_01', 'rock_moss_set_01', 'tree_stump_01', 'dead_tree_trunk'].map(k => `env_${k}.glb`);
const FILES = [HERO, ...ENV, 'dk_floor.glb', 'dk_walls.glb', 'dk_wallprops.glb', 
  'prop_summoners_crimson-runed-circle.glb', ...PROPS.map(p => p[0])];   // 몹 모델은 막(5층 묶음)마다 그때 불러온다(loadAct)

const manager = new THREE.LoadingManager();
manager.onProgress = (_u, done, total) => { $('loadText').textContent = `불러오는 중… ${Math.round(done / total * 100)}%`; };
const loader = new GLTFLoader(manager); loader.setMeshoptDecoder(MeshoptDecoder);
const M = {}, A = {};
const _loading = {};
let axeLib = null;
const getModel = f => M[f] ? Promise.resolve(M[f]) : (_loading[f] ||= loader.loadAsync(MODEL_DIR + f).then(g => { M[f] = g.scene; A[f] = g.animations; return M[f]; }));
await Promise.all([...FILES.map(f => loader.loadAsync(MODEL_DIR + f).then(g => { M[f] = g.scene; A[f] = g.animations; })), loader.loadAsync('tools/anim_libs/axe_lib.glb').then(g => { axeLib = g; })]);
const spinClip = axeLib.animations.find(c => c.name === 'axe_melee_attack_360_high')?.clone();
if (!spinClip) throw new Error('도끼 회전 베기 애니메이션을 찾을 수 없습니다.');
spinClip.name = 'skill-spin';
const getAxeSkillClip = (sourceName, skillName) => {
  const source = axeLib.animations.find(c => c.name === sourceName);
  if (!source) throw new Error(`도끼 스킬 애니메이션을 찾을 수 없습니다: ${sourceName}`);
  const clip = source.clone(); clip.name = skillName; return clip;
};
const skillClips = {
  'skill-spin': spinClip,
  'skill-dash': getAxeSkillClip('axe_run_forward', 'skill-dash'),
  'skill-guard': getAxeSkillClip('axe_block_idle', 'skill-guard'),
};
for (const f of FILES) M[f].traverse(o => { if (o.isMesh) { o.castShadow = false; } });

// ---------- 효과 ----------
const labels = $('labels');
const fx = []; // {update(dt)->bool alive}
const _wp = new THREE.Vector3();
function worldToScreen(v) {
  const p = _wp.copy(v).project(camera);
  return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, vis: p.z < 1 };
}
const dmgPool = makePool(() => { const el = document.createElement('div'); labels.appendChild(el); return el; });
function floatText(pos, text, cls) {
  const el = dmgPool.get(); el.className = 'dmg ' + (cls || ''); el.textContent = text; el.style.display = '';
  const p = pos.clone(); p.y += 2; const jx = (Math.random() - 0.5) * 0.6; let t = 0;
  fx.push({ update(dt) {
    t += dt; p.y += dt * 1.6; const s = worldToScreen(p);
    el.style.left = (s.x + jx * 40) + 'px'; el.style.top = s.y + 'px'; el.style.opacity = String(Math.min(1, 2.2 - t * 2.4));
    if (t > 0.9) { el.style.display = 'none'; dmgPool.put(el); return false; } return true;
  } });
}
const sparkPool = makePool(() => glowSprite(fireTex, 1, 0xffffff));
function spark(pos, color = 0xffd090, size = 1.2) {
  const s = sparkPool.get(); s.material.color.setHex(color); s.material.opacity = 1; s.scale.setScalar(size); s.position.copy(pos); scene.add(s); let t = 0;
  fx.push({ update(dt) { t += dt; s.scale.setScalar(size * (1 + t * 4)); s.material.opacity = 1 - t / 0.25;
    if (t > 0.25) { scene.remove(s); sparkPool.put(s); return false; } return true; } });
}
// 범위 공격 경고 원: 테두리 + 안쪽이 차오르는 원(다 차면 터진다)
const teleRingGeo = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), teleFillGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const telePool = makePool(() => {
  const g = new THREE.Group();
  const mk = (geo, o) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  g.ring = mk(teleRingGeo, 0.85); g.fill = mk(teleFillGeo, 0.3); g.add(g.ring, g.fill); g.renderOrder = 2; return g;
});
function showTele(c, radius, color) {
  const g = telePool.get(); g.position.set(c.x, 0.06, c.z); g.scale.setScalar(radius); g.fill.scale.setScalar(0.05);
  g.ring.material.color.setHex(color); g.fill.material.color.setHex(color); scene.add(g); return g;
}
function hideTele(g) { scene.remove(g); telePool.put(g); }
function showBossTele(move, origin, target, aimYaw) {
  const color = move.color || 0xff4939;
  if (move.shape === 'circle' || move.shape === 'projectile') return showTele(target, move.radius + 0.35, color);
  const group = new THREE.Group(); group.userData.bossTele = true; group.renderOrder = 3;
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, fog: false });
  let geometry;
  if (move.shape === 'ring') {
    geometry = new THREE.RingGeometry(Math.max(0, move.radius * 0.68 - 0.35), move.radius + 0.35, 56).rotateX(-Math.PI / 2);
    group.position.set(origin.x, 0.075, origin.z);
  } else if (move.shape === 'line') {
    const dx = target.x - origin.x, dz = target.z - origin.z, dist = Math.hypot(dx, dz), pad = move.radius + 0.35, length = Math.max(0.5, Math.min(22, dist + pad * 2));
    geometry = new THREE.PlaneGeometry(length, pad * 2).rotateX(-Math.PI / 2);
    group.position.set(origin.x + dx / (dist || 1) * dist * 0.5, 0.075, origin.z + dz / (dist || 1) * dist * 0.5);
    group.rotation.y = aimYaw - Math.PI / 2;
  } else {
    const half = move.halfAngle || 0.68, range = move.radius + 0.35, segments = 28, vertices = [0, 0.025, 0], indices = [];
    for (let i = 0; i <= segments; i++) { const a = -half + (2 * half * i / segments); vertices.push(Math.sin(a) * range, 0.025, Math.cos(a) * range); if (i > 0) { const n = i; indices.push(0, n, n + 1); } }
    geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
    group.position.set(origin.x, 0.075, origin.z); group.rotation.y = aimYaw;
  }
  const fill = new THREE.Mesh(geometry, mat); fill.scale.setScalar(0.05); group.fill = fill; group.add(fill); scene.add(group); return group;
}
function showBossWarning(title, text, duration = 1.8) {
  const el = $('bossWarning'); if (!el) return;
  clearTimeout(showBossWarning.timer); el.children[0].textContent = title; el.children[1].textContent = text; el.classList.remove('hidden');
  showBossWarning.timer = setTimeout(() => el.classList.add('hidden'), Math.max(1200, duration * 1000));
}
// 피 튀김: 작은 검붉은 조각들
const bloodGeo = new THREE.SphereGeometry(0.05, 5, 4), bloodMat = new THREE.MeshBasicMaterial({ color: 0x5a0606 });
const bloodPool = makePool(() => new THREE.Mesh(bloodGeo, bloodMat));
function blood(pos) {
  for (let i = 0; i < 7; i++) {
    const m = bloodPool.get(); m.scale.set(1, 1, 1); m.position.copy(pos); scene.add(m);
    const v = new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3 + 1, (Math.random() - 0.5) * 4); let t = 0;
    fx.push({ update(dt) { t += dt; v.y -= 12 * dt; m.position.addScaledVector(v, dt);
      if (m.position.y < 0.03) { m.position.y = 0.03; v.set(0, 0, 0); m.scale.set(2.2, 0.2, 2.2); }
      if (t > 1.5) { scene.remove(m); bloodPool.put(m); return false; } return true; } });
  }
}
let msgTimer = 0;
function message(text, sec = 2, color = '') { $('msg').textContent = text; $('msg').style.color = color || ''; $('msg').style.opacity = 1; msgTimer = sec; }
const juice = makeJuice(() => Settings.get().shake);
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => sfx.unlock(), { once: true, capture: true });
const flashK = () => Settings.get().reduceFlash ? 0.3 : 1;

// 칼 궤적
const TRAIL_N = 18;
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
trailGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
{ const idx = []; for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(idx); }
const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
trail.frustumCulled = false; scene.add(trail);
const trailPts = []; // {a,b,age}
function updateTrail(dt) {
  for (const p of trailPts) p.age += dt;
  while (trailPts.length && trailPts[0].age > 0.16) trailPts.shift();
  const pos = trailGeo.attributes.position.array, col = trailGeo.attributes.color.array;
  for (let i = 0; i < TRAIL_N; i++) {
    const p = trailPts[Math.max(0, trailPts.length - TRAIL_N + i)] || trailPts[0];
    const k = p ? Math.max(0, 1 - p.age / 0.16) * (i / TRAIL_N) : 0;
    for (let s = 0; s < 2; s++) {
      const v = p ? (s ? p.b : p.a) : new THREE.Vector3();
      pos.set([v.x, v.y, v.z], (i * 2 + s) * 3);
      const c = (s ? k : k * 0.05) * 0.4;
      col.set([c * 1.0, c * 0.4, c * 0.12], (i * 2 + s) * 3);
    }
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
}

// ---------- 입력 ----------
const keys = new Set();
const SKILL_KEYS = { Digit1: 'spin-slash', Digit2: 'dash', Digit3: 'guard-stance' };
const input = { move: new THREE.Vector2(), attack: false, attackPressed: false, block: false, roll: false, skillRequest: null, skillRequestAt: 0, mouse: null, mouseT: -9 };
function queueSkill(skillId) { input.skillRequest = skillId; input.skillRequestAt = performance.now(); }
addEventListener('keydown', e => {
  keys.add(e.code);
  if (e.code === 'KeyJ' && !Inv.open) input.attackPressed = true;
  if (!e.repeat && SKILL_KEYS[e.code] && !Inv.open) queueSkill(SKILL_KEYS[e.code]);
  if (e.code === 'KeyE') input.skill = true;
  if (e.code === 'KeyI') { Inv.toggle(); }
  if (e.code === 'KeyF' && !Inv.open) { if (sceneMode === 'town') { if (nearGate()) enterDungeon(); } else if (nearTownReturn()) enterTown(); else Loot.interact(); }
  if (e.code === 'Escape') Screens.back();                      // 맨 위 창부터 하나씩 닫기
  if (e.code === 'KeyO') SettingsPanel.toggle();
  if (e.code === 'Enter' && Screens.top === 'enh' && !$('enhGo').disabled) $('enhGo').click();
  if (e.key === 'Alt') { input.alt = true; e.preventDefault(); }
  if (e.code === 'Space' || e.code === 'KeyL') { input.roll = true; e.preventDefault(); }
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.key === 'Alt') input.alt = false; });
const mouseNdc = new THREE.Vector2();
const cam = { yaw: 0, pitch: 0.4, dist: 6.4, shoulder: 0.7, height: 1.55, sens: 0.0026 };
const locked = () => document.pointerLockElement === canvas;
canvas.addEventListener('mousedown', e => {
  if (Inv.open) return;
  if (!isTouch && !locked()) { canvas.requestPointerLock?.(); return; }   // 첫 클릭은 시점 잠금
  if (e.button === 0) { input.attackPressed = true; input.mouseHeld = true; }
  if (e.button === 2) input.mouseBlock = true;
});
addEventListener('mousemove', e => {
  if (!locked()) return;
  cam.yaw -= e.movementX * cam.sens;
  cam.pitch = THREE.MathUtils.clamp(cam.pitch + e.movementY * cam.sens, 0.12, 1.05);
});
document.addEventListener('pointerlockchange', () => { if (!locked()) { input.mouseHeld = false; input.mouseBlock = false; } $('lockHint').classList.toggle('hidden', locked() || isTouch); });
addEventListener('mouseup', e => { if (e.button === 0) input.mouseHeld = false; if (e.button === 2) input.mouseBlock = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// iPad/iPhone 사파리: 핀치·더블탭 확대 막기(확대되면 체력구와 버튼이 화면 밖으로 밀린다)
// 이미 확대된 상태면(브라우저가 사이트별로 기억함) 두 손가락으로 줄일 수 있게 막지 않고, 안내를 띄운다
const zoomed = () => (window.visualViewport?.scale || 1) > 1.02;
const zoomBanner = document.createElement('div'); zoomBanner.id = 'zoomBanner'; zoomBanner.className = 'hidden';
zoomBanner.textContent = '화면이 확대돼 있어요. 두 손가락을 모아서 줄여 주세요'; document.body.appendChild(zoomBanner);
window.visualViewport?.addEventListener('resize', () => zoomBanner.classList.toggle('hidden', !zoomed()));
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => { if (!zoomed()) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (!zoomed() && !e.target.closest?.('#inv, #settings, #help')) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 350 && !e.target.closest?.('#inv, #settings, #help')) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault());

// 터치: 왼쪽 절반 아무데나 누르면 조이스틱
const stick = $('stick'), knob = $('knob');
let stickId = null, stickSource = null; const stickO = { x: 0, y: 0 }; const touchMove = new THREE.Vector2();
const ignoresStickTarget = target => target?.closest?.('button, input, #inv, #settings, #help, #townPanel');
function startStick(id, x, y, target, source) {
  if (stickId !== null || x > innerWidth * 0.55 || ignoresStickTarget(target)) return false;
  stickId = id; stickSource = source; stickO.x = x; stickO.y = y;
  stick.style.left = `${x - 65}px`; stick.style.top = `${y - 65}px`; stick.style.bottom = 'auto';
  stick.classList.add('on'); knob.style.transform = '';
  return true;
}
function moveStick(id, x, y, source) {
  if (id !== stickId || source !== stickSource) return false;
  const v = joystickVector(stickO.x, stickO.y, x, y);
  knob.style.transform = `translate(${v.offsetX}px,${v.offsetY}px)`;
  touchMove.set(v.x, v.y);
  return true;
}
function stopStick(id, source) {
  if (id !== stickId || source !== stickSource) return false;
  stickId = null; stickSource = null; touchMove.set(0, 0);
  stick.classList.remove('on'); knob.style.transform = '';
  return true;
}
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  startStick(e.pointerId, e.clientX, e.clientY, e.target, 'pointer');
}, { capture: true });
addEventListener('pointermove', e => {
  moveStick(e.pointerId, e.clientX, e.clientY, 'pointer');
});
// WKWebView/구형 모바일 웹뷰에서 Pointer Events가 전달되지 않는 경우를 위한 Touch Events 대체 경로.
document.addEventListener('touchstart', e => {
  if (stickId !== null) return;
  const t = [...e.changedTouches].find(touch => touch.clientX <= innerWidth * 0.55);
  if (!t || !startStick(t.identifier, t.clientX, t.clientY, e.target, 'touch')) return;
  e.preventDefault();
}, { capture: true, passive: false });
document.addEventListener('touchmove', e => {
  if (stickSource !== 'touch') return;
  const t = [...e.changedTouches].find(touch => touch.identifier === stickId);
  if (t && moveStick(t.identifier, t.clientX, t.clientY, 'touch')) e.preventDefault();
}, { passive: false });
const endTouchStick = e => {
  for (const t of e.changedTouches) if (stopStick(t.identifier, 'touch')) break;
};
document.addEventListener('touchend', endTouchStick, { passive: true });
document.addEventListener('touchcancel', endTouchStick, { passive: true });
const clearStick = () => {
  if (stickId === null) return;
  stopStick(stickId, stickSource);
};
addEventListener('blur', clearStick);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearStick(); });
// 터치: 오른쪽 절반을 손가락으로 끌면 마우스처럼 시점이 돈다(버튼 위는 제외)
let lookId = null, lookX = 0, lookY = 0;
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || lookId !== null || e.clientX <= innerWidth * 0.55 || Inv.open) return;
  lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
});
addEventListener('pointermove', e => {
  if (e.pointerId !== lookId) return;
  const k = 0.0042;   // 손가락은 마우스보다 크게 돌게
  cam.yaw -= (e.clientX - lookX) * k;
  cam.pitch = THREE.MathUtils.clamp(cam.pitch + (e.clientY - lookY) * k, 0.12, 1.05);
  lookX = e.clientX; lookY = e.clientY;
});
const endLook = e => { if (e.pointerId === lookId) lookId = null; };
addEventListener('pointerup', endLook); addEventListener('pointercancel', endLook);
const endStick = e => stopStick(e.pointerId, 'pointer');
addEventListener('pointerup', endStick); addEventListener('pointercancel', endStick);
const touchBtn = { attack: false, block: false };
function bindBtn(id, onDown, onUp) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('active'); onDown(); });
  const up = e => { el.classList.remove('active'); onUp && onUp(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
}
bindBtn('bAttack', () => { touchBtn.attack = true; input.attackPressed = true; }, () => { touchBtn.attack = false; });
bindBtn('bBlock', () => { touchBtn.block = true; }, () => { touchBtn.block = false; });
bindBtn('bRoll', () => { input.roll = true; });
bindBtn('bSkill', () => { input.skill = true; });
bindBtn('bPick', () => { if (nearGate()) enterDungeon(); else if (nearTownReturn()) enterTown(); else Loot.interact(); });
bindBtn('bBag', () => { Inv.toggle(); });
for (const button of document.querySelectorAll('[data-skill]')) {
  button.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); button.dataset.pointerAt = String(Date.now());
    if (!Inv.open) queueSkill(button.dataset.skill);
  });
  button.addEventListener('click', () => {
    if (Date.now() - Number(button.dataset.pointerAt || 0) < 800) return;
    if (!Inv.open) queueSkill(button.dataset.skill);
  });
}

function readInput() {
  const m = input.move.set(0, 0);
  if (keys.has('KeyW') || keys.has('ArrowUp')) m.y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) m.y += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) m.x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) m.x += 1;
  if (m.lengthSq() > 1) m.normalize();
  if (touchMove.lengthSq() > 0.02) m.copy(touchMove);
  input.attack = !Inv.open && (keys.has('KeyJ') || input.mouseHeld || touchBtn.attack);
  input.block = !Inv.open && (keys.has('KeyK') || input.mouseBlock || touchBtn.block);
}

// ---------- 플레이어 ----------
// 시간은 "동작 안의 초". ts는 재생 빠르기. hit=칼이 가장 빠른 순간, swing=궤적이 보이는 구간, chain=다음 타로 이어지는 시점
const ONE_HAND = [
  { clip: 'slash',    ts: 1.7,  hit: 0.58, swing: [0.45, 0.72], chain: 0.88, end: 1.3,  dmg: 15, reach: 2.7, cos: 0.2,  lunge: 0.8 },
  { clip: 'slash_3',  ts: 1.6,  hit: 0.80, swing: [0.55, 0.98], chain: 1.05, end: 1.35, dmg: 17, reach: 2.7, cos: 0.2,  lunge: 0.8 },
  { clip: 'attack_3', ts: 1.35, hit: 0.77, swing: [0.55, 0.98], chain: 99,   end: 1.5,  dmg: 30, reach: 3.0, cos: 0.45, lunge: 1.5, heavy: true },
];
// 두 손 무기(도끼·망치): 도끼 팩 동작. 시간은 동작 안의 초.
const TWO_HAND = [
  { clip: 'slash',    ts: 1.5, hit: 0.83, swing: [0.55, 0.95], chain: 1.15, end: 1.7,  dmg: 18, reach: 2.8, cos: 0.2,  lunge: 0.9 },
  { clip: 'slash_3',  ts: 1.5, hit: 1.0,  swing: [0.8, 1.1],   chain: 1.3,  end: 1.85, dmg: 20, reach: 3.0, cos: -0.1, lunge: 0.9 },
  { clip: 'attack_3', ts: 1.4, hit: 1.0,  swing: [0.85, 1.3],  chain: 99,   end: 2.3,  dmg: 36, reach: 3.2, cos: 0.3,  lunge: 1.6, heavy: true },
];
let ATTACKS = ONE_HAND, handsMode = 'one';
// 층 상태(여러 곳에서 쓰므로 위에서 먼저 선언)
let beats = [], exitGuardsLeft = 0, exitBeam, grid, level, floor = 1, kills = 0, floorKills = 0, floorEnemyCount = 0, portalOpen = false, portal, braziers = [];
let currentRooms = [], roomCheckpointSeed = 0, roomCheckpointIndex = -1;
Inv.init({ say: t => message(t, 1.6), onChange: st => applyEquip(st), onDrop: it => { const f = new THREE.Vector3(Math.sin(player.face), 0, Math.cos(player.face)); Loot.dropItem(player.pos.clone().addScaledVector(f, 1.4), it, 0.6); },
  onToggle: open => { if (open) { input.mouseHeld = false; input.mouseBlock = false; } } });
const _wb = baseOf(Inv.equip.weapon || { baseId: 'blade1' }), _sb = Inv.equip.shield ? baseOf(Inv.equip.shield) : null;
const [_ws, _ss] = await Promise.all([getModel(_wb.model), _sb ? getModel(_sb.model) : getModel('armor_runic-shield-01.glb')]);
const knight = new Knight({ scene: M[HERO], animations: A[HERO] }, _ws, _ss);
if (!_sb) knight.setShield(null);
knight.setClipSet(skillClips);
knight.play('idle');
knight.root.add(blob(1.3));
scene.add(knight.root);

const player = {
  pos: knight.root.position, face: 0, hp: 100, maxHp: 100, state: 'move', t: 0, combo: 0, queued: false,
  rollDir: new THREE.Vector2(), skillDashDir: new THREE.Vector2(), skillCooldowns: Object.fromEntries(SKILLS.map(s => [s.id, 0])), skillId: null,
  blockT: 0, hurtT: 0, mp: 100, maxMp: 100, walkPhase: 0, hitSet: new Set(), knock: new THREE.Vector3(), r: 0.42,
};

let stats = Inv.stats;
let gearStats = Inv.stats;
let heroXp = Inv.experience || 0;
let heroLevel = resolveExperience(heroXp).level;
let autoUpdater = null;
let checkpointReloadSafe = false;
function applyPendingUpdateAtCheckpoint() {
  checkpointReloadSafe = true;
  try { return autoUpdater?.tryApply() || false; }
  finally { checkpointReloadSafe = false; }
}
player.level = heroLevel; player.experience = heroXp;
function applyProgressionStats({ healHp = 0, refillMp = 0 } = {}) {
  const bonus = levelUpBonuses(1, heroLevel);
  stats = { ...gearStats, hp: gearStats.hp + bonus.maxHp, attack: gearStats.attack + bonus.attack, def: gearStats.def + bonus.defense };
  player.maxHp = stats.hp; player.maxMp = 100 + bonus.maxMana;
  player.hp = Math.min(player.maxHp, player.hp + healHp); player.mp = Math.min(player.maxMp, player.mp + refillMp);
  player.level = heroLevel; player.experience = heroXp;
  updateHud(); updateMp(); updateSkillHud();
}
async function setHands(mode) {
  if (mode === handsMode) return;
  if (mode === 'two') {
    const pick = (n, from) => { const c = axeLib.animations.find(a => a.name === from).clone(); c.name = n; return c; };
    knight.setClipSet({ idle: pick('idle', 'axe_idle'), walk: pick('walk', 'axe_walk_forward'), run: pick('run', 'axe_run_forward'), slash: pick('slash', 'axe_melee_attack_downward'),
      slash_3: pick('slash_3', 'axe_melee_attack_horizontal'), attack_3: pick('attack_3', 'axe_melee_attack_backhand'), block_idle: pick('block_idle', 'axe_block_idle'), impact_2: pick('impact_2', 'axe_react_large_gut'), ...skillClips });
    ATTACKS = TWO_HAND;
  } else { knight.setClipSet(skillClips); ATTACKS = ONE_HAND; }
  handsMode = mode; if (player.state === 'attack') player.state = 'move';
}
function applyEquip(st) {
  gearStats = st;
  { const w0 = Inv.equip.weapon; setHands(w0 && baseOf(w0).twoHand ? 'two' : 'one'); }
  applyProgressionStats();
  const w = Inv.equip.weapon, sh = Inv.equip.shield;
  if (w) getModel(baseOf(w).model).then(m => knight.setWeapon(m));
  if (sh) getModel(baseOf(sh).model).then(m => knight.setShield(m)); else knight.setShield(null);
}
applyEquip(Inv.stats); player.hp = player.maxHp;

// ---------- 몹 ----------
let enemies = [], projectiles = [], pickups = [];
const Tokens = makeTokens(2);   // 한꺼번에 가까이서 때리는 몹은 최대 2마리
let enemyId = 0;
class Enemy {
  constructor(typeKey, pos, level) {
    const T = ENEMY_TYPES[typeKey]; this.T = T; this.key = typeKey;
    this.level = level; this.bossKit = BOSS_KITS[typeKey] || null; this.isBoss = !!this.bossKit;
    this.hp = this.maxHp = Math.round(enemyHp(T, level) * (this.isBoss ? 1.6 : 1));
    this.dmg = enemyDmg(T, level);
    this.root = new THREE.Group(); this.root.position.copy(pos); this.root.rotation.y = Math.random() * 6.28;
    this.body = new THREE.Group(); this.root.add(this.body);
    this.rigged = A[T.file] && A[T.file].length > 0;
    const m = this.rigged ? SkeletonUtils.clone(M[T.file]) : M[T.file].clone();
    m.scale.setScalar(this.rigged ? T.h / 1.8 : T.h);   // 뼈대 몹은 1.8m, 옛 몹은 1.0m 기준
    if (this.rigged) {
      m.traverse(o => { if (o.isSkinnedMesh) o.frustumCulled = false; });
      this.mixer = new THREE.AnimationMixer(m); this.actions = {};
      for (const c of A[T.file]) this.actions[c.name] = this.mixer.clipAction(c);
      this.cur = null; this.curName = '';
      if (T.weapon) mountSword(m, M[T.weapon], 0.95 * Math.min(1.2, T.h / 1.8));
    }
    this.mats = [];
    m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); this.mats.push(o.material); } });
    this.body.add(m); this.root.add(blob(T.h * 0.75));
    scene.add(this.root);
    this.state = 'idle'; this.t = 0; this.cd = 0.5 + Math.random(); this.flashT = 0;
    this.bossPhase = 1; this.bossAnnounced = false; this.phaseSpeed = this.bossKit ? this.bossKit.phases[0].speedMultiplier : 1; this.moveData = null; this.aimYaw = 0;
    this.id = ++enemyId; this.perc = makePerception(); this.stuck = makeStuck(); this.path = null; this.pathT = 0; this.senseT = Math.random() * 0.15; this.seen = false; this.strafe = Math.random() < 0.5 ? 1 : -1;
    this.vel = new THREE.Vector3(); this.phase = Math.random() * 6; this.stun = 0;
    this.mcd = {}; this.mv = null;
    const bossReach = this.bossKit ? Math.min(6, Math.max(...Object.values(this.bossKit.abilities).map(move => move.range))) : 0;
    this.reach = Math.max(maxReach(T.moves), bossReach); this.tele = null; this.center = new THREE.Vector3(); this.from = new THREE.Vector3(); this.hit2 = -1;
    this.bar = document.createElement('div'); this.bar.className = 'ebar hidden' + (this.isBoss ? ' boss-bar' : '');
    this.bar.innerHTML = this.isBoss ? '<b></b><div><i class="bossFill"></i></div>' : '<div></div>';
    if (this.isBoss) this.bar.firstElementChild.textContent = `${this.bossKit.name} · 1페이즈`;
    labels.appendChild(this.bar);
  }
  get pos() { return this.root.position; }
  play(name, { fade = 0.15, ts = 1, once = false } = {}) {
    if (!this.rigged) return; const a = this.actions[name]; if (!a) return;
    if (this.curName === name && !once) { a.setEffectiveTimeScale(ts); return; }
    a.reset(); a.enabled = true; a.setEffectiveTimeScale(ts); a.setEffectiveWeight(1);
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = true;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, false);
    a.play(); this.cur = a; this.curName = name;
  }
  hurt(dmg, from, heavy) {
    if (this.state === 'dead') return;
    this.hp -= dmg; this.perc.state = 'chase'; this.perc.t = 0; this.perc.lost = 0; this.perc.last = { x: player.pos.x, z: player.pos.z }; this.flashT = 0.15;
    if (this.bossKit && this.hp > 0) {
      const reached = bossPhaseForHealth(this.hp, this.maxHp), next = Math.min(reached, this.bossPhase + 1);
      if (next > this.bossPhase) {
        this.bossPhase = next;
        const phase = this.bossKit.phases[next - 1]; this.phaseSpeed = phase.speedMultiplier;
        this.bar.firstElementChild.textContent = `${this.bossKit.name} · ${next}페이즈`;
        this.cd = Math.min(this.cd, 0.25);
        showBossWarning(`${this.bossKit.name} · ${next}페이즈`, phase.announce, 3.2);
      }
    }
    const dir = this.pos.clone().sub(from).setY(0).normalize();
    this.vel.addScaledVector(dir, heavy ? 9 : 4);
    if (heavy || this.state === 'windup' && Math.random() < 0.3) { this.state = 'stagger'; this.t = 0; this.play('impact_2', { fade: 0.06, ts: 1.8, once: true }); }
    this.bar.classList.remove('hidden');
    if (this.hp <= 0) this.die();
  }
  die() {
    Tokens.give(this.id); juice.addTrauma(0.12); sfx.enemyDie();
    this.clearTele(); this.state = 'dead'; this.t = 0; this.play('death', { fade: 0.1, ts: 1.15, once: true }); kills++; floorKills++; this.bar.remove(); updateHud(); awardExperience(this.level);
    if (Math.random() < 0.22) spawnPickup(this.pos.clone());
    Loot.dropFrom(this);
    if (this.exitGuard && --exitGuardsLeft <= 0 && !portalOpen) { portalOpen = true; message('수호자를 쓰러뜨렸다. 붉은 문이 열렸다', 3); }
  }
  setFlash(r, g, b) { for (const m of this.mats) m.emissive.setRGB(r, g, b); }
  // 공격 시작: 패턴을 정하고, 범위 공격이면 바닥에 경고 원을 그린다(그 원 밖으로 구르면 피함)
  startMove(key, dist) {
    const m = typeof key === 'string' ? MOVES[key] : key, moveKey = typeof key === 'string' ? key : key.id;
    const T = this.T, p = this.pos; this.mv = moveKey; this.moveData = m; this.state = 'windup'; this.t = 0; this.hit2 = -1;
    this.from.copy(p);
    const clip = m.clip && this.actions?.[m.clip] ? m.clip : 'slash';
    const at = m.clip && this.actions?.[m.clip] ? m.at : (T.hitT || 0.58);
    this.play(clip, { fade: 0.1, ts: at / m.wind, once: true });
    if (m.kind === 'boss') {
      this.aimYaw = Math.atan2(player.pos.x - p.x, player.pos.z - p.z);
      this.root.rotation.y = this.aimYaw;
      if (m.shape === 'ring' || m.shape === 'cone') this.center.copy(p); else this.center.copy(player.pos);
      this.tele = showBossTele(m, this.from, this.center, this.aimYaw);
      showBossWarning(`${this.bossKit.name} · ${m.name}`, m.dodge, m.wind + 0.3);
    } else if (m.kind === 'spin') this.center.copy(p);
    else if (m.kind === 'heavy') { const d = Math.min(dist, m.range * 0.8); this.center.copy(player.pos).sub(p).setY(0).normalize().multiplyScalar(d).add(p); }
    else this.center.copy(player.pos);
    this.center.y = 0;
    if (m.kind !== 'boss' && TELEGRAPHED.has(m.kind)) this.tele = showTele(this.center, m.radius, m.kind === 'nova' ? 0xb070ff : 0xff3020);
  }
  clearTele() {
    if (!this.tele) return;
    if (this.tele.userData?.bossTele) { scene.remove(this.tele); this.tele.traverse(o => { o.geometry?.dispose(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material?.dispose(); }); }
    else hideTele(this.tele);
    this.tele = null;
  }
  meleeHit(m, dist, to) {
    if (player.hp <= 0) return;
    const f = new THREE.Vector3(Math.sin(this.root.rotation.y), 0, Math.cos(this.root.rotation.y));
    if (dist < m.range + 0.7 && f.dot(to) > 0.35) { hitPlayer(Math.round(this.dmg * m.dmgK), this); if (m.kind === 'kick') player.knock.addScaledVector(to, 6); }
  }
  strike(m, dist, to) {
    this.clearTele(); this.mcd[this.mv] = m.cd || 0;
    if (m.kind === 'boss') {
      spark(this.center.clone().setY(0.4), m.color, m.shape === 'line' ? 1.8 : 2.2); juice.addTrauma(0.13); sfx.enemyDie?.();
      if (m.shape === 'projectile') shootFire(this, 1, m.dmgK);
      else if (player.hp > 0 && bossAttackHits(m, { origin: this.from, target: this.center, aim: this.aimYaw, player: player.pos })) hitPlayer(Math.round(this.dmg * m.dmgK), this, m.shape === 'circle' ? this.center.clone() : null);
      return;
    }
    if (m.kind === 'bolt') { shootFire(this, m.big ? 1.5 : 1, m.dmgK); return; }
    if (TELEGRAPHED.has(m.kind)) {
      const c = this.center; spark(c.clone().setY(0.4), m.kind === 'nova' ? 0xc080ff : 0xff7040, m.kind === 'heavy' ? 2.2 : 2.8);
      juice.addTrauma(m.kind === 'leap' || m.kind === 'heavy' ? 0.22 : 0.15); sfx.enemyDie?.();
      if (player.hp > 0 && Math.hypot(player.pos.x - c.x, player.pos.z - c.z) < m.radius + 0.35) hitPlayer(Math.round(this.dmg * m.dmgK), this, m.kind === 'nova' || m.kind === 'spin' ? c.clone() : null);
      if (this.T.bomb) { this.hp = 0; this.die(); }
      return;
    }
    this.meleeHit(m, dist, to);
    if (m.kind === 'combo' && m.at2) this.hit2 = (m.at2 - m.at) * (m.wind / m.at);
  }
  update(dt) {
    if (dt <= 0) return true;   // 일시정지 중에는 아무것도 하지 않는다
    const T = this.T, p = this.pos; this.t += dt;
    if (this.state === 'dead') {
      if (this.rigged) { this.mixer.update(dt); if (this.t > 2.7) this.body.position.y = -(this.t - 2.7) * 0.8; }
      else {
        const k = Math.min(1, this.t / 0.45);
        this.body.rotation.x = -k * Math.PI / 2 * 0.95; this.body.position.y = k * 0.2;
        if (this.t > 1.2) this.body.position.y = -(this.t - 1.2) * 1.2;
      }
      if (this.t > (this.rigged ? 3.9 : 2.4)) { scene.remove(this.root); return false; }
      this.setFlash(0, 0, 0); return true;
    }
    // 밀려남
    if (this.vel.lengthSq() > 0.01) { moveCircle(grid, p, this.vel.x * dt, this.vel.z * dt, T.r); this.vel.multiplyScalar(Math.pow(0.002, dt)); }
    const to = player.pos.clone().sub(p).setY(0); const dist = to.length(); to.normalize();
    const far = dist > 30;                  // 멀리 있는 몹은 그리지도, 움직이지도 않는다
    this.root.visible = !far;
    // 인식: 0.15초마다 시야 확인(5~10Hz), 반응 지연과 포기 여유는 perc가 관리
    this.senseT -= dt;
    if (this.senseT <= 0) { this.senseT = 0.15; this.seen = player.hp > 0 && dist < 16 && losClear(grid, p.x, p.z, player.pos.x, player.pos.z); }
    this.perc.step(dt, this.seen, dist, player.pos);
    const chasing = this.perc.state === 'chase' && player.hp > 0;
    if (this.bossKit && this.seen && !this.bossAnnounced) {
      this.bossAnnounced = true; this.bar.classList.remove('hidden');
      showBossWarning(`${this.bossKit.name} · 1페이즈`, this.bossKit.phases[0].announce, 3.2);
    }
    if (this.state !== 'windup' && this.state !== 'strike') Tokens.give(this.id);
    this.cd -= dt; for (const k in this.mcd) this.mcd[k] -= dt;
    if (this.tele && this.state !== 'windup') this.clearTele();
    // 시야 밖이면 마지막으로 본 자리로 길을 찾아 간다
    let steer = to, pathing = false;
    if (chasing && !this.seen && this.perc.last) {
      this.pathT -= dt;
      if (!this.path || this.pathT <= 0) { this.path = findPath(grid, p.x, p.z, this.perc.last.x, this.perc.last.z, T.r) || []; this.pathT = 0.6; }
      while (this.path.length && Math.hypot(this.path[0].x - p.x, this.path[0].z - p.z) < 0.6) this.path.shift();
      if (this.path.length) { steer = new THREE.Vector3(this.path[0].x - p.x, 0, this.path[0].z - p.z).normalize(); pathing = true; }
    } else this.path = null;
    let moving = false; const face = pathing ? Math.atan2(steer.x, steer.z) : Math.atan2(to.x, to.z);
    const turn = (rate) => { let d = face - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * Math.min(1, rate * dt); };
    let lean = 0, lunge = 0, glow = 0;
    const wasState = this.state;
    if (this.state === 'stagger') { lean = -0.3 * (1 - this.t / 0.4); if (this.t > 0.4) this.state = 'idle'; }
    else if (this.state === 'stun') { lean = -0.25; this.root.rotation.z = Math.sin(this.t * 14) * 0.08; if (this.t > 1.3) { this.state = 'idle'; this.root.rotation.z = 0; } }
    else if (this.state === 'windup') {
      const m = this.moveData || MOVES[this.mv], k = Math.min(1, this.t / m.wind);
      if (m.kind !== 'leap' && m.kind !== 'boss') turn(m.kind === 'bolt' ? 8 : m.kind === 'spin' || m.kind === 'nova' ? 0 : 3);
      lean = -0.35 * k; glow = 0.5 + 0.5 * Math.sin(this.t * 30);
      if (m.kind === 'leap') {     // 웅크렸다가 경고 원 쪽으로 뛰어든다(동작 뒤쪽 55%에서 이동)
        const q = Math.max(0, (k - 0.45) / 0.55), e = q * q * (3 - 2 * q);
        const tx = this.center.x - this.from.x, tz = this.center.z - this.from.z, L = Math.hypot(tx, tz) || 1, stop = Math.max(0, L - 0.9) / L;
        const nx = this.from.x + tx * stop * e, nz = this.from.z + tz * stop * e;
        if (canStand(grid, nx, nz, T.r * 0.8)) { p.x = nx; p.z = nz; }
        this.root.rotation.y = Math.atan2(tx, tz); this.hop = Math.sin(q * Math.PI) * 1.1;
      }
      if (this.tele) { this.tele.fill.scale.setScalar(Math.max(0.05, k)); if (m.kind === 'spin') this.tele.position.set(p.x, 0.06, p.z); }
      if (this.t >= m.wind) { this.state = 'strike'; this.t = 0; this.hop = 0; this.strike(m, dist, to); }
    } else if (this.state === 'strike') {
      const m = this.moveData || MOVES[this.mv], k = this.t / m.recover; lean = 0.45 * Math.max(0, 1 - k * 2); lunge = Math.sin(Math.min(1, k * 2) * Math.PI) * 0.4;
      if (this.hit2 >= 0 && this.t >= this.hit2) { this.hit2 = -1; this.meleeHit(m, player.pos.clone().sub(p).setY(0).length(), player.pos.clone().sub(p).setY(0).normalize()); }
      if (this.t > m.recover && this.hit2 < 0) { this.state = 'idle'; this.moveData = null; const speed = this.bossKit ? this.bossKit.phases[this.bossPhase - 1].cooldownMultiplier : 1; this.cd = T.cd * (0.8 + Math.random() * 0.4) * speed; }
    } else if (chasing) {
      turn(6);
      let want = 0;
      let side = 0;
      if (pathing) want = 1;
      else if (T.ranged) { if (dist > 7.5) want = 1; else if (dist < 4.5) want = -0.8; }
      else if (dist > this.reach * 0.85) {
        // 자리표가 없으면 너무 가까이 안 붙고 주위를 돈다
        if (dist < this.reach * 2 && Tokens.size >= Tokens.max && !Tokens.has(this.id)) { side = this.strafe; } else want = 1;
      }
      if (want || side) {
        moving = true;
        const sx = side ? -to.z * side : steer.x * want, sz = side ? to.x * side : steer.z * want, k = side ? 0.6 : 1;
        moveCircle(grid, p, sx * T.speed * this.phaseSpeed * k * dt, sz * T.speed * this.phaseSpeed * k * dt, T.r);
      }
      if (this.stuck.step(dt, p.x, p.z, moving)) { this.path = null; this.pathT = 0; this.strafe *= -1; this.vel.x += -to.z * this.strafe * 2.5; this.vel.z += to.x * this.strafe * 2.5; }
      if (this.cd <= 0 && this.seen) {
        if (this.bossKit) {
          const move = pickBossMove(this.key, this.bossPhase, dist, this.mcd);
          if (move && (move.shape === 'projectile' || Tokens.take(this.id))) this.startMove(move, dist);
        } else {
          const key = pickMove(T.moves, dist, this.mcd);
          if (key && (isRanged(MOVES[key]) || Tokens.take(this.id))) this.startMove(key, dist);
        }
      }
    }
    // 서로 밀어내기
    for (const o of enemies) {
      if (o === this || o.state === 'dead') continue;
      const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = Math.hypot(dx, dz), min = T.r + o.T.r;
      if (d < min && d > 0.001) moveCircle(grid, p, dx / d * (min - d) * 0.5, dz / d * (min - d) * 0.5, T.r);
    }
    if (this.rigged) {
      if (this.state === 'idle') this.play(moving ? (T.speed > 3 ? 'run' : 'walk') : 'idle', { ts: moving ? Math.max(0.7, T.speed / 2.2) : 1 });
      else if (this.state === 'stun') this.play('idle', { ts: 0.4 });
      else if (this.state === 'strike' && !T.ranged) { /* 베기 동작을 끝까지 */ }
      if (!far) this.mixer.update(dt);
      this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0);
    } else {
      // 걷는 흔들림
      if (moving) this.phase += dt * T.speed * 3.2;
      const bob = moving ? Math.abs(Math.sin(this.phase)) * 0.07 : 0;
      const fly = T.fly ? T.fly + Math.sin(this.t * 2.2 + this.phase) * 0.15 : 0;   // 날아다니는 몹은 떠 있다
      this.body.position.set(0, bob + fly + (this.hop || 0), lunge);
      this.body.rotation.set(lean, 0, moving ? Math.sin(this.phase) * 0.07 : 0);
    }
    // 번쩍임
    if (this.flashT > 0) { this.flashT -= dt; this.setFlash(0.55 * flashK() * this.flashT / 0.15, 0.06 * flashK() * this.flashT / 0.15, 0.01); }
    else if (glow) this.setFlash(0.6 * flashK() * glow, 0.05 * flashK() * glow, 0); else this.setFlash(0, 0, 0);
    // 체력바
    if (!this.bar.classList.contains('hidden')) {
      const s = worldToScreen(p.clone().setY(T.h + 0.35));
      this.bar.style.left = s.x + 'px'; this.bar.style.top = s.y + 'px';
      const fill = this.isBoss ? this.bar.querySelector('.bossFill') : this.bar.firstChild;
      if (fill) fill.style.width = Math.max(0, this.hp / this.maxHp * 100) + '%';
    }
    return true;
  }
}

function shootFire(e, size = 1, dmgK = 1) {
  const s = glowSprite(fireTex, 0.9 * size, e.T.bolt || 0xffffff); const start = e.pos.clone().setY(1.0 + (e.T.fly || 0));
  s.position.copy(start); scene.add(s);
  const dir = player.pos.clone().setY(1.0).sub(start).normalize();
  projectiles.push({ s, dir, t: 0, dmg: Math.round(e.dmg * dmgK), from: e });
}
function updateProjectiles(dt) {
  projectiles = projectiles.filter(pr => {
    pr.t += dt; pr.s.position.addScaledVector(pr.dir, 9 * dt); pr.s.material.rotation += dt * 6;
    const hitWall = !canStand(grid, pr.s.position.x, pr.s.position.z, 0.05);
    const d = pr.s.position.clone().setY(0).distanceTo(player.pos.clone().setY(0));
    if (d < 0.65 && player.hp > 0) hitPlayer(pr.dmg, pr.from, pr.s.position);
    if (d < 0.65 || hitWall || pr.t > 2.5) { spark(pr.s.position, 0xff8040, 1.4); scene.remove(pr.s); pr.s.material.dispose(); return false; }
    return true;
  });
}

function spawnPickup(pos) {
  const s = glowSprite(redTex, 0.7); s.position.copy(pos).setY(0.6); scene.add(s);
  pickups.push({ s, t: 0 });
}
function updatePickups(dt) {
  pickups = pickups.filter(pk => {
    pk.t += dt; pk.s.position.y = 0.6 + Math.sin(pk.t * 3) * 0.12;
    if (pk.s.position.clone().setY(0).distanceTo(player.pos) < 1.0 && player.hp < player.maxHp) {
      const heal = Math.min(25, player.maxHp - player.hp); player.hp += heal; updateHud();
      floatText(player.pos, '+' + heal, 'info'); scene.remove(pk.s); pk.s.material.dispose(); return false;
    }
    return true;
  });
}

// ---------- 전투 ----------
function hitPlayer(dmg, src, at) {
  if (player.state === 'roll' || player.hp <= 0) return;
  const from = (at || src.pos).clone().setY(0);
  const toSrc = from.sub(player.pos).setY(0).normalize();
  const f = new THREE.Vector3(Math.sin(player.face), 0, Math.cos(player.face));
  if (player.state === 'skill-guard') {
    const guard = SKILLS.find(s => s.id === 'guard-stance');
    dmg = Math.ceil(dmg * (1 - guard.damageReductionFraction));
    sfx.block(); spark(player.pos.clone().setY(1.1).addScaledVector(toSrc, 0.6), 0xd0e0ff, 1.4);
  } else if (player.state === 'block' && f.dot(toSrc) > 0.2) {
    if (Inv.equip.shield && player.blockT < 0.22 && !at) {   // 투사체·범위 폭발은 패링 불가
      floatText(player.pos, '패링!', 'crit'); spark(player.pos.clone().setY(1.2).addScaledVector(toSrc, 0.7), 0xfff0b0, 2.2);
      if (src.state !== 'dead') { src.state = 'stun'; src.t = 0; src.vel.addScaledVector(toSrc, 6); }
      juice.feedback('medium'); sfx.parry(); return;
    }
    sfx.block(); dmg = Math.ceil(dmg * (Inv.equip.shield ? 0.2 : 0.5));
    spark(player.pos.clone().setY(1.1).addScaledVector(toSrc, 0.6), 0xd0e0ff, 1.4);
    player.knock.addScaledVector(toSrc, -3);
  } else {
    player.hurtT = 0.2; player.knock.addScaledVector(toSrc, -5); juice.addTrauma(0.35); sfx.hurt();
    if (player.state === 'move') { player.state = 'hurt'; player.t = 0; knight.play('impact_2', { fade: 0.06, ts: 1.7, once: true }); }
  }
  dmg = damageTaken(dmg, stats.def);
  if (src?.exitGuard) dmg = capBossHitDamage(dmg, player.maxHp);
  player.hp = Math.max(0, player.hp - dmg);
  floatText(player.pos, '-' + dmg, 'hurt'); updateHud();
  if (player.hp <= 0) playerDie();
}

function playerAttackHit(atk) {
  const f = new THREE.Vector3(Math.sin(player.face), 0, Math.cos(player.face));
  let any = false, anyCrit = false;
  for (const e of enemies) {
    if (e.state === 'dead' || player.hitSet.has(e)) continue;
    const to = e.pos.clone().sub(player.pos).setY(0); const d = to.length();
    if (d > atk.reach + e.T.r) continue;
    if (d > 0.6 && f.dot(to.normalize()) < atk.cos) continue;
    player.hitSet.add(e); any = true;
    const { dmg, crit } = hitDamage(atk.dmg, stats); if (crit) anyCrit = true;
    if (stats.leech) { player.hp = Math.min(player.maxHp, player.hp + dmg * stats.leech / 100); updateHud(); }
    e.hurt(dmg, player.pos, atk.heavy);
    floatText(e.pos.clone().setY(e.T.h - 1.6), String(dmg), crit ? 'crit' : '');
    spark(e.pos.clone().setY(e.T.h * 0.6), 0xc83010, 1.0); blood(e.pos.clone().setY(e.T.h * 0.6));
  }
  if (any) { juice.feedback(atk.heavy ? 'large' : anyCrit ? 'medium' : 'small'); sfx.hit(atk.heavy || anyCrit); }
}

function shieldBash() {
  const f = new THREE.Vector3(Math.sin(player.face), 0, Math.cos(player.face));
  let any = false;
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const to = e.pos.clone().sub(player.pos).setY(0); const d = to.length();
    if (d > 2.8 + e.T.r || (d > 0.6 && f.dot(to.normalize()) < 0.3)) continue;
    any = true; e.hurt(12, player.pos, true); if (e.state !== 'dead') { e.state = 'stun'; e.t = 0; e.vel.addScaledVector(f, 9); }
    floatText(e.pos.clone().setY(e.T.h - 1.6), '기절', 'info'); spark(e.pos.clone().setY(e.T.h * 0.55), 0xffe0a0, 1.8);
  }
  if (any) { juice.feedback('medium'); sfx.hit(true); }
}
function faceToward(dirX, dirZ) { player.face = Math.atan2(dirX, dirZ); }
const _ray = new THREE.Raycaster(), _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const camForward = () => new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
const camRight = () => new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
// 화면 앞(W) = 카메라가 보는 방향, 오른쪽(D) = 화면 오른쪽
function camDir(m) { return camForward().multiplyScalar(-m.y).addScaledVector(camRight(), m.x).normalize(); }
// 공격 방향: 카메라 정면. 정면 가까이(±35도)에 몹이 있으면 그쪽으로 살짝 보정한다
function aimDirection() {
  const f = camForward(); let best = null, bs = 0.82;
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const to = e.pos.clone().sub(player.pos).setY(0); const d = to.length(); if (d > 5.5 || d < 0.01) continue;
    const c = f.dot(to.normalize()); if (c > bs) { bs = c; best = to; }
  }
  if (best) return best;
  // 시야 앞쪽에 몹이 없으면 가장 가까운 몹 쪽으로(뒤에서 맞고 있어도 돌아서 벤다). 터치는 조금 더 멀리까지.
  let nd = isTouch ? 4.5 : 3.2, near = null;
  for (const e of enemies) {
    if (e.state === 'dead') continue;
    const to = e.pos.clone().sub(player.pos).setY(0), d = to.length();
    if (d < nd && d > 0.01) { nd = d; near = to; }
  }
  return near || f;
}
function startAttack(idx) {
  const a = ATTACKS[idx]; sfx.swing(a.heavy);
  player.state = 'attack'; player.t = 0; player.combo = idx; player.queued = false; player.didHit = false; player.hitSet.clear();
  const d = aimDirection(); if (d) faceToward(d.x, d.z);
  player.atkTs = a.ts * stats.spd * (1 + stats.atkspd / 100);
  knight.play(a.clip, { fade: idx ? 0.1 : 0.12, ts: player.atkTs, once: true });
}

function startSkill(skillId) {
  const p = player, skill = SKILLS.find(s => s.id === skillId);
  if (!skill || (p.state !== 'move' && p.state !== 'block')) return false;
  if (heroLevel < skill.unlockLevel) {
    floatText(p.pos, `레벨 ${skill.unlockLevel}에 해금`, 'info');
    return false;
  }
  const cooldownRemaining = p.skillCooldowns[skillId] || 0;
  if (!canUseSkill(skillId, { mana: p.mp, cooldownRemaining, level: heroLevel })) {
    floatText(p.pos, cooldownRemaining > 0 ? `${Math.ceil(cooldownRemaining)}초 대기` : '마나 부족', 'info');
    return false;
  }
  p.mp -= skill.manaCost; p.skillCooldowns[skillId] = skill.cooldownSeconds;
  p.skillId = skillId; p.t = 0; p.didHit = false; p.hitSet.clear();
  const d = aimDirection(); if (d) faceToward(d.x, d.z);
  if (skillId === 'spin-slash') {
    p.state = 'skill-spin'; sfx.swing(true);
    if (handsMode === 'one') knight.play('slash_3', { fade: 0.06, ts: 1.9, once: true });   // 칼·방패: 검 베기에 몸 한 바퀴를 더한다
    else knight.play('skill-spin', { fade: 0.08, ts: 1.35, once: true });
  } else if (skillId === 'dash') {
    p.state = 'skill-dash'; p.skillDashDir.set(Math.sin(p.face), Math.cos(p.face));
    sfx.roll(); knight.play(handsMode === 'one' ? 'run' : 'skill-dash', { fade: 0.06, ts: handsMode === 'one' ? 1.9 : 1.5 });
  } else {
    p.state = 'skill-guard'; knight.play(handsMode === 'one' ? 'block_idle' : 'skill-guard', { fade: 0.08 });
  }
  updateMp(); updateSkillHud();
  return true;
}

function distanceToSegment(a, b, point) {
  const dx = b.x - a.x, dz = b.z - a.z, lengthSq = dx * dx + dz * dz;
  const t = lengthSq > 0 ? THREE.MathUtils.clamp(((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSq, 0, 1) : 0;
  return Math.hypot(point.x - a.x - t * dx, point.z - a.z - t * dz);
}

function hitDashTargets(from, to) {
  for (const e of enemies) {
    if (e.state === 'dead' || player.hitSet.has(e) || distanceToSegment(from, to, e.pos) > e.T.r + 0.72) continue;
    if (!losClear(grid, from.x, from.z, e.pos.x, e.pos.z)) continue;
    player.hitSet.add(e);
    const { dmg, crit } = hitDamage(calculateSkillDamage('dash', 18), stats);
    e.hurt(dmg, player.pos, true);
    floatText(e.pos.clone().setY(e.T.h - 1.6), String(dmg), crit ? 'crit' : '');
    spark(e.pos.clone().setY(e.T.h * 0.6), 0xffb34a, 1.3); blood(e.pos.clone().setY(e.T.h * 0.6));
    juice.feedback('medium'); sfx.hit(true);
  }
}

function movePlayer(dx, dz) {
  const p = player;
  if (sceneMode === 'town' && townWorld) {
    if (!townWorld.blocked(p.pos.x + dx, p.pos.z)) p.pos.x += dx;
    if (!townWorld.blocked(p.pos.x, p.pos.z + dz)) p.pos.z += dz;
  } else moveCircle(grid, p.pos, dx, dz, p.r);
}
function nearGate() { return sceneMode === 'town' && townWorld && Math.hypot(player.pos.x - townWorld.gate.x, player.pos.z - townWorld.gate.z) < 4.6; }
function nearTownReturn() { return sceneMode === 'dungeon' && townReturnPos && Math.hypot(player.pos.x - townReturnPos.x, player.pos.z - townReturnPos.z) < 2.8; }
function updatePlayer(dt) {
  const p = player; readInput();
  if (sceneMode === 'town') { input.skillRequest = null; input.skill = false; input.roll = false; input.attackPressed = false; }
  if (Screens.paused) { input.skillRequest = null; input.skill = false; input.roll = false; input.attackPressed = false; return; }
  if (p.hp <= 0) return;
  p.t += dt; p.hurtT -= dt;
  let cooldownChanged = false;
  for (const skill of SKILLS) {
    const previous = p.skillCooldowns[skill.id] || 0, next = Math.max(0, previous - dt);
    if (Math.ceil(previous) !== Math.ceil(next)) cooldownChanged = true;
    p.skillCooldowns[skill.id] = next;
  }
  if (cooldownChanged) updateSkillHud();
  if (p.knock.lengthSq() > 0.01) { movePlayer(p.knock.x * dt, p.knock.z * dt); p.knock.multiplyScalar(Math.pow(0.001, dt)); }
  let roll = 0, speed = 0;
  const wantMove = input.move.lengthSq() > 0.02;

  if (input.skillRequest) {
    if (p.state === 'move' || p.state === 'block') {
      startSkill(input.skillRequest); input.skillRequest = null;
    } else if (performance.now() - input.skillRequestAt > 2500) {
      input.skillRequest = null; floatText(p.pos, '동작 후 다시 스킬을 눌러 주세요', 'info');
    }
  }

  // 방패 치기(마나 25): 앞의 몹을 밀치고 1.3초 기절
  if (input.skill && (p.state === 'move' || p.state === 'block')) {
    if (p.mp >= 25) {
      p.mp -= 25; updateMp(); p.state = 'skill'; p.t = 0; p.didHit = false;
      const d = aimDirection(); if (d) faceToward(d.x, d.z);
      knight.play('kick', { fade: 0.1, ts: 1.5, once: true });
    } else floatText(p.pos, '마나 부족', 'info');
  }
  input.skill = false;
  p.mp = Math.min(p.maxMp, p.mp + 6 * dt); if (Math.floor(p.mp) !== p.mpShown) { p.mpShown = Math.floor(p.mp); updateMp(); }

  // 구르기
  if (input.roll && ['move', 'block', 'attack', 'hurt'].includes(p.state) && p.state !== 'roll' && (p.state !== 'attack' || knight.clipTime > ATTACKS[p.combo].hit) && (p.state !== 'hurt' || p.t > 0.15)) {
    input.roll = false; p.state = 'roll'; p.t = 0; sfx.roll();
    const d = wantMove ? camDir(input.move) : new THREE.Vector3(Math.sin(p.face), 0, Math.cos(p.face));
    p.rollDir.set(d.x, d.z); faceToward(d.x, d.z);
    knight.play('roll', { fade: 0.08, ts: 3.3, from: 0.1, once: true }); // 동작 0.1~1.7초 구간(구르는 부분)만 0.5초에 재생
  }
  input.roll = false;

  if (p.state === 'roll') {
    const k = p.t / 0.5;
    const sp = 11 * (1 - k * 0.6);
    movePlayer(p.rollDir.x * sp * dt, p.rollDir.y * sp * dt);
    if (p.t >= 0.5) p.state = 'move';
  } else if (p.state === 'skill') {
    const ct = knight.clipTime;
    if (ct >= 0.6 && !p.didHit) { p.didHit = true; shieldBash(); }
    if (ct >= 1.0 || knight.clipEnded) { p.state = 'move'; p.skillId = null; }
  } else if (p.state === 'skill-spin') {
    const one = handsMode === 'one', ct = knight.clipTime;
    if ((one ? p.t >= 0.26 : ct >= 0.9) && !p.didHit) { p.didHit = true; playerAttackHit({ dmg: calculateSkillDamage('spin-slash', 15), reach: 3.8, cos: -1, heavy: true }); }
    if (one ? p.t >= 0.62 : (ct >= 1.9 || knight.clipEnded)) { p.state = 'move'; p.skillId = null; }
  } else if (p.state === 'skill-dash') {
    const from = p.pos.clone();
    movePlayer(p.skillDashDir.x * 12 * dt, p.skillDashDir.y * 12 * dt);
    hitDashTargets(from, p.pos);
    if (p.t >= 0.52) { p.state = 'move'; p.skillId = null; }
  } else if (p.state === 'skill-guard') {
      knight.base(handsMode === 'one' ? 'block_idle' : 'skill-guard');
    const guard = SKILLS.find(s => s.id === 'guard-stance');
    if (p.t >= guard.durationSeconds) { p.state = 'move'; p.skillId = null; }
  } else if (p.state === 'attack') {
    const atk = ATTACKS[p.combo], ct = knight.clipTime;
    if (input.attackPressed && ct > atk.hit - 0.25) p.queued = true;
    if (input.attack && ct > atk.hit - 0.1) p.queued = true;
    // 칼을 휘두르는 동안 앞으로 내딛기
    if (ct > atk.swing[0] && ct < atk.swing[1]) {
      const v = atk.lunge * p.atkTs / (atk.swing[1] - atk.swing[0]);
      movePlayer(Math.sin(p.face) * v * dt, Math.cos(p.face) * v * dt);
      trailPts.push({ a: knight.swordBase.getWorldPosition(new THREE.Vector3()), b: knight.swordTip.getWorldPosition(new THREE.Vector3()), age: 0 });
    }
    if (ct >= atk.hit && !p.didHit) { p.didHit = true; playerAttackHit(atk); }
    if (p.queued && ct >= atk.chain && p.combo < 2) startAttack(p.combo + 1);
    else if (ct >= atk.end || knight.clipEnded) { p.state = 'move'; p.combo = 0; }
  } else {
    if (p.state === 'hurt' && p.t > 0.4) p.state = 'move';
    if (p.state === 'hurt') { /* 맞는 동안은 움직일 수 없다 */ }
    else {
      const blocking = input.block;
      if (blocking && p.state !== 'block') { p.state = 'block'; p.blockT = 0; }
      if (!blocking && p.state === 'block') p.state = 'move';
      if (p.state === 'block') p.blockT += dt;
      if (input.attackPressed || (input.attack && p.state !== 'block')) startAttack(0);
      else if (wantMove) {
        const moveDir = camDir(input.move);
        speed = (p.state === 'block' ? 2.2 : 5.2) * (1 + stats.move / 100) * Math.min(1, input.move.length() * 1.3);
        movePlayer(moveDir.x * speed * dt, moveDir.z * speed * dt);
        if (p.state !== 'block') {
          let d = Math.atan2(moveDir.x, moveDir.z) - p.face; d = Math.atan2(Math.sin(d), Math.cos(d));
          p.face += d * Math.min(1, 14 * dt);
        }
      }
      if (p.state === 'block') {
        const to = aimDirection(); let d = Math.atan2(to.x, to.z) - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += d * Math.min(1, 12 * dt);
      }
      // 동작 고르기
      if (p.state === 'block') knight.base('block_idle');
      else if (state_is_move(p)) knight.base(speed < 0.3 ? 'idle' : speed < 3.2 ? 'walk' : 'run', speed < 0.3 ? 1 : speed < 3.2 ? 1.5 : 1.15);
    }
  }
  input.attackPressed = false;

  const spinning = p.state === 'skill-spin' && handsMode === 'one';
  const spinK = spinning ? Math.min(1, p.t / 0.5) : 0;
  knight.root.rotation.y = p.face + (spinning ? Math.PI * 2 * (1 - Math.pow(1 - spinK, 2)) : 0);   // 몸 한 바퀴(처음엔 빠르게, 끝은 부드럽게)
  knight.body.rotation.set(roll + (p.state === 'skill-dash' && handsMode === 'one' ? 0.42 : 0), 0, 0);   // 돌진은 앞으로 숙인다
  knight.body.position.y = KNIGHT_HEIGHT / 2;
  knight.flash(new THREE.Color(1, 0.1, 0.05), p.hurtT > 0 ? p.hurtT * 3 : 0);
}
const state_is_move = p => p.state === 'move';

function playerDie() {
  input.skillRequest = null;
  { const lost = Math.floor(Inv.gold * 0.1); if (lost > 0) { Inv.gold -= lost; Inv.save(); Inv.renderGold(); message(`금화 ${lost}을 잃었다`, 2.5); } }
  player.state = 'dead'; knight.body.rotation.set(0, 0, 0); knight.body.position.y = KNIGHT_HEIGHT / 2; knight.play('death', { fade: 0.1, ts: 1, once: true });
  setTimeout(() => {
    $('deadText').textContent = `${floor}층 · 처치 ${kills}`; $('dead').classList.remove('hidden');
    
  }, 1800);
}
$('retry').addEventListener('click', () => {
  $('dead').classList.add('hidden'); kills = 0; player.hp = player.maxHp; player.mp = player.maxMp; updateMp(); player.state = 'move'; knight.play('idle');
  Inv.lastRoom = null; Inv.save(); goFloor(Inv.checkpoint?.floor || 1);
});

// ---------- 막(5층 묶음)별 몹 모델 불러오기 ----------
// 처음엔 1막 몹만 받고, 새 막에 들어갈 때 그 막 몹을 받는다(다음 막은 미리 뒤에서 받아 둔다).
const loadAct = n => Promise.all(actFiles(n).map(getModel));
const actReady = n => actFiles(n).every(f => M[f]);
let floorBusy = false;
function goFloor(n, after) {
  if (floorBusy) return; floorBusy = true;
  const done = () => { floorBusy = false; buildFloor(n); after?.(); if ((n - 1) % 5 >= 3) loadAct(n + 2).catch(() => {}); };
  if (actReady(n)) { done(); return; }
  $('loading').classList.remove('hidden'); $('loadText').textContent = `${actOf(n).name} 불러오는 중…`;
  loadAct(n).then(() => { $('loading').classList.add('hidden'); done(); }, err => { floorBusy = false; $('loading').classList.add('hidden'); if (sceneMode === 'dungeon' && !level?.parent && townWorld) enterTown(); message('몹 모델을 불러오지 못했어요. 현재 층에서 다시 시도해 주세요.', 4); console.error(err); });
}
// ---------- 층 만들기 ----------
function clearFloor() {
  if (level) { scene.remove(level); }
  for (const e of enemies) { scene.remove(e.root); e.bar.remove(); e.clearTele(); }
  for (const pr of projectiles) { scene.remove(pr.s); pr.s.material?.dispose(); }
  for (const pk of pickups) { scene.remove(pk.s); pk.s.material?.dispose(); }
  enemies = []; projectiles = []; pickups = []; braziers = []; nearB = []; colliders.length = 0; Loot.clear();
}
function placeProp(file, pos, rot, target, scale = 1, fixed = false) {
  const m = M[file].clone(); m.position.copy(pos); m.rotation.y = rot;
  const b = new THREE.Box3().setFromObject(m); const s = b.getSize(new THREE.Vector3());
  const k = fixed ? scale : Math.min(1, 2.4 / Math.max(s.x, s.y, s.z)) * scale; m.scale.multiplyScalar(k);
  target.add(m); m.userData.size = s.multiplyScalar(k); return m;
}
// 방 안 소품: [파일, 크기 배율(고정), 충돌 여부, 놓는 곳(wall/inside)]
const DECOR = [
  ['env_wine_barrel_01.glb', 1.0, true, 'wall', 3], ['env_wooden_crate_01.glb', 1.3, true, 'wall', 2], ['env_wooden_crate_02.glb', 1.2, true, 'wall', 2],
  ['env_wooden_bucket_01.glb', 1.1, false, 'wall', 1], ['env_rock_moss_set_01.glb', 0.4, false, 'wall', 2], ['env_tree_stump_01.glb', 1.0, false, 'wall', 1],
  ['env_dead_tree_trunk.glb', 0.9, false, 'wall', 1], ['env_sarcophagus.glb', 1.0, true, 'inside', 1], ['env_stone-column.glb', 0.62, true, 'inside', 2],
];
const DECOR_W = DECOR.flatMap(d => Array(d[4]).fill(d));
function buildFloor(n) {
  clearFloor(); floor = n; Inv.noteFloor(n); floorKills = 0; portalOpen = false;
  const savedRoom = Inv.lastRoom?.floor === n ? Inv.lastRoom : null;
  const savedFloorStart = Inv.checkpoint?.floor === n && (!savedRoom || Inv.checkpoint.seed === savedRoom.seed) ? Inv.checkpoint : null;
  roomCheckpointSeed = savedRoom?.seed ?? savedFloorStart?.seed ?? ((Date.now() ^ (n * 7919)) >>> 0);
  const d = generate(roomCheckpointSeed); grid = d.grid; const r = d.rand; explored = new Uint8Array(N * N);
  const built = buildMeshes(d, M); level = built.group; scene.add(level);
  for (const tp of built.torches) { const f = glowSprite(fireTex, 1.1); f.position.copy(tp); level.add(f); braziers.push({ pos: f.position, s: f, ph: r() * 10 }); }
  const rooms = d.rooms; currentRooms = rooms; beats = makeBeats(rooms.length, n, r);
  roomCheckpointIndex = savedRoom && savedRoom.seed === roomCheckpointSeed && savedRoom.roomIndex < rooms.length ? savedRoom.roomIndex : 0;
  const last = rooms[rooms.length - 1], ep = toWorld(last.cx, last.cy), exitClearRadius = 3.3;
  const doorwayCenters = findDoorwayCells(grid, rooms).map(({ i, j }) => toWorld(i, j));
  const nearDoorway = pos => doorwayCenters.some(p => Math.hypot(p.x - pos.x, p.z - pos.z) < 1.9);
  const startRoom = rooms[roomCheckpointIndex], start = toWorld(startRoom.cx, startRoom.cy); player.pos.set(start.x, 0, start.z); player.face = Math.PI;
   if (townReturnPortal) { level.remove(townReturnPortal); townReturnPortal = null; }
   townReturnPos = new THREE.Vector3(start.x + Math.min(3.2, Math.max(1.5, startRoom.w * CELL * 0.22)), 0, start.z);
   townReturnPortal = new THREE.Group(); townReturnPortal.position.copy(townReturnPos); townReturnPortal.position.y = 0.08;
   const returnRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.12, 10, 40), new THREE.MeshStandardMaterial({color:0x5ca6bd, emissive:0x1c718e, emissiveIntensity:1.8, metalness:.65, roughness:.3})); returnRing.rotation.x = -Math.PI / 2; townReturnPortal.add(returnRing);
   const returnCore = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshBasicMaterial({color:0x173e52, transparent:true, opacity:.72, side:THREE.DoubleSide})); returnCore.rotation.x = -Math.PI / 2; returnCore.position.y = .015; townReturnPortal.add(returnCore);
   const returnLight = new THREE.PointLight(0x45bde0, 8, 7); returnLight.position.y = 1.2; townReturnPortal.add(returnLight); level.add(townReturnPortal);
  Inv.checkpoint = savedFloorStart || { floor: n, seed: roomCheckpointSeed, roomIndex: 0 };
  Inv.lastRoom = { floor: n, seed: roomCheckpointSeed, roomIndex: roomCheckpointIndex }; Inv.save();
  // 소품과 화로
  const placed = [];
  const onFloor = (pos, rad = 0.6) => canStand(grid, pos.x, pos.z, rad);   // 깎인 모서리·기둥 덩어리 위에는 놓지 않는다
  rooms.forEach((rm, ri) => {
    const areaK = Math.max(1, rm.w * rm.h / 40);                           // 넓은 구역은 소품도 많이
    const nProps = Math.round((1 + Math.floor(r() * 2)) * areaK);
    for (let k = 0; k < nProps; k++) {
      const i = rm.x + 1 + Math.floor(r() * (rm.w - 2)), j = r() < 0.5 ? rm.y : rm.y + rm.h - 1;
      const [file, sc] = PROPS[Math.floor(r() * PROPS.length)];
      const pos = toWorld(i, j);
      if (!onFloor(pos, 0.3) || nearDoorway(pos) || (ri === rooms.length - 1 && pos.distanceTo(ep) < exitClearRadius)) continue;
      placeProp(file, pos, r() * 6.28, level, sc);
    }
    const nDecor = Math.round((3 + Math.floor(r() * 4)) * areaK);
    for (let k = 0; k < nDecor; k++) {
      const [file, sc, solid, where] = DECOR_W[Math.floor(r() * DECOR_W.length)];
      if (where === 'inside' && (rm.w < 4 || rm.h < 4)) continue;
      let pos;
      if (where === 'inside') { pos = toWorld(rm.x + 1 + Math.floor(r() * Math.max(1, rm.w - 2)), rm.y + 1 + Math.floor(r() * Math.max(1, rm.h - 2))).add(new THREE.Vector3((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2)); }
      else {
        const horiz = r() < 0.5, neg = r() < 0.5;
        const i = horiz ? rm.x + Math.floor(r() * rm.w) : (neg ? rm.x : rm.x + rm.w - 1), j = horiz ? (neg ? rm.y : rm.y + rm.h - 1) : rm.y + Math.floor(r() * rm.h);
        const out = horiz ? new THREE.Vector3(0, 0, neg ? -1 : 1) : new THREE.Vector3(neg ? -1 : 1, 0, 0), tan = horiz ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
        pos = toWorld(i, j).addScaledVector(out, CELL / 2 - 0.75).addScaledVector(tan, (r() - 0.5) * 1.6);
      }
      if ((where === 'inside' ? !onFloor(pos, 0.9) : !onFloor(pos, 0.2)) || nearDoorway(pos) || pos.distanceTo(toWorld(rooms[0].cx, rooms[0].cy)) < 1.6 || (ri === rooms.length - 1 && pos.distanceTo(ep) < exitClearRadius)) continue;
      const m = placeProp(file, pos, r() * 6.28, level, sc, true);
      const rad = Math.max(m.userData.size.x, m.userData.size.z) * 0.5;
      if (placed.some(q => Math.hypot(q.x - pos.x, q.z - pos.z) < q.r + rad + 0.25)) { level.remove(m); continue; }
      placed.push({ x: pos.x, z: pos.z, r: rad });
      if (solid) colliders.push({ x: pos.x, z: pos.z, r: Math.max(0.25, Math.min(m.userData.size.x, m.userData.size.z) * 0.42) });
    }
    { // 상자: 시작 방과 휴식 방은 꼭(안전하게 줍기 연습, 보상), 도전 방은 자주
      const bt = beats[ri].type, nCh = bt === 'rest' ? 2 : (bt === 'teach' || r() < chestChance(bt)) ? 1 : 0;
      for (let c = 0; c < nCh; c++) for (let t = 0; t < 10; t++) {
        const pos = toWorld(rm.x + 1 + Math.floor(r() * Math.max(1, rm.w - 2)), rm.y + 1 + Math.floor(r() * Math.max(1, rm.h - 2)));
        if (!onFloor(pos, 0.9) || nearDoorway(pos) || (ri === rooms.length - 1 && pos.distanceTo(ep) < exitClearRadius) || placed.some(q => Math.hypot(q.x - pos.x, q.z - pos.z) < q.r + 1.3) || (ri === 0 && pos.distanceTo(toWorld(rm.cx, rm.cy)) < 2.2)) continue;
        placed.push({ x: pos.x, z: pos.z, r: 0.6 }); Loot.addChest(pos, r() * 6.28); break;
      }
      if (bt === 'rest') for (let k = 0; k < 2; k++) spawnPickup(toWorld(rm.cx + (k ? 1 : -1), rm.cy));   // 회복도 놓아 둠
    }
    // 화로: 구역 네 귀퉁이 중 바닥인 곳 몇 군데(넓은 구역을 밝힌다)
    for (const [ci, cj] of [[rm.x + 1, rm.y + 1], [rm.x + rm.w - 2, rm.y + 1], [rm.x + 1, rm.y + rm.h - 2], [rm.x + rm.w - 2, rm.y + rm.h - 2]]) {
    const corner = toWorld(ci, cj);
    if (r() < 0.5 && onFloor(corner, 1.0) && !nearDoorway(corner)) {
      placeProp('env_brazier.glb', corner, r() * 6.28, level, 0.85, true);
      colliders.push({ x: corner.x, z: corner.z, r: 0.35 });
      const fire = glowSprite(fireTex, 1.6); fire.position.copy(corner).setY(1.55); level.add(fire);
      braziers.push({ pos: fire.position, s: fire, ph: r() * 10 });
    }
    }
  });
  // 출구
  for (const center of doorwayCenters) colliders.splice(0, colliders.length, ...collidersOutsideExit(colliders, center, 1.6, player.r));
  colliders.splice(0, colliders.length, ...collidersOutsideExit(colliders, ep, 2.4, player.r));
  portal = placeProp('prop_summoners_crimson-runed-circle.glb', ep, 0, level, 1);
  portal.scale.multiplyScalar(1.4);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: portalTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pg.position.copy(ep).setY(0.15); level.add(pg); portal.glow = pg; portal.center = ep;
  // 멀리서도 보이는 빛줄기(길 안내: 닫혀 있으면 어둡고 열리면 환하게)
  exitBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 16, 14, 1, true).translate(0, 8, 0), new THREE.MeshBasicMaterial({ map: Loot.beamTex, color: 0xff3a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  exitBeam.position.copy(ep); level.add(exitBeam);
  // 몹: 방의 역할(beat)과 강도에 맞춰. 시작 방과 휴식 방은 비어 있고, 출구 수호방에 정예가 있다.
  const pool = poolFor(n); exitGuardsLeft = 0;
  const put = (key, rm, spread = 1.0, near = null) => {
    let pos;
    for (let t = 0; t < 20; t++) {        // 바닥인 곳만. near가 있으면 그 둘레(무리 짓기)
      const i = near ? near.i + Math.round((r() - 0.5) * 4) : rm.x + 1 + Math.floor(r() * Math.max(1, rm.w - 2));
      const j = near ? near.j + Math.round((r() - 0.5) * 4) : rm.y + 1 + Math.floor(r() * Math.max(1, rm.h - 2));
      pos = toWorld(i, j).add(new THREE.Vector3((r() - 0.5) * 1.2 * spread, 0, (r() - 0.5) * 1.2 * spread));
      if (canStand(grid, pos.x, pos.z, 0.5)) break;
      pos = toWorld(rm.cx, rm.cy);
    }
    const e = new Enemy(key, pos, n); enemies.push(e); return e;
  };
  for (let ri = 0; ri < rooms.length; ri++) {
    const rm = rooms[ri], bt = beats[ri];
    if (bt.type === 'climax') { for (const key of eliteFor(n, r)) { put(key, rm, 1.4).exitGuard = true; exitGuardsLeft++; } continue; }
    const cnt = enemyCount(bt, n, rm.w * rm.h);
    // 디아블로식 무리: 3~5마리씩 한 곳에 모여 있다
    let pack = null, left = 0;
    for (let k = 0; k < cnt; k++) {
      if (left <= 0) { pack = { i: rm.x + 2 + Math.floor(r() * Math.max(1, rm.w - 4)), j: rm.y + 2 + Math.floor(r() * Math.max(1, rm.h - 4)) }; left = 3 + Math.floor(r() * 3); }
      put(pool[Math.floor(r() * pool.length)], rm, 1.0, pack); left--;
    }
  }
  floorEnemyCount = enemies.length;
  if (exitGuardsLeft === 0) portalOpen = true;
  drawMinimap();
  updateHud(); message((n - 1) % 5 === 0 ? `${n}층 — ${actOf(n).name}에 들어섰다` : `${n}층 — ${actOf(n).name}`, 2.4);
  applyPendingUpdateAtCheckpoint();
}

function updateGoldHud() { $('goldHud').textContent = `금화 ${Inv.gold.toLocaleString()}`; }
function saveEnteredRoom() {
  if (player.hp <= 0 || !grid || !currentRooms.length) return;
  const cell = worldToGridCell(player.pos.x, player.pos.z);
  if (!cell.inBounds) return;
  const roomIndex = currentRooms.findIndex(room => cell.i >= room.x && cell.i < room.x + room.w && cell.j >= room.y && cell.j < room.y + room.h);
  if (roomIndex < 0 || roomIndex === roomCheckpointIndex) return;
  roomCheckpointIndex = roomIndex;
  Inv.lastRoom = { floor, seed: roomCheckpointSeed, roomIndex };
  Inv.save(); message(`최근 방 저장 · ${floor}층 ${roomIndex + 1}번 방`, 1.5);
  applyPendingUpdateAtCheckpoint();

}
function updateMp() { $('mpFill').style.height = (player.mp / player.maxMp * 100) + '%'; $('mpText').textContent = Math.floor(player.mp); updateSkillHud(); }
function updateSkillHud() {
  for (const skill of SKILLS) {
    const button = document.querySelector(`[data-skill="${skill.id}"]`);
    if (!button) continue;
    const cooldown = player.skillCooldowns?.[skill.id] || 0;
    const unlocked = heroLevel >= skill.unlockLevel;
    const ready = canUseSkill(skill.id, { mana: player.mp, cooldownRemaining: cooldown, level: heroLevel });
    button.classList.toggle('unready', !ready);
    button.classList.toggle('locked', !unlocked);
    button.setAttribute('aria-disabled', String(!unlocked));
    button.querySelector('.skill-cd').textContent = !unlocked ? `잠금 Lv.${skill.unlockLevel}` : cooldown > 0 ? `${Math.ceil(cooldown)}초` : (player.mp < skill.manaCost ? '마나' : '');
    button.title = `${skill.name} · 레벨 ${skill.unlockLevel} 해금 · 마나 ${skill.manaCost} · 재사용 ${skill.cooldownSeconds}초`;
  }
}
function updateProgressHud() {
  const progress = resolveExperience(heroXp);
  $('levelLabel').textContent = `레벨 ${heroLevel}`;
  $('xpLabel').textContent = heroLevel >= LEVEL_CAP ? '최고 레벨' : `${progress.xpIntoLevel} / ${progress.xpToNextLevel} XP`;
  $('xpFill').style.width = `${Math.round(progress.progress * 100)}%`;
}
function awardExperience(enemyLevel) {
  const capXp = totalXpForLevel(LEVEL_CAP), gained = Math.min(xpForMonsterKill(Math.min(LEVEL_CAP, Math.max(1, Math.floor(enemyLevel)))), capXp - heroXp);
  if (gained <= 0) return;
  const previousLevel = heroLevel;
  heroXp += gained; heroLevel = resolveExperience(heroXp).level;
  Inv.experience = heroXp; player.experience = heroXp; player.level = heroLevel;
  if (heroLevel > previousLevel) {
    const bonus = levelUpBonuses(previousLevel, heroLevel);
    applyProgressionStats({ healHp: bonus.maxHp, refillMp: bonus.maxMana });
    const unlocked = SKILLS.filter(skill => skill.unlockLevel > previousLevel && skill.unlockLevel <= heroLevel);
    message(unlocked.length ? `레벨 업! ${unlocked.map(skill => skill.name).join(' · ')} 해금` : `레벨 업! 레벨 ${heroLevel}`, 2.8);
    floatText(player.pos, `레벨 ${heroLevel}!`, 'crit');
  } else updateHud();
  Inv.save();
  floatText(player.pos, `+${gained} XP`, 'info');
}
const mapCanvas = $('minimap'), mapCtx = mapCanvas.getContext('2d');
// 미니맵: 플레이어 주변 VIEW칸만, 가 본 곳만 밝힌다(디아블로식 탐험)
const MAP_VIEW = 30, MAP_REVEAL = 5;
let explored = new Uint8Array(N * N);
function drawMinimap() {
  if (!grid || !mapCtx) return;
  const size = mapCanvas.width, tile = size / MAP_VIEW;
  const me = worldToGridCell(player.pos.x, player.pos.z);
  if (me.inBounds) for (let dj = -MAP_REVEAL; dj <= MAP_REVEAL; dj++) for (let di = -MAP_REVEAL; di <= MAP_REVEAL; di++) {
    const i = me.i + di, j = me.j + dj; if (i >= 0 && j >= 0 && i < N && j < N && di * di + dj * dj <= MAP_REVEAL * MAP_REVEAL) explored[j * N + i] = 1;
  }
  const oi = me.i - MAP_VIEW / 2, oj = me.j - MAP_VIEW / 2;
  const at = (i, j) => ({ x: (i - oi) * tile, y: (j - oj) * tile });
  mapCtx.fillStyle = '#100d0b'; mapCtx.fillRect(0, 0, size, size);
  mapCtx.fillStyle = '#78664c';
  for (let j = Math.max(0, oj); j < Math.min(N, oj + MAP_VIEW); j++) for (let i = Math.max(0, oi); i < Math.min(N, oi + MAP_VIEW); i++) {
    if (!explored[j * N + i] || !isGridFloor(grid, i, j)) continue;
    const p = at(i, j); mapCtx.fillRect(p.x, p.y, tile + 0.25, tile + 0.25);
  }
  const edge = (x, y) => ({ x: Math.max(tile, Math.min(size - tile, x)), y: Math.max(tile, Math.min(size - tile, y)) });
  if (portal?.center) {     // 출구는 멀어도 가장자리에 표시
    const c = worldToGridCell(portal.center.x, portal.center.z), p = edge(at(c.i, c.j).x + tile / 2, at(c.i, c.j).y + tile / 2);
    mapCtx.fillStyle = portalOpen ? '#ffdb58' : '#c94a3c'; mapCtx.fillRect(p.x - tile * 0.6, p.y - tile * 0.6, tile * 1.2, tile * 1.2);
  }
  for (const enemy of enemies) {
    if (enemy.state === 'dead') continue;
    const c = worldToGridCell(enemy.pos.x, enemy.pos.z);
    if (!c.inBounds || !explored[c.j * N + c.i]) continue;
    const p = at(c.i, c.j); if (p.x < 0 || p.y < 0 || p.x > size || p.y > size) continue;
    mapCtx.fillStyle = enemy.exitGuard ? '#ff684d' : '#d34d45'; mapCtx.beginPath(); mapCtx.arc(p.x + tile / 2, p.y + tile / 2, tile * 0.4, 0, Math.PI * 2); mapCtx.fill();
  }
  if (me.inBounds) {
    const p = at(me.i, me.j); mapCtx.save(); mapCtx.translate(p.x + tile / 2, p.y + tile / 2); mapCtx.rotate(Math.PI - player.face);
    mapCtx.fillStyle = '#8bd2ff'; mapCtx.beginPath(); mapCtx.moveTo(0, -tile * 0.9); mapCtx.lineTo(tile * 0.65, tile * 0.6); mapCtx.lineTo(0, tile * 0.28); mapCtx.lineTo(-tile * 0.65, tile * 0.6); mapCtx.closePath(); mapCtx.fill(); mapCtx.restore();
  }
}
// 출구 방향 화살표: 출구가 멀거나 화면 밖이면 가장자리에 보여 준다
const EXIT_HINT_RANGE = 20;   // 출구가 이 거리(m) 안에 들어와야 화살표가 보인다
function updateExitArrow() {
  const el = $('exitArrow'); if (!portal || player.hp <= 0) { el.classList.add('hidden'); return; }
  const v = portal.center.clone().sub(player.pos).setY(0), dist = v.length();
  const sc = portal.center.clone().setY(1.2).project(camera), onScreen = sc.z < 1 && Math.abs(sc.x) < 0.85 && Math.abs(sc.y) < 0.8;
  if (dist < 6 || dist > EXIT_HINT_RANGE || onScreen) { el.classList.add('hidden'); return; }   // 멀면 안 알려 준다: 직접 찾기
  const ang = Math.atan2(v.dot(camRight()), v.dot(camForward()));        // 0 = 정면, + = 오른쪽
  el.classList.remove('hidden'); el.classList.toggle('open', portalOpen);
  el.style.transform = 'translate(-50%, -50%)'; el.children[1].style.transform = `rotate(${ang}rad)`; el.firstElementChild.textContent = portalOpen ? '출구' : '출구(잠김)'; el.lastElementChild.textContent = Math.round(dist) + 'm';
  const R = Math.min(innerWidth, innerHeight) * 0.36; el.style.left = (innerWidth / 2 + Math.sin(ang) * R * 1.4) + 'px'; el.style.top = (innerHeight * 0.45 - Math.cos(ang) * R) + 'px';
}
function updateHud() {
  $('hpFill').style.height = (player.hp / player.maxHp * 100) + '%';
  $('hpText').textContent = Math.ceil(player.hp);
  $('floorText').textContent = `${floor}층`; $('recommendedText').textContent = recommendedLevelForFloor(floor); $('killText').textContent = kills;
  updateProgressHud(); updateSkillHud();
}

// ---------- 메인 루프 ----------
const camTarget = new THREE.Vector3();
let last = performance.now(), elapsed = 0, minimapT = 0;
const basePR = Math.min(devicePixelRatio, isTouch ? 1.5 : 2), adapt = makeAdaptive(), noAdapt = location.search.includes('noadapt');
const perf = { show: false, upd: 0, rend: 0, fps: 60, el: null };
window.__ak = { scene, perf, adapt, renderer, juice, Settings, get beats() { return beats; }, get grid() { return grid; }, losClear, cam, player, get enemies() { return enemies; }, input, knight, buildFloor, goFloor, ENEMY_TYPES, MOVES };
addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); perf.show = !perf.show; if (!perf.el) { perf.el = document.createElement('pre'); perf.el.id = 'perf'; document.body.appendChild(perf.el); } perf.el.classList.toggle('hidden', !perf.show); } });
let brazierT = 0, nearB = [];
function frame(now) {
  const realMs = now - last;
  let dt = Math.min(0.05, realMs / 1000); last = now;
  const t0 = performance.now();
  if (!noAdapt && realMs > 0 && realMs < 500 && adapt.step(realMs, dt)) renderer.setPixelRatio(basePR * adapt.scale);
  perf.fps += (1000 / Math.max(1, realMs) - perf.fps) * 0.1;
  sfx.setCombat(dt, sceneMode === 'dungeon' ? enemies.reduce((n, e) => n + (e.perc.state === 'chase' && e.state !== 'dead' ? 1 : 0), 0) : 0);
  dt *= juice.update(dt);
  if (Screens.paused) dt = 0;                                    // 창이 열려 있으면 게임은 멈춘다   // 히트스톱은 실제 시간 기준
  elapsed += dt;
  updatePlayer(dt); if (sceneMode === 'dungeon') saveEnteredRoom(); knight.update(dt);
  if (sceneMode === 'dungeon') {
    if ((cullT -= dt) <= 0 && level) { cullT = 0.2; cullChunks(level, player.pos.x, player.pos.z, 36); }
    enemies = enemies.filter(e => e.update(dt)); updateProjectiles(dt); updatePickups(dt); updateTrail(dt);
    Loot.update(dt, elapsed, input.alt, camera);
    { const el = $('pickPrompt'); if (nearTownReturn() && !Inv.open) { el.textContent = isTouch ? '귀환 포털: 줍기 버튼으로 마을 이동' : 'F: 마을 귀환'; el.classList.remove('hidden'); } else if (Loot.prompt && !Inv.open) { el.textContent = Loot.prompt; el.classList.remove('hidden'); } else el.classList.add('hidden'); }
  } else { const el = $('pickPrompt'); if (nearGate() && !Inv.open) { el.textContent = isTouch ? '중앙 바닥 포털: 줍기 버튼으로 던전 입장' : 'F: 바닥 포털 진입'; el.classList.remove('hidden'); } else el.classList.add('hidden'); }
  for (let i = fx.length - 1; i >= 0; i--) if (!fx[i].update(dt)) fx.splice(i, 1);
  // 출구
  if (sceneMode === 'dungeon' && portal) {
    portal.glow.material.opacity = portalOpen ? 0.7 + Math.sin(elapsed * 4) * 0.3 : 0.15;
    if (exitBeam) { exitBeam.material.opacity = portalOpen ? 0.75 + Math.sin(elapsed * 3) * 0.15 : 0.18; exitBeam.material.color.setHex(portalOpen ? 0xffcc44 : 0xff3a2a); }
    updateExitArrow();
    // 미니맵 없음: 길은 직접 찾는다(디아블로식 탐험)
    if (portalOpen && player.hp > 0 && player.pos.distanceTo(portal.center) < 1.5) { portalOpen = false; goFloor(floor + 1, () => { player.hp = Math.min(player.maxHp, player.hp + 30); updateHud(); }); }
  }
  // 화로 불빛: 가까운 4개만 켠다
  if (sceneMode === 'dungeon') braziers.forEach(b => { b.d = b.pos.distanceToSquared(player.pos); b.s.scale.setScalar(1.2 + Math.sin(elapsed * 9 + b.ph) * 0.12 + Math.sin(elapsed * 23 + b.ph) * 0.06); });
  if ((brazierT -= dt) <= 0 || !nearB.length) { brazierT = 0.25; nearB = braziers.slice().sort((a, b) => a.d - b.d).slice(0, lightPool.length); }
  lightPool.forEach((l, i) => { const b = sceneMode === 'dungeon' ? nearB[i] : null; if (b) { l.position.copy(b.pos); l.intensity = 16 + Math.sin(elapsed * 11 + b.ph) * 4; } else l.intensity = 0; });
  // 카메라: 캐릭터 뒤에서 어깨 너머로 본다
  camTarget.lerp(player.pos, Math.min(1, dt * 12));
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const dist = cam.dist * (camera.aspect < 1 ? 1.3 : 1);
  const right = camRight(), fwd = camForward();
  const eye = camTarget.clone().setY(cam.height).addScaledVector(fwd, -cp * dist).addScaledVector(right, cam.shoulder); eye.y += sp * dist;
  camera.position.copy(eye);
  const jo = juice.offset(); camera.position.addScaledVector(right, jo.x); camera.position.y += jo.y;
  camera.lookAt(camTarget.x + right.x * cam.shoulder * 0.8 + fwd.x * 3.6, 1.0, camTarget.z + right.z * cam.shoulder * 0.8 + fwd.z * 3.6);
  if (jo.roll) camera.rotateZ(jo.roll);
  cut.uCam.value.copy(camera.position); cut.uPlayer.value.copy(player.pos).setY(1.3);
  torch.position.set(player.pos.x, 3.2, player.pos.z + 1.2);
  if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) $('msg').style.opacity = 0; }
  const t1 = performance.now();
  renderer.render(scene, camera);
  const t2 = performance.now();
  perf.upd += ((t1 - t0) - perf.upd) * 0.1; perf.rend += ((t2 - t1) - perf.rend) * 0.1;
  if (perf.show && perf.el) { const r = renderer.info.render; perf.el.textContent = `FPS ${perf.fps.toFixed(0)}  갱신 ${perf.upd.toFixed(1)}ms  그리기(CPU) ${perf.rend.toFixed(1)}ms\n호출 ${r.calls}  삼각형 ${(r.triangles / 1000).toFixed(0)}k  몹 ${enemies.length}\n해상도 ${(basePR * adapt.scale).toFixed(2)}x (${(adapt.scale * 100).toFixed(0)}%)`; }
  requestAnimationFrame(frame);
}

SettingsPanel.init(); HelpPanel.init(isTouch);
Loot.init({ sfx, scene, camera, labels, loadModel: getModel, canStand: (x, z, r) => canStand(grid, x, z, r), floatText, spark, say: (t, c) => message(t, 1.8, c), Inv, getFloor: () => floor, stats: () => stats, playerPos: () => player.pos });
Inv.renderGold();
window.__ak.Inv = Inv; window.__ak.Loot = Loot;
await loadAct(Inv.lastRoom?.floor || Inv.checkpoint?.floor || 1);
buildFloor(Inv.lastRoom?.floor || Inv.checkpoint?.floor || 1);
townWorld = createTownWorld(M); scene.add(townWorld.group); townWorld.group.visible = true;
applySceneLighting('town');
renderer.compile(scene, camera); townWorld.group.visible = false;   // 첫 사용 때 끊기지 않게 셰이더를 미리 만든다
camTarget.copy(player.pos); cam.yaw = 0;
$('loading').classList.add('hidden'); $('hud').classList.remove('hidden');
enterTown();
refreshTownPanel();
autoUpdater = startAutoUpdate({
  safeToReload: () => checkpointReloadSafe,
  beforeReload: () => { Inv.experience = heroXp; Inv.save(); Save.flush(); },
  onAvailable: version => message(`업데이트 ${version} 준비됨 · 다음 체크포인트 저장 때 적용돼요`, 6),
  onApplying: () => message('새 버전을 적용하고 있어요…', 1.5),
});
function refreshTownPanel() {
  if (!$('townPanel')) return;
  const progress = resolveExperience(heroXp);
  $('townLevel').textContent = `Lv. ${heroLevel}`;
  $('townGold').textContent = `금화 ${Inv.gold.toLocaleString()}`;
  $('townXp').textContent = heroLevel >= LEVEL_CAP ? '최고 레벨' : `${progress.xpIntoLevel.toLocaleString()} / ${progress.xpToNextLevel.toLocaleString()} XP`;
  $('townBag').textContent = `가방 ${Inv.bag.filter(Boolean).length}/30`;
  const gear = $('townGear'); gear.textContent = '';
  for (const [slot, name] of [['weapon','무기'],['armor','갑옷'],['helm','투구'],['shield','방패'],['ring','반지'],['amulet','목걸이']]) {
    const item = Inv.equip[slot]; const row = document.createElement('div'); row.textContent = `${name}: ${item ? item.name : '없음'}`; gear.append(row);
  }
}
function townHintText() { return isTouch ? '조이스틱 이동 · 오른쪽 드래그 시점 · 중앙 바닥 포털에서 줍기=입장' : 'WASD 이동 · Space 구르기 · J 공격 · 1·2·3 스킬 · I 가방 · 중앙 바닥 포털에서 F=던전 입장'; }
function enterTown() {
  if (sceneMode === 'town' || !townWorld) return;
  Inv.experience = heroXp; Inv.save(); Save.flush(); sceneMode = 'town';
  clearFloor(); trail.visible = false; trailPts.length = 0;
  townWorld.group.visible = true;
  player.pos.copy(townWorld.spawn); player.face = 0; player.state = 'move'; player.combo = 0; player.queued = false;
  knight.play('idle'); cam.yaw = Math.PI; cam.pitch = 0.5; cam.dist = 8.2; cam.shoulder = 0; cam.height = 1.7; camTarget.copy(player.pos);
  applySceneLighting('town');
  document.body.classList.add('town'); $('townPanel').classList.remove('hidden'); $('exitArrow').classList.add('hidden');
  $('lockHint').textContent = isTouch ? '왼쪽 조이스틱 이동 · 오른쪽 드래그 시점 · 중앙 바닥 포털에서 줍기 버튼=입장' : 'WASD 이동 · Space 구르기 · 1·2·3 스킬 · 중앙 바닥 포털에서 F=던전 입장';
  $('townGear').hidden = isTouch; $('townHint').textContent = townHintText(); message('잿빛 거리 — 안전한 마을', 2.2); refreshTownPanel(); updateHud(); updateGoldHud();
}
function enterDungeon() {
  if (sceneMode === 'dungeon' || !townWorld) return;
  sceneMode = 'dungeon'; townWorld.group.visible = false; document.body.classList.remove('town');
  $('townPanel').classList.add('hidden');
  $('lockHint').textContent = '화면을 클릭하면 마우스로 시점이 돌아가요 · ESC로 풀기';
  applySceneLighting('dungeon'); trail.visible = true; trailPts.length = 0;
  cam.yaw = 0; cam.pitch = 0.4; cam.dist = 6.4; cam.shoulder = 0.7; cam.height = 1.55;
  goFloor(Inv.lastRoom?.floor || Inv.checkpoint?.floor || floor || 1, () => { camTarget.copy(player.pos); updateHud(); updateGoldHud(); });
}
// 마을↔던전 이동은 화면 버튼이 아닌 월드 포털에서 F/줍기 버튼으로 처리한다.
Inv.onChange = st => { applyEquip(st); refreshTownPanel(); };
addEventListener('pagehide', () => { Inv.experience = heroXp; if (floor > 0) Inv.lastRoom = { floor, seed: roomCheckpointSeed, roomIndex: roomCheckpointIndex || 0 }; Inv.save(); Save.flush(); });
if (isTouch) $('touch').classList.remove('hidden'); else $('lockHint').classList.remove('hidden');
window.__ak.ready = true;
requestAnimationFrame(frame);
