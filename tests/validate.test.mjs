import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWord, countChars } from '../scripts/lib/validate.mjs';

const ctx = { themes: ['学びと努力', '人間関係'], filename: 'onko-chishin.json' };
const valid = () => ({
  id: 'onko-chishin',
  word: '温故知新',
  reading: 'おんこちしん',
  meaning: '昔のことを学び直し、そこから新しい理解を得ること。',
  themes: ['学びと努力'],
  source: {
    work: '論語',
    section: '為政篇',
    original: '温故而知新、可以為師矣。',
    yomikudashi: '故きを温ねて新しきを知れば、以て師と為るべし。',
  },
  origin: ['段落1', '段落2'],
  usage: { examples: ['例文'], notes: [], mistakes: [] },
  confusables: [],
  related: [],
  refs: [{ title: '資料', url: 'https://example.com' }],
  uncertain: [],
  status: 'reviewed',
});
const errs = (patch, c = ctx) => validateWord({ ...valid(), ...patch }, c);

test('妥当な語はエラーなし', () => assert.deepEqual(errs({}), []));
test('5文字の語は4文字エラー', () => {
  assert.ok(errs({ word: '五十歩百歩' }).some((e) => e.includes('4文字')));
});
test('々は1文字として数える', () => {
  assert.equal(countChars('虎視眈々'), 4);
  assert.deepEqual(errs({ id: 'onko-chishin', word: '虎視眈々', reading: 'こしたんたん' }), []);
});
test('サロゲートペアの文字を1文字と数える', () => {
  assert.equal(countChars('𠮟咤激励'), 4);
});
test('カタカナの読みはひらがなエラー', () => {
  assert.ok(errs({ reading: 'オンコチシン' }).some((e) => e.includes('ひらがな')));
});
test('未定義のテーマはエラー', () => {
  assert.ok(errs({ themes: ['存在しない'] }).some((e) => e.includes('テーマ')));
});
test('originが1段落ならエラー', () => {
  assert.ok(errs({ origin: ['一段落だけ'] }).some((e) => e.includes('origin')));
});
test('reviewedでrefsが空ならエラー', () => {
  assert.ok(errs({ refs: [] }).some((e) => e.includes('refs')));
});
test('draftならrefsが空でもよい', () => {
  assert.deepEqual(errs({ refs: [], status: 'draft' }), []);
});
test('idがファイル名と違えばエラー', () => {
  assert.ok(errs({}, { ...ctx, filename: 'other.json' }).some((e) => e.includes('ファイル名')));
});
test('sourceがnullでもエラーなし', () => assert.deepEqual(errs({ source: null }), []));
test('originalがnullでuncertainが空ならエラー', () => {
  const s = { ...valid().source, original: null };
  assert.ok(errs({ source: s }).some((e) => e.includes('uncertain')));
});
test('originalがnullでもuncertainに理由があればOK', () => {
  const s = { ...valid().source, original: null };
  assert.deepEqual(errs({ source: s, uncertain: ['原文は確認できていない'] }), []);
});
test('statusがdraft/reviewed以外ならエラー', () => {
  assert.ok(errs({ status: 'done' }).some((e) => e.includes('status')));
});
test('usage.examplesが空ならエラー', () => {
  assert.ok(errs({ usage: { examples: [], notes: [], mistakes: [] } }).some((e) => e.includes('examples')));
});

test('uncertain が無ければエラー（詳細画面が落ちるため）', () => {
  const w = valid(); delete w.uncertain;
  assert.ok(validateWord(w, ctx).some((e) => e.includes('uncertain')));
});
test('usage.notes と usage.mistakes は配列が必要', () => {
  const w = valid(); delete w.usage.notes; delete w.usage.mistakes;
  const e = validateWord(w, ctx);
  assert.ok(e.some((m) => m.includes('usage.notes')));
  assert.ok(e.some((m) => m.includes('usage.mistakes')));
});
test('related と confusables は配列が必要', () => {
  assert.ok(errs({ related: {} }).some((e) => e.includes('related')));
  assert.ok(errs({ confusables: 'x' }).some((e) => e.includes('confusables')));
  assert.ok(errs({ confusables: [{ word: '' }] }).some((e) => e.includes('confusables')));
});
test('refs の各要素は title と http(s) の url が必要', () => {
  assert.ok(errs({ refs: [{}] }).some((e) => e.includes('refs')));
  assert.ok(errs({ refs: [''] }).some((e) => e.includes('refs')));
  assert.ok(errs({ refs: [{ title: 't', url: 'javascript:alert(1)' }] }).some((e) => e.includes('refs')));
  assert.ok(errs({ refs: [{ title: '', url: 'https://example.com' }] }).some((e) => e.includes('refs')));
});
test('draft でも refs の中身が不正ならエラー', () => {
  assert.ok(errs({ status: 'draft', refs: [{}] }).some((e) => e.includes('refs')));
});
test('source.original のキー欠落は uncertain が空ならエラー', () => {
  const s = valid().source; delete s.original;
  assert.ok(errs({ source: s }).some((e) => e.includes('original')));
});
