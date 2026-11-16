// Cross-check every static i18n key reference in the source against en.json.
// Catches typos, keys that were renamed, and keys used but never defined
// (which would render as the raw key in the UI).
//
// usage: node scripts/i18n/audit-keys.mjs [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEn, loadLocale } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../../src');
const verbose = process.argv.includes('--verbose');

const en = loadEn();
const zh = loadLocale('zh-CN');

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === '__tests__' || e.name === 'node_modules') continue;
      walk(p);
    } else if (/\.(tsx|ts)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) files.push(p);
  }
})(srcRoot);

// t('key'), t("key"), i18n.t('key'), i18nKey="key", defaultKey
const patterns = [
  /\bt\(\s*['"]([\w.-]+)['"]/g,
  /\bi18n\.t\(\s*['"]([\w.-]+)['"]/g,
  /\bi18nKey=\{?\s*['"]([\w.-]+)['"]/g,
  /\bdefaults=\{?\s*['"]?/g, // ignore, handled via i18nKey
];

const refs = new Map(); // key -> Set('file:line')
const dynamic = [];

for (const file of files) {
  const rel = path.relative(srcRoot, file).replace(/\\/g, '/');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*)/.test(line)) return;
    for (const re of patterns.slice(0, 3)) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        const key = m[1];
        if (!refs.has(key)) refs.set(key, new Set());
        refs.get(key).add(`${rel}:${i + 1}`);
      }
    }
    // templated keys such as t(`wiki.${x}`) cannot be checked statically
    for (const m of line.matchAll(/\bt\(\s*`([^`]+)`/g)) {
      if (m[1].includes('${')) dynamic.push(`${rel}:${i + 1}  ${m[1]}`);
    }
  });
}

const missingEn = [];
const missingZh = [];
for (const [key, where] of refs) {
  // plural lookups like foo_one / foo_other are satisfied by the plural base rule
  const base = key.replace(/_(one|other|zero|two|few|many)$/, '');
  const inEn = key in en || base in en || `${base}_other` in en;
  const inZh = key in zh || base in zh || `${base}_other` in zh;
  if (!inEn) missingEn.push([key, [...where]]);
  else if (!inZh) missingZh.push([key, [...where]]);
}

const sorted = (arr) => arr.sort((a, b) => a[0].localeCompare(b[0]));
console.log(`静态引用的 key 总数: ${refs.size}`);
console.log(`en.json 中缺失: ${missingEn.length}`);
for (const [k, w] of sorted(missingEn)) console.log(`  ✗ ${k}   ${w.slice(0, 3).join(', ')}`);
console.log(`zh-CN.json 中缺失: ${missingZh.length}`);
for (const [k, w] of sorted(missingZh)) console.log(`  ✗ ${k}   ${w.slice(0, 3).join(', ')}`);
console.log(`动态拼接 key（无法静态校验）: ${dynamic.length}`);
if (verbose) for (const d of dynamic) console.log('  · ' + d);

// unused en.json keys: informational only
const unused = Object.keys(en).filter((k) => !refs.has(k));
console.log(`en.json 中未被静态引用（可能由动态 key 或后端使用）: ${unused.length}`);
process.exit(missingEn.length || missingZh.length ? 1 : 0);
