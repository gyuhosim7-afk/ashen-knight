// save-systems 스킬의 확인 항목: 왕복, 손상 시 이전 저장본, 새 버전 거부, 옛 저장 이주, 고장 난 데이터 걸러내기, 쓰기 실패 알림
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSave, SAVE_VERSION } from '../../src/core/save.js';
import { isValidItem, starterEquip } from '../../src/data/items.js';

const fake = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
const base = () => ({ gold: 7, scrolls: { enh: 2, prot: 1 }, floorBest: 3, experience: 1234, checkpoint: { floor: 3, seed: 123456, roomIndex: 0 }, lastRoom: { floor: 3, seed: 123456, roomIndex: 4 }, nextId: 9, bag: [null], equip: starterEquip() });

test('왕복: 저장하고 다시 불러오면 같다, 정수는 정수로', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem;
  s.set(base()); assert.ok(s.flush());
  const l = createSave(st); l.isItem = isValidItem; const d = l.load();
  assert.equal(d.v, SAVE_VERSION); assert.equal(d.gold, 7); assert.ok(Number.isInteger(d.gold)); assert.equal(d.scrolls.enh, 2); assert.equal(d.experience, 1234); assert.deepEqual(d.checkpoint, base().checkpoint); assert.deepEqual(d.lastRoom, base().lastRoom); assert.equal(d.equip.weapon.baseId, 'blade1');
});

test('두 번 저장하면 첫 번째가 .bak에 남고, 본 파일이 손상되면 .bak을 불러온다', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem; const warns = []; s.hooks.warn = t => warns.push(t);
  s.set({ ...base(), gold: 100 }); s.flush(); s.set({ ...base(), gold: 200 }); s.flush();
  assert.equal(JSON.parse(st.m.get('ashen.save.bak')).gold, 100);
  st.m.set('ashen.save', '{"v":2,"gold":2');           // 쓰다 만 파일
  const d = s.load(); assert.equal(d.gold, 100); assert.ok(warns.some(w => w.includes('이전 저장본')));
});

test('본 파일이 없고 임시 파일만 있어도(쓰는 도중 꺼짐) 불러온다', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem;
  st.m.set('ashen.save.tmp', JSON.stringify({ v: 2, gold: 55, bag: [], equip: {}, scrolls: {}, nextId: 2 }));
  assert.equal(s.load().gold, 55);
});

test('더 새로운 버전의 저장은 거부하고 덮어쓰지 않는다', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem; const warns = []; s.hooks.warn = t => warns.push(t);
  const newer = JSON.stringify({ v: SAVE_VERSION + 1, gold: 999 }); st.m.set('ashen.save', newer);
  assert.equal(s.load(), null); assert.ok(s.blocked); s.set(base()); assert.equal(s.flush(), false);
  assert.equal(st.m.get('ashen.save'), newer); assert.ok(warns.length);
});

test('옛 저장(v1)을 이주하고, 고장 난 아이템은 버린다', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem; let warn = '';
  s.hooks.warn = t => { warn += t; };
  st.m.set('ashen.save', readFileSync(new URL('./fixtures/save_v1.json', import.meta.url), 'utf8'));
  const d = s.load();
  assert.equal(d.v, SAVE_VERSION); assert.deepEqual(d.scrolls, { enh: 0, prot: 0 }); assert.equal(d.floorBest, 1);
  assert.equal(d.bag.filter(Boolean).length, 1); assert.equal(d.equip.weapon.up, 2); assert.equal(d.experience, 0); assert.equal(d.checkpoint, null); assert.match(warn, /고장 난 아이템 1개/);
});

test('이상한 숫자는 고친다(음수 금화, 문자열)', () => {
  const st = fake(), s = createSave(st); st.m.set('ashen.save', JSON.stringify({ v: 3, gold: -50, experience: -50, scrolls: { enh: 'x' }, bag: 'no', equip: null }));
  const d = s.load(); assert.equal(d.gold, 0); assert.equal(d.experience, 0); assert.equal(d.scrolls.enh, 0); assert.deepEqual(d.bag, []);
});

test('방 체크포인트는 정상 형식만 유지하고 손상된 값은 버린다', () => {
  const st = fake(), s = createSave(st);
  st.m.set('ashen.save', JSON.stringify({ v: SAVE_VERSION, ...base(), checkpoint: { floor: 0, seed: -1, roomIndex: 99 } }));
  assert.equal(s.load().checkpoint, null);
});

test('v4 저장의 기존 방 체크포인트를 최근 방으로 보존하고 층 시작점으로 이주한다', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem;
  const oldRoom = { floor: 7, seed: 89123, roomIndex: 5 };
  st.m.set('ashen.save', JSON.stringify({ v: 4, ...base(), checkpoint: oldRoom, lastRoom: undefined }));
  const d = s.load();
  assert.equal(d.v, SAVE_VERSION);
  assert.deepEqual(d.checkpoint, { ...oldRoom, roomIndex: 0 });
  assert.deepEqual(d.lastRoom, oldRoom);
});

test('저장 공간이 꽉 차서 쓰기가 실패하면 알리고 게임은 계속된다', () => {
  const st = fake(); st.setItem = () => { throw new Error('quota'); }; const s = createSave(st); let err = '';
  s.hooks.error = t => { err = t; }; s.set(base()); assert.equal(s.flush(), false); assert.match(err, /저장에 실패/);
});

test('예전 이름(ashen.save.v1)의 저장도 불러온다', () => {
  const st = fake(), s = createSave(st); s.isItem = isValidItem;
  st.m.set('ashen.save.v1', JSON.stringify({ v: 1, gold: 33, bag: [], equip: {}, nextId: 2 }));
  const d = s.load(); assert.equal(d.gold, 33); assert.equal(d.v, SAVE_VERSION);
});
