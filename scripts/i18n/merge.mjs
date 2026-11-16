// Merge translated chunks into a locale file, preserving en.json structure and existing translations.
// usage: node scripts/i18n/merge.mjs --locale zh-CN --in ../../i18n-work/out [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEn, loadLocale, flatten, placeholders } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, '../../src/i18n/locales');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const locale = arg('locale', 'zh-CN');
const inDir = path.resolve(__dirname, arg('in', `../../i18n-work/out/${locale}`));
const checkOnly = process.argv.includes('--check');

const en = loadEn();
const existing = loadLocale(locale);
const enRaw = JSON.parse(fs.readFileSync(path.join(localesDir, 'en.json'), 'utf8'));

const files = fs.existsSync(inDir) ? fs.readdirSync(inDir).filter((f) => /^c\d+\.json$/.test(f)).sort() : [];
const merged = {};
const problems = [];
let provided = 0;

for (const f of files) {
  let obj;
  try {
    obj = JSON.parse(fs.readFileSync(path.join(inDir, f), 'utf8'));
  } catch (e) {
    problems.push(`${f}: invalid JSON (${e.message})`);
    continue;
  }
  for (const [k, v] of Object.entries(flatten(obj))) {
    provided++;
    if (!(k in en)) {
      problems.push(`${f}: unknown key "${k}"`);
      continue;
    }
    if (typeof v !== 'string' || !v.trim()) {
      problems.push(`${f}: empty/non-string value for "${k}"`);
      continue;
    }
    const a = placeholders(en[k]).join(',');
    const b = placeholders(v).join(',');
    if (a !== b) problems.push(`${f}: placeholder mismatch for "${k}" en=[${a}] got=[${b}]`);
    merged[k] = v.trim();
  }
}

const stillMissing = Object.keys(en).filter((k) => !(k in merged) && !(k in existing));
if (problems.length) {
  console.error(`✗ ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 60)) console.error('  - ' + p);
  if (problems.length > 60) console.error(`  ... ${problems.length - 60} more`);
}
if (stillMissing.length) {
  console.error(`✗ ${stillMissing.length} key(s) still untranslated:`);
  console.error(stillMissing.slice(0, 40).map((k) => '  - ' + k).join('\n'));
}

if (problems.length || stillMissing.length) {
  console.error(`\nnot writing ${locale}.json (use --force to write anyway)`);
  if (!process.argv.includes('--force')) process.exit(1);
}

// rebuild in en.json structure order; keep stale extra keys at the end
function rebuild(node, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = rebuild(v, key);
    else {
      const value = merged[key] ?? existing[key] ?? en[key];
      out[k] = value;
    }
  }
  return out;
}

const result = rebuild(enRaw);

// preserve keys that exist in the current locale but not in en.json (legacy keys still referenced by code)
const extras = {};
for (const [k, v] of Object.entries(existing)) {
  if (!(k in en)) extras[k] = v;
}
for (const [dotted, value] of Object.entries(extras)) {
  const parts = dotted.split('.');
  let node = result;
  for (const part of parts.slice(0, -1)) {
    if (typeof node[part] !== 'object' || node[part] === null) node[part] = {};
    node = node[part];
  }
  node[parts[parts.length - 1]] = value;
}

const target = path.join(localesDir, `${locale}.json`);
if (!checkOnly) {
  fs.writeFileSync(target, JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(`✓ wrote ${target} (${Object.keys(merged).length} translated + existing, ${Object.keys(extras).length} legacy keys)`);
} else {
  console.log(`check-only: ${provided} values provided, ${Object.keys(merged).length} accepted, ${problems.length} problems, ${stillMissing.length} missing`);
}
