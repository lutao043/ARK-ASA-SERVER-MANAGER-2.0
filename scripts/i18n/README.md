# i18n 工具链（中文支持相关）

这些脚本用来维护 `src/i18n/locales/*.json`，主要是为了让简体中文（`zh-CN`）不再回退到英文。

前置：Node 18+，在仓库根目录执行。

| 脚本 | 作用 |
| --- | --- |
| `node scripts/i18n/audit.mjs` | 对比所有语言与 `en.json`：词条数、缺失数、与英文完全相同数、占位符不一致数、覆盖率。加 `--json` 输出机器可读结果。 |
| `node scripts/i18n/split.mjs --locale zh-CN` | 把某语言缺失的词条按命名空间切成 ~250 条的块，输出到 `i18n-work/chunks/`，供批量翻译。 |
| `node scripts/i18n/check-chunk.mjs <源> <译文>` | 校验单块译文：key 是否齐全、值是否为空、`{{占位符}}` 是否一致、`_one`/`_other` 是否同文、是否漏译。 |
| `node scripts/i18n/merge.mjs --locale zh-CN --in <目录>` | 校验并合并翻译块，按 `en.json` 的结构重写目标语言文件，同时保留代码仍在引用的历史 key。 |
| `node scripts/i18n/find-hardcoded.mjs [--files a.tsx,b.tsx]` | 扫描 React 源码里没走 i18n 的英文：JSX 文本、`title`/`placeholder`/`aria-label`、`toast/alert/confirm` 提示。 |
| `node scripts/i18n/apply-fragments.mjs` | 把新抽取出的词条片段（`i18n-work/hardcoded/*.en.json` + `*.zh.json`）写回 `en.json` 与 `zh-CN.json`，并校验占位符。 |
| `node scripts/i18n/split-proofread.mjs` | 以 git HEAD 中的翻译为基线，把"已有译文"分块，供逐条校对（块内同时带英文原文与现有中文）。 |
| `node scripts/i18n/apply-proofread.mjs [--check]` | 应用校对补丁（只含需要修改的 key），并校验占位符。 |
| `node scripts/i18n/polish.mjs [--check]` | 应用人工确认的误译修正表，并把中文里的 `...` 统一成 `…`。 |

## 典型流程

```bash
# 1. 看缺口
node scripts/i18n/audit.mjs

# 2. 切块 / 翻译 / 校验 / 合并
node scripts/i18n/split.mjs --locale zh-CN
#   ... 把 i18n-work/chunks/c00.json 逐条译成 i18n-work/out/c00.json（或交给 agent 批量处理）
node scripts/i18n/check-chunk.mjs i18n-work/chunks/c00.json i18n-work/out/c00.json
node scripts/i18n/merge.mjs --locale zh-CN --in ../../i18n-work/out

# 3. 清理硬编码英文
node scripts/i18n/find-hardcoded.mjs
#   ... 改代码 + 产出 i18n-work/hardcoded/<组>.en.json / .zh.json
node scripts/i18n/apply-fragments.mjs

# 4. 校对既有译文
node scripts/i18n/split-proofread.mjs
#   ... 补齐 i18n-work/proofread/out/p00.json 等补丁
node scripts/i18n/apply-proofread.mjs
```

`i18n-work/` 是纯中间产物目录，可随时删除后重新生成。

## 新增文案的约定

- 英文词条只写进 `en.json`，组件里用 `t('key')`，**不要**用 `t('key', 'English default')` 的第二参数，否则英文永远绕过了词条文件。
- 带内联标签的句子用 `<Trans i18nKey="..." defaults="..." components={{...}} />`。
- 中文规范见 [`GLOSSARY.md`](./GLOSSARY.md)：术语表、专有名词保留清单、文风与标点要求。
- 复数：`_one` / `_other` 成对存在，中文两条写同一句话。
