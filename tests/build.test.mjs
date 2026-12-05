import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildData } from '../scripts/lib/build.mjs';

const themes = ['学びと努力', '人間関係'];
const w = (id, extra = {}) => ({
  id, word: '温故知新', reading: 'おんこちしん', meaning: 'm', themes: ['学びと努力'],
  source: { work: '論語', section: null, original: null, yomikudashi: null },
  origin: ['a', 'b'], usage: { examples: ['e'], notes: [], mistakes: [] },
  confusables: [], related: [], refs: [], uncertain: [], status: 'reviewed', ...extra,
});

test('draftはwordsとdailyに入らない', () => {
  const r = buildData([w('b-b'), w('a-a', { status: 'draft' })], themes);
  assert.deepEqual(r.words.map((x) => x.id), ['b-b']);
  assert.deepEqual(r.daily, ['b-b']);
});
test('wordsとdailyはid昇順', () => {
  const r = buildData([w('c-c'), w('a-a'), w('b-b')], themes);
  assert.deepEqual(r.words.map((x) => x.id), ['a-a', 'b-b', 'c-c']);
  assert.deepEqual(r.daily, ['a-a', 'b-b', 'c-c']);
});
test('sourcesは出典ごとにidを集める', () => {
  const r = buildData([w('a-a'), w('b-b'), w('c-c', { source: { work: '史記', section: null, original: null, yomikudashi: null } })], themes);
  assert.deepEqual(r.sources, [
    { work: '史記', ids: ['c-c'] },
    { work: '論語', ids: ['a-a', 'b-b'] },
  ].sort((x, y) => x.work.localeCompare(y.work, 'ja')));
});
test('source:nullの語はsourcesに出ない', () => {
  const r = buildData([w('a-a', { source: null })], themes);
  assert.deepEqual(r.sources, []);
  assert.deepEqual(r.words.map((x) => x.id), ['a-a']);
});
test('themesは定義順で、語のない主題も含む', () => {
  const r = buildData([w('a-a')], themes);
  assert.deepEqual(r.themes, [
    { name: '学びと努力', ids: ['a-a'] },
    { name: '人間関係', ids: [] },
  ]);
});
test('入力の順序が違っても同じ結果', () => {
  const x = buildData([w('a-a'), w('b-b')], themes);
  const y = buildData([w('b-b'), w('a-a')], themes);
  assert.deepEqual(x, y);
});
test('語が0件でも落ちない', () => {
  assert.deepEqual(buildData([], themes), {
    words: [], sources: [],
    themes: [{ name: '学びと努力', ids: [] }, { name: '人間関係', ids: [] }],
    daily: [],
  });
});
test('includeDraftsを付けるとdraftも入る（確認用）', () => {
  const r = buildData([w('b-b'), w('a-a', { status: 'draft' })], themes, { includeDrafts: true });
  assert.deepEqual(r.words.map((x) => x.id), ['a-a', 'b-b']);
});
