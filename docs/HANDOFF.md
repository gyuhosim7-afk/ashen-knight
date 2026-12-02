# Ashen Knight — 새 대화 시작 안내

**이 파일과 `docs/MASTER_PROMPT.md`(전체 작업 계획, 단계별 런칭 규칙)를 먼저 읽고 시작하세요.**

## 주인
- 코딩을 하지 않는 한국 사용자예요. 짧고 쉬운 한국어로 답하세요.
- 결과는 그림이나 스크린샷으로 보여주세요.

## 만들 게임
- **디아블로식 기사 게임**이에요. 위에서 비스듬히 내려다보는 시점이고, 칼로 베면서 던전 층을 내려가요. 장비를 줍는 재미가 있어요.
- 웹 게임으로 만들어요(Three.js). GitHub Pages로 배포해요. **노트북(키보드·마우스) 중심**이고, 모바일 터치는 있으면 좋지만 필수가 아니에요(주인이 정함).
- 자매 게임은 `gyuhosim7-afk/arcane-tower`(폴더 `arcane3d/`)예요. 그 게임은 그대로 두고, 이 저장소에서 따로 만들어요.
- 아케인 타워의 코드를 참고하거나 가져다 쓸 수 있어요. 무엇을 가져올지는 주인도 아직 정하지 않았어요. 주인은 "비슷하게 할 것 같다"고 했어요.
  - `arcane3d/src/models.js`: glb 불러오기, 동작 재생, 어두운 셰이더
  - `arcane3d/src/account.js` + `server/`: Cloudflare Worker 계정과 저장
  - `arcane3d/src/main.js`: 모바일 조이스틱, 누르고 있으면 공격하는 버튼
  - 장비 등급과 강화 시스템

## 아직 정하지 않은 것 (주인에게 물어볼 것)
1. ~~주인공 기사 모델~~ → **정해짐: S3 타락 기사.** 아래 "주인공 기사" 참고.
2. ~~뼈대 넣는 방법~~ → **정해짐: 주인이 Mixamo에서 직접 넣음.** 몹은 아직 뼈대 없음(두 발 몹부터 같은 방법으로 넣을 예정).
3. **몹과 보스를 어느 층에 둘지**: 아래 목록을 보여주고 주인이 고르게 하세요.

## 만드는 순서 (주인과 합의한 것)
1. 맛보기판: 기사가 걷고 베고 막기, 몹 3~4종, 던전 1층
2. 몹과 보스 전부 배치, 층 여러 개
3. 장비, 레벨, 스킬
4. 계정과 저장, 모바일 조작 다듬기

## 모델 (`assets/models/`)
- 모두 **키 1.0, 발바닥이 y=0, 가운데 정렬**이에요. 게임에서는 원하는 키로 크기를 바꿔 쓰세요.
- 면 수는 최대 15,000이고, 텍스처는 1024 jpeg예요. meshopt로 압축했어요. GLTFLoader에 MeshoptDecoder가 필요해요.
- 뼈대나 동작은 없고 T자 자세예요. 예외로 `dragon_black.glb`는 동작이 들어 있어요.
- 미리보기 그림: `docs/all_models.jpg` (S번호와 V번호가 아래 표와 같아요)

