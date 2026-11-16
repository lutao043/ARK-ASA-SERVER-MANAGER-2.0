// Apply proof-reading patches (only changed keys) back into zh-CN.json.
// usage: node scripts/i18n/apply-proofread.mjs [--dir i18n-work/proofread/out] [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flatten, placeholders } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const zhPath = path.join(repoRoot, 'src/i18n/locales/zh-CN.json');
const enPath = path.join(repoRoot, 'src/i18n/locales/en.json');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const dir = path.resolve(repoRoot, arg('dir', 'i18n-work/proofread/out'));
const checkOnly = process.argv.includes('--check');

const root = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const en = flatten(JSON.parse(fs.readFileSync(enPath, 'utf8')));
const flat = flatten(root);

const setPath = (obj, dotted, value) => {
  const parts = dotted.split('.');
  let node = obj;
  for (const p of parts.slice(0, -1)) {
    if (typeof node[p] !== 'object' || node[p] === null) return false;
    node = node[p];
  }
  node[parts[parts.length - 1]] = value;
  return true;
};

const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^p\d+\.json$/.test(f)).sort() : [];
const problems = [];
let changed = 0;
const samples = [];

for (const f of files) {
  let patch;
  try {
    patch = flatten(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  } catch (e) {
    problems.push(`${f}: invalid JSON (${e.message})`);
    continue;
  }
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in en)) {
      problems.push(`${f}: unknown key ${key}`);
      continue;
    }
    if (typeof value !== 'string' || !value.trim()) {
      problems.push(`${f}: empty value for ${key}`);
      continue;
    }
    if (placeholders(en[key]).join(',') !== placeholders(value).join(',')) {
      problems.push(`${f}: placeholder mismatch for ${key}`);
      continue;
    }
    if (flat[key] === value) continue;
    if (!setPath(root, key, value.trim())) {
      problems.push(`${f}: key not present in zh-CN.json: ${key}`);
      continue;
    }
    changed++;
    if (samples.length < 12) samples.push(`${key}: ${flat[key]} → ${value.trim()}`);
  }
}

console.log(`files=${files.length} changed=${changed} problems=${problems.length}`);
for (const s of samples) console.log('  ' + s);
if (problems.length) {
  console.error('✗ problems:');
  for (const p of problems.slice(0, 40)) console.error('  - ' + p);
}
if (problems.length) process.exit(1);
if (checkOnly) process.exit(0);
if (changed) {
  fs.writeFileSync(zhPath, JSON.stringify(root, null, 2) + '\n', 'utf8');
  console.log(`✓ zh-CN.json updated (${changed} corrections)`);
}
