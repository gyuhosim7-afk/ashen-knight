// 무작위 던전 한 층: 방 여러 개 + 복도. 벽·바닥·기둥은 조립식 조각(dk_*.glb)을 칸마다 놓는다.
import * as THREE from 'three';

export const CELL = 3;      // 한 칸 = 3m (조각 크기에 맞춤)
export const N = 36;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function generate(seed) {
  const r = rng(seed);
  const grid = new Uint8Array(N * N); // 0 벽/빈곳, 1 바닥
  const rooms = [];
  for (let tries = 0; tries < 300 && rooms.length < 9; tries++) {
    const w = 3 + Math.floor(r() * 4), h = 3 + Math.floor(r() * 4);
    const x = 2 + Math.floor(r() * (N - w - 4)), y = 2 + Math.floor(r() * (N - h - 4));
    if (rooms.some(o => x < o.x + o.w + 2 && x + w + 2 > o.x && y < o.y + o.h + 2 && y + h + 2 > o.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
  }
  // 가까운 순서로 이어서 길 만들기
  const order = [rooms[0]], left = rooms.slice(1);
  while (left.length) {
    const last = order[order.length - 1];
    left.sort((a, b) => Math.hypot(a.cx - last.cx, a.cy - last.cy) - Math.hypot(b.cx - last.cx, b.cy - last.cy));
    order.push(left.shift());
  }
  for (const o of order) for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) grid[j * N + i] = 1;
  for (let k = 1; k < order.length; k++) {
    const a = order[k - 1], b = order[k];
    let i = a.cx, j = a.cy;
    const horizFirst = r() < 0.5;
    const stepI = () => { while (i !== b.cx) { grid[j * N + i] = 1; i += Math.sign(b.cx - i); } };
    const stepJ = () => { while (j !== b.cy) { grid[j * N + i] = 1; j += Math.sign(b.cy - j); } };
    if (horizFirst) { stepI(); stepJ(); } else { stepJ(); stepI(); }
    grid[j * N + i] = 1;
  }
  return { grid, rooms: order, rand: r };
}

export const toWorld = (i, j) => new THREE.Vector3((i - N / 2 + 0.5) * CELL, 0, (j - N / 2 + 0.5) * CELL);

export function isFloor(grid, x, z) {
  const i = Math.floor(x / CELL + N / 2), j = Math.floor(z / CELL + N / 2);
  if (i < 0 || j < 0 || i >= N || j >= N) return false;
  return grid[j * N + i] === 1;
}

// 반지름 r인 원이 x,z에 설 수 있는지
export function canStand(grid, x, z, r) {
  return isFloor(grid, x - r, z - r) && isFloor(grid, x + r, z - r) && isFloor(grid, x - r, z + r) && isFloor(grid, x + r, z + r);
}

// 소품 충돌(원): 가까워지는 방향으로만 막는다(안쪽에서 시작해도 빠져나올 수 있음)
export const colliders = [];
function blocked(x, z, r, ox, oz) {
  for (const c of colliders) {
    const rs = r + c.r, nd = Math.hypot(x - c.x, z - c.z);
    if (nd < rs && nd < Math.hypot(ox - c.x, oz - c.z)) return true;
  }
  return false;
}
export function moveCircle(grid, pos, dx, dz, r) {
  if (canStand(grid, pos.x + dx, pos.z, r) && !blocked(pos.x + dx, pos.z, r, pos.x, pos.z)) pos.x += dx;
  if (canStand(grid, pos.x, pos.z + dz, r) && !blocked(pos.x, pos.z + dz, r, pos.x, pos.z)) pos.z += dz;
}

// ---------- 재질: 사실적인 돌 질감 섞기 + 이끼·얼룩(색 섞기) + 벽이 가리면 구멍 ----------
export const cut = { uCam: { value: new THREE.Vector3() }, uPlayer: { value: new THREE.Vector3() } };
const texLoader = new THREE.TextureLoader();
const phTex = f => { const t = texLoader.load('assets/textures/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let PH = null;

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
const SKIN = `
{
  vec3 wn = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
  vec3 base = diffuseColor.rgb;
  float luma = dot(base, vec3(0.3, 0.59, 0.11));
  #ifdef SKIN_FLOOR
    vec2 q = vWPos.xz;
  #else
    vec2 q = abs(wn.y) > 0.7 ? vWPos.xz : vec2(abs(wn.x) > abs(wn.z) ? vWPos.z : vWPos.x, vWPos.y * 0.8);
  #endif
  vec3 ph = texture2D(uPH, q * 0.32).rgb;
  vec3 col = mix(base, ph * (0.45 + 1.2 * luma), 0.62);
  float n1 = fbm(q * 0.3), n2 = fbm(q * 1.0 + 7.0), n3 = fbm(q * 3.5 + 3.0);
  vec3 moss = vec3(0.07, 0.115, 0.045), dirt = vec3(0.14, 0.095, 0.058), soot = vec3(0.035, 0.035, 0.04);
  vec3 damp = vec3(0.07, 0.095, 0.125), rust = vec3(0.17, 0.085, 0.055), ash = vec3(0.24, 0.235, 0.23);
  col = mix(col, ash * (0.85 + n3), smoothstep(0.52, 0.72, fbm(q * 0.5 + 11.0)) * 0.5);
  col = mix(col, dirt * (1.3 + n3), smoothstep(0.50, 0.70, n2 * 0.8 + n1 * 0.3) * 0.55);
  col = mix(col, damp * (1.3 + n3), smoothstep(0.55, 0.75, fbm(q * 0.4 + 53.0)) * 0.45);
  col = mix(col, rust * (1.2 + n3), smoothstep(0.62, 0.80, fbm(q * 0.7 + 77.0)) * 0.35);
  col = mix(col, moss * (1.4 + n3), smoothstep(0.50, 0.70, n1) * 0.65);
  col = mix(col, soot * (1.0 + n3), smoothstep(0.58, 0.78, fbm(q * 0.55 + 31.0)) * 0.6);
  #ifndef SKIN_FLOOR
    float low = 1.0 - smoothstep(0.0, 1.5, vWPos.y);
    col = mix(col, moss * (1.4 + n3), low * smoothstep(0.32, 0.68, n2) * 0.8);
    col = mix(col, soot * 1.2, smoothstep(2.0, 2.6, vWPos.y) * 0.35);
  #endif
  float th = h21(floor(vWPos.xz / 3.0) + 3.7);        // 칸마다 조금씩 다른 밝기와 색
  col *= 0.8 + 0.4 * th;
  col = mix(col, col * vec3(1.12, 0.96, 0.84), step(0.72, th) * 0.8);
  col = mix(col, col * vec3(0.86, 0.96, 1.1), step(th, 0.22) * 0.8);
  col *= 0.8 * vec3(0.95, 1.0, 1.06);
  diffuseColor.rgb = col;
}
`;
// kind: 'floor' | 'wall' | 'plain'(질감만 두고 구멍만 뚫기). cutaway: 벽이 가리면 구멍
function skinMaterial(src, kind, cutaway) {
  const m = src.clone();
  PH ||= { floor: phTex('ph_floor.jpg'), wall: phTex('ph_wall.jpg') };
  m.onBeforeCompile = sh => {
    sh.uniforms.uCam = cut.uCam; sh.uniforms.uPlayer = cut.uPlayer; sh.uniforms.uPH = { value: kind === 'floor' ? PH.floor : PH.wall };
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 akwp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        akwp = instanceMatrix * akwp;
      #endif
      vWPos = (modelMatrix * akwp).xyz;`);
    let f = (kind === 'floor' ? '#define SKIN_FLOOR\n' : '') + 'varying vec3 vWPos;\nuniform vec3 uCam;\nuniform vec3 uPlayer;\nuniform sampler2D uPH;\n' + NOISE + sh.fragmentShader;
    if (kind !== 'plain') f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + SKIN);
    if (cutaway) f = f.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      {
        vec3 ab = uPlayer - uCam; float t = dot(vWPos - uCam, ab) / dot(ab, ab);
        if (t > 0.0 && t < 0.97) {
          float d = length(vWPos - (uCam + ab * t));
          float k = smoothstep(0.7, 1.7, d);
          if (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) > k) discard;
        }
      }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'akSkin' + kind + (cutaway ? 'C' : '');
  return m;
}

// 조각(이름으로 찾기)을 월드 좌표로 구워서 {geo, mat} 로 돌려준다
function piece(scene, name) {
  scene.updateMatrixWorld(true);
  let node = null; scene.traverse(o => { if (!node && o.name === name) node = o; });
  if (!node) throw new Error('조각을 못 찾음: ' + name);
  let mesh = null; node.traverse(o => { if (!mesh && o.isMesh) mesh = o; });
  const geo = mesh.geometry.clone();
  for (const k of ['position', 'normal']) {
    const a = geo.attributes[k]; if (!a) continue;
    const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
    geo.setAttribute(k, new THREE.BufferAttribute(f, 3));
  }
  geo.applyMatrix4(mesh.matrixWorld);
  return { geo, mat: mesh.material };
}

const CHUNK = 4; // 4칸(12m)씩 묶어서 화면 밖은 그리지 않게
function chunked(list, p, parent, kind, cutaway) {
  const mat = skinMaterial(p.mat, kind, cutaway);
  const by = new Map();
  for (const it of list) { const k = Math.floor(it.cx / CHUNK) + ',' + Math.floor(it.cz / CHUNK); (by.get(k) || by.set(k, []).get(k)).push(it); }
  for (const arr of by.values()) {
    const im = new THREE.InstancedMesh(p.geo, mat, arr.length);
    arr.forEach((it, i) => im.setMatrixAt(i, it.m));
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox();
    parent.add(im);
  }
}

const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
const DIRS = [[0, -1, 0], [0, 1, Math.PI], [1, 0, -Math.PI / 2], [-1, 0, Math.PI / 2]]; // [dx, dz, 벽이 방 쪽을 보게 하는 회전]

export function buildMeshes(d, M) {
  const grid = d.grid, group = new THREE.Group(), torches = [], tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(1, 1, 1);
  const fl = (i, j) => i >= 0 && j >= 0 && i < N && j < N && grid[j * N + i] === 1;
  const P = {
    floor: piece(M['dk_floor.glb'], 'floor_tile'), pillar: piece(M['dk_floor.glb'], 'pillar'),
    wall: piece(M['dk_walls.glb'], 'wall'), torch: piece(M['dk_wallprops.glb'], 'wall_torch'),
  };
  const floors = [], walls = [], pillars = [], wtorches = [];
  const mat = (x, y, z, rot, s) => { q.setFromAxisAngle(up, rot); sc.set(s || 1, 1, 1); return tmp.compose(new THREE.Vector3(x, y, z), q, sc).clone(); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (!grid[j * N + i]) continue;
    const c = toWorld(i, j), h = hash(i, j);
    floors.push({ cx: c.x / CELL, cz: c.z / CELL, m: mat(c.x, -0.045, c.z, (h % 4) * Math.PI / 2) });
    for (const [dx, dz, rot] of DIRS) {
      if (fl(i + dx, j + dz)) continue;
      const wx = c.x + dx * (CELL / 2 + 0.377), wz = c.z + dz * (CELL / 2 + 0.377);
      walls.push({ cx: wx / CELL, cz: wz / CELL, m: mat(wx, 0, wz, rot, CELL / 3.198) });
      if (h % 7 === ((dx + 2) * 3 + dz + 2) % 7 && h % 5 < 3) {          // 벽 횃불: 일부 벽에만
        const tx = c.x + dx * (CELL / 2 - 0.12), tz = c.z + dz * (CELL / 2 - 0.12);
        wtorches.push({ cx: tx / CELL, cz: tz / CELL, m: mat(tx, 1.45, tz, rot, 1) });
        torches.push(new THREE.Vector3(tx - dx * 0.1, 2.2, tz - dz * 0.1));
      }
    }
  }
  // 기둥: 벽이 꺾이는 꼭짓점마다
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const a = fl(i - 1, j - 1), b = fl(i, j - 1), c = fl(i - 1, j), e = fl(i, j);
    const n = a + b + c + e;
    if (n === 1 || n === 3 || (n === 2 && ((a && e) || (b && c)))) {
      const x = (i - N / 2) * CELL, z = (j - N / 2) * CELL;
      pillars.push({ cx: x / CELL, cz: z / CELL, m: mat(x, 0, z, 0, 1) });
      colliders.push({ x, z, r: 0.62 });
    }
  }
  chunked(floors, P.floor, group, 'floor', false);
  chunked(walls, P.wall, group, 'wall', true);
  chunked(pillars, P.pillar, group, 'wall', true);
  chunked(wtorches, P.torch, group, 'plain', true);
  return { group, torches };
}
