// 출구 수호 보스별 단계·기술 데이터. 모든 공격은 선명한 예고 후 한 번만 타격한다.
const ability = (id, name, shape, wind, radius, dmgK, tell, dodge, color = 0xff4939) => Object.freeze({
  id, name, shape, wind, recover: 1.6, active: 0.5, radius, dmgK, color,
  range: shape === 'cone' || shape === 'ring' ? 4.8 : shape === 'circle' ? 8.5 : shape === 'line' ? 10 : 12,
  minRange: shape === 'projectile' ? 4 : 0, cd: 3.1, w: 1, kind: 'boss', clip: null, tell, dodge,
});
const phase = (moveIds, announce, speedMultiplier = 1, cooldownMultiplier = 1) => Object.freeze({ moveIds, announce, speedMultiplier, cooldownMultiplier });
const kit = (name, abilities, phases) => Object.freeze({
  name,
  abilities: Object.freeze(Object.fromEntries(abilities.map(move => [move.id, move]))),
  phases: Object.freeze(phases),
});

export const BOSS_KITS = Object.freeze({
  chainwraith: kit('사슬 망령', [
    ability('chainwraith_chain_sweep', '사슬 횡단', 'line', 1.05, 1.6, 0.4, '사슬에 붉은 빛이 흐르고, 보스 정면에서 플레이어 쪽으로 긴 붉은 선이 켜집니다.', '선이 고정되면 선과 직각 방향으로 달리거나 구르세요. 뒤로만 물러나면 선에 맞을 수 있습니다.'),
    ability('chainwraith_grave_anchor', '묘비 사슬 강타', 'circle', 1.35, 3.2, 0.55, '사슬을 머리 위로 듭니다. 플레이어가 있던 자리에 붉은 원이 고정되고 테두리가 점멸합니다.', '원 표시가 고정된 뒤 가장자리 밖으로 구르세요. 폭발이 끝난 뒤 반격할 수 있습니다.'),
  ], [
    phase(['chainwraith_chain_sweep'], '1페이즈 · 사슬 횡단을 사용합니다. 공격 뒤 빈틈이 있습니다.'),
    phase(['chainwraith_grave_anchor'], '2페이즈 · 묘비 사슬 강타가 추가됩니다. 붉은 원 밖으로 피하세요.', 1.05),
    phase(['chainwraith_chain_sweep', 'chainwraith_grave_anchor'], '3페이즈 · 사슬 횡단과 강타를 번갈아 씁니다. 두 공격이 겹치지 않으며 회복 틈이 유지됩니다.', 1.1, 0.9),
  ]),
  hurberus: kit('허버러스', [
    ability('hurberus_hunt_slam', '삼두 사냥 돌진', 'circle', 1.3, 3.2, 0.55, '허버러스가 웅크리며 플레이어 발밑에 붉은 원형 경고가 켜집니다.', '원이 고정된 뒤 옆으로 구르세요. 착지와 포효가 끝날 때까지 원 안에 들어가지 마세요.'),
    ability('hurberus_howl_ring', '세 겹 포효', 'ring', 1.5, 3.8, 0.45, '세 머리가 포효하며 보스 주위에 붉은 고리 경고가 켜집니다. 고리 바깥 띠가 한 번 타격합니다.', '바깥으로 도망가기보다 고리가 닿기 전에 안쪽 안전지대로 구르세요. 파동 뒤 공격할 수 있습니다.'),
  ], [
    phase(['hurberus_hunt_slam'], '1페이즈 · 삼두 사냥 돌진을 사용합니다. 붉은 원을 주시하세요.'),
    phase(['hurberus_howl_ring'], '2페이즈 · 세 겹 포효가 시작됩니다. 고리 안쪽은 안전합니다.', 1.04, 0.98),
    phase(['hurberus_hunt_slam', 'hurberus_howl_ring'], '3페이즈 · 돌진과 고리 파동이 교차합니다. 한 번에 하나만 시전합니다.', 1.08, 0.96),
  ]),
  mutant: kit('뒤틀린 변이체', [
    ability('mutant_tendon_sweep', '힘줄 채찍 쓸기', 'line', 1.25, 1.5, 0.5, '변이체가 한쪽 팔을 당기면 보스와 플레이어 사이 바닥에 가는 녹색 선이 나타납니다.', '선과 직각으로 옆구르기하세요. 뒤로만 물러나면 선을 따라 맞을 수 있습니다.' , 0x9bff69),
    ability('mutant_spore_orb', '부패 포자탄', 'projectile', 1.4, 1.8, 0.4, '가슴이 부풀고 황록색 원형 표식이 현재 위치에 고정됩니다. 잠시 뒤 포자탄이 떨어집니다.', '표식이 고정된 뒤 옆으로 이동해 원 밖으로 나가세요. 착탄할 때까지 원위치로 돌아오지 마세요.', 0x9bff69),
  ], [
    phase(['mutant_tendon_sweep'], '1페이즈 · 힘줄 채찍으로 정면을 쓸어냅니다.'),
    phase(['mutant_spore_orb'], '2페이즈 · 부패 포자탄이 추가됩니다. 황록색 표식 밖으로 피하세요.', 1.02, 0.98),
    phase(['mutant_tendon_sweep', 'mutant_spore_orb'], '3페이즈 · 채찍과 포자탄을 번갈아 사용합니다. 공격 사이 재조준 시간이 있습니다.', 1.06, 0.96),
  ]),
  warpgolem: kit('뒤틀린 돌 골렘', [
    ability('warpgolem_rift_slam', '균열 낙하', 'circle', 1.5, 2.4, 0.55, '골렘이 양팔을 들고 플레이어 발밑에 붉은 룬 원을 키웁니다.', '테두리가 고정된 뒤 원 바깥으로 구르세요. 착지 뒤 골렘이 숨 고르는 동안 공격하세요.'),
    ability('warpgolem_faultline', '성채 균열선', 'line', 1.25, 1.5, 0.42, '골렘의 주먹이 땅에 닿으며 정면으로 뻗는 가는 붉은 균열선이 빛납니다.', '선을 따라 후퇴하지 말고 직각 방향으로 구르세요. 타격 뒤 회복 구간을 이용하세요.'),
    ability('warpgolem_warp_shard', '뒤틀린 파편', 'projectile', 1.05, 1.2, 0.3, '가슴 룬이 밝아지고 플레이어를 향한 보라색 조준선이 잠시 고정됩니다.', '조준선이 멈추는 순간 좌우로 짧게 구르세요. 파편이 지나간 뒤 접근하세요.', 0xb779ff),
  ], [
    phase(['warpgolem_rift_slam', 'warpgolem_faultline'], '1페이즈 · 균열 낙하와 균열선을 사용합니다.'),
    phase(['warpgolem_faultline', 'warpgolem_warp_shard'], '2페이즈 · 보라색 뒤틀린 파편이 추가됩니다. 조준선을 보고 옆으로 피하세요.', 1.05, 0.95),
    phase(['warpgolem_rift_slam', 'warpgolem_faultline', 'warpgolem_warp_shard'], '3페이즈 · 세 균열 패턴을 모두 사용하지만 경고와 타격은 겹치지 않습니다.', 1.1, 0.9),
  ]),
  lucifer: kit('루시퍼의 화신', [
    ability('lucifer_ember_mark', '낙인의 불꽃', 'circle', 1.4, 2.5, 0.42, '플레이어 발밑에 금빛 원이 나타나고 가장자리가 붉게 점멸합니다.', '원이 고정되면 바깥으로 달리거나 옆으로 구르세요. 폭발 뒤 반격할 수 있습니다.', 0xffb63f),
    ability('lucifer_fallen_lance', '추락한 광창', 'line', 1.25, 1.5, 0.5, '창을 치켜들면 정면 바닥에 좁고 긴 붉은 선이 나타나 조준 방향이 고정됩니다.', '직선에서 좌우로 벗어나세요. 보스 정면으로 굴러들지 마세요.', 0xffb63f),
    ability('lucifer_cinder_orb', '잿불 구체', 'projectile', 1.1, 1.3, 0.36, '한 손에 주황빛 구체를 모아 플레이어 방향으로 겨눕니다.', '구체가 발사될 때 좌우로 구르세요. 직선 탄도가 지나간 뒤 접근하세요.', 0xffb63f),
    ability('lucifer_halo_sweep', '타락한 후광', 'ring', 1.5, 3.6, 0.48, '보스 주위 바닥에 얇은 황금 고리가 켜지고 바깥으로 퍼집니다.', '고리가 다가오기 전에 안쪽 안전지대로 굴러들거나 완전히 바깥으로 빠지세요.', 0xffb63f),
  ], [
    phase(['lucifer_ember_mark', 'lucifer_fallen_lance'], '1페이즈 · 불꽃 낙인과 광창을 번갈아 사용합니다.'),
    phase(['lucifer_ember_mark', 'lucifer_cinder_orb', 'lucifer_halo_sweep'], '2페이즈 · 잿불 구체와 타락한 후광이 추가됩니다.', 1.05, 0.95),
    phase(['lucifer_fallen_lance', 'lucifer_cinder_orb', 'lucifer_halo_sweep'], '3페이즈 · 광창·잿불·후광이 교차하지만 연속 타격은 없습니다.', 1.1, 0.88),
  ]),
  abyssal: kit('뿔 악마', [
    ability('abyssal_horn_gore', '뿔 꿰뚫기', 'line', 1.15, 2, 0.42, '뿔을 낮추고 플레이어를 향한 붉은 직선 바닥 표식이 켜집니다.', '돌진 직전에 표식에서 직각으로 구르세요. 돌진 뒤 접근하세요.'),
    ability('abyssal_cinder_orb', '잿불 구체', 'projectile', 1, 1.5, 0.32, '손에 불씨가 모이고 작은 원형 조준 표식이 플레이어 위치를 따라옵니다.', '조준이 멈추는 순간 옆으로 구르세요. 발사 뒤 직선 궤도가 지나가면 반격하세요.'),
    ability('abyssal_hellcleave', '지옥 도끼 휩쓸기', 'cone', 1.25, 3.6, 0.48, '도끼가 불타오르며 보스 앞 바닥 부채꼴이 붉게 채워집니다.', '부채꼴 경계 밖으로 측면 구르기하세요. 전방에 남지 마세요.'),
    ability('abyssal_ashburst', '재의 분출', 'circle', 1.5, 2.8, 0.55, '지면을 내리찍기 전 플레이어 발밑 붉은 원이 커지고 불씨가 솟습니다.', '표식이 고정되면 원 밖으로 한 번 구르세요. 분출이 끝날 때까지 재진입하지 마세요.'),
    ability('abyssal_spiral_ring', '잿불 회전파', 'ring', 1.35, 3.8, 0.42, '보스 주위에 바깥으로 번지는 붉은 고리와 회전 불꽃이 나타납니다.', '고리가 밝아질 때 안쪽으로 구르거나 완전히 바깥으로 피하세요.'),
  ], [
    phase(['abyssal_horn_gore', 'abyssal_cinder_orb'], '1페이즈 · 뿔 돌진과 잿불 구체로 거리를 압박합니다.'),
    phase(['abyssal_horn_gore', 'abyssal_hellcleave', 'abyssal_ashburst'], '2페이즈 · 도끼 부채꼴과 발밑 분출이 추가됩니다.', 1.05, 0.95),
    phase(['abyssal_hellcleave', 'abyssal_spiral_ring', 'abyssal_cinder_orb'], '3페이즈 · 도끼 휩쓸기와 회전 충격파가 교차합니다.', 1.1, 0.9),
  ]),
  guardian: kit('심연 수호자', [
    ability('guardian_bell_slam', '심연 종타', 'circle', 1.55, 3, 0.58, '망치를 들며 플레이어 위치에 큰 룬 원이 고정되고 둘레가 점멸합니다.', '룬 원이 고정된 뒤 측면으로 구르세요. 망치가 바닥에 닿은 뒤 공격하세요.', 0x6acbff),
    ability('guardian_sigil_spear', '룬 창', 'line', 1.2, 1.6, 0.38, '푸른 룬이 켜지고 보스와 플레이어 사이에 가는 직선 표식이 나타납니다.', '직선에 직각으로 구르세요. 창이 지나간 뒤 보스에게 접근하세요.', 0x6acbff),
    ability('guardian_slow_bell', '수호자의 파문', 'ring', 1.45, 3.7, 0.4, '수호자 발밑에 빛나는 고리가 생겨 바깥으로 넓어집니다.', '파문이 닿기 전에 고리 바깥으로 구르거나 보스 가까운 안쪽 안전지대로 들어가세요.', 0x6acbff),
    ability('guardian_rune_shard', '감시 룬 파편', 'projectile', 1, 1.3, 0.3, '어깨 룬이 밝아지고 플레이어를 겨누는 가는 푸른 조준선이 고정됩니다.', '조준선이 멈추면 옆으로 짧게 구르세요. 파편이 지나간 뒤 접근하세요.', 0x6acbff),
    ability('guardian_bastion_arc', '보루의 반격', 'cone', 1.3, 3.2, 0.45, '망치를 몸 앞에 세우고 전방 바닥에 푸른 부채꼴 룬이 차오릅니다.', '부채꼴 바깥 보스 측면으로 구르세요. 정면에 남아 막으려 하지 마세요.', 0x6acbff),
  ], [
    phase(['guardian_bell_slam', 'guardian_sigil_spear'], '1페이즈 · 느린 종타와 단일 룬 창을 사용합니다.', 0.9, 1.1),
    phase(['guardian_bell_slam', 'guardian_slow_bell', 'guardian_rune_shard'], '2페이즈 · 바깥으로 퍼지는 파문과 룬 파편이 추가됩니다.', 0.95),
    phase(['guardian_bastion_arc', 'guardian_sigil_spear', 'guardian_rune_shard'], '3페이즈 · 보루의 반격과 룬 창이 교차합니다. 공격 뒤 빈틈은 유지됩니다.', 1),
  ]),
  vvarkhun: kit('바르쿤', [
    ability('varkhun_rift_bite', '균열 물어뜯기', 'cone', 0.95, 2.4, 0.4, '턱을 크게 벌리고 보랏빛 입김이 정면 부채꼴로 모입니다.', '물기 직전에 좌우로 구르세요. 뒤로만 빠지면 부채꼴 끝에 걸릴 수 있습니다.', 0xb779ff),
    ability('varkhun_fault_slam', '단층 강타', 'circle', 1.35, 3.2, 0.58, '앞발을 들어 올리며 착지 지점에 큰 원형 경고가 고정됩니다.', '경고 원 바깥으로 옆걸음하거나 구르세요. 착지 후 몸을 낮출 때 반격하세요.', 0xb779ff),
    ability('varkhun_rift_charge', '틈새 돌진', 'line', 1.1, 1.5, 0.48, '몸을 낮추고 뿔을 따라 보라색 직선이 뻗습니다.', '돌진 경로에 직각으로 구르세요. 뒤로 달리면 따라잡힙니다.', 0xb779ff),
    ability('varkhun_shard_pounce', '파편 도약', 'circle', 1.25, 2.5, 0.52, '목표 지점에 원형 표식이 나타나고 바르쿤이 웅크려 도약합니다.', '표식 밖으로 옆구르기하세요. 착지 직후 짧은 회복 틈이 있습니다.', 0xb779ff),
    ability('varkhun_rift_spit', '균열 파편탄', 'projectile', 1, 1.3, 0.34, '고개를 들고 입 앞에 보랏빛 구체를 모으며 발사 방향을 겨눕니다.', '발사 순간 좌우로 구르세요. 탄이 지나간 뒤 거리를 좁히세요.', 0xb779ff),
  ], [
    phase(['varkhun_rift_bite', 'varkhun_fault_slam'], '1페이즈 · 정면 물기와 단층 강타를 사용합니다.', 1),
    phase(['varkhun_rift_bite', 'varkhun_rift_charge', 'varkhun_shard_pounce'], '2페이즈 · 틈새 돌진과 파편 도약으로 전장을 가릅니다.', 1.08, 0.95),
    phase(['varkhun_fault_slam', 'varkhun_shard_pounce', 'varkhun_rift_spit'], '3페이즈 · 강타·도약·파편탄을 교차 사용합니다.', 1.14, 0.9),
  ]),
  velite: kit('틈의 정예', [
    ability('velite_seeking_shard', '유도 파편', 'projectile', 1, 1.25, 0.32, '한쪽 팔을 겨누고 플레이어를 향한 짧은 보라색 조준선이 고정됩니다.', '조준선이 멈춘 직후 좌우로 구르세요. 파편이 지나가면 다음 조준 전까지 접근할 수 있습니다.', 0xb779ff),
    ability('velite_rift_lance', '균열 창', 'line', 1.2, 1.35, 0.5, '몸 앞에 긴 보라색 창이 형성되고 정면 바닥에 직선 경고가 켜집니다.', '선에서 직각으로 빠지거나 선을 가로질러 구르세요.', 0xb779ff),
    ability('velite_null_ring', '공허 파문', 'ring', 1.3, 3.6, 0.42, '발밑에서 얇은 보라색 고리가 바깥으로 넓어집니다.', '고리가 밝아지는 순간 바깥으로 구르거나 고리 안쪽을 통과하세요.', 0xb779ff),
    ability('velite_glaive_arc', '절단 호', 'cone', 0.95, 2.8, 0.38, '무기를 옆으로 당기고 전방 바닥 부채꼴이 보라색으로 채워집니다.', '부채꼴 경계 밖으로 옆구르기하세요. 뒤로만 물러나면 사거리 끝에 닿을 수 있습니다.', 0xb779ff),
    ability('velite_marked_burst', '표식 폭발', 'circle', 1.4, 2.2, 0.45, '플레이어 발밑 보라색 원의 테두리가 빠르게 점멸합니다.', '점멸을 보면 원 바깥으로 달리거나 옆으로 구르세요. 폭발 뒤 안전 시간이 있습니다.', 0xb779ff),
  ], [
    phase(['velite_seeking_shard', 'velite_glaive_arc'], '1페이즈 · 유도 파편과 절단 호로 거리를 잽니다.'),
    phase(['velite_seeking_shard', 'velite_rift_lance', 'velite_null_ring'], '2페이즈 · 균열 창과 공허 파문이 추가됩니다.', 1.06, 0.98),
    phase(['velite_rift_lance', 'velite_glaive_arc', 'velite_marked_burst'], '3페이즈 · 표식 폭발을 섞지만 기존 파문과 경고가 겹치지 않습니다.', 1.12, 0.92),
  ]),
});

export function bossMovesForPhase(key, phaseNumber) {
  const kitData = BOSS_KITS[key];
  if (!kitData) return [];
  const phaseData = kitData.phases[Math.max(1, Math.min(3, phaseNumber)) - 1];
  return phaseData.moveIds.map(id => kitData.abilities[id]).filter(Boolean);
}

export function pickBossMove(key, phaseNumber, distance, cooldowns = {}, rand = Math.random) {
  const candidates = bossMovesForPhase(key, phaseNumber).filter(move => distance <= move.range && distance >= move.minRange && !(cooldowns[move.id] > 0));
  if (!candidates.length) return null;
  const total = candidates.reduce((sum, move) => sum + move.w, 0);
  let roll = rand() * total;
  for (const move of candidates) { roll -= move.w; if (roll <= 0) return move; }
  return candidates.at(-1);
}
