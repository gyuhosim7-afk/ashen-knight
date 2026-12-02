import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Save } from './core/save.js';
import { isValidItem, computeStats, itemTitle, baseOf, SLOTS } from './data/items.js';
import { resolveExperience } from './new/leveling.mjs';
import { startAutoUpdate } from './new/auto-update.mjs';

// 던전과 마을이 같은 브라우저 저장 데이터를 사용한다.
Save.isItem = isValidItem;
const sharedSave = Save.load() || { gold: 0, experience: 0, bag: [], equip: {}, scrolls: { enh: 0, prot: 0 } };
const sharedProgress = resolveExperience(sharedSave.experience || 0);
const sharedStats = computeStats(sharedSave.equip || {});
function renderSharedProfile(){
 const root=document.querySelector('#sharedProfile'); if(!root)return;
 root.querySelector('[data-level]').textContent=`레벨 ${sharedProgress.level}`;
 root.querySelector('[data-xp]').textContent=sharedProgress.xpToNextLevel?`${sharedProgress.xpIntoLevel.toLocaleString()} / ${sharedProgress.xpToNextLevel.toLocaleString()} XP`:'최대 레벨';
 root.querySelector('[data-gold]').textContent=`금화 ${(sharedSave.gold||0).toLocaleString()}`;
 root.querySelector('[data-stats]').textContent=`공격력 ${Math.round(sharedStats.attack)} · 방어력 ${Math.round(sharedStats.def)} · 최대 체력 ${Math.round(sharedStats.hp)}`;
 root.querySelector('[data-bag]').textContent=`가방 ${(sharedSave.bag||[]).filter(Boolean).length} / 30`;
 const list=root.querySelector('[data-equipment]'); list.textContent='';
 for(const slot of ['weapon','armor','helm','shield','ring','amulet']){
  const item=sharedSave.equip?.[slot]; const row=document.createElement('div'); row.className='profile-item';
  const label=document.createElement('span'); label.textContent=SLOTS[slot].name;
  const value=document.createElement('b'); value.textContent=item?itemTitle(item):'없음';
  row.append(label,value); list.append(row);
 }
}
renderSharedProfile();

// 시작 장소가 마을이므로 업데이트 확인과 안전한 자동 적용도 마을에서 처리한다.
const updateNotice = document.querySelector('#updateNotice');
startAutoUpdate({
 safeToReload: () => true,
 beforeReload: () => Save.flush(),
 onAvailable: version => { if(updateNotice){updateNotice.textContent=`업데이트 ${version} 적용 준비 중…`;updateNotice.style.display='block';} },
 onApplying: () => { if(updateNotice){updateNotice.textContent='새 버전을 적용하고 있어요…';updateNotice.style.display='block';} }
});

