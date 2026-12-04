const norm = (s) =>
  String(s ?? '')
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .toLowerCase();

export function searchWords(words, query) {
  const q = norm(query).trim();
  if (!q) return [...words];
  return words.filter((w) => {
    const hay = [w.word, w.reading, w.meaning, w.source?.work, ...(w.themes ?? [])].map(norm);
    return hay.some((t) => t.includes(q));
  });
}