| 번호 | 파일 | 이름 |
|---|---|---|
| S1–S5 | corrupted_the-blight / the-corruptor / unholy-knight / warpstone-golem / withered-elf | 역병, 타락자, 타락 기사, 타락 골렘, 타락 엘프 |
| S6–S10 | inferno_ash-imp / flame-devil / horned-abyssal / the-archfiend / the-depth-guardian | 재 임프, 화염 악마, 뿔 악마, 대악마, 심연 수호자 |
| S11–S15 | cryptids_gloamwolf / hunger-wendigo / hurberus / shadeclaw / vampyr | 황혼 늑대, 웬디고, 허버러스, 그림자 발톱, 뱀파이어 |
| S16–S20 | undead_chainwraith / necromancer / ossuary-legionary / rotwalker / the-unborn | 사슬 망령, 네크로맨서, 해골 군단병, 썩은 보행자, 언본 |
| S21–S25 | fallen_blind-seraph / broken-cherub / burning-reliquary / lucifer-avatar / the-apostate | 눈먼 세라프, 부서진 천사, 불타는 성물, 루시퍼 화신, 배교자 |
| V1–V7 | veyr_sol_brute / duelliste / eclaireur / elite / explosif / tireur / varkhun | 돌늑대, 결투가, 정찰병, 골렘, 폭탄, 사수, 바르쿤(보스) |
| V8–V14 | veyr_volant_chauve / corbeau / lanterne / meduse / papillon / raie / scarabee | 박쥐, 까마귀, 랜턴 영혼, 해파리, 나방, 가오리, 풍뎅이 (공중) |
| 용 | dragon_black (동작 포함), dragon_smaug | 흑룡, 스마우그 |
| 기타 | stone-golem, ogre_blue | 돌 골렘, 블루 오우거 (AI로 만들고 색을 입힌 것) |

주인은 몹을 **위의 받은 모델과 용 2마리**로 꾸리기로 했어요.

## 장비·소품 모델 (`assets/models/`, 72종)
- **실제 크기(미터)** 그대로예요. 발바닥(바닥면)이 y=0, 가운데 정렬. 위 몹 모델처럼 키 1.0으로 맞추지 않았어요.
  - 검·도끼·망치 길이 1.15~1.25m, 투구 높이 0.42m, 방패 높이 1.0m
- 면 수 최대 14,000, 텍스처 jpeg(무기 512, 나머지 1024), meshopt 압축. 뼈대 없음(움직이지 않는 물건).
- 미리보기: `docs/items_models.jpg`(무기·갑옷), `docs/props_models.jpg`(소품)

| 파일 앞머리 | 내용 |
|---|---|
| `weapon_dark-blade-01~05` | 어둠의 검 5종 |
| `weapon_sigil-sword-06~10` | 문양 검 5종 (빛나는 칼날) |
| `weapon_relic-battle-axe-01~05` | 유물 도끼 5종 |
| `weapon_runic-war-hammer-01~05` | 룬 망치 5종 |
| `armor_forged-helm-01~09` | 투구 9종 |
| `armor_runic-shield-01~09` | 방패 9종 |
| `prop_cryptids_*` (4) | 피 묻은 의자, 눈 토템, 나무 판자, 뿔 더미 → 3막 숲 |
| `prop_corrupted_*` (5) | 가시 덩굴, 독 점액, 폐허, 돌 용 조각, 갈라진 촉수 → 4막 성채 |
| `prop_fallen_*` (6) | 금 성배, 돌 날개, 저주 책, 성물함, 금 구슬, 가시 고리 → 6막 성당 |
| `prop_inferno_*` (4) | 가마솥, 불꽃 수정, 흑요석 덩어리, 불 바닥원 → 5막 지옥 |
| `prop_ones-before_*` (4) | 석탄 잔해, 부서진 짐, 뼈 무더기, 쓰러진 기사 → 어느 막이든 |
| `prop_summoners_*` (11) | 마법진 바닥 6종, 오벨리스크 4종, 왕좌 → 보스방·웨이포인트 |

- 원본 zip(약 2.8GB)은 너무 커서 저장소에 넣지 않았어요. 주인의 구글 드라이브 '심연 기사' 폴더에 있어요.

## 원본
- **원본은 `raw-assets` 브랜치에 있어요.** 받은 파일을 하나도 바꾸지 않고 그대로 보관했어요(약 519MB).
- 받아오기: `git fetch --depth 1 origin raw-assets` → `git checkout FETCH_HEAD -- raw/<폴더>`
- 디테일이 더 필요하면 원본에서 다시 줄이세요. 줄이는 방법:
  1. FBXLoader로 불러와요.
  2. map과 normalMap만 살려서 MeshStandardMaterial로 바꿔요(metalness 0).
  3. GLTFExporter로 glb를 만들어요.
  4. gltf-transform으로 처리해요. NORMAL 속성을 지우고 → weld → simplify(error 0.05, lockBorder false) → normals → 텍스처 jpeg로 압축 → meshopt.
