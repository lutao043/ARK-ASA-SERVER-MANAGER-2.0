// i18n audit: compare every locale against en.json
// usage: node scripts/i18n/audit.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, '../../src/i18n/locales');

export function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

export function loadLocale(code) {
  return flatten(JSON.parse(fs.readFileSync(path.join(localesDir, `${code}.json`), 'utf8')));
}

export function placeholders(str) {
  if (typeof str !== 'string') return [];
  return [...str.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]).sort();
}

export function loadEn() {
  return loadLocale('en');
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const asJson = process.argv.includes('--json');
  const en = loadEn();
  const enKeys = Object.keys(en);
  const files = fs
    .readdirSync(localesDir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('zh_part'))
    .map((f) => f.replace(/\.json$/, ''));

  const rows = files.map((code) => {
    const flat = code === 'en' ? en : loadLocale(code);
    const keys = Object.keys(flat);
    const missing = enKeys.filter((k) => !(k in flat));
    const identical = enKeys.filter(
      (k) => k in flat && flat[k] === en[k] && typeof en[k] === 'string' && en[k].length > 1
    );
    const badPlaceholder = enKeys.filter((k) => {
      if (!(k in flat)) return false;
      const a = placeholders(en[k]).join(',');
      const b = placeholders(flat[k]).join(',');
      return a !== b;
    });
    return {
      code,
      keys: keys.length,
      missing: missing.length,
      identical: identical.length,
      badPlaceholder: badPlaceholder.length,
      coverage: enKeys.length ? +((100 * (enKeys.length - missing.length)) / enKeys.length).toFixed(1) : 0,
    };
  });

  if (asJson) {
    console.log(JSON.stringify({ enTotalKeys: enKeys.length, rows }, null, 2));
  } else {
    console.log(`en.json total keys: ${enKeys.length}\n`);
    console.log('code   keys   missing  identical  badPH  coverage');
    for (const r of rows) {
      console.log(
        `${r.code.padEnd(6)} ${String(r.keys).padStart(5)} ${String(r.missing).padStart(8)} ${String(r.identical).padStart(10)} ${String(r.badPlaceholder).padStart(6)} ${String(r.coverage).padStart(7)}%`
      );
    }
  }
}
