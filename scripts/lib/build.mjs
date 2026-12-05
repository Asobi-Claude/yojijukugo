const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function buildData(allWords, themeNames, { includeDrafts = false } = {}) {
  const words = allWords.filter((w) => includeDrafts || w.status === 'reviewed').sort(byId);
  const daily = words.map((w) => w.id);

  const bySource = new Map();
  for (const w of words) {
    if (!w.source) continue;
    if (!bySource.has(w.source.work)) bySource.set(w.source.work, []);
    bySource.get(w.source.work).push(w.id);
  }
  const sources = [...bySource]
    .map(([work, ids]) => ({ work, ids }))
    .sort((a, b) => a.work.localeCompare(b.work, 'ja'));

  const themes = themeNames.map((name) => ({
    name,
    ids: words.filter((w) => w.themes.includes(name)).map((w) => w.id),
  }));

  return { words, sources, themes, daily };
}
