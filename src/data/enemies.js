// 몹 종류와 수치. 숫자를 고치려면 이 파일만 보면 돼요.
// hp/dmg는 1층 기준(층마다 hp +25%, 피해 +33%). speed는 m/s, cd는 공격 사이 쉬는 시간(초).
// moves = 쓸 수 있는 공격 패턴(src/data/moves.js). ranged = 거리를 벌리고 싸우는 몹. heavy = 정예(출구 수호방 전용).
// 뼈대 몹은 1.8m 기준으로 h에 맞춰 키우고, 뼈대 없는 몹(Veyr)은 1m 기준. fly = 공중에 떠 있는 높이(m).
const U = 'rig_undead_', C = 'rig_cryptids_', K = 'rig_corrupted_', F = 'rig_fallen_', I = 'rig_inferno_';
export const ENEMY_TYPES = {
  // ── 1막(1~5층) 언데드: 잿빛 납골당 ──
  rotwalker: { file: U + 'rotwalker.glb', name: '썩은 보행자', h: 1.75, hp: 85, dmg: 22, speed: 1.7, r: 0.45, cd: 1.5, moves: ['zom_hit', 'zom_bite', 'zom_scream'] },
  legion: { weapon: 'weapon_dark-blade-03.glb', file: U + 'ossuary-legionary.glb', name: '해골 군단병', h: 1.95, hp: 106, dmg: 24, speed: 2.3, r: 0.5, cd: 1.6, moves: ['sw_slash', 'sw_combo', 'sw_heavy', 'sw_kick'] },
  necro: { file: U + 'necromancer.glb', name: '네크로맨서', h: 1.9, hp: 76, dmg: 24, speed: 2.0, r: 0.45, cd: 2.2, ranged: true, bolt: 0xa070ff, moves: ['mag_bolt', 'mag_nova', 'mag_blast'] },
  unborn: { file: U + 'the-unborn.glb', name: '태어나지 못한 자', h: 1.7, hp: 72, dmg: 22, speed: 2.1, r: 0.45, cd: 2.2, ranged: true, bolt: 0x8fd0ff, moves: ['mag_bolt', 'mag_bolt2', 'mag_blast'] },
  chainwraith: { file: U + 'chainwraith.glb', name: '사슬 망령', h: 2.3, hp: 210, dmg: 32, speed: 2.2, r: 0.6, cd: 1.9, heavy: true, moves: ['axe_horiz', 'axe_spin', 'axe_leap', 'axe_kick'] },
  // ── 2막(6~10층) 괴물: 황혼 숲 ──
  wolf: { file: C + 'gloamwolf.glb', name: '황혼 늑대', h: 1.6, hp: 68, dmg: 21, speed: 4.4, r: 0.45, cd: 1.1, moves: ['mut_swipe', 'mut_punch', 'mut_leap'] },
  wendigo: { file: C + 'hunger-wendigo.glb', name: '굶주린 웬디고', h: 2.0, hp: 100, dmg: 25, speed: 3.2, r: 0.5, cd: 1.5, moves: ['mut_swipe', 'mut_leap', 'mut_roar'] },
  shadeclaw: { file: C + 'shadeclaw.glb', name: '그림자 발톱', h: 1.8, hp: 80, dmg: 23, speed: 3.6, r: 0.45, cd: 1.2, moves: ['zom_hit', 'zom_bite', 'mut_leap'] },
  vampyr: { file: C + 'vampyr.glb', name: '흡혈귀', h: 1.85, hp: 95, dmg: 25, speed: 2.8, r: 0.45, cd: 1.4, moves: ['sw_slash', 'sw_slash5', 'sw_combo', 'sw_kick'] },
  lusth: { file: U + 'vampire-lusth.glb', name: '흡혈 귀부인', h: 1.8, hp: 88, dmg: 24, speed: 3.0, r: 0.45, cd: 1.4, ranged: true, bolt: 0xff4060, moves: ['mag_bolt', 'sw_slash5', 'sw_kick'] },
  hurberus: { file: C + 'hurberus.glb', name: '허버러스', h: 2.4, hp: 225, dmg: 34, speed: 2.4, r: 0.65, cd: 1.9, heavy: true, moves: ['mut_swipe', 'mut_punch', 'mut_roar', 'mut_leap'] },
  mutant: { file: 'rig_creature_mutant.glb', name: '뒤틀린 변이체', h: 2.3, hp: 235, dmg: 35, speed: 2.6, r: 0.65, cd: 1.9, heavy: true, moves: ['mut_swipe', 'mut_punch', 'mut_leap', 'mut_roar'] },
  // ── 3막(11~15층) 타락: 썩은 성채 ──
  blight: { file: K + 'the-blight.glb', name: '역병 덩어리', h: 1.9, hp: 98, dmg: 24, speed: 1.9, r: 0.5, cd: 1.5, moves: ['zom_hit', 'zom_bite', 'zom_scream'] },
  corruptor: { file: K + 'the-corruptor.glb', name: '타락시키는 자', h: 1.95, hp: 82, dmg: 25, speed: 2.1, r: 0.45, cd: 2.1, ranged: true, bolt: 0x70ff90, moves: ['mag_bolt', 'mag_bolt2', 'mag_nova'] },
  elf: { file: K + 'withered-elf.glb', name: '시든 엘프', h: 1.85, hp: 90, dmg: 25, speed: 3.0, r: 0.45, cd: 1.3, moves: ['sw_slash', 'sw_slash5', 'sw_combo', 'sw_kick'] },
  warpgolem: { file: K + 'warpstone-golem.glb', name: '뒤틀린 돌 골렘', h: 2.6, hp: 260, dmg: 38, speed: 1.8, r: 0.7, cd: 2.1, heavy: true, moves: ['axe_down', 'mut_punch', 'mut_roar'] },
  // ── 4막(16~20층) 타락 천사: 무너진 성소 ──
  apostate: { weapon: 'weapon_sigil-sword-08.glb', file: F + 'the-apostate.glb', name: '타락 천사', h: 2.05, hp: 119, dmg: 28, speed: 2.7, r: 0.5, cd: 1.4, moves: ['sw_slash', 'sw_combo', 'sw_heavy', 'sw_kick'] },
  seraph: { file: F + 'blind-seraph.glb', name: '눈먼 세라프', h: 2.0, hp: 90, dmg: 26, speed: 2.2, r: 0.5, cd: 2.0, ranged: true, bolt: 0xffe080, moves: ['mag_bolt', 'mag_nova', 'mag_blast'] },
  cherub: { file: F + 'broken-cherub.glb', name: '부서진 케루빔', h: 1.4, hp: 70, dmg: 22, speed: 2.6, r: 0.4, cd: 1.9, ranged: true, bolt: 0xfff0c0, moves: ['mag_bolt', 'mag_bolt2'] },
  reliquary: { file: F + 'burning-reliquary.glb', name: '불타는 성물함', h: 2.0, hp: 115, dmg: 28, speed: 2.0, r: 0.55, cd: 1.6, moves: ['axe_down', 'axe_horiz', 'axe_kick'] },
  lucifer: { file: F + 'lucifer-avatar.glb', name: '루시퍼의 화신', h: 2.5, hp: 268, dmg: 40, speed: 2.4, r: 0.65, cd: 1.8, heavy: true, moves: ['sw_slash', 'sw_heavy', 'sw_combo', 'axe_spin', 'mag_nova'] },
  // ── 5막(21~25층) 지옥: 불타는 심연 ──
  imp: { file: I + 'ash-imp.glb', name: '재 임프', h: 1.2, hp: 68, dmg: 21, speed: 2.8, r: 0.4, cd: 2.0, ranged: true, moves: ['mag_bolt', 'mag_blast'] },
  flamedevil: { file: I + 'flame-devil.glb', name: '불꽃 악마', h: 2.0, hp: 105, dmg: 27, speed: 3.2, r: 0.5, cd: 1.4, moves: ['mut_swipe', 'mut_punch', 'mut_leap'] },
  archfiend: { file: I + 'the-archfiend.glb', name: '대악마', h: 2.2, hp: 118, dmg: 29, speed: 2.4, r: 0.55, cd: 1.6, moves: ['axe_down', 'axe_combo', 'axe_leap'] },
  abyssal: { weapon: 'weapon_relic-battle-axe-02.glb', file: I + 'horned-abyssal.glb', name: '뿔 악마', h: 2.3, hp: 204, dmg: 37, speed: 2.2, r: 0.6, cd: 1.9, heavy: true, moves: ['axe_down', 'axe_spin', 'axe_combo', 'axe_kick'] },
  guardian: { weapon: 'weapon_runic-war-hammer-01.glb', file: I + 'the-depth-guardian.glb', name: '심연 수호자', h: 2.5, hp: 247, dmg: 42, speed: 1.9, r: 0.65, cd: 2.1, heavy: true, moves: ['axe_down', 'axe_spin', 'axe_leap'] },
  // ── 6막(26~30층) 보랏빛 틈(Veyr, 뼈대 없이 코드로 움직임) ──
  vbrute: { file: 'veyr_sol_brute.glb', name: '틈의 사냥개', h: 1.3, hp: 100, dmg: 26, speed: 3.6, r: 0.55, cd: 1.3, moves: ['body_bite', 'body_pounce'] },
  vscout: { file: 'veyr_sol_eclaireur.glb', name: '틈의 정찰자', h: 1.1, hp: 75, dmg: 22, speed: 4.6, r: 0.45, cd: 1.0, moves: ['body_bite', 'body_pounce'] },
  vduel: { file: 'veyr_sol_duelliste.glb', name: '틈의 결투가', h: 1.7, hp: 110, dmg: 28, speed: 2.8, r: 0.5, cd: 1.3, moves: ['body_bite', 'body_slam'] },
  vtoad: { file: 'veyr_sol_tireur.glb', name: '틈의 독두꺼비', h: 1.1, hp: 80, dmg: 24, speed: 2.0, r: 0.5, cd: 1.8, ranged: true, bolt: 0xc070ff, moves: ['body_spit'] },
  vbomb: { file: 'veyr_sol_explosif.glb', name: '틈의 폭탄', h: 0.9, hp: 68, dmg: 30, speed: 3.4, r: 0.4, cd: 0.5, bomb: true, moves: ['body_burst'] },
  vbat: { file: 'veyr_volant_chauve.glb', name: '틈의 박쥐', h: 1.0, hp: 70, dmg: 20, speed: 4.0, r: 0.4, cd: 1.1, fly: 1.4, moves: ['body_bite', 'body_pounce'] },
  vlantern: { file: 'veyr_volant_lanterne.glb', name: '떠도는 등불', h: 1.0, hp: 70, dmg: 22, speed: 2.2, r: 0.4, cd: 1.8, fly: 1.6, ranged: true, bolt: 0xffb060, moves: ['body_spit'] },
  vjelly: { file: 'veyr_volant_meduse.glb', name: '허공 해파리', h: 1.2, hp: 85, dmg: 24, speed: 1.8, r: 0.5, cd: 1.6, fly: 1.3, moves: ['body_bite', 'body_slam'] },
  vvarkhun: { file: 'veyr_sol_varkhun.glb', name: '바르쿤', h: 2.6, hp: 250, dmg: 38, speed: 2.4, r: 0.75, cd: 1.8, heavy: true, moves: ['body_bite', 'body_slam', 'body_pounce'] },
  velite: { file: 'veyr_sol_elite.glb', name: '틈의 정예', h: 2.2, hp: 220, dmg: 36, speed: 2.6, r: 0.6, cd: 1.6, heavy: true, moves: ['body_bite', 'body_slam', 'body_pounce'] },
};

