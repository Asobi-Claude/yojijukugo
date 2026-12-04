export function relatedLinks(word, words) {
  const byText = new Map([...words.values()].map((w) => [w.word, w.id]));
  const out = [];
  const seen = new Set();
  for (const c of word.confusables ?? []) {
    if (seen.has(c.word)) continue;
    seen.add(c.word);
    out.push({ word: c.word, note: c.note, id: byText.get(c.word) ?? null });
  }
  for (const id of word.related ?? []) {
    const w = words.get(id);
    if (!w || seen.has(w.word)) continue;
    seen.add(w.word);
    out.push({ word: w.word, note: w.meaning, id: w.id });
  }
  return out;
}