- Sotudios 모델의 원래 PBR 텍스처는 FBX 안에 들어 있어요. 들어 있는 건 basecolor와 normal이에요.

## 라이선스 (반드시 지키기)
- **Sotudios 5팩 + 무기·갑옷·소품 팩: CC BY 4.0.** 게임 안 크레딧에 반드시 적어야 해요. 문구는 `CREDITS.md`에 있어요.
- **Veyr (Cinder Gate Assets):** 게임에 쓰는 건 괜찮아요. 원본 파일을 에셋 팩으로 재배포하는 건 금지예요. AI 학습에 쓰는 것도 금지예요.
- **흑룡 (BGE Dragon 2.5, 3DHaupt):** 무료예요.
- 커밋 메시지나 저장소 파일에 모델 ID를 적지 마세요. 사용자 이메일은 비공개예요.


## 주인공 기사 (정해짐)
- **S3 타락 기사**예요. `assets/models/hero_knight.glb`(1.4MB)가 뼈대와 동작이 들어간 게임용 파일이에요. 원본 `corrupted_unholy-knight.glb`는 뼈대 없는 T자 자세예요.
- 뼈대는 Mixamo(65개, `mixamorig` 이름). 동작은 Mixamo **Pro Sword And Shield Pack**에서 12개만 골랐어요(제자리, 엉덩이 앞뒤 이동 제거).
  `idle, walk, run, block, block_idle, slash, slash_3, attack_3, impact_2, death, power_up, kick`
- 구르기는 Mixamo `Stand To Roll`(`roll`, 2.37초)이에요. 게임에서는 0.1~1.7초 구간만 3.3배속으로 0.5초에 재생해요(`src/main.js`).
- 칼은 오른손 뼈, 방패는 왼쪽 아래팔 뼈에 붙였어요(`src/knight.js`). T자 자세 기준으로 방향을 계산해요.
- 베기 3연타(`src/main.js`의 `ATTACKS`)는 동작 안의 초 단위로 타격 시점(`hit`)을 적어뒀어요. 칼이 가장 빠른 순간을 재서 정한 값이에요.
- Mixamo에 올린 원본 파일: `mixamo/knight_for_mixamo.zip` (OBJ+텍스처, 키 1.8m).

## 지금 돌아가는 맛보기판
- `index.html` + `src/` (main, knight, dungeon, style). 서버만 있으면 돼요: `python3 -m http.server` 후 브라우저로 열기.
- 조작: PC는 WASD, 클릭/J 베기, 우클릭/K 막기, Space 구르기. 모바일은 왼쪽 화면 드래그 + 오른쪽 버튼.
- 몹 4종(썩은 보행자, 해골 군단병, 황혼 늑대, 재 임프)은 뼈대 없이 코드로 흔들어요.
- 바닥·벽은 Poly Haven CC0 재질(`assets/textures/`).

## 몹 뼈대 자동으로 넣기 (Mixamo 없이)
- 사람 모양(T자 자세) 몹은 **기사 뼈대와 동작을 몹 크기에 맞춰 입히는** 방식으로 뼈대를 넣어요. Mixamo에 올릴 필요가 없어요.
  - `tools/rig_mob.html`: 몹 glb 하나를 받아 기사 뼈대 위치를 몹 몸에 맞추고, 가까운 뼈 3개에 거리 반비례로 가중치를 줘요. 동작(`idle, walk, run, slash, attack_3, impact_2, death`)은 기사 것을 그대로 쓰고 엉덩이 높이만 비율로 맞춰요.
  - 쓰는 법: 저장소 루트를 웹 서버로 열고 `rig_mob.html?mob=파일이름.glb`를 브라우저로 열면 `window.GLB`(base64)가 나와요. `tools/save_glb_from_page.js`가 Playwright로 이를 파일로 저장해요. 그다음 `gltf-transform`으로 resample, prune, jpeg, meshopt 순서로 줄여요.
  - 경로(`/repo_root/assets/models/`, `/tools/node_modules/three`)는 만든 환경 기준이라 필요하면 고치세요.
