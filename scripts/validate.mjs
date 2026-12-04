import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateWord } from './lib/validate.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const themes = JSON.parse(readFileSync(join(root, 'data/themes.json'), 'utf8'));
const dir = join(root, 'data/words');
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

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
  if (w.status in counts) counts[w.status]++;
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} 件のエラー`);
  process.exit(1);
}
console.log(`OK ${files.length} 語`);
if (process.argv.includes('--status')) console.log(`reviewed: ${counts.reviewed} / draft: ${counts.draft}`);
