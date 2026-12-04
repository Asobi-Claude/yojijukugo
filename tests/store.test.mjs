import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadLog, saveLog, exportLog, importLog, mergeLogs } from '../src/lib/store.js';

const fake = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), _m: m };
};
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
const log = { 'a-a': { readAt: 1, stage: 0, due: 2 }, 'b-b': { readAt: 3, stage: 4, due: null } };

test('保存して読み込むと同じ', () => {
  const s = fake();
  assert.equal(saveLog(log, s), true);
  assert.deepEqual(loadLog(s), log);
});
test('何も保存されていなければ空', () => assert.deepEqual(loadLog(fake()), {}));
test('壊れたJSONは空になり例外を出さない', () => {
  assert.deepEqual(loadLog(fake({ 'yoji.log.v1': '{bad' })), {});
});
test('形式が違うエントリは捨てる', () => {
  const s = fake({ 'yoji.log.v1': JSON.stringify({ ok: { readAt: 1, stage: 0, due: 2 }, bad: { readAt: 'x' } }) });
  assert.deepEqual(Object.keys(loadLog(s)), ['ok']);
});
test('storage が例外を投げても空と false', () => {
  assert.deepEqual(loadLog(broken), {});
  assert.equal(saveLog(log, broken), false);
});
test('storage が無くても落ちない', () => {
  assert.deepEqual(loadLog(undefined), {});
  assert.equal(saveLog(log, undefined), false);
});
test('書き出し→取り込みで同じ', () => {
  const r = importLog(exportLog(log));
  assert.equal(r.ok, true);
  assert.deepEqual(r.log, log);
});
test('不正なJSONの取り込みは ok:false', () => {
  assert.equal(importLog('{bad').ok, false);
  assert.equal(importLog('{"version":1,"log":{"a":{"readAt":"x"}}}').ok, false);
  assert.equal(importLog('[]').ok, false);
});
test('mergeLogs は既存を残し、新しい語だけ足す', () => {
  const cur = { 'a-a': { readAt: 1, stage: 2, due: 9 } };
  const inc = { 'a-a': { readAt: 5, stage: 0, due: 6 }, 'c-c': { readAt: 7, stage: 0, due: 8 } };
  const r = mergeLogs(cur, inc);
  assert.deepEqual(r.log['a-a'], cur['a-a']);
  assert.ok(r.log['c-c']);
  assert.equal(r.added, 1);
});
