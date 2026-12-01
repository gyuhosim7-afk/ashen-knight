# Ashen Knight — 새 대화 시작 안내

**이 파일을 먼저 읽고 시작하세요.**

## 주인
- 코딩을 하지 않는 한국 사용자예요. 짧고 쉬운 한국어로 답하세요.
- 결과는 그림이나 스크린샷으로 보여주세요.

## 만들 게임
- **디아블로식 기사 게임**이에요. 위에서 비스듬히 내려다보는 시점이고, 칼로 베면서 던전 층을 내려가요. 장비를 줍는 재미가 있어요.
- 웹 게임으로 만들어요(Three.js). GitHub Pages로 배포하고, 모바일 조작이 필수예요.
- 자매 게임은 `gyuhosim7-afk/arcane-tower`(폴더 `arcane3d/`)예요. 그 게임은 그대로 두고, 이 저장소에서 따로 만들어요.
- 아케인 타워의 코드를 참고하거나 가져다 쓸 수 있어요. 무엇을 가져올지는 주인도 아직 정하지 않았어요. 주인은 "비슷하게 할 것 같다"고 했어요.
  - `arcane3d/src/models.js`: glb 불러오기, 동작 재생, 어두운 셰이더
  - `arcane3d/src/account.js` + `server/`: Cloudflare Worker 계정과 저장
  - `arcane3d/src/main.js`: 모바일 조이스틱, 누르고 있으면 공격하는 버튼
  - 장비 등급과 강화 시스템

## 아직 정하지 않은 것 (주인에게 물어볼 것)
1. **주인공 기사 모델**
   - A: KayKit 기사 (CC0). 동작이 다 있지만 귀여운 느낌이에요.
   - B: S3 Unholy Knight. 분위기는 맞지만 뼈대가 없어요.
   - C: A로 시작하고 나중에 B로 바꾸기. 추천안이에요.
2. **뼈대 넣는 방법** (Sotudios와 Veyr 모델은 뼈대와 동작이 없어요)
   - 방법 1: 자동으로 뼈대 넣기
   - 방법 2: 주인이 Mixamo에서 "With Skin"으로 뼈대를 넣어서 보내기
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
- **Sotudios 5팩: CC BY 4.0.** 게임 안 크레딧에 반드시 적어야 해요. 문구는 `CREDITS.md`에 있어요.
- **Veyr (Cinder Gate Assets):** 게임에 쓰는 건 괜찮아요. 원본 파일을 에셋 팩으로 재배포하는 건 금지예요. AI 학습에 쓰는 것도 금지예요.
- **흑룡 (BGE Dragon 2.5, 3DHaupt):** 무료예요.
- 커밋 메시지나 저장소 파일에 모델 ID를 적지 마세요. 사용자 이메일은 비공개예요.
