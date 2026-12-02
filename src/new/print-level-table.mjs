// 레벨 1~99의 목표 경험치 표를 터미널에 출력한다.

import { generateExperienceTable } from './leveling.mjs';

const rows = generateExperienceTable();
console.log('레벨 | 다음 레벨까지 XP | 목표 시간(분) | 누적 XP');
console.log('-----|------------------|---------------|--------');
for (const row of rows) {
  console.log(
    `${String(row.level).padStart(3)} | ${String(row.xpToNextLevel).padStart(16)} | ` +
    `${row.targetMinutes.toFixed(2).padStart(13)} | ${String(row.cumulativeXp).padStart(7)}`,
  );
}
