// 보스의 단계·경고 범위·피해 안전 규칙을 위한 순수 계산 함수.
export const BOSS_PHASE_THRESHOLDS = Object.freeze([2 / 3, 1 / 3]);

export function bossPhaseForHealth(hp, maxHp) {
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || maxHp <= 0) throw new RangeError('hp and maxHp must be finite, with maxHp > 0');
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  if (ratio <= BOSS_PHASE_THRESHOLDS[1]) return 3;
  if (ratio <= BOSS_PHASE_THRESHOLDS[0]) return 2;
  return 1;
}

// 보스 한 번의 적중만으로 플레이어 최대 체력의 35%를 넘게 잃지 않도록 한다.
export function capBossHitDamage(damage, playerMaxHp, fraction = 0.35) {
  if (!Number.isFinite(damage) || !Number.isFinite(playerMaxHp) || playerMaxHp <= 0 || !Number.isFinite(fraction) || fraction <= 0 || fraction > 1) {
    throw new RangeError('damage, playerMaxHp, and fraction must be finite and valid');
  }
  return Math.min(Math.max(0, Math.round(damage)), Math.ceil(playerMaxHp * fraction));
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function pointSegmentDistance(point, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, lengthSq = dx * dx + dz * dz;
  if (lengthSq <= 1e-8) return distance(point, a);
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / lengthSq));
  return Math.hypot(point.x - (a.x + dx * t), point.z - (a.z + dz * t));
}

/** True when a point is still inside a marked boss danger zone at strike time. */
export function bossAttackHits(move, { origin, target, aim = 0, player }) {
  if (!move || !origin || !target || !player) return false;
  const r = move.radius + 0.35;
  if (move.shape === 'circle' || move.shape === 'projectile') return distance(player, target) <= r;
  if (move.shape === 'ring') {
    const d = distance(player, origin), inner = move.radius * 0.68;
    return d >= Math.max(0, inner - 0.35) && d <= r;
  }
  if (move.shape === 'line') return pointSegmentDistance(player, origin, target) <= r;
  if (move.shape === 'cone') {
    const dx = player.x - origin.x, dz = player.z - origin.z, d = Math.hypot(dx, dz);
    if (d > r || d < 0.01) return d < 0.01;
    const dot = (dx * Math.sin(aim) + dz * Math.cos(aim)) / d;
    return dot >= Math.cos(move.halfAngle || 0.68);
  }
  return false;
}
