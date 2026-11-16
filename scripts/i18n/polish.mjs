// Consistency polish for zh-CN.json: manual overrides + typography normalisation.
// usage: node scripts/i18n/polish.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flatten } from './audit.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const zhPath = path.resolve(__dirname, '../../src/i18n/locales/zh-CN.json');
const checkOnly = process.argv.includes('--check');

// Corrections for mistranslations found during review (key -> Chinese).
const OVERRIDES = {
  'common.items': '物品',
  'common.active': '活跃',
  'common.editingNow': '正在编辑',
  'common.dismiss': '忽略',
  'sidebar.dashboard': '仪表盘',
  'sidebar.playerManager': '玩家管理',
  'sidebar.advanced': '启动参数',
  'sidebar.aiAssistant': 'AI 助手',
  'backups.createNow': '立即创建',
  'rcon.quickCommands.saveWorld': '保存世界',
  'logs.autoScroll': '自动滚动',
  'discordBot.webhook.test': '测试',

  // product name: keep "ARK", never "方舟"
  'configEditor.buttons.wiki': 'ARK Wiki',
  'clusterManager.placeholderName': '我的服务器集群',
  'clusterManager.guideSubtitle': '如何连接分布在 2 台或多台电脑上的 ARK 服务器',
  'clusterManager.step1Desc': 'ARK 集群依赖一个所有服务器都能读写的共享目录，用于交换角色存档、驯服生物与物品数据。',
  'clusterManager.sidebar.wiki': 'ARK 使用指南',
  'scheduler.stopServerDesc': '保存世界并停止服务器进程。',
  'scheduler.updateServerDesc': '运行 SteamCMD 更新，获取最新补丁。',
  'scheduler.startServerDesc': '启动服务器实例。',
  'rcon.giveItem.manualResolutionFailed': '无法通过手动 Steam ID 解析到对应的 ARK Player ID。请确认玩家曾加入过服务器，或直接输入 9 位数字 Player ID。',
  'settings.appearance.description': '自定义 ARK Server Manager 的视觉风格，修改会立即全局生效。',
  'settings.appearance.themes.forest-emerald.badge': 'Bio-Ark',
  'settings.appearance.themes.forest-emerald.description': '灵感取自 Bio-Ark 的自然主题，采用深邃苔藓炭色表面、发光翠绿高光与薄荷绿状态指示。',
  'fileManager.arkServers': 'ARK 服务器',
  'aiAssistant.subtitle': '自动化服务器运维与排障 AI',

  // legacy keys still referenced by the UI (no en.json counterpart)
  'firewallAutomation.description': '自动接管 Windows 防火墙，一键放行所有 ARK 服务器需要的端口',
  'firewallAutomation.assigning': '正在改写系统网络规则…',
  'firewallAutomation.createProfile': '请先创建一台 ARK 服务器，这里才会显示对应的防火墙端口放行列表',
  'firewallAutomation.headers.server': 'ARK 服务器名',
  'firewallAutomation.about.title': 'ARK 开服端口说明',
  'firewallAutomation.about.queryDesc': '负责向 Steam 定时上报服务器名称与在线人数，让其他玩家能搜到你的服务器',
  'firewallAutomation.about.note': '以上端口若被 Windows 防火墙拦截，即使路由器映射配置正确，外部玩家也无法连入服务器。',
  'firewallAutomation.manual.description': '如果你额外安装了需要独立通信的插件（例如游戏内语音模组），可以在此手动放行对应端口。',

  'ase.scheduler.recipes': '快捷自动化方案',
  'modManager.searchById': '通过模组 ID 精确搜索…',
};

// strings that legitimately keep ASCII punctuation / code fragments
const SKIP_ELLIPSIS = /(code|example|snippet|regex|pattern|url|json|ini|script|command|cmd|template|format|sample|placeholder|expr|ip|id|path|file)/i;

const root = JSON.parse(fs.readFileSync(zhPath, 'utf8'));
const flat = flatten(root);

const setPath = (obj, dotted, value) => {
  const parts = dotted.split('.');
  let node = obj;
  for (const p of parts.slice(0, -1)) {
    if (typeof node[p] !== 'object' || node[p] === null) return false;
    node = node[p];
  }
  if (!(parts[parts.length - 1] in node)) return false;
  node[parts[parts.length - 1]] = value;
  return true;
};

let overridden = 0;
const missingOverride = [];
for (const [key, value] of Object.entries(OVERRIDES)) {
  if (!(key in flat)) {
    missingOverride.push(key);
    continue;
  }
  if (flat[key] === value) continue;
  if (setPath(root, key, value)) overridden++;
}

let normalized = 0;
for (const [key, value] of Object.entries(flat)) {
  if (typeof value !== 'string' || !/[\u4e00-\u9fff]/.test(value) || !value.includes('...')) continue;
  if (SKIP_ELLIPSIS.test(key)) continue;
  const next = value.replace(/\.\.\./g, '…');
  if (next !== value && setPath(root, key, next)) normalized++;
}

if (missingOverride.length) console.warn(`⚠ override keys not found: ${missingOverride.join(', ')}`);
if (checkOnly) {
  console.log(`check: ${overridden} override(s) pending, ${normalized} ellipsis fix(es) pending`);
} else if (overridden || normalized) {
  fs.writeFileSync(zhPath, JSON.stringify(root, null, 2) + '\n', 'utf8');
  console.log(`✓ ${overridden} override(s) applied, ${normalized} ellipsis normalised`);
} else {
  console.log('nothing to do');
}
