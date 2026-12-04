import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchWords } from '../src/lib/search.js';

const words = [
  { id: 'a-a', word: '温故知新', reading: 'おんこちしん', meaning: '昔を学び直して新しい理解を得る', themes: ['学びと努力'], source: { work: '論語' } },
  { id: 'b-b', word: '四面楚歌', reading: 'しめんそか', meaning: '周囲が敵ばかりで孤立する', themes: ['戦いと勝負'], source: { work: '史記' } },
  { id: 'c-c', word: '一期一会', reading: 'いちごいちえ', meaning: '一生に一度の出会い', themes: ['人間関係'], source: null },
];
const ids = (q) => searchWords(words, q).map((w) => w.id);

test('ひらがなの読みで一致する', () => assert.deepEqual(ids('おんこ'), ['a-a']));
test('カタカナでも同じ結果', () => assert.deepEqual(ids('オンコ'), ['a-a']));
test('出典名で一致する', () => assert.deepEqual(ids('論語'), ['a-a']));
test('テーマ名で一致する', () => assert.deepEqual(ids('戦いと勝負'), ['b-b']));
test('意味の一部で一致する', () => assert.deepEqual(ids('孤立'), ['b-b']));
test('語そのもので一致する', () => assert.deepEqual(ids('一期'), ['c-c']));
test('前後の空白は無視する', () => assert.deepEqual(ids('  おんこ  '), ['a-a']));
test('空のクエリは全語を返す', () => assert.deepEqual(ids(''), ['a-a', 'b-b', 'c-c']));
test('空白だけのクエリも全語', () => assert.deepEqual(ids('   '), ['a-a', 'b-b', 'c-c']));
test('一致なしは空配列', () => assert.deepEqual(ids('ぜんぜんない'), []));
test('sourceがnullの語でも落ちない', () => assert.deepEqual(ids('史記'), ['b-b']));
