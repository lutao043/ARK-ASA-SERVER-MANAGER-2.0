# 简体中文翻译规范 / Glossary

本文件是 ARK Server Manager 简体中文本地化的唯一规范。翻译任何 `en.json` 词条前必须先读本文件。

## 0. 输出格式（硬性要求）

- 只输出 **JSON 对象**，`key` 与输入完全一致（不得增删、不得改大小写、不得重排为嵌套结构）。
- `value` 必须是**非空字符串**。不得输出 `null`、数组、对象、注释、Markdown 代码块以外的任何文字。
- 占位符 `{{name}}`、`{{count}}` 等必须原样保留，出现次数与位置保持一致（可调整位置以符合中文语序）。
- 带 `_one` / `_other` 后缀的复数键：中文不分单复数，两个键填**完全相同**的中文文本。
- 保留原始的首尾 emoji、`✅`、`→`、`•`、`|` 等符号与排版字符。
- 纯技术值（文件名、URL、代码、ID）原样保留，例如 `GameUserSettings.ini`、`https://discord.com/api/webhooks/...`、`{{timestamp}} [{{level}}] {{message}}`。

## 1. 必须保留英文的专有名词

`ARK: Survival Ascended`、`ARK: Survival Evolved`、`ASA`、`ASE`、`RCON`、`SteamCMD`、`Steam`、`Epic`、`Discord`、`Discord Bot`、`CurseForge`、`Webhook`、`Token`、`Bot`、`API Key`、`ID`、`UUID`、`IP`、`LAN`、`PvP`、`PvE`、`INI`、`XP`、`URL`、`JSON`、`CSV`、`UPnP`
以及全部 `*.ini` 文件名、全部官方地图名（`The Island`、`Scorched Earth`、`The Center`、`Aberration`、`Extinction`、`Ragnarok`、`Valguero`、`Lost Colony`、`Genesis Part 1/2`、`Fjordur`、`Astraeos`、`Forglar`）、恐龙名、模组 ID。

## 2. 术语对照表（必须一致）

| English | 中文 | English | 中文 |
| --- | --- | --- | --- |
| server | 服务器 | cluster | 集群 |
| tribe | 部落 | mod | 模组 |
| backup | 备份 | save / savegame | 存档 |
| restore | 还原 | install / installation | 安装 |
| update | 更新 | upgrade | 升级 |
| restart | 重启 | start / stop | 启动 / 停止 |
| dashboard | 仪表盘 | settings | 设置 |
| log / logs | 日志 | console | 控制台 |
| player | 玩家 | admin / administrator | 管理员 |
| password | 密码 | port | 端口 |
| map | 地图 | dino / creature | 恐龙 / 生物 |
| engram | 印痕 | loot crate / drop | 战利品箱 |
| spawn | 刷新 | multiplier | 倍率 |
| difficulty | 难度 | tame / taming | 驯服 |
| breeding | 繁殖 | fuel | 燃料 |
| item | 物品 | stack | 堆叠 |
| crafting | 制作 | level | 等级 |
| preset | 预设 | profile | 配置档案 |
| schedule / scheduler | 计划任务 / 计划 | routine | 例行任务 |
| automation | 自动化 | notification | 通知 |
| alert | 警报 | crash | 崩溃 |
| watchdog | 监控守护 | guardian | 守护 |
| quick actions | 快捷操作 | wizard | 向导 |
| preset | 预设 | tooltip | 提示 |
| broadcast | 全服公告 | wipe | 清档 |
| grace period | 宽限期 | host | 主机 |
| hostname / session name | 会话名 | crossplay | 跨平台 |
| API key | API Key | token | Token |
| whitelist | 白名单 | ban / kick | 封禁 / 踢出 |
| RCON command | RCON 命令 | output | 输出 |
| cluster transfer | 集群传输 | failover | 故障转移 |
| Discord bridge | Discord 桥接 | chat relay | 聊天中继 |

命名约定：功能名带 "Manager" 时译为「xx管理」（如 `Mod Manager` → 模组管理、`Player Manager` → 玩家管理、`Server Manager` → 服务器管理），不带 Manager 的页面标题按术语表直译。

## 3. 文风

- **简洁**：按钮/标签优先 2–6 字（`Save` → 保存，`Cancel` → 取消，`Create Backup` → 创建备份）。不要出现“请点击下方的按钮以进行…”这类冗长句式。
- **界面口吻**：不用“您”，用“你”或省略主语。
- **中英文之间加一个半角空格**：`启动 ARK 服务器`、`打开 SteamCMD 控制台`。
- **标点**：中文句子用全角标点（，。：；！？），省略号用 `…`，引号用 `“”`；短标签结尾不加句号。
- **不要**在中文后附加英文原文括注（`备份 (Backup)` ✗）。术语表里允许保留英文的除外。
- **不要**翻译 `%1`、`{0}`、`<code>`、`<b>` 这类占位/标签内容；`<` `>` 包裹的 HTML 标签原样保留。
- 词条里出现变量时，中文语序可以调整，但变量不能删：`Delete {{name}}?` → `确定删除 {{name}}？`
- 长句（说明段落、引导步骤、FAQ 答案）要翻得**完整、可读**，允许意译，但不得丢失任何信息点（步骤号、限制条件、警告）。

## 4. 参考译例（照此风格）

| English | 简体中文 |
| --- | --- |
| Save | 保存 |
| Cancel | 取消 |
| Server is running | 服务器运行中 |
| No servers created yet | 尚未创建服务器 |
| Deploy your first server to get started | 部署你的第一台服务器即可开始 |
| Create Backup | 创建备份 |
| Restore this backup? This cannot be undone. | 确定还原此备份？此操作无法撤销。 |
| Failed to load servers: {{error}} | 加载服务器失败：{{error}} |
| {{count}} server running • System healthy | {{count}} 台服务器运行中 · 系统状态良好 |
| Start Server | 启动服务器 |
| Stop Server | 停止服务器 |
| Restart Required | 需要重启 |
| Copy IP Address | 复制 IP 地址 |
| Auto-save interval (minutes) | 自动保存间隔（分钟） |
| Only works while the server is stopped | 仅在服务器停止时可用 |
| Search servers... | 搜索服务器… |
| Enable this to allow players to transfer between cluster maps. | 开启后玩家可在集群地图之间传输。 |
| Bot Token | Bot Token |
| RCON Port | RCON 端口 |
| Bypass UAC prompt on startup | 启动时跳过 UAC 提示 |

## 5. 特殊情况

- 全大写词条（`SERVER OFFLINE`、`PLAYERS`）是设计上的标签，翻译成中文即可，不必全角加粗。
- `_plural` 结尾的旧式复数键：按单数含义翻译一次即可。
- 若词条只是符号或纯数字（如 `•`、`/`、`#`），原样返回。
- 如果遇到你无法确定含义的缩写，按上下文猜最贴近界面语境的译法，并在最终回复里列出来（不要留英文占位）。
