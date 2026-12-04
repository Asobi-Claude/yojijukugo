import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markRead, dueWords, answer } from '../src/lib/review.js';

const DAY = 86400000;
const T = 1_000_000_000_000;

test('初回の読了は stage 0 で1日後に復習', () => {
  const log = markRead({}, 'a-a', T);
  assert.deepEqual(log['a-a'], { readAt: T, stage: 0, due: T + DAY });
});
test('再読しても stage と due を変えない', () => {
  const first = markRead({}, 'a-a', T);
  const again = markRead(first, 'a-a', T + 5 * DAY);
  assert.deepEqual(again['a-a'], first['a-a']);
});
test('markRead は元のログを書き換えない', () => {
  const log = {};
  markRead(log, 'a-a', T);
  assert.deepEqual(log, {});
});
test('思い出せるたびに 1→3→7→21日と進む', () => {
  let e = { readAt: T, stage: 0, due: T + DAY };
  e = answer(e, true, T + DAY);
  assert.deepEqual([e.stage, e.due], [1, T + DAY + 3 * DAY]);
  e = answer(e, true, e.due);
  assert.equal(e.stage, 2);
  assert.equal(e.due, T + DAY + 3 * DAY + 7 * DAY);
  const at = e.due;
  e = answer(e, true, at);
  assert.equal(e.stage, 3);
  assert.equal(e.due, at + 21 * DAY);
});
test('21日の段を思い出せたら復習は終わり(due:null)', () => {
  const e = answer({ readAt: T, stage: 3, due: T }, true, T);
  assert.equal(e.due, null);
});
test('思い出せないと stage 0 に戻り1日後', () => {
  const e = answer({ readAt: T, stage: 2, due: T }, false, T + 10);
  assert.deepEqual([e.stage, e.due], [0, T + 10 + DAY]);
});
test('dueWords は期限が来た語を古い順に返す', () => {
  const log = {
    late: { readAt: 0, stage: 0, due: T - 1 },
    early: { readAt: 0, stage: 0, due: T - 100 },
    future: { readAt: 0, stage: 0, due: T + 1 },
    done: { readAt: 0, stage: 4, due: null },
  };
  assert.deepEqual(dueWords(log, T), ['early', 'late']);
});
