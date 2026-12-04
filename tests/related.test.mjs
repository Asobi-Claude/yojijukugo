import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relatedLinks } from '../src/lib/related.js';

const mk = (id, word, extra = {}) => ({ id, word, meaning: `${word}の意味`, confusables: [], related: [], ...extra });
const words = new Map([
  ['a-a', mk('a-a', '温故知新')],
  ['b-b', mk('b-b', '不易流行')],
]);

test('存在しないrelatedのidは出さない', () => {
  const w = mk('x-x', '四面楚歌', { related: ['zz-zz'] });
  assert.deepEqual(relatedLinks(w, words), []);
});
test('relatedのidは語と意味に解決する', () => {
  const w = mk('x-x', '四面楚歌', { related: ['b-b'] });
  assert.deepEqual(relatedLinks(w, words), [{ word: '不易流行', note: '不易流行の意味', id: 'b-b' }]);
});
test('confusablesが既存の語と一致すればidを付ける', () => {
  const w = mk('x-x', '四面楚歌', { confusables: [{ word: '不易流行', note: '違いの説明' }] });
  assert.deepEqual(relatedLinks(w, words), [{ word: '不易流行', note: '違いの説明', id: 'b-b' }]);
});
test('未収録のconfusablesはidなしで残る', () => {
  const w = mk('x-x', '四面楚歌', { confusables: [{ word: '大同小異', note: '説明' }] });
  assert.deepEqual(relatedLinks(w, words), [{ word: '大同小異', note: '説明', id: null }]);
});
test('同じ語はconfusablesを優先して重複しない', () => {
  const w = mk('x-x', '四面楚歌', { confusables: [{ word: '不易流行', note: '違い' }], related: ['b-b'] });
  assert.equal(relatedLinks(w, words).length, 1);
  assert.equal(relatedLinks(w, words)[0].note, '違い');
});
