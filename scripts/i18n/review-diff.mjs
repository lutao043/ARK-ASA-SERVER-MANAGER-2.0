// Review the i18n commit for non-text (logic/structure) changes.
// strategy: in `git diff`, a pure localization change REMOVES a line that is mostly
// literal English text and ADDS a line using t()/Trans. Anything else gets flagged.
import { execSync } from 'node:child_process';

const diff = execSync('git diff cc743b0..HEAD -- src', { encoding: 'utf8', maxBuffer: 1024 * 1024 * 64 });

const files = new Map();
let current = null;
for (const raw of diff.split(/\r?\n/)) {
  if (raw.startsWith('+++ b/')) {
    current = raw.slice(6);
    files.set(current, { removed: [], added: [] });
    continue;
  }
  if (!current) continue;
  if (raw.startsWith('---') || raw.startsWith('+++') || raw.startsWith('@@') || raw.startsWith('diff ') || raw.startsWith('index ')) continue;
  if (raw.startsWith('-')) files.get(current).removed.push(raw.slice(1));
  else if (raw.startsWith('+')) files.get(current).added.push(raw.slice(1));
}

const stripLiterals = (line) =>
  line
    .replace(/(['"`])(?:(?!\1).)*\1/g, 'STR')
    .replace(/\{[^}]*\}/g, '{}')
    .replace(/\s+/g, ' ')
    .trim();

const looksLikeChange = (line) => {
  const t = line.trim();
  if (!t) return false;
  // lines that carry no logic at all
  if (/^(<\/?[A-Za-z][^>]*>|[A-Za-z0-9 .,:'’"()\-–—/&%!?+*#|·•×…\[\]]+)$/.test(t) && !/[;{}]$/.test(t)) {
    // pure JSX tag or pure prose
    if (/^<\/?[A-Za-z]/.test(t)) return /(className|onClick|title|aria-|href|disabled|type=)/.test(t) ? false : true;
    return false;
  }
  return true;
};

let flagged = 0;
const out = [];
for (const [file, { removed, added }] of files) {
  if (/locales\/|i18n\/index\.ts|globals\.css/.test(file)) continue;
  const removedLogic = removed.filter((l) => !/\bt\(|i18nKey|Trans/.test(l) && looksLikeChange(l));
  const removedBefore = removedLogic.filter((l) => !/^import /.test(l.trim()) && !/^\s*const \{ t \}|useTranslation/.test(l));
  if (removedBefore.length) {
    flagged += removedBefore.length;
    out.push(`\n=== ${file}  (removed ${removed.length} / added ${added.length} lines) ===`);
    for (const l of removedBefore.slice(0, 12)) out.push('  - ' + stripLiterals(l).slice(0, 150));
    if (removedBefore.length > 12) out.push(`  ... +${removedBefore.length - 12} more`);
  }
}

console.log(`files changed: ${files.size}, flagged removed-logic lines: ${flagged}`);
console.log(out.join('\n'));
