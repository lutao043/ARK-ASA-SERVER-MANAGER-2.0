// Append newly extracted i18n keys (from hardcoded-string clean-up) into en.json and zh-CN.json.
// fragments: i18n-work/hardcoded/<group>.en.json + <group>.zh.json  (flat dotted keys)
// usage: node scripts/i18n/apply-fragments.mjs [--dir ../../i18n-work/hardcoded] [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flatten, placeholders } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, '../../src/i18n/locales');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const dir = path.resolve(__dirname, arg('dir', '../../i18n-work/hardcoded'));
const checkOnly = process.argv.includes('--check');

const enPath = path.join(localesDir, 'en.json');
const zhPath = path.join(localesDir, 'zh-CN.json');
const enRaw = JSON.parse(fs.readFileSync(enPath, 'utf8'));
const zhRaw = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const enFlat = flatten(enRaw);
const zhFlat = flatten(zhRaw);

const setPath = (root, dotted, value) => {
  const parts = dotted.split('.');
  let node = root;
  for (const part of parts.slice(0, -1)) {
    if (typeof node[part] !== 'object' || node[part] === null) node[part] = {};
    node = node[part];
  }
  node[parts[parts.length - 1]] = value;
};

if (!fs.existsSync(dir)) {
  console.error(`no fragment dir: ${dir}`);
  process.exit(1);
}

const groups = [...new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.en.json')).map((f) => f.replace(/\.en\.json$/, '')))];
const problems = [];
let addedEn = 0;
let addedZh = 0;
let reused = 0;

for (const g of groups) {
  const enFrag = JSON.parse(fs.readFileSync(path.join(dir, `${g}.en.json`), 'utf8'));
  const zhFile = path.join(dir, `${g}.zh.json`);
  const zhFrag = fs.existsSync(zhFile) ? JSON.parse(fs.readFileSync(zhFile, 'utf8')) : {};

  for (const [key, enValue] of Object.entries(flatten(enFrag))) {
    if (typeof enValue !== 'string' || !enValue.trim()) {
      problems.push(`${g}: empty English value for ${key}`);
      continue;
    }
    if (key in enFlat) {
      if (enFlat[key] !== enValue) problems.push(`${g}: key already exists with different English text: ${key}`);
      else reused++;
      if (!(key in zhFlat)) {
        const zh = flatten(zhFrag)[key];
        if (typeof zh === 'string' && zh.trim()) {
          setPath(zhRaw, key, zh.trim());
          addedZh++;
        } else {
          problems.push(`${g}: no Chinese value for existing key ${key}`);
        }
      }
      continue;
    }
    const zh = flatten(zhFrag)[key];
    if (typeof zh !== 'string' || !zh.trim()) {
      problems.push(`${g}: missing Chinese value for new key ${key}`);
      continue;
    }
    if (placeholders(enValue).join(',') !== placeholders(zh).join(',')) {
      problems.push(`${g}: placeholder mismatch for ${key}`);
      continue;
    }
    setPath(enRaw, key, enValue);
    setPath(zhRaw, key, zh.trim());
    enFlat[key] = enValue;
    zhFlat[key] = zh.trim();
    addedEn++;
    addedZh++;
  }
}

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 50)) console.error('  - ' + p);
}
if (checkOnly) {
  console.log(`check: +${addedEn} en keys, +${addedZh} zh keys, ${reused} reused, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
if (problems.length && !process.argv.includes('--force')) {
  console.error('not writing locale files');
  process.exit(1);
}
if (addedEn || addedZh) {
  fs.writeFileSync(enPath, JSON.stringify(enRaw, null, 2) + '\n', 'utf8');
  fs.writeFileSync(zhPath, JSON.stringify(zhRaw, null, 2) + '\n', 'utf8');
}
console.log(`✓ en.json +${addedEn} keys, zh-CN.json +${addedZh} keys (${reused} already present, ${problems.length} problems)`);
