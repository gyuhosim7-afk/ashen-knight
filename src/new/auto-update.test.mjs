// 자동 업데이트의 버전 비교 규칙을 검증한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENT_APP_VERSION, isNewerVersion } from './auto-update.mjs';

test('현재 버전보다 큰 숫자 버전만 새 버전이다', () => {
  assert.equal(CURRENT_APP_VERSION, '2026.12.03.1');
  assert.equal(isNewerVersion(CURRENT_APP_VERSION, '2026.12.02.1'), true);
  assert.equal(isNewerVersion('2026.12.02.2', '2026.12.02.1'), true);
  assert.equal(isNewerVersion('2026.12.03', '2026.12.02.99'), true);
  assert.equal(isNewerVersion('2026.12.02.1', CURRENT_APP_VERSION), false);
  assert.equal(isNewerVersion('2026.12.01.99', CURRENT_APP_VERSION), false);
});

test('형식이 잘못된 버전은 업데이트로 취급하지 않는다', () => {
  for (const version of ['', 'latest', '2026.x', null, 4]) {
    assert.equal(isNewerVersion(version), false);
  }
});
