import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll } from './lib/load.mjs';
import { buildData } from './lib/build.mjs';
import { renderSw } from './lib/sw.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { themes, words, problems } = loadAll(root);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} 件のエラーがあるためビルドしません`);
  process.exit(1);
}

// --preview: 下書きも含めて dist-preview/ に出力する（手元で読んで確認するためのもの。公開には使わない）
const preview = process.argv.includes('--preview');
const data = buildData(words, themes, { includeDrafts: preview });
const wordsJson = JSON.stringify(data.words);
const version = createHash('sha256').update(wordsJson).digest('hex').slice(0, 8);
const index = { sources: data.sources, themes: data.themes, daily: data.daily, version };

const dist = join(root, preview ? 'dist-preview' : 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'data'), { recursive: true });
if (existsSync(join(root, 'src'))) cpSync(join(root, 'src'), dist, { recursive: true });
writeFileSync(join(dist, 'data/words.json'), wordsJson);
writeFileSync(join(dist, 'data/index.json'), JSON.stringify(index));
// service worker: cache name = hash of every shipped file, so any change invalidates old caches
const listFiles = (dir, prefix = '') =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? listFiles(join(dir, d.name), `${prefix}${d.name}/`) : [`${prefix}${d.name}`]);
const files = listFiles(dist).filter((f) => f !== 'sw.js').sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
const buildId = hash.digest('hex').slice(0, 8);
writeFileSync(join(dist, 'sw.js'), renderSw(readFileSync(join(root, 'src/sw.js'), 'utf8'), buildId, files));

console.log(`built ${data.words.length} words (version ${version}, build ${buildId})`);
