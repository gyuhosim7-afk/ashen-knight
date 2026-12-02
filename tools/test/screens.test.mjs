import test from 'node:test';
import assert from 'node:assert/strict';
import { makeScreens } from '../../src/core/screens.js';

test('Esc는 맨 위 창부터 하나씩 닫는다', () => {
  const s = makeScreens(), log = [];
  s.add('inv', () => { log.push('inv'); s.remove('inv'); }); s.add('enh', () => { log.push('enh'); s.remove('enh'); });
  assert.equal(s.top, 'enh'); assert.ok(s.paused);
  assert.ok(s.back()); assert.deepEqual(log, ['enh']); assert.equal(s.top, 'inv');
  assert.ok(s.back()); assert.deepEqual(log, ['enh', 'inv']);
  assert.ok(!s.back()); assert.ok(!s.paused);
});
test('같은 창을 두 번 열어도 한 번만 쌓인다', () => {
  const s = makeScreens(); s.add('a', () => {}); s.add('a', () => {}); assert.equal(s.size, 1);
});
