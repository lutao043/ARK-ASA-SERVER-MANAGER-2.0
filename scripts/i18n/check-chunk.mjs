// Validate one translated chunk against its English source chunk.
// usage: node scripts/i18n/check-chunk.mjs <source.json> <translated.json>
import fs from 'node:fs';

const [, , srcPath, outPath] = process.argv;
if (!srcPath || !outPath) {
  console.error('usage: node scripts/i18n/check-chunk.mjs <source.json> <translated.json>');
  process.exit(2);
}

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const src = read(srcPath);
let out;
try {
  out = read(outPath);
} catch (e) {
  console.error(`✗ invalid JSON in ${outPath}: ${e.message}`);
  process.exit(1);
}

const ph = (s) => (typeof s === 'string' ? [...s.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]).sort().join(',') : '');
const KEEP_LATIN = /^(?:[\d\s.,:/#@%+\-•|&()]*|.*\.(?:ini|json|zip|log|txt|png|js)$|\{\{|\s*)$/;
const problems = [];
const warnings = [];

for (const [key, enValue] of Object.entries(src)) {
  if (!(key in out)) {
    problems.push(`missing key: ${key}`);
    continue;
  }
  const value = out[key];
  if (typeof value !== 'string' || !value.trim()) {
    problems.push(`empty or non-string: ${key}`);
    continue;
  }
  if (ph(enValue) !== ph(value)) {
    problems.push(`placeholder mismatch: ${key}  en=[${ph(enValue)}] got=[${ph(value)}]`);
  }
  if (/_one$/.test(key)) {
    const other = key.replace(/_one$/, '_other');
    if (other in out && out[other] !== value) warnings.push(`plural forms differ: ${key} vs ${other}`);
  }
  const hasCjk = /[\u4e00-\u9fff]/.test(value);
  const latinWords = (enValue.match(/[A-Za-z]{2,}/g) || []).length;
  if (!hasCjk && latinWords >= 2 && !KEEP_LATIN.test(enValue)) {
    warnings.push(`looks untranslated: ${key} = ${JSON.stringify(value).slice(0, 70)}`);
  }
  // identical to English is only a warning
  if (value === enValue && latinWords >= 2) warnings.push(`identical to English: ${key}`);
}

const extra = Object.keys(out).filter((k) => !(k in src));
if (extra.length) problems.push(`unexpected extra keys: ${extra.slice(0, 10).join(', ')}${extra.length > 10 ? ` (+${extra.length - 10})` : ''}`);

const translated = Object.values(out).filter((v) => typeof v === 'string' && /[\u4e00-\u9fff]/.test(v)).length;
console.log(`keys=${Object.keys(src).length} out=${Object.keys(out).length} withChinese=${translated}`);
if (warnings.length) {
  console.log(`⚠ ${warnings.length} warning(s):`);
  for (const w of warnings.slice(0, 25)) console.log('  - ' + w);
}
if (problems.length) {
  console.log(`✗ ${problems.length} problem(s):`);
  for (const p of problems.slice(0, 40)) console.log('  - ' + p);
  process.exit(1);
}
console.log('✓ chunk OK');
