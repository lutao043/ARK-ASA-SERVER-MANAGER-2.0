import fs from 'node:fs';

const zh = JSON.parse(fs.readFileSync('src/i18n/locales/zh-CN.json', 'utf8'));
const flat = {};
(function walk(o, p) {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, key);
    else flat[key] = v;
  }
})(zh, '');

const entries = Object.entries(flat).filter(([, v]) => typeof v === 'string');
const count = (re) => entries.filter(([, v]) => re.test(v)).length;
const show = (re, n = 8) =>
  entries
    .filter(([, v]) => re.test(v))
    .slice(0, n)
    .map(([k, v]) => `    ${k} = ${v.slice(0, 70)}`)
    .join('\n');

const report = [
  `词条总数  ${entries.length}`,
  `含“您”    ${count(/您/)}`,
  `半角省略号 ...  ${count(/\.\.\./)}`,
  `“方舟”    ${count(/方舟/)}`,
  `配方/印痕  ${count(/配方/)} / ${count(/印痕/)}`,
  `模版       ${count(/模版/)}`,
  `服务端     ${count(/服务端/)}`,
  `半角括号 (   ${count(/[\u4e00-\u9fff]\(/) }`,
];
console.log(report.join('\n'));
console.log('\n含“您”示例:\n' + show(/您/));
console.log('\n“方舟”示例:\n' + show(/方舟/));
console.log('\n半角省略号示例:\n' + show(/[\u4e00-\u9fff][^0-9A-Za-z]*\.\.\./));