const canvas=document.querySelector('#town'), loadText=document.querySelector('#loadText');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171b24);scene.fog=new THREE.FogExp2(0x171b24,.012);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,180);
scene.add(new THREE.HemisphereLight(0x9caecb,0x30251c,1.55));
const moon=new THREE.DirectionalLight(0xa9b9d4,2.0);moon.position.set(-25,35,18);scene.add(moon);
const fill=new THREE.DirectionalLight(0xffc98a,.55);fill.position.set(15,12,-20);scene.add(fill);
const mat=(color,rough=.85,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const stone=mat(0x55565a), darkStone=mat(0x303238), timber=mat(0x34251d), timber2=mat(0x60432c), plaster=mat(0x9b8970), plaster2=mat(0x71685d), roof=mat(0x303943,.92), roof2=mat(0x41474b), iron=mat(0x252a30,.48,.65), gold=mat(0xa47a3c,.48,.45), glass= new THREE.MeshStandardMaterial({color:0xffb45d,emissive:0xd76a19,emissiveIntensity:1.3,roughness:.3}), water=new THREE.MeshStandardMaterial({color:0x526a72,metalness:.45,roughness:.22});
const boxGeo=new THREE.BoxGeometry(1,1,1);
function box(parent,m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cyl(parent,m,x,y,z,r1,r2,h,n=8){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
function sphere(parent,m,x,y,z,r){const o=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o}
function beam(parent,a,b,r,m){const d=new THREE.Vector3().subVectors(b,a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.castShadow=true;parent.add(o);return o}
function roofPanel(parent,verts,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts.flatMap(v=>v.toArray()),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:m.color,roughness:.94,side:THREE.DoubleSide}));o.castShadow=true;o.receiveShadow=true;parent.add(o)}
function label(parent,text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#160f0bdc';ctx.fillRect(8,8,496,112);ctx.strokeStyle='#b28b51';ctx.lineWidth=5;ctx.strokeRect(10,10,492,108);ctx.fillStyle='#f0d5a0';ctx.font='bold 48px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.set(4.5,1.12,1);parent.add(s)}
function building(name,x,z,w,d,h,kind='house'){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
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
 if(kind==='inn'){box(g,timber2,0,h+1.1,d/2+.5,2.1,.18,.12);label(g,'THE LAST EMBER',0,h+2.1,d/2+.7);}
 return g;
}
// ground and paved lanes
box(scene,mat(0x25282b),0,-.35,0,92,.7,92);
const roadMat=mat(0x55504a), edgeMat=mat(0x37383a);
box(scene,edgeMat,0,.015,0,15,.06,82);box(scene,roadMat,0,.05,0,12,.08,80);
box(scene,edgeMat,0,.02,0,80,.06,14);box(scene,roadMat,0,.055,0,78,.08,11);
// cobbles, deliberately varied
const cobbleM=[mat(0x68615a),mat(0x777067),mat(0x4b4b4b),mat(0x5a5550)];
for(let z=-37;z<=37;z+=2.1)for(let x=-36;x<=36;x+=2.1){if(Math.abs(x)<6.5||Math.abs(z)<5.8)continue;const o=box(scene,cobbleM[(Math.abs(Math.round(x*7+z*11)))%4],x,.13,z,1.65,.14,1.55);o.rotation.y=((x*13+z*7)%7)*.025;}
for(let z=-34;z<34;z+=3.4)for(let x=-4.8;x<=4.8;x+=3.2){const o=box(scene,cobbleM[(Math.abs(Math.round(x+z)))%4],x,.15,z,2.7,.12,2.5);o.rotation.y=(z%3)*.035;}
// perimeter defensive walls, gate opening at south
for(const x of [-43,43]){box(scene,stone,x,3,0,2.4,6,88);for(let z=-40;z<=40;z+=8){box(scene,darkStone,x,6.5,z,3.3,1.1,3.3);cyl(scene,stone,x,7.3,z,1.15,.95,1.1,6);}}
for(const z of [-43,43]){if(z===-43){box(scene,stone,0,3,z,88,6,2.4)}else{box(scene,stone,-27,3,z,34,6,2.4);box(scene,stone,27,3,z,34,6,2.4);}}
function tower(x,z){cyl(scene,stone,x,3.4,z,3.3,3.7,6.8,10);cyl(scene,darkStone,x,7,z,3.6,3.2,.7,10);const r=cyl(scene,roof,x,8.7,z,3.2,.2,3.2,10);r.position.y=8.7;}
tower(-43,-43);tower(43,-43);tower(-43,43);tower(43,43);
// gatehouse
for(const x of [-9,9]){box(scene,darkStone,x,4, -43,5,8,7);box(scene,stone,x,8.2,-43,6,.9,8);cyl(scene,roof,x,9.2,-43,3.2,.25,2.2,8);}
box(scene,timber,0,6,-43,13,1,1.1);label(scene,'ASHEN GATE',0,8.1,-39.2);
// buildings arranged around the square
building('BLACKSMITH',-23,-17,12,10,7,'smith');
building('LAST EMBER INN',22,-18,13,11,7,'inn');
building('TRADER',-23,17,11,10,6,'house');
building('STOREHOUSE',22,17,12,10,6,'house');
building('CHAPEL',0,32,13,10,8,'chapel');
// central fountain
const fountain=new THREE.Group();fountain.position.set(0,0,0);scene.add(fountain);
cyl(fountain,darkStone,0,.35,0,4.4,4.8,.7,12);cyl(fountain,stone,0,.72,0,3.9,4.1,.25,12);cyl(fountain,water,0,.9,0,3.45,3.45,.12,16);cyl(fountain,stone,0,1.6,0,.65,.8,1.5,8);cyl(fountain,gold,0,2.5,0,.95,.25,.35,8);sphere(fountain,water,0,2.95,0,.45);
for(let i=0;i<4;i++){const a=i*Math.PI/2;cyl(fountain,stone,Math.cos(a)*3.6,.95,Math.sin(a)*3.6,.3,.3,.45,8);}
// stalls, crates and canvas awnings
function stall(x,z,color){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);for(const xx of [-1.7,1.7])for(const zz of [-1,1])box(g,timber,xx,1.7,zz,.16,3.4,.16);box(g,timber2,0,1.25,0,4, .25,2.5);box(g,mat(color),0,3.15,0,4.4,.18,2.9);for(let i=0;i<5;i++)box(g,i%2?plaster:mat(color),-1.8+i*.9,2.5,0,.88,1.25,2.55);return g;}
stall(-10,-17,0x7d3027);stall(10,17,0x4c5960);stall(10,-17,0x76613d);
function tree(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(g,timber,0,2,0,.38,.55,4,7);for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.IcosahedronGeometry(2.3-i*.25,1),mat(i===1?0x394a3d:0x2b3d35));c.position.set((i-1)*.8,4.1+i*.9,0);c.scale.set(1,1.15,1);c.castShadow=true;g.add(c);}return g;}
for(const [x,z] of [[-34,-30],[34,-30],[-35,28],[35,29],[-13,35],[14,35]])tree(x,z);
// lamps, warm light pools
function lamp(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(g,iron,0,2.1,0,.12,.18,4.2,8);box(g,iron,0,4.2,0,.8,.15,.8);cyl(g,gold,0,4.65,0,.45,.35,.75,8);sphere(g,glass,0,4.7,0,.28);const l=new THREE.PointLight(0xffa45b,85,14,2);l.position.set(x,4.8,z);scene.add(l);}
for(const [x,z] of [[-7,-28],[7,-28],[-7,28],[7,28],[-30,0],[30,0],[-18,0],[18,0]])lamp(x,z);
// existing game props reused from assets/models
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
const propFiles=['env_brazier.glb','env_stone-column.glb','env_wine_barrel_01.glb','env_wooden_crate_01.glb','env_wooden_crate_02.glb','env_wooden_bucket_01.glb','env_tree_stump_01.glb','env_rock_moss_set_01.glb'];
const propPositions={
 'env_brazier.glb':[[-16,-6],[16,-6],[-16,8],[16,8]],
 'env_stone-column.glb':[[-31,-5],[31,-5],[-31,7],[31,7]],
 'env_wine_barrel_01.glb':[[-25,-10],[-24,-9],[25,-10],[25,9]],
 'env_wooden_crate_01.glb':[[-26,20],[-24,20],[24,20]],
 'env_wooden_crate_02.glb':[[23,22],[-24,19]],
 'env_wooden_bucket_01.glb':[[-20,-13],[20,-13]],
 'env_tree_stump_01.glb':[[-34,-25],[34,25]],
 'env_rock_moss_set_01.glb':[[-37,0],[37,0],[-35,18],[35,-18]]
};
async function loadProps(){for(const f of propFiles){try{const gltf=await loader.loadAsync('assets/models/'+f);for(const [x,z] of propPositions[f]||[]){const o=gltf.scene.clone(true);o.position.set(x,0,z);o.scale.setScalar(f.includes('rock')?1.35:1);scene.add(o);}}catch(e){console.warn('Prop skipped',f,e);}}}
let hero=null,heroMixer=null,heroActions={},heroAction='';async function loadHero(){try{const gltf=await loader.loadAsync('assets/models/hero_knight.glb');hero=gltf.scene;hero.scale.setScalar(1.05);hero.position.set(0,0,-34);hero.rotation.y=Math.PI;scene.add(hero);heroMixer=new THREE.AnimationMixer(hero);const pick=(name)=>gltf.animations.find(c=>c.name.toLowerCase()===name)||gltf.animations.find(c=>c.name.toLowerCase().includes(name));for(const name of ['idle','walk','run']){const clip=pick(name);if(clip)heroActions[name]=heroMixer.clipAction(clip);}playHero('idle');}catch(e){console.warn('Knight model unavailable',e);}}function playHero(name){if(!heroActions[name]||heroAction===name)return;const next=heroActions[name];next.reset().fadeIn(.18).play();if(heroAction&&heroActions[heroAction])heroActions[heroAction].fadeOut(.18);heroAction=name;}
const target=new THREE.Vector3(0,1.25,-34);let yaw=0,pitch=.34,dist=7.2,drag=false,lastX=0,lastY=0;
function updateCamera(){const h=dist*Math.cos(pitch);camera.position.set(target.x+Math.sin(yaw)*h,target.y+dist*Math.sin(pitch),target.z+Math.cos(yaw)*h);camera.lookAt(target);}
updateCamera();
const keys=new Set();addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));
const touchMove=new THREE.Vector2();let stickId=null,stickX=0,stickY=0,lookId=null,lookX=0,lookY=0;
const stick=document.querySelector('#stick'),knob=document.querySelector('#knob');
if(stick){stick.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stickX=e.clientX;stickY=e.clientY;stick.setPointerCapture(e.pointerId);stick.classList.add('on');});}
addEventListener('pointermove',e=>{if(e.pointerId===stickId){let dx=e.clientX-stickX,dy=e.clientY-stickY;const d=Math.hypot(dx,dy),max=48;if(d>max){dx*=max/d;dy*=max/d;}touchMove.set(dx/max,dy/max);knob.style.transform=`translate(${dx}px,${dy}px)`;return;}if(e.pointerId===lookId){yaw-=(e.clientX-lookX)*.0042;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lookY)*.0042,.12,.9);lookX=e.clientX;lookY=e.clientY;return;}if(drag){yaw-=(e.clientX-lastX)*.004;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastY)*.003,.12,.9);lastX=e.clientX;lastY=e.clientY;}});
const endPointer=e=>{if(e.pointerId===stickId){stickId=null;touchMove.set(0,0);stick.classList.remove('on');knob.style.transform='';}if(e.pointerId===lookId)lookId=null;if(e.pointerType==='mouse')drag=false;};
addEventListener('pointerup',endPointer);addEventListener('pointercancel',endPointer);
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){drag=true;lastX=e.clientX;lastY=e.clientY;}else if(e.clientX>innerWidth*.48){lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;}});
canvas.addEventListener('wheel',e=>{dist=THREE.MathUtils.clamp(dist+e.deltaY*.012,5,12);updateCamera();},{passive:true});
const obstacles=[[-23,-17,6.9,5.9],[22,-18,7.4,6.4],[-23,17,6.4,5.9],[22,17,6.9,5.9],[0,32,7.4,5.9]];
const trees=[[-34,-30],[34,-30],[-35,28],[35,29],[-13,35],[14,35]];
function blocked(x,z){if(x < -39||x>39||z < -39||z>39)return true;if(obstacles.some(([bx,bz,rx,rz])=>Math.abs(x-bx)<rx&&Math.abs(z-bz)<rz))return true;if(Math.hypot(x,z)<4.9)return true;return trees.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<1.5);}
const moveForward=new THREE.Vector3(),moveRight=new THREE.Vector3(),moveDir=new THREE.Vector3(),nextPos=new THREE.Vector3();
function move(dt){if(!hero)return;let x=0,y=0;if(keys.has('KeyW')||keys.has('ArrowUp'))y+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))y-=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))x-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))x+=1;if(touchMove.lengthSq()>.02){x=touchMove.x;y=-touchMove.y;}const moving=x*x+y*y>.015;if(moving){moveForward.set(-Math.sin(yaw),0,-Math.cos(yaw));moveRight.set(Math.cos(yaw),0,-Math.sin(yaw));moveDir.copy(moveForward).multiplyScalar(y).addScaledVector(moveRight,x).normalize();const speed=5.2;nextPos.copy(hero.position).addScaledVector(moveDir,speed*dt);if(!blocked(nextPos.x,hero.position.z))hero.position.x=nextPos.x;if(!blocked(hero.position.x,nextPos.z))hero.position.z=nextPos.z;hero.rotation.y=Math.atan2(moveDir.x,moveDir.z);playHero('walk');}else playHero('idle');target.set(hero.position.x,1.25,hero.position.z);updateCamera();if(heroMixer)heroMixer.update(dt);}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
let last=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;move(dt);renderer.render(scene,camera);}requestAnimationFrame(animate);
(async()=>{loadText.textContent='거리와 건물 배치 중…';await loadProps();loadText.textContent='기사 배치 중…';await loadHero();document.querySelector('#loading').style.display='none';})();
