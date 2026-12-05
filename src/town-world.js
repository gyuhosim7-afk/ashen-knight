import * as THREE from 'three';
import { createDungeonSurfaceMaterial } from './dungeon.js';

// 던전 엔진의 scene/renderer/카메라/기사 모델을 그대로 공유하는 마을 장면.
export function createTownWorld(models) {
 const townGroup = new THREE.Group();
 // 마을 전용 조명: 던전보다 밝게(저녁 하늘빛 + 따뜻한 햇살)
 const ambient = new THREE.HemisphereLight(0xb6c0e0,0x3a302a,0.92); townGroup.add(ambient);
 const sun=new THREE.DirectionalLight(0xffd9a0,1.15); sun.position.set(-22,34,-14); sun.castShadow=true;
 sun.shadow.mapSize.set(1024,1024); sun.shadow.camera.left=-48; sun.shadow.camera.right=48; sun.shadow.camera.top=48; sun.shadow.camera.bottom=-48; sun.shadow.camera.near=.5; sun.shadow.camera.far=120; sun.shadow.bias=-.00018; sun.shadow.normalBias=.025; townGroup.add(sun);
const mat=(color,rough=.85,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
function pieceMaterial(filename,name){const root=models[filename];if(!root)return null;root.updateMatrixWorld(true);let piece=null;root.traverse(o=>{if(!piece&&o.name===name)piece=o;});let mesh=null;piece?.traverse(o=>{if(!mesh&&o.isMesh)mesh=o;});return mesh?.material||null;}
const wallSource=pieceMaterial('dk_walls.glb','wall');
const stone=wallSource?createDungeonSurfaceMaterial(wallSource,'wall',{brightness:1.24,removeMoss:true}):mat(0x85898a);
const darkStone=mat(0x40464a), timber=mat(0x34251d), timber2=mat(0x60432c), plaster=mat(0x9b8970), plaster2=mat(0x71685d), roof=mat(0x303943,.92), roof2=mat(0x41474b), iron=mat(0x252a30,.48,.65), gold=mat(0xa47a3c,.48,.45), glass= new THREE.MeshStandardMaterial({color:0xffb45d,emissive:0xd76a19,emissiveIntensity:1.3,roughness:.3}), water=new THREE.MeshStandardMaterial({color:0x526a72,metalness:.45,roughness:.22});
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cyl(parent,m,x,y,z,r1,r2,h,n=8){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
function sphere(parent,m,x,y,z,r){const o=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
function beam(parent,a,b,r,m){const d=new THREE.Vector3().subVectors(b,a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.castShadow=true;parent.add(o);return o}
function roofPanel(parent,verts,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts.flatMap(v=>v.toArray()),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:m.color,roughness:.94,side:THREE.DoubleSide}));o.castShadow=true;o.receiveShadow=true;parent.add(o)}
function label(parent,text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#160f0bdc';ctx.fillRect(8,8,496,112);ctx.strokeStyle='#b28b51';ctx.lineWidth=5;ctx.strokeRect(10,10,492,108);ctx.fillStyle='#f0d5a0';ctx.font='bold 48px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.set(4.5,1.12,1);parent.add(s)}
function building(name,x,z,w,d,h,kind='house'){
 const g=new THREE.Group();g.position.set(x,0,z);townGroup.add(g);
 box(g,darkStone,0,.35,0,w+.55,.7,d+.55);box(g,kind==='chapel'?plaster2:plaster,0,h/2,0,w,h,d);
 // timber framing
 for(const xx of [-w/2+.18,w/2-.18])box(g,timber,xx,h/2,.0,.22,h+.08,d+.12);
 for(const zz of [-d/2+.18,d/2-.18])box(g,timber,0,h/2,zz,w+.12,.2,.22);
 box(g,timber,0,.48,d/2+.13,w+.2,.2,.22);
 box(g,timber,0,h*.72,d/2+.14,w+.2,.18,.2);
 for(const xx of [-w/2+.25,0,w/2-.25])box(g,timber2,xx,h*.28,d/2+.15,.13,h*.48,.16);
 // stone door and warm windows
 box(g,darkStone,0,1.18,d/2+.16,1.5,2.35,.25);box(g,timber2,0,1.18,d/2+.31,1.12,2.08,.16);
 box(g,iron,0,1.2,d/2+.41,.06,.06,.04);
 for(const xx of [-w*.31,w*.31]){box(g,timber,xx,2.35,d/2+.16,.95,1.18,.22);box(g,glass,xx,2.35,d/2+.29,.68,.88,.06);box(g,timber2,xx,2.35,d/2+.36,.09,1.02,.06);box(g,timber2,xx,2.35,d/2+.36,.78,.09,.06);}
 // steep slate roof
 const e=h+.04,ridge=h+2.55,half=w/2+.65,dep=d/2+.55;
 roofPanel(g,[new THREE.Vector3(-half,e,-dep),new THREE.Vector3(0,ridge,-dep),new THREE.Vector3(0,ridge,dep),new THREE.Vector3(-half,e,dep)],roof);
 roofPanel(g,[new THREE.Vector3(0,ridge,-dep),new THREE.Vector3(half,e,-dep),new THREE.Vector3(half,e,dep),new THREE.Vector3(0,ridge,dep)],roof2);
 beam(g,new THREE.Vector3(-half,e,dep),new THREE.Vector3(0,ridge,dep),.11,timber);
 beam(g,new THREE.Vector3(0,ridge,dep),new THREE.Vector3(half,e,dep),.11,timber);
 // roof cross rafters
 for(const zz of [-dep*.65,0,dep*.65]){beam(g,new THREE.Vector3(-half,e,zz),new THREE.Vector3(0,ridge,zz),.055,timber2);beam(g,new THREE.Vector3(0,ridge,zz),new THREE.Vector3(half,e,zz),.055,timber2);}
 // chimney
 box(g,stone,w*.28,h+1.35,-d*.2,.65,2.7,.7);box(g,darkStone,w*.28,h+2.75,-d*.2,.86,.22,.9);
 label(g,name,0,ridge+1.1,0);
 if(kind==='smith'){cyl(g,iron,-w*.3,.7,d/2+.9,.65,.7,.5);cyl(g,gold,-w*.3,1.0,d/2+.9,.48,.5,.12);box(g,iron,w*.34,1.0,d/2+.8,.8,.28,.55);}
 if(kind==='inn'){box(g,timber2,0,h+1.1,d/2+.5,2.1,.18,.12);label(g,'마지막 불씨',0,h+2.1,d/2+.7);}
 return g;
}
// 던전과 같은 돌 표면을 사용하고, 마을에서는 밝게 하되 이끼 레이어를 끈다.
const floorModel=models['dk_floor.glb'];
let floorTile=null;
if(floorModel){
 floorModel.updateMatrixWorld(true);
 floorModel.traverse(o=>{if(!floorTile&&o.isMesh&&/floor_tile/i.test(o.name))floorTile=o;});
}
const floorSurface=floorTile?createDungeonSurfaceMaterial(floorTile.material,'floor',{brightness:1.24,removeMoss:true}):mat(0x85898a);
box(townGroup,floorSurface,0,-.35,0,96,.7,96);
if(floorTile){
 const tileGeo=floorTile.geometry.clone(); tileGeo.applyMatrix4(floorTile.matrixWorld);
 const tileMat=floorSurface;
 const cols=32,rows=32,tiles=new THREE.InstancedMesh(tileGeo,tileMat,cols*rows),dummy=new THREE.Object3D();
 let ti=0;
 for(let z=-46.5;z<=46.5;z+=3)for(let x=-46.5;x<=46.5;x+=3){
  dummy.position.set(x,-.045,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();tiles.setMatrixAt(ti,dummy.matrix);
  const shade=0.91+(((Math.abs(Math.round(x*17+z*29))%7)/6)*.12);
  tiles.setColorAt(ti,new THREE.Color(shade,shade*1.005,shade*1.015));ti++;
 }
 tiles.instanceMatrix.needsUpdate=true;if(tiles.instanceColor)tiles.instanceColor.needsUpdate=true;
 tiles.receiveShadow=true;townGroup.add(tiles);
}else{
 // 모델 누락 시에도 같은 크기의 깔끔한 석재 타일로 대체
 const cleanTiles=[mat(0x777b7d),mat(0x85898a),mat(0x707477)];
 for(let z=-46.5;z<=46.5;z+=3)for(let x=-46.5;x<=46.5;x+=3){
  const k=Math.abs(Math.round(x*17+z*29))%cleanTiles.length;
  box(townGroup,cleanTiles[k],x,-.045,z,2.94,.12,2.94);
 }
}
// perimeter defensive walls, gate opening at south
for(const x of [-43,43]){box(townGroup,stone,x,3,0,2.4,6,88);for(let z=-40;z<=40;z+=8){box(townGroup,darkStone,x,6.5,z,3.3,1.1,3.3);cyl(townGroup,stone,x,7.3,z,1.15,.95,1.1,6);}}
for(const z of [-43,43]){if(z===-43){box(townGroup,stone,0,3,z,88,6,2.4)}else{box(townGroup,stone,-27,3,z,34,6,2.4);box(townGroup,stone,27,3,z,34,6,2.4);}}
function tower(x,z){cyl(townGroup,stone,x,3.4,z,3.3,3.7,6.8,10);cyl(townGroup,darkStone,x,7,z,3.6,3.2,.7,10);const r=cyl(townGroup,roof,x,8.7,z,3.2,.2,3.2,10);r.position.y=8.7;}
tower(-43,-43);tower(43,-43);tower(-43,43);tower(43,43);
// gatehouse
for(const x of [-9,9]){box(townGroup,darkStone,x,4, -43,5,8,7);box(townGroup,stone,x,8.2,-43,6,.9,8);cyl(townGroup,roof,x,9.2,-43,3.2,.25,2.2,8);}
box(townGroup,timber,0,6,-43,13,1,1.1);label(townGroup,'잿빛 성문',0,8.1,-39.2);
// buildings arranged around the square
building('대장간',-23,-17,12,10,7,'smith');
building('마지막 불씨 여관',22,-18,13,11,7,'inn');
building('상인',-23,17,11,10,6,'house');
building('창고',22,17,12,10,6,'house');
building('예배당',0,32,13,10,8,'chapel');
// 중앙 바닥 던전 포털: 지면에 매립된 원형 석재 링과 룬
const dungeonGate=new THREE.Group();dungeonGate.position.set(0,.09,0);townGroup.add(dungeonGate);
cyl(dungeonGate,darkStone,0,-.04,0,4.15,4.35,.28,16);cyl(dungeonGate,iron,0,.10,0,3.55,3.7,.12,16);
const gateRing=new THREE.Mesh(new THREE.TorusGeometry(3.25,.16,12,72),new THREE.MeshStandardMaterial({color:0x9a6b37,emissive:0x8a3b16,emissiveIntensity:1.1,metalness:.7,roughness:.28}));gateRing.rotation.x=-Math.PI/2;gateRing.position.y=.19;dungeonGate.add(gateRing);
const gateCore=new THREE.Mesh(new THREE.CircleGeometry(3.08,64),new THREE.MeshStandardMaterial({color:0x17232a,emissive:0x123d4b,emissiveIntensity:.8,transparent:true,opacity:.86,metalness:.4,roughness:.3,side:THREE.DoubleSide}));gateCore.rotation.x=-Math.PI/2;gateCore.position.y=.17;dungeonGate.add(gateCore);
for(let i=0;i<12;i++){const a=i*Math.PI/6;const rune=cyl(dungeonGate,gold,Math.cos(a)*3.72,.20,Math.sin(a)*3.72,.12,.12,.10,6);rune.rotation.z=Math.PI/2;}
const gateLight=new THREE.PointLight(0x2d9eb8,18,13);gateLight.position.set(0,1.2,0);dungeonGate.add(gateLight);
// stalls, crates and canvas awnings
function stall(x,z,color){const g=new THREE.Group();g.position.set(x,0,z);townGroup.add(g);for(const xx of [-1.7,1.7])for(const zz of [-1,1])box(g,timber,xx,1.7,zz,.16,3.4,.16);box(g,timber2,0,1.25,0,4, .25,2.5);box(g,mat(color),0,3.15,0,4.4,.18,2.9);for(let i=0;i<5;i++)box(g,i%2?plaster:mat(color),-1.8+i*.9,2.5,0,.88,1.25,2.55);return g;}
stall(-10,-17,0x7d3027);stall(10,17,0x4c5960);stall(10,-17,0x76613d);
function tree(x,z){const g=new THREE.Group();g.position.set(x,0,z);townGroup.add(g);cyl(g,timber,0,2,0,.38,.55,4,7);for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry(2.3-i*.25,1),mat(i===1?0x394a3d:0x2b3d35));c.position.set((i-1)*.8,4.1+i*.9,0);c.scale.set(1,1.15,1);c.castShadow=true;g.add(c);}return g;}
for(const [x,z] of [[-34,-30],[34,-30],[-35,28],[35,29],[-13,35],[14,35]])tree(x,z);
// lamps, warm light pools
 function lamp(x,z){const g=new THREE.Group();g.position.set(x,0,z);townGroup.add(g);cyl(g,iron,0,2.1,0,.12,.18,4.2,8);box(g,iron,0,4.2,0,.8,.15,.8);cyl(g,gold,0,4.65,0,.45,.35,.75,8);sphere(g,glass,0,4.7,0,.28);const l=new THREE.PointLight(0xffa45b,48,12,2);l.position.set(x,4.8,z);townGroup.add(l);}
for(const [x,z] of [[-7,-28],[7,-28],[-7,28],[7,28],[-30,0],[30,0],[-18,0],[18,0]])lamp(x,z);
// existing game props reused from assets/models
const propFiles=['env_brazier.glb','env_stone-column.glb','env_wine_barrel_01.glb','env_wooden_crate_01.glb','env_wooden_crate_02.glb','env_wooden_bucket_01.glb','env_tree_stump_01.glb'];
const propPositions={
 'env_brazier.glb':[[-16,-6],[16,-6],[-16,8],[16,8]],
 'env_stone-column.glb':[[-31,-5],[31,-5],[-31,7],[31,7]],
 'env_wine_barrel_01.glb':[[-25,-10],[-24,-9],[25,-10],[25,9]],
 'env_wooden_crate_01.glb':[[-26,20],[-24,20],[24,20]],
 'env_wooden_crate_02.glb':[[23,22],[-24,19]],
 'env_wooden_bucket_01.glb':[[-20,-13],[20,-13]],
 'env_tree_stump_01.glb':[[-34,-25],[34,25]]
};
function loadProps(){for(const f of propFiles){const model=models[f];if(!model)continue;for(const [x,z] of propPositions[f]||[]){const o=model.clone(true);o.position.set(x,0,z);o.scale.setScalar(f.includes('rock')?1.35:1);townGroup.add(o);}}}
 loadProps();
 const obstacles=[[-23,-17,6.9,5.9],[22,-18,7.4,6.4],[-23,17,6.4,5.9],[22,17,6.9,5.9],[0,32,7.4,5.9]];
 const trees=[[-34,-30],[34,-30],[-35,28],[35,29],[-13,35],[14,35]];
 function blocked(x,z){
  if(x < -40||x>40||z < -40||z>40)return true;
  if(obstacles.some(([bx,bz,rx,rz])=>Math.abs(x-bx)<rx&&Math.abs(z-bz)<rz))return true;
  if(Math.hypot(x,z)<2.65)return true;
  return trees.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<1.5);
 }
 return {group:townGroup,blocked,spawn:new THREE.Vector3(0,0,-27),gate:new THREE.Vector3(0,0,0),sun,ambient};
}
