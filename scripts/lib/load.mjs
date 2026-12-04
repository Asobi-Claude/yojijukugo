import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateWord } from './validate.mjs';

export function loadAll(root) {
  const themes = JSON.parse(readFileSync(join(root, 'data/themes.json'), 'utf8'));
  const dir = join(root, 'data/words');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const words = [];
  const problems = [];
  const counts = { draft: 0, reviewed: 0 };
  for (const f of files) {
    let w;
    try {
      w = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    } catch (err) {
      problems.push(`${f}: JSON構文エラー（${err.message}）`);
      continue;
    }
    for (const m of validateWord(w, { themes, filename: f })) problems.push(`${f}: ${m}`);
    if (w && w.status in counts) counts[w.status]++;
    words.push(w);
  }
  return { themes, words, problems, counts, fileCount: files.length };
}
