// 터치 조이스틱 변위를 반경 안으로 제한해 -1..1 이동 입력으로 바꾼다.
export function joystickVector(originX, originY, pointX, pointY, radius = 55) {
  const dx = pointX - originX;
  const dy = pointY - originY;
  const distance = Math.hypot(dx, dy);
  const scale = distance > radius ? radius / distance : 1;
  const x = dx * scale;
  const y = dy * scale;
  return { x: x / radius, y: y / radius, offsetX: x, offsetY: y };
}
