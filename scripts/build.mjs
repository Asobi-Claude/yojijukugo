import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll } from './lib/load.mjs';
import { buildData } from './lib/build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { themes, words, problems } = loadAll(root);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} 件のエラーがあるためビルドしません`);
  process.exit(1);
}

const data = buildData(words, themes);
const wordsJson = JSON.stringify(data.words);
const version = createHash('sha256').update(wordsJson).digest('hex').slice(0, 8);
const index = { sources: data.sources, themes: data.themes, daily: data.daily, version };

const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'data'), { recursive: true });
if (existsSync(join(root, 'src'))) cpSync(join(root, 'src'), dist, { recursive: true });
writeFileSync(join(dist, 'data/words.json'), wordsJson);
writeFileSync(join(dist, 'data/index.json'), JSON.stringify(index));
console.log(`built ${data.words.length} words (version ${version})`);