// 5층마다 한 막(드라이브 몹 팩 하나씩). 31층부터는 처음 막부터 다시 돈다(층수만큼 더 세다).
export const ACTS = [
  { name: '잿빛 납골당', pool: ['rotwalker', 'rotwalker', 'legion', 'necro', 'unborn'], heavy: ['chainwraith'] },
  { name: '황혼 숲', pool: ['wolf', 'wolf', 'wendigo', 'shadeclaw', 'vampyr', 'lusth'], heavy: ['hurberus', 'mutant'] },
  { name: '썩은 성채', pool: ['blight', 'blight', 'corruptor', 'elf', 'elf'], heavy: ['warpgolem'] },
  { name: '무너진 성소', pool: ['apostate', 'apostate', 'seraph', 'cherub', 'reliquary'], heavy: ['lucifer'] },
  { name: '불타는 심연', pool: ['imp', 'imp', 'flamedevil', 'archfiend', 'archfiend'], heavy: ['abyssal', 'guardian'] },
  { name: '보랏빛 틈', pool: ['vbrute', 'vscout', 'vduel', 'vtoad', 'vbomb', 'vbat', 'vlantern', 'vjelly'], heavy: ['vvarkhun', 'velite'] },
];
export const FLOORS_PER_ACT = 5;
export const actIndex = floor => Math.floor((Math.max(1, floor) - 1) / FLOORS_PER_ACT) % ACTS.length;
export const actOf = floor => ACTS[actIndex(floor)];
// 이 막에서 쓰는 몹 파일·무기 파일(이 막에 들어갈 때만 불러온다)
export const actFiles = floor => {
  const a = actOf(floor), keys = [...new Set([...a.pool, ...a.heavy])];
  return [...new Set(keys.flatMap(k => [ENEMY_TYPES[k].file, ENEMY_TYPES[k].weapon]).filter(Boolean))];
};
