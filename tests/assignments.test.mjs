import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { countChars } from '../scripts/lib/validate.mjs';

const dir = new URL('../data/assignments/', import.meta.url);
const files = readdirSync(dir).filter((f) => /^gemini-\d+\.txt$/.test(f)).sort();
const byFile = Object.fromEntries(
  files.map((f) => [f, readFileSync(new URL(f, dir), 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t'))])
);
const rows = Object.values(byFile).flat();

test('割り当て表は9つに分かれている', () => assert.deepEqual(files, ['gemini-1.txt', 'gemini-2.txt', 'gemini-3.txt', 'gemini-4.txt', 'gemini-5.txt', 'gemini-6.txt', 'gemini-7.txt', 'gemini-8.txt', 'gemini-9.txt']));
test('1ファイルは30〜100語', () => {
  for (const [f, r] of Object.entries(byFile)) assert.ok(r.length >= 30 && r.length <= 100, `${f}: ${r.length}`);
});
test('合計700語', () => assert.equal(rows.length, 700));
test('全行が3列', () => assert.ok(rows.every((r) => r.length === 3)));
test('idが全ファイルを通して重複しない', () => assert.equal(new Set(rows.map((r) => r[0])).size, rows.length));
test('wordが全ファイルを通して重複しない', () => assert.equal(new Set(rows.map((r) => r[1])).size, rows.length));
test('wordはすべて4文字', () => assert.ok(rows.every((r) => countChars(r[1]) === 4), rows.filter((r) => countChars(r[1]) !== 4).join(',')));
test('readingはひらがなのみ', () => assert.ok(rows.every((r) => /^[\u3041-\u3096\u30fc]+$/u.test(r[2])), rows.filter((r) => !/^[\u3041-\u3096\u30fc]+$/u.test(r[2])).join(',')));
test('idは半角英小文字とハイフン', () => assert.ok(rows.every((r) => /^[a-z]+(-[a-z]+)*$/.test(r[0])), rows.filter((r) => !/^[a-z]+(-[a-z]+)*$/.test(r[0])).join(',')));
test('見本の温故知新を含まない', () => assert.ok(!rows.some((r) => r[0] === 'onko-chishin' || r[1] === '温故知新')));
