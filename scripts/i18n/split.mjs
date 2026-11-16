// Split the keys missing from a locale into balanced chunks for translation.
// usage: node scripts/i18n/split.mjs --locale zh-CN --target 250 --out ../../i18n-work
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEn, loadLocale } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const locale = arg('locale', 'zh-CN');
const targetSize = Number(arg('target', '250'));
const outDir = path.resolve(__dirname, arg('out', '../../i18n-work'));

const en = loadEn();
const existing = loadLocale(locale);
const missing = Object.keys(en).filter((k) => !(k in existing));

// group by top-level namespace, keeping en.json order
const groups = new Map();
for (const key of missing) {
  const ns = key.split('.')[0];
  if (!groups.has(ns)) groups.set(ns, []);
  groups.get(ns).push(key);
}

const chunks = [];
let current = { keys: [], namespaces: new Set() };
for (const [ns, allKeys] of groups) {
  // a single very large namespace is sliced into target-sized pieces
  for (let i = 0; i < allKeys.length; i += targetSize) {
    const keys = allKeys.slice(i, i + targetSize);
    const fits = current.keys.length + keys.length <= targetSize * 1.35;
    if (current.keys.length && !fits) {
      chunks.push(current);
      current = { keys: [], namespaces: new Set() };
    }
    current.keys.push(...keys);
    current.namespaces.add(ns);
  }
}
if (current.keys.length) chunks.push(current);

fs.rmSync(path.join(outDir, 'chunks'), { recursive: true, force: true });
fs.rmSync(path.join(outDir, 'out'), { recursive: true, force: true });
fs.mkdirSync(path.join(outDir, 'chunks'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'out'), { recursive: true });

const manifest = [];
chunks.forEach((chunk, i) => {
  const id = `c${String(i).padStart(2, '0')}`;
  const obj = {};
  for (const k of chunk.keys) obj[k] = en[k];
  fs.writeFileSync(path.join(outDir, 'chunks', `${id}.json`), JSON.stringify(obj, null, 2), 'utf8');
  manifest.push({ id, count: chunk.keys.length, namespaces: [...chunk.namespaces] });
});

fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`locale=${locale} missing=${missing.length} chunks=${chunks.length} -> ${path.join(outDir, 'chunks')}`);
for (const m of manifest) {
  console.log(`${m.id}  ${String(m.count).padStart(4)} keys  ${m.namespaces.slice(0, 6).join(', ')}${m.namespaces.length > 6 ? ` +${m.namespaces.length - 6}` : ''}`);
}
