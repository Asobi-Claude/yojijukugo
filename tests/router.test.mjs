import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/router.js';

test('空とルートはhome', () => {
  assert.deepEqual(route(''), { name: 'home' });
  assert.deepEqual(route('#/'), { name: 'home' });
});
test('#/word/<id>', () => assert.deepEqual(route('#/word/onko-chishin'), { name: 'word', id: 'onko-chishin' }));
test('#/search と #/search/<q>', () => {
  assert.deepEqual(route('#/search'), { name: 'search', q: '' });
  assert.deepEqual(route('#/search/%E8%AB%96%E8%AA%9E'), { name: 'search', q: '論語' });
});
test('#/log', () => assert.deepEqual(route('#/log'), { name: 'log' }));
test('未知のパスはnotfound', () => assert.deepEqual(route('#/zzz'), { name: 'notfound' }));
test('壊れたパーセントエンコードでも落ちない', () => assert.deepEqual(route('#/search/%E0%A4%A'), { name: 'search', q: '%E0%A4%A' }));
