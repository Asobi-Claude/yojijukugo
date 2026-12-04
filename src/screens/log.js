import { h } from '../lib/dom.js';
import { getLog, updateLog } from '../lib/state.js';
import { dueWords, answer } from '../lib/review.js';
import { exportLog, importLog, mergeLogs } from '../lib/store.js';

const fmt = (t) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
};

export function render(root, ctx) {
  const reviewBox = h('section', { class: 'section' });
  const listBox = h('section', { class: 'section' });
  const note = h('div', { class: 'sub', 'aria-live': 'polite' });
  root.append(h('h1', { class: 'app-title' }, '記録'), reviewBox, listBox, backupBox(ctx, note, () => draw()), note);

  function draw() {
    const log = getLog();
    const due = dueWords(log, Date.now()).filter((id) => ctx.words.has(id));
    reviewBox.replaceChildren(h('h2', { class: 'h2' }, '復習'));
    if (!due.length) {
      reviewBox.append(h('div', { class: 'empty' }, Object.keys(log).length ? '今日の復習はありません。' : 'まだ読んだ語がありません。語を読んで「読んだ語に加える」を押すと、翌日から復習が出ます。'));
    } else {
      reviewBox.append(reviewCard(ctx.words.get(due[0]), due.length, (remembered) => {
        const next = { ...getLog(), [due[0]]: answer(getLog()[due[0]], remembered, Date.now()) };
        if (!updateLog(next)) note.textContent = 'この端末では記録を保存できません。';
        draw();
      }));
    }

    const read = Object.entries(log).filter(([id]) => ctx.words.has(id)).sort((a, b) => b[1].readAt - a[1].readAt);
    listBox.replaceChildren(h('h2', { class: 'h2' }, `読んだ語（${read.length}）`));
    if (read.length) {
      listBox.append(h('div', { class: 'results' }, read.map(([id, e]) => {
        const w = ctx.words.get(id);
        return h('a', { class: 'hit', href: `#/word/${encodeURIComponent(id)}` },
          h('div', { class: 'hit-top' }, h('b', { class: 'hit-word' }, w.word), h('span', { class: 'sub' }, `${fmt(e.readAt)}に読了${e.due === null ? ' ・ 復習完了' : ''}`)));
      })));
    }
  }
  draw();
}

function reviewCard(w, remaining, onAnswer) {
  const answerBox = h('div', { class: 'review-answer', hidden: true }, w.origin.map((p) => h('p', { class: 'body-serif' }, p)));
  const choices = h('div', { class: 'choices', hidden: true },
    h('button', { class: 'btn', type: 'button', onclick: () => onAnswer(true) }, '思い出せた'),
    h('button', { class: 'btn ghost', type: 'button', onclick: () => onAnswer(false) }, 'もう一度'));
  const show = h('button', { class: 'btn', type: 'button', onclick: () => { answerBox.hidden = false; choices.hidden = false; show.hidden = true; } }, '答えを見る');
  return h('div', { class: 'today' },
    h('div', { class: 'row' }, h('span', { class: 'eyebrow' }, '成り立ちを思い出してください'), h('span', { class: 'sub' }, `残り${remaining}語`)),
    h('div', { class: 'dtitle small', lang: 'ja' }, w.word),
    show, answerBox, choices);
}

function backupBox(ctx, note, redraw) {
  const file = h('input', { type: 'file', accept: 'application/json,.json', id: 'import-file', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    const r = importLog(await f.text());
    if (!r.ok) { note.textContent = r.error; return; }
    const m = mergeLogs(getLog(), r.log);
    const saved = updateLog(m.log);
    note.textContent = saved ? `取り込みました（${m.added}語を追加）。` : 'この端末では記録を保存できません。';
    redraw();
  });
  const doExport = () => {
    const url = URL.createObjectURL(new Blob([exportLog(getLog())], { type: 'application/json' }));
    const a = h('a', { href: url, download: 'yoji-log.json' });
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    note.textContent = '記録を書き出しました。';
  };
  return h('section', { class: 'section' },
    h('h2', { class: 'h2' }, 'バックアップ'),
    h('div', { class: 'choices' },
      h('button', { class: 'btn ghost', type: 'button', onclick: doExport }, '書き出す'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => file.click() }, '取り込む')),
    file);
}