- 만든 것: `rig_undead_rotwalker`, `rig_undead_ossuary-legionary`, `rig_cryptids_gloamwolf`, `rig_inferno_ash-imp` (각 1~1.4MB, 키 1.8m). 게임의 `Enemy`가 이 동작을 써요. 공격은 `slash`를 쓰고 타격 순간(동작 0.58초)을 `wind` 시간에 맞춰요.
- 망토·날개가 큰 몹(천사, 뱀파이어, 네크로맨서 등)은 자동 가중치가 어색할 수 있어요. 그때만 Mixamo로 하고, 올릴 파일은 이렇게 만들어요: 용접한 glb를 OBJ+MTL+jpg로 바꿔 zip(키 1.8m).
- 사람 모양이 아닌 몹(늑대형, 두꺼비, 폭탄, 박쥐, 까마귀, 해파리, 나방, 가오리, 풍뎅이, 스마우그)은 코드로 흔들어요.

### 몹 동작 묶음 (Mixamo, 기사로 받음)
- 칼·방패: `assets/models/hero_knight.glb`의 동작 그대로.
- 도끼·망치: `tools/anim_libs/axe_lib.glb` (Pro Melee Axe Pack에서 11개: `axe_idle, axe_walk_forward, axe_run_forward, axe_melee_attack_downward(타격 0.8초), axe_melee_attack_horizontal(1.0초), axe_melee_attack_backhand, axe_melee_attack_360_high, axe_melee_combo_attack_ver_1, axe_react_large_gut, axe_taunt_battlecry, axe_block_idle`). 이 팩엔 죽기가 없어서 기사 `death`를 씀.
- 마법: `tools/anim_libs/mag_lib.glb` (Pro Magic Pack에서 9개: `mag_idle, mag_walk_forward, mag_run_forward, mag_1h_magic_attack_01(시전 0.8초), mag_2h_magic_attack_01(1.1초), mag_2h_cast_spell_01, mag_2h_magic_area_attack_01, mag_react_large_from_front, mag_react_death_backward`).
- `rig_mob.html?mob=파일.glb&lib=묶음.glb&map=idle:axe_idle,slash:axe_melee_attack_downward,...` 처럼 게임 이름(왼쪽)에 묶음 동작(오른쪽)을 연결해요. 게임 몹은 `idle, walk, run, slash(공격), impact_2(맞기), death`를 써요. `ENEMY_TYPES`의 `hitT`는 `slash` 동작의 타격 순간(초).
- 지금 게임 몹: 썩은 보행자·해골 군단병(검), 타락 천사=배교자(빛나는 검), 뿔 악마(도끼), 심연 수호자(망치), 황혼 늑대(칼 동작, 맨손), 재 임프·네크로맨서(마법탄).
- 좀비: `tools/anim_libs/zom_lib.glb` (Scary Zombie Pack에서 8개: `zom_idle, zom_walk, zom_run, zom_attack(타격 1.0초), zom_biting, zom_scream, zom_death, zom_dying`). 맞기 동작이 없어서 마법 팩 `mag_react_large_from_front`를 씀.
- 괴물: `tools/anim_libs/mut_lib.glb` (Creature Pack에서 8개: `mut_idle, mut_walking, mut_run, mut_swiping(1.25초), mut_punch(0.3초), mut_jump_attack, mut_roaring, mut_dying`). 맞기는 마법 팩 것.
- `rig_mob.html`의 `lib`는 쉼표로 여러 개를 줄 수 있어요(예: `lib=zom_lib.glb,mag_lib.glb`).
- 지금 배정: 썩은 보행자=좀비, 황혼 늑대=괴물, 재 임프·네크로맨서=마법, 뿔 악마·심연 수호자=도끼, 해골 군단병·타락 천사=칼.
- 받은 원본 팩 zip(Pro Sword And Shield, Pro Melee Axe, Pro Magic, Scary Zombie, Creature, Stand To Roll)은 저장소에 없어요. 주인에게 있어요.

