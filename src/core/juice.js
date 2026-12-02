// 타격감: 흔들림(trauma 방식), 히트스톱(실제 시간 기준), 크기별 반응.
// 흔들림 = trauma²로 세기를 정하고, 서로 다른 속도의 사인파를 합쳐 부드럽게 흔든다(무작위 떨림 아님).
export const TIERS = {
  small:  { trauma: 0.14, stop: 0.04 },
  medium: { trauma: 0.30, stop: 0.065 },
  large:  { trauma: 0.50, stop: 0.10 },
};
export function makeJuice(getScale = () => 1) {
  const j = { trauma: 0, stopLeft: 0, t: 0, DECAY: 1.4, MAX_OFFSET: 0.22, MAX_ROLL: 0.03 };
  j.addTrauma = (a) => { j.trauma = Math.min(1, j.trauma + a); };
  // 히트스톱 중에는 새 정지를 겹쳐 걸지 않는다(연타해도 화면이 얼어붙지 않게)
  j.stop = (sec) => { if (j.stopLeft > 0) return false; j.stopLeft = sec; return true; };
  j.feedback = (tier) => { const k = TIERS[tier]; j.addTrauma(k.trauma); j.stop(k.stop); };
  // realDt: 실제 흐른 시간. 돌려주는 값은 게임에 곱할 시간 배율(정지 중 0.05)
  j.update = (realDt) => {
    j.t += realDt;
    j.trauma = Math.max(0, j.trauma - j.DECAY * realDt);
    let scale = 1;
    if (j.stopLeft > 0) { j.stopLeft = Math.max(0, j.stopLeft - realDt); scale = 0.05; }
    return scale;
  };
  j.shake = () => { const s = j.trauma * j.trauma * getScale(); return s; };
  j.offset = () => {
    const s = j.shake(), t = j.t;
    return {
      x: s * j.MAX_OFFSET * (Math.sin(t * 43) + 0.5 * Math.sin(t * 71 + 1.3)) / 1.5,
      y: s * j.MAX_OFFSET * (Math.sin(t * 37 + 2.1) + 0.5 * Math.sin(t * 59 + 0.4)) / 1.5,
      roll: s * j.MAX_ROLL * Math.sin(t * 31 + 0.7),
    };
  };
  return j;
}
