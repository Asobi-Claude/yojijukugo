import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll } from './lib/load.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { problems, counts, fileCount } = loadAll(root);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} 件のエラー`);
  process.exit(1);
}
console.log(`OK ${fileCount} 語`);
if (process.argv.includes('--status')) console.log(`reviewed: ${counts.reviewed} / draft: ${counts.draft}`);
