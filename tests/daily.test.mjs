import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickDaily } from '../src/lib/daily.js';

const ids = ['a', 'b', 'c'];
const d = (y, m, day, h = 12) => new Date(y, m, day, h);

test('同じ日なら時刻が違っても同じ語', () => {
  assert.equal(pickDaily(ids, d(2026, 11, 5, 0)), pickDaily(ids, d(2026, 11, 5, 23)));
});
test('翌日は次の語', () => {
  const i = ids.indexOf(pickDaily(ids, d(2026, 11, 5)));
  assert.equal(pickDaily(ids, d(2026, 11, 6)), ids[(i + 1) % 3]);
});
test('末尾の翌日は先頭に戻る', () => {
  const day = [0, 1, 2].map((n) => d(2026, 11, 5 + n)).find((x) => pickDaily(ids, x) === 'c');
  const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 12);
  assert.equal(pickDaily(ids, next), 'a');
});
test('空配列はnull', () => assert.equal(pickDaily([], d(2026, 11, 5)), null));
test('月またぎでも連続する', () => {
  const i = ids.indexOf(pickDaily(ids, d(2026, 11, 31)));
  assert.equal(pickDaily(ids, d(2027, 0, 1)), ids[(i + 1) % 3]);
});
