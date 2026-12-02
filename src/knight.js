// 주인공 기사: Mixamo 뼈대 + 동작(hero_knight.glb). 칼은 오른손, 방패는 왼팔 뼈에 붙인다.
import * as THREE from 'three';

export const KNIGHT_HEIGHT = 1.85;
const MODEL_H = 1.8;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class Knight {
  constructor(gltf, swordScene, shieldScene) {
    this.root = new THREE.Group();   // 위치 + 바라보는 방향
    this.body = new THREE.Group();   // 구르기 회전용 (엉덩이 높이가 중심)
    this.inner = new THREE.Group();
    this.root.add(this.body); this.body.add(this.inner);
    this.body.position.y = KNIGHT_HEIGHT / 2; this.inner.position.y = -KNIGHT_HEIGHT / 2;

    this.model = gltf.scene;
    this.model.scale.setScalar(KNIGHT_HEIGHT / MODEL_H);
    this.inner.add(this.model);
    this.mats = [];
    const bones = {};
    this.model.traverse(o => {
      if (o.isBone) bones[o.name] = o;
      if (o.isSkinnedMesh) { o.frustumCulled = false; o.material = o.material.clone(); this.mats.push(o.material); }
    });
    this.bones = bones;

    // ---- 동작 ----
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const c of gltf.animations) this.actions[c.name] = this.mixer.clipAction(c);
    this.cur = null; this.curName = '';
    this.defaultClips = Object.fromEntries(gltf.animations.map(c => [c.name, c]));

    // ---- 무기 붙이기 (T자 자세 기준으로 방향을 계산) ----
    this.model.updateMatrixWorld(true);
    const inv = b => b.getWorldQuaternion(new THREE.Quaternion()).invert();

    // 칼: 손바닥을 아래로 둔 T자 자세에서 엄지 쪽(앞, +z)이 칼날 방향
    const hand = bones.mixamorigRightHand;
    const bladeLocal = V3(0, 0, 1).applyQuaternion(inv(hand));
    this.swordHolder = new THREE.Group();
    this.swordHolder.position.set(0, 0.06, 0);
    this.swordHolder.quaternion.setFromUnitVectors(V3(0, 1, 0), bladeLocal);
    this.setWeapon(swordScene);
    hand.add(this.swordHolder);
    this.swordTip = new THREE.Object3D(); this.swordTip.position.y = 0.95; this.swordHolder.add(this.swordTip);
    this.swordBase = new THREE.Object3D(); this.swordBase.position.y = 0.55; this.swordHolder.add(this.swordBase);

    // 방패: 왼팔(아래팔) 바깥쪽. T자 자세에서 팔등(위쪽)이 방패 앞면
    const fore = bones.mixamorigLeftForeArm, q = inv(fore);
    const face = V3(0, 1, 0).applyQuaternion(q).normalize();   // 방패 앞면 방향
    const axis = V3(1, 0, 0).applyQuaternion(q).normalize();   // 팔 방향(바깥쪽)
    const bx = new THREE.Vector3().crossVectors(axis, face).normalize();
    this.shieldHolder = new THREE.Group();
    this.shieldHolder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bx, axis, face));
    this.shieldHolder.position.copy(face).multiplyScalar(0.07).add(V3(0, 0.1, 0));
    this.shieldHolder.scale.setScalar(0.6);
    fore.add(this.shieldHolder);
    this.setShield(shieldScene);
  }

  // 손잡이(아래에서 20% 높이)가 손 한가운데 오도록 놓는다
  setWeapon(scene) {
    if (this.swordNode) this.swordHolder.remove(this.swordNode);
    const n = scene.clone(); const b = new THREE.Box3().setFromObject(n); const h = b.max.y - b.min.y;
    n.scale.setScalar(0.95); n.position.y = -(b.min.y + 0.2 * h) * 0.95;
    this.swordHolder.add(n); this.swordNode = n;
  }
  // 방패: 뒷면 가운데가 팔 중심에 오도록. null이면 방패를 뺀다
  setShield(scene) {
    if (this.shieldNode) this.shieldHolder.remove(this.shieldNode); this.shieldNode = null;
    this.shieldHolder.visible = !!scene; if (!scene) return;
    const n = scene.clone(); const b = new THREE.Box3().setFromObject(n); const c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    const k = 1 / Math.max(sz.x, sz.y); n.scale.setScalar(k); n.position.set(-c.x * k, -c.y * k, -b.min.z * k);
    this.shieldHolder.add(n); this.shieldNode = n;
  }

  // 동작 묶음 바꾸기: set = { 이름: AnimationClip }. 없는 이름은 기본(칼·방패) 동작을 그대로 쓴다
  setClipSet(set) {
    this.mixer.stopAllAction();
    for (const [name, c] of Object.entries(this.defaultClips)) this.actions[name] = this.mixer.clipAction(c);
    for (const [name, c] of Object.entries(set || {})) this.actions[name] = this.mixer.clipAction(c);
    const keep = this.curName; this.cur = null; this.curName = ''; if (keep) this.play(keep, { fade: 0.05 });
  }

  play(name, { fade = 0.15, ts = 1, once = false, from = 0 } = {}) {
    const a = this.actions[name]; if (!a) return;
    a.reset(); a.time = from; a.enabled = true; a.setEffectiveTimeScale(ts); a.setEffectiveWeight(1);
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = true;
    if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, fade, false);
    a.play(); this.cur = a; this.curName = name;
  }
  // 반복 동작(서기·걷기·뛰기)을 이어서 바꿀 때: 이미 같은 동작이면 그대로 둔다
  base(name, ts = 1, fade = 0.18) {
    if (this.curName === name) { this.cur.setEffectiveTimeScale(ts); return; }
    this.play(name, { fade, ts });
  }
  get clipTime() { return this.cur ? this.cur.time : 0; }
  get clipEnded() { return this.cur ? this.cur.time >= this.cur.getClip().duration - 0.03 : true; }
  update(dt) { this.mixer.update(dt); }

  flash(color, k) {
    for (const m of this.mats) m.emissive.setRGB(color.r * k, color.g * k, color.b * k);
  }
}

// 뼈대 몹의 오른손에 칼을 붙인다. 방향은 T자 자세 기준(엄지 쪽=앞이 칼날 방향). worldScale은 칼의 실제 크기 배율.
export function mountSword(model, swordScene, worldScale = 0.95) {
  model.updateMatrixWorld(true);
  const hand = model.getObjectByName('mixamorigRightHand'); if (!hand) return null;
  const inv = hand.getWorldQuaternion(new THREE.Quaternion()).invert();
  const holder = new THREE.Group();
  holder.position.set(0, 0.06, 0);
  holder.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0, 0, 1).applyQuaternion(inv));
  const sword = swordScene.clone(); sword.position.y = -0.2; holder.add(sword);
  holder.scale.setScalar(worldScale / model.scale.x);
  hand.add(holder);
  return holder;
}
