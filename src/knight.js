// 주인공 기사. 모델에 뼈대가 없어서 셰이더로 팔과 다리를 움직인다(임시 방법).
import * as THREE from 'three';

export const KNIGHT_HEIGHT = 1.85;

// 모델 좌표(키 1.0 기준)
const SHOULDER = { x: 0.18, y: 0.755 };
const HAND_REST = new THREE.Vector3(0.25, -0.045, 0.03); // 어깨에서 손까지 (왼팔 기준, 오른팔은 x 반대)
const OUT_R = new THREE.Vector3(-1, 0, 0); // 앞(+z)을 볼 때 오른팔은 -x 쪽
const OUT_L = new THREE.Vector3(1, 0, 0);

const DEFORM_GLSL = /* glsl */`
uniform mat3 uArmR; uniform mat3 uArmL; uniform float uLeg;
void akDeform(in vec3 o, out vec3 p, inout vec3 n){
  float wa = smoothstep(0.155, 0.215, abs(o.x)) * smoothstep(0.595, 0.665, o.y);
  vec3 piv = vec3(sign(o.x) * ${SHOULDER.x}, ${SHOULDER.y}, 0.0);
  mat3 R = o.x < 0.0 ? uArmR : uArmL;
  p = mix(o, piv + R * (o - piv), wa);
  n = normalize(mix(n, R * n, wa));
  float wl = 1.0 - smoothstep(0.34, 0.52, o.y);
  float a = uLeg * clamp(o.x / 0.05, -1.0, 1.0) * wl;
  float c = cos(a), s = sin(a);
  vec3 q = p - vec3(0.0, 0.5, 0.0);
  p = vec3(0.0, 0.5, 0.0) + vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z);
  n = vec3(n.x, c * n.y - s * n.z, s * n.y + c * n.z);
}
`;

// 여러 조각의 메시를 루트 좌표로 굽기 (셰이더가 모델 좌표를 바로 쓰도록)
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); });
  const g = new THREE.Group();
  for (const m of meshes) {
    const geo = m.geometry.clone();
    for (const k of ['position', 'normal']) {
      const a = geo.attributes[k]; if (!a) continue;
      const arr = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { arr[i * 3] = a.getX(i); arr[i * 3 + 1] = a.getY(i); arr[i * 3 + 2] = a.getZ(i); }
      geo.setAttribute(k, new THREE.BufferAttribute(arr, 3));
    }
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const mesh = new THREE.Mesh(geo, m.material);
    g.add(mesh);
  }
  return g;
}

const _q = new THREE.Quaternion(), _m4 = new THREE.Matrix4(), _v = new THREE.Vector3();

export class Knight {
  constructor(knightScene, swordScene, shieldScene) {
    this.root = new THREE.Group();          // 위치 + 바라보는 방향
    this.body = new THREE.Group();          // 기울기, 구르기
    this.inner = new THREE.Group();         // 키 맞추기
    this.root.add(this.body); this.body.add(this.inner);
    this.inner.scale.setScalar(KNIGHT_HEIGHT);
    this.uniforms = {
      uArmR: { value: new THREE.Matrix3() }, uArmL: { value: new THREE.Matrix3() }, uLeg: { value: 0 },
    };
    const model = bake(knightScene);
    model.traverse(o => {
      if (!o.isMesh) return;
      const mat = o.material.clone();
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, this.uniforms);
        sh.vertexShader = DEFORM_GLSL + sh.vertexShader
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 akP; akDeform(position, akP, objectNormal);')
          .replace('#include <begin_vertex>', 'vec3 transformed = akP;');
      };
      mat.customProgramCacheKey = () => 'akKnight';
      o.material = mat;
      o.frustumCulled = false;
    });
    this.mats = [];
    model.traverse(o => { if (o.isMesh) this.mats.push(o.material); });
    this.inner.add(model);

    // 검: 손잡이를 원점으로
    this.sword = new THREE.Group();
    const s = swordScene.clone(); s.position.y = -0.22; this.sword.add(s);
    this.sword.scale.setScalar(1 / KNIGHT_HEIGHT * 0.95);
    this.inner.add(this.sword);
    this.swordTip = new THREE.Object3D(); this.swordTip.position.y = 0.95; this.sword.add(this.swordTip);
    this.swordBase = new THREE.Object3D(); this.swordBase.position.y = 0.2; this.sword.add(this.swordBase);

    // 방패: 뒷면 가운데를 원점으로
    this.shield = new THREE.Group();
    const sh = shieldScene.clone(); sh.position.set(0, -0.5, 0.24); this.shield.add(sh);
    this.shield.scale.setScalar(0.62 / KNIGHT_HEIGHT);
    this.inner.add(this.shield);

    this.pose = {
      armR: new THREE.Vector3(-0.15, -1, 0.25).normalize(),
      blade: new THREE.Vector3(-0.1, -0.15, 1).normalize(),
      armL: new THREE.Vector3(0.25, -1, 0.1).normalize(),
      shieldFace: new THREE.Vector3(1, 0, 0.3).normalize(),
      leg: 0,
    };
    this.apply();
  }

  // 팔 방향과 칼 방향을 받아 셰이더 값과 칼/방패 위치를 맞춘다
  apply() {
    const p = this.pose;
    _q.setFromUnitVectors(OUT_R, p.armR);
    this.uniforms.uArmR.value.setFromMatrix4(_m4.makeRotationFromQuaternion(_q));
    this.handPos(-1, _q, this.sword.position);
    this.sword.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.blade);

    _q.setFromUnitVectors(OUT_L, p.armL);
    this.uniforms.uArmL.value.setFromMatrix4(_m4.makeRotationFromQuaternion(_q));
    this.handPos(1, _q, this.shield.position);
    this.shield.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.shieldFace);

    this.uniforms.uLeg.value = p.leg;
  }

  handPos(side, q, out) {
    _v.set(HAND_REST.x * side, HAND_REST.y, HAND_REST.z).applyQuaternion(q);
    out.set(SHOULDER.x * side + _v.x, SHOULDER.y + _v.y, _v.z);
  }

  flash(color, k) {
    for (const m of this.mats) { m.emissive.setRGB(color.r * k, color.g * k, color.b * k); }
  }
}
