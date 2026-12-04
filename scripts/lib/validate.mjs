export const countChars = (s) => Array.from(s).length;

const HIRAGANA = /^[\u3041-\u3096\u30fc]+$/u;
const ID = /^[a-z]+(-[a-z]+)*$/;
const STATUSES = ['draft', 'reviewed'];
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isArr = (v) => Array.isArray(v);
const isStrArr = (v) => isArr(v) && v.every(isStr);
const isHttp = (u) => typeof u === 'string' && /^https?:\/\/\S+$/.test(u);
const isRef = (r) => r && typeof r === 'object' && isStr(r.title) && isHttp(r.url);

export function validateWord(w, { themes, filename }) {
  const e = [];
  if (!w || typeof w !== 'object') return ['語のデータがオブジェクトではありません'];

  if (!isStr(w.id) || !ID.test(w.id)) e.push('id は半角英小文字とハイフンで書く');
  else if (`${w.id}.json` !== filename) e.push(`id がファイル名と一致しない（${filename}）`);

  if (!isStr(w.word) || countChars(w.word) !== 4) e.push('word はちょうど4文字にする');
  if (!isStr(w.reading) || !HIRAGANA.test(w.reading)) e.push('reading はひらがなのみにする');
  if (!isStr(w.meaning)) e.push('meaning が空');

  if (!isArr(w.themes) || w.themes.length === 0) e.push('themes が空');
  else for (const t of w.themes) if (!themes.includes(t)) e.push(`テーマ「${t}」は data/themes.json にない`);

  if (!isArr(w.origin) || w.origin.length < 2 || !w.origin.every(isStr)) e.push('origin は2段落以上の文字列配列にする');

  const ex = w.usage?.examples;
  if (!isArr(ex) || ex.length < 1 || !ex.every(isStr)) e.push('usage.examples は1つ以上必要');

  if (!isStrArr(w.usage?.notes)) e.push('usage.notes は文字列の配列にする（なければ空配列）');
  if (!isStrArr(w.usage?.mistakes)) e.push('usage.mistakes は文字列の配列にする（なければ空配列）');
  if (!isStrArr(w.uncertain)) e.push('uncertain は文字列の配列にする（なければ空配列）');
  if (!isArr(w.confusables) || !w.confusables.every((c) => c && isStr(c.word) && isStr(c.note))) e.push('confusables は {word, note} の配列にする（なければ空配列）');
  if (!isStrArr(w.related)) e.push('related は id の配列にする（なければ空配列）');
  if (!isArr(w.refs) || !w.refs.every(isRef)) e.push('refs は {title, url(http/https)} の配列にする');

  if (!STATUSES.includes(w.status)) e.push('status は draft か reviewed');

  const unc = isArr(w.uncertain) ? w.uncertain : [];
  if (w.source !== null && w.source !== undefined) {
    if (!isStr(w.source.work)) e.push('source.work が空');
    const o = w.source.original;
    if (o !== null && !isStr(o)) e.push('source.original は文字列か null にする（キーを省略しない）');
    if (o == null && unc.length === 0) e.push('source.original が null のときは uncertain に理由を書く');
  }

  if (w.status === 'reviewed' && isArr(w.refs) && w.refs.length < 1) e.push('reviewed には refs が1つ以上必要');
  return e;
}
