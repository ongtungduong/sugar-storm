// Writes exports/<level>.csv and exports/<level>-phrases.csv from src/data/levels/*.json
// for the owner's review of Vietnamese meanings. UTF-8 with BOM so Excel shows Vietnamese.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const levels = ['starters', 'movers', 'flyers', 'adult'];
const BOM = '﻿';

const cell = (v) => {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows) => BOM + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';

const outDir = join(root, 'exports');
mkdirSync(outDir, { recursive: true });

for (const level of levels) {
  const data = JSON.parse(readFileSync(join(root, 'src/data/levels', `${level}.json`), 'utf8'));
  const words = [['id', 'word', 'vi', 'pos', 'topic'], ...data.words.map((w) => [w.id, w.word, w.vi, w.pos, w.topic])];
  const phrases = [['topic', 'phrase'], ...data.topics.flatMap((t) => t.phrases.map((p) => [t.id, p]))];
  writeFileSync(join(outDir, `${level}.csv`), toCsv(words));
  writeFileSync(join(outDir, `${level}-phrases.csv`), toCsv(phrases));
  console.log(`exports/${level}.csv: ${data.words.length} words; exports/${level}-phrases.csv: ${phrases.length - 1} phrases`);
}
