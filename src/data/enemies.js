// 몹 종류와 수치. 숫자를 고치려면 이 파일만 보면 돼요.
// hp/dmg는 1층 기준(층마다 hp +25%, 피해 +20%), speed는 m/s, range는 공격 거리(m), cd는 공격 간격(초), wind는 공격 준비(초).
export const ENEMY_TYPES = {
  rotwalker: { file: 'rig_undead_rotwalker.glb', name: '썩은 보행자', h: 1.75, hp: 42, dmg: 9, speed: 1.7, range: 1.7, r: 0.45, cd: 1.5, wind: 0.7, hitT: 1.0 },
  legion: { weapon: 'weapon_dark-blade-03.glb', file: 'rig_undead_ossuary-legionary.glb', name: '해골 군단병', h: 1.95, hp: 70, dmg: 13, speed: 2.3, range: 2.0, r: 0.5, cd: 1.7, wind: 0.55 },
  wolf: { file: 'rig_cryptids_gloamwolf.glb', name: '황혼 늑대', h: 1.6, hp: 30, dmg: 7, speed: 4.4, range: 1.6, r: 0.45, cd: 1.1, wind: 0.65, hitT: 1.25 },
  apostate: { weapon: 'weapon_sigil-sword-08.glb', file: 'rig_fallen_the-apostate.glb', name: '타락 천사', h: 2.05, hp: 95, dmg: 15, speed: 2.7, range: 2.3, r: 0.5, cd: 1.5, wind: 0.5 },
  abyssal: { weapon: 'weapon_relic-battle-axe-02.glb', file: 'rig_inferno_horned-abyssal.glb', name: '뿔 악마', h: 2.3, hp: 130, dmg: 20, speed: 2.2, range: 2.5, r: 0.6, cd: 2.0, wind: 0.8, hitT: 0.8 },
  guardian: { weapon: 'weapon_runic-war-hammer-01.glb', file: 'rig_inferno_the-depth-guardian.glb', name: '심연 수호자', h: 2.5, hp: 160, dmg: 24, speed: 1.9, range: 2.6, r: 0.65, cd: 2.3, wind: 0.85, hitT: 0.8 },
  imp: { file: 'rig_inferno_ash-imp.glb', name: '재 임프', h: 1.2, hp: 26, dmg: 10, speed: 2.8, range: 9, r: 0.4, cd: 2.4, wind: 0.6, ranged: true, hitT: 0.8 },
  necro: { file: 'rig_undead_necromancer.glb', name: '네크로맨서', h: 1.9, hp: 55, dmg: 13, speed: 2.0, range: 10, r: 0.45, cd: 2.6, wind: 0.75, ranged: true, hitT: 0.8, bolt: 0xa070ff },
};
