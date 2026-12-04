import { h } from '../lib/dom.js';
import { pickDaily } from '../lib/daily.js';
import { getLog } from '../lib/state.js';
import { dueWords } from '../lib/review.js';

const weekday = '日月火水木金土';
const today = () => {
  const d = new Date();
  return `${d.getMonth() + 1}月${d.getDate()}日 ${weekday[d.getDay()]}曜日`;
};

export function render(root, ctx) {
  const { words, index } = ctx;
  root.append(
    h('div', { class: 'row' }, h('h1', { class: 'app-title' }, '四字熟語'), h('span', { class: 'sub' }, today()))
  );

  const due = dueWords(getLog(), Date.now()).filter((x) => words.has(x));
  if (due.length) root.append(h('a', { class: 'notice', href: '#/log' }, h('span', {}, `復習する語が${due.length}語あります`), h('span', {}, '›')));

  const id = pickDaily(index.daily, new Date());
  const w = id && words.get(id);
  if (!w) {
    root.append(h('div', { class: 'empty' }, 'まだ読める語がありません。', h('br'), '語が追加されると、ここに今日の一語が出ます。'));
    return;
  }

  const origin = w.source ? `出典『${w.source.work}』${w.source.section ?? ''}` : '日本で生まれた言葉、または出典が漢籍ではない言葉';
  root.append(
    h('section', { class: 'today' },
      h('div', { class: 'row' }, h('span', { class: 'eyebrow' }, '今日の一語')),
      h('div', { class: 'today-body' },
        h('div', { class: 'vtitle', lang: 'ja' }, w.word),
        h('div', { class: 'today-text' },
          h('div', { class: 'sub' }, w.reading),
          h('div', { class: 'today-meaning' }, w.meaning),
          h('div', { class: 'today-origin' }, origin))),
      h('a', { class: 'btn', href: `#/word/${encodeURIComponent(w.id)}` }, '成り立ちから読む'))
  );

  if (index.sources.length) {
    root.append(
      h('section', { class: 'section' },
        h('h2', { class: 'h2' }, '出典から辿る'),
        h('div', { class: 'chips' },
          index.sources.map((s) => h('a', { class: 'chip-card', href: `#/search/${encodeURIComponent(s.work)}` }, h('b', {}, s.work), h('span', { class: 'sub' }, `${s.ids.length}語`)))))
    );
  }

  const themes = index.themes.filter((t) => t.ids.length);
  if (themes.length) {
    root.append(
      h('section', { class: 'section' },
        h('h2', { class: 'h2' }, 'テーマから探す'),
        h('div', { class: 'tags' }, themes.map((t) => h('a', { class: 'tag', href: `#/search/${encodeURIComponent(t.name)}` }, t.name))))
    );
  }
}
