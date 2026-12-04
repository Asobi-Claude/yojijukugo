import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countChars } from '../scripts/lib/validate.mjs';

const rows = readFileSync(new URL('../data/assignments/gemini-1.txt', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t'));

test('割り当て表は36行', () => assert.equal(rows.length, 36));
test('全行が3列', () => assert.ok(rows.every((r) => r.length === 3)));
test('idが重複しない', () => assert.equal(new Set(rows.map((r) => r[0])).size, rows.length));
test('wordが重複しない', () => assert.equal(new Set(rows.map((r) => r[1])).size, rows.length));
test('wordはすべて4文字', () => assert.ok(rows.every((r) => countChars(r[1]) === 4)));
test('readingはひらがなのみ', () => assert.ok(rows.every((r) => /^[\u3041-\u3096\u30fc]+$/u.test(r[2]))));
test('idは半角英小文字とハイフン', () => assert.ok(rows.every((r) => /^[a-z]+(-[a-z]+)*$/.test(r[0]))));
test('見本の温故知新を含まない', () => assert.ok(!rows.some((r) => r[0] === 'onko-chishin' || r[1] === '温故知新')));
