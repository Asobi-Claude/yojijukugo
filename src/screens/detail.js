import { h } from '../lib/dom.js';
import { relatedLinks } from '../lib/related.js';
import { getLog, updateLog } from '../lib/state.js';
import { markRead } from '../lib/review.js';

const para = (t) => h('p', { class: 'body-serif' }, t);

export function render(root, ctx, r) {
  const w = ctx.words.get(r.id);
  const back = h('a', { class: 'back', href: '#/', 'aria-label': 'ホームへ戻る' }, '‹');
  if (!w) {
    root.append(back, h('div', { class: 'empty' }, '見つかりません。', h('br'), '語が削除されたか、アドレスが違うようです。'), h('a', { class: 'btn', href: '#/' }, 'ホームへ戻る'));
    return;
  }
  const s = w.source;
  const section = (title, ...kids) => h('section', { class: 'section gap12' }, h('h2', { class: 'h2-lg' }, title), ...kids);

  root.append(
    h('div', { class: 'row' }, back, h('span', { class: 'sub' }, s ? `${s.work}${s.section ? ' ・ ' + s.section : ''}` : '')),
    h('header', { class: 'dhead' },
      w.status === 'draft' ? h('div', { class: 'eyebrow', style: 'color:#B5362B' }, '【下書き・未確認】') : null,
      h('div', { class: 'eyebrow' }, s ? s.work : '出典は漢籍ではありません'),
      h('h1', { class: 'dtitle', lang: 'ja' }, w.word),
      h('div', { class: 'sub' }, w.reading),
      h('p', { class: 'dmeaning' }, w.meaning)),
    section('成り立ち',
      w.origin.map(para),
      s && s.original
        ? h('div', { class: 'quote' },
            h('div', { class: 'sub' }, '原文'),
            h('div', { class: 'orig' }, s.original),
            s.yomikudashi && [h('div', { class: 'sub mt' }, '読み下し'), h('div', { class: 'yomi' }, s.yomikudashi)])
        : null),
    section('使い方',
      w.usage.examples.map((e) => h('div', { class: 'example' }, e)),
      w.usage.notes.map((n) => h('p', { class: 'body-sans' }, n)),
      w.usage.mistakes.length ? h('div', { class: 'mistakes' }, h('div', { class: 'sub' }, '誤用・書き間違い'), h('ul', {}, w.usage.mistakes.map((m) => h('li', {}, m)))) : null)
  );

  const rel = relatedLinks(w, ctx.words);
  if (rel.length) {
    root.append(
      section('あわせて読む',
        h('div', { class: 'rel' },
          rel.map((x) => {
            const inner = [h('div', { class: 'rel-text' }, h('span', { class: 'rel-word' }, x.word), h('span', { class: 'sub' }, x.note)), x.id ? h('span', { class: 'arrow' }, '›') : null];
            return x.id ? h('a', { class: 'rel-row', href: `#/word/${encodeURIComponent(x.id)}` }, inner) : h('div', { class: 'rel-row' }, inner);
          })))
    );
  }

  if (w.uncertain.length) {
    root.append(h('aside', { class: 'uncertain' }, h('b', {}, '諸説・要確認'), h('ul', {}, w.uncertain.map((u) => h('li', {}, u)))));
  }

  const already = !!getLog()[w.id];
  const msg = h('div', { class: 'done', 'aria-live': 'polite' }, already ? '読んだ語に加えてあります。' : '');
  const btn = h('button', { class: 'btn block', id: 'mark-read', type: 'button', hidden: already }, '読んだ語に加える');
  btn.addEventListener('click', () => {
    const saved = updateLog(markRead(getLog(), w.id, Date.now()));
    msg.textContent = saved ? '読んだ語に加えました。明日から復習に出ます。' : 'この端末では記録を保存できません。';
    btn.hidden = true;
  });
  root.append(btn, msg);
}
