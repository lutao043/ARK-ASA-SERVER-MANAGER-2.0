// Chunk the *pre-existing* zh-CN translations (those already in git HEAD) for proof-reading.
// Each chunk carries both the English source and the current Chinese so the reviewer can compare.
// usage: node scripts/i18n/split-proofread.mjs [--target 250]
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadEn, loadLocale, flatten } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const targetSize = Number(arg('target', '250'));
const outDir = path.resolve(repoRoot, arg('out', 'i18n-work/proofread'));

const original = flatten(JSON.parse(execSync('git show HEAD:src/i18n/locales/zh-CN.json', { cwd: repoRoot, encoding: 'utf8' })));
const en = loadEn();
const current = loadLocale('zh-CN');

const keys = Object.keys(original).filter((k) => k in en && typeof original[k] === 'string' && original[k].trim());

const groups = new Map();
for (const key of keys) {
  const ns = key.split('.')[0];
  if (!groups.has(ns)) groups.set(ns, []);
  groups.get(ns).push(key);
}

const chunks = [];
let buf = [];
for (const [, nsKeys] of groups) {
  for (let i = 0; i < nsKeys.length; i += targetSize) {
    const slice = nsKeys.slice(i, i + targetSize);
    if (buf.length && buf.length + slice.length > targetSize * 1.35) {
      chunks.push(buf);
      buf = [];
    }
    buf.push(...slice);
  }
}
if (buf.length) chunks.push(buf);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'chunks'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'out'), { recursive: true });

const manifest = [];
chunks.forEach((chunkKeys, i) => {
  const id = `p${String(i).padStart(2, '0')}`;
  const obj = {};
  for (const k of chunkKeys) obj[k] = { en: en[k], zh: current[k] ?? original[k] };
  fs.writeFileSync(path.join(outDir, 'chunks', `${id}.json`), JSON.stringify(obj, null, 2), 'utf8');
  manifest.push({ id, count: chunkKeys.length, namespaces: [...new Set(chunkKeys.map((k) => k.split('.')[0]))] });
});
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log(`pre-existing keys: ${keys.length}, chunks: ${chunks.length}`);
for (const m of manifest) console.log(`${m.id}  ${String(m.count).padStart(4)}  ${m.namespaces.slice(0, 5).join(', ')}${m.namespaces.length > 5 ? ` +${m.namespaces.length - 5}` : ''}`);
