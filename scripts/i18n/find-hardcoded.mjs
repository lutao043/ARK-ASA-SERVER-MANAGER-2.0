// Find user-visible English strings hardcoded in the React sources.
// usage: node scripts/i18n/find-hardcoded.mjs [--files a.tsx,b.tsx] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../../src');

const argFiles = (() => {
  const i = process.argv.indexOf('--files');
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1].split(',').map((s) => s.trim()).filter(Boolean) : null;
})();

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) files.push(p);
  }
})(srcRoot);

const hasCjk = (s) => /[\u4e00-\u9fff]/.test(s);
const english = /^[A-Za-z][A-Za-z0-9 ,.'’%/&:()\-!?→•×+]*$/;
// product names / technical values that are intentionally English
const brandOk = /^(ARK: Survival (Ascended|Evolved)|Discord( Developer Portal)?|Epic Games|Steam(CMD)?|CurseForge|NVIDIA.*|Infinity AI|The Island|PC \/ Steam|ASA|ASE|RCON|Webhook( URL)?|Token|Bot|API Key|ID)$/i;

const out = { jsxText: [], attr: [], toast: [] };

for (const f of files) {
  const rel = path.relative(srcRoot, f).replace(/\\/g, '/');
  if (rel.startsWith('i18n/')) continue;
  if (argFiles && !argFiles.includes(rel)) continue;
  const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);

  lines.forEach((line, i) => {
    const t = line.trim();
    if (!t || /^(\/\/|\*|\/\*)/.test(t)) return;

    for (const m of line.matchAll(/>\s*([A-Za-z][^<>{}]*?[A-Za-z.!?:])\s*</g)) {
      const text = m[1].trim();
      if (text.split(/\s+/).length >= 2 && !/\bt\(|i18nKey|defaults=|key=/.test(line) && !brandOk.test(text)) {
        out.jsxText.push({ file: rel, line: i + 1, text, code: t.slice(0, 160) });
      }
    }

    for (const m of line.matchAll(/\b(title|placeholder|aria-label|alt|label|hint|tooltip|description|descriptionText)=(["'])((?:(?!\2).){2,120})\2/g)) {
      const v = m[3];
      if (!hasCjk(v) && english.test(v) && v.split(/\s+/).length >= 2 && !brandOk.test(v)) {
        out.attr.push({ file: rel, line: i + 1, attr: m[1], text: v, code: t.slice(0, 160) });
      }
    }

    for (const m of line.matchAll(/\b(?:toast\.(?:success|error|info|loading|warning|message)|alert|confirm|setError|setMessage|setStatus)\(\s*(['"`])((?:(?!\1).){4,200})\1/g)) {
      const v = m[2];
      if (!hasCjk(v) && /[A-Za-z]{3,}/.test(v) && !/^[\w.-]+$/.test(v)) {
        out.toast.push({ file: rel, line: i + 1, text: v, code: t.slice(0, 160) });
      }
    }
  });
}

const all = [...out.jsxText, ...out.attr, ...out.toast];
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log(`jsxText=${out.jsxText.length} attr=${out.attr.length} toast=${out.toast.length} total=${all.length}`);
  for (const r of all) console.log(`${r.file}:${r.line} | ${r.attr ? `[${r.attr}] ` : ''}${r.text}`);
}
