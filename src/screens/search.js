import { h } from '../lib/dom.js';
import { searchWords } from '../lib/search.js';

export function render(root, ctx, r) {
  const all = [...ctx.words.values()];
  const input = h('input', { id: 'q', class: 'search-input', type: 'search', placeholder: '語・読み・出典・テーマをさがす', value: r.q ?? '', autocomplete: 'off', 'aria-label': '検索' });
  const list = h('div', { class: 'results', 'aria-live': 'polite' });
  const draw = () => {
    const hits = searchWords(all, input.value);
    list.replaceChildren(
      ...(hits.length
        ? hits.map((w) =>
            h('a', { class: 'hit', href: `#/word/${encodeURIComponent(w.id)}` },
              h('div', { class: 'hit-top' }, h('b', { class: 'hit-word' }, w.word), h('span', { class: 'sub' }, w.reading)),
              h('div', { class: 'sub' }, w.meaning)))
        : [h('div', { class: 'empty' }, all.length ? '見つかりませんでした。別の言葉で試してください。' : 'まだ読める語がありません。')])
    );
  };
  input.addEventListener('input', draw);
  root.append(h('h1', { class: 'app-title' }, 'さがす'), input, list);
  draw();
}
