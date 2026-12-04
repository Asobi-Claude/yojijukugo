import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderSw } from '../scripts/lib/sw.mjs';

const tpl = "const CACHE='yoji-__BUILD_ID__';const FILES=__FILES__;";

test('キャッシュ名にビルドIDが入る', () => {
  assert.ok(renderSw(tpl, 'abc12345', ['index.html']).includes("'yoji-abc12345'"));
});
test('ファイル一覧がJSON配列として入る', () => {
  const out = renderSw(tpl, 'x', ['index.html', 'data/words.json']);
  assert.ok(out.includes('["index.html","data/words.json"]'));
});
test('ビルドIDが違えば出力も違う（語を足すと古いキャッシュが残らない）', () => {
  assert.notEqual(renderSw(tpl, 'aaaa', ['a']), renderSw(tpl, 'bbbb', ['a']));
});
test('実際のsw.jsテンプレートに置換点が1つずつある', () => {
  const src = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
  assert.equal(src.split('__BUILD_ID__').length - 1, 1);
  assert.equal(src.split('__FILES__').length - 1, 1);
});

test('事前キャッシュはHTTPキャッシュを使わず取得し直す（古いファイルを新キャッシュに入れない）', () => {
  const src = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
  assert.match(src, /cache:\s*'reload'/);
});