## 공개 주소
- https://gyuhosim7-afk.github.io/ashen-knight/ (GitHub Pages, `main` 브랜치 루트에서 배포. 주인이 켰고 열리는 것을 확인함)

## 시점과 조작 (L0.1부터)
- **배그식 3인칭**이에요. 캐릭터 뒤 어깨 너머 카메라(`src/main.js`의 `cam`: `pitch` 기울기, `dist` 거리, `shoulder` 어깨 쪽 이동, `height` 높이). 처음엔 위에서 내려다보는 시점이었는데 주인이 바꿨어요.
- 클릭하면 포인터 잠금으로 마우스 시점. WASD는 카메라 기준, 공격·막기는 카메라 정면(`aimDirection`)에 정면 ±35도 안의 몹 자동 보정.
- 벽은 모두 1.8m 높이예요(카메라가 돌아가서 한쪽만 낮출 수 없음). 카메라와 벽이 겹칠 수 있어 피치는 0.12 이상으로 제한해요.

## 장비 시스템 (L1, 진행 중)
- 데이터와 숫자: `src/data/items.js`(등급, 기본 장비, 옵션, 유니크, 드롭 확률, 능력치 계산). 저장: `src/core/save.js`(지금은 localStorage, 계정 저장은 `Save.remote`에 연결). 화면: `src/items/inventory.js`(I키), 바닥·상자: `src/items/loot.js`.
- 아이템은 `{id, baseId, slot, rarity, ilvl, name, affixes:[{k,v}], up}`. 기본값(공격력, 방어력 등)은 `baseOf(item)`에서 가져와요.
- 공격 피해 = 동작의 `dmg` × 공격력/10. 시작 장비(녹슨 장검 5 + 기본 5)가 공격력 10이에요.
- 두 손 무기(`twoHand`)는 `TWO_HAND` 공격표와 `tools/anim_libs/axe_lib.glb` 동작을 써요(`setHands`).
- 모델은 장비가 바뀔 때 `getModel`로 하나씩 불러와요(처음에 20개를 다 받지 않음).
- 아직 없음: 강화(`up` 값은 이미 있고 능력치에 +10%씩 반영), 마을, 계정 저장, 투구·갑옷의 보이는 모습.

## 던전 짓는 법 (L0.2부터)
- `src/dungeon.js`: 칸 3m, 방과 복도를 만들고 `buildMeshes(d, M)`이 칸마다 바닥 타일, 칸 가장자리마다 벽, 꼭짓점마다 기둥을 놓아요. 4칸씩 묶어서(InstancedMesh) 화면 밖은 그리지 않아요.
- 조각은 `dk_floor.glb`(floor_tile, pillar, stairs, pedestal), `dk_walls.glb`(wall, doorway), `dk_wallprops.glb`(wall_torch, wall_shield, torch), `dk_props.glb`(bookshelf, table, stool, potion_hp, potion_mana). 이름으로 찾아요. 아직 안 쓴 조각: doorway, stairs, pedestal, 책장·탁자·의자·포션.
- 조각 변환 방법: Unity용 FBX를 `FBXLoader`로 읽어 cm는 ×0.01, 발바닥 y=0, 가운데 정렬, 텍스처 TGA→jpg 1024, 벽은 면 수를 40%로 줄임(`gltf-transform simplify`). 원본 zip은 주인 드라이브에 있어요.
- 벽 구멍: 벽·기둥·벽횃불 재질에 셰이더를 넣어, 카메라와 캐릭터를 잇는 선 가까이는 점점이 사라져요(`cut` 유니폼).
- 던전 분위기는 `src/dungeon.js`의 `SKIN`(셰이더)에서 정해요: 돌 질감 섞기(0.62), 얼룩 6종의 색·세기·크기(`vec3 moss/dirt/...`와 `smoothstep` 값), 전체 밝기(`col *= 0.8`). 숫자를 바꾸면 분위기가 바뀌어요. 질감 파일은 `assets/textures/ph_floor.jpg, ph_wall.jpg`.
