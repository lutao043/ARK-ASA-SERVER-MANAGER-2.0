#!/usr/bin/env node
// Zero-dependency static preview server for the built frontend (dist/).
//
// The desktop app normally starts through Tauri; in a plain browser the backend
// commands are unavailable, so this harness only seeds the local state that lets
// the UI boot straight into Chinese and skips the game-picker overlay.
//
// usage: node scripts/web-preview.mjs [--port 4173] [--open]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith('--') ? v : true;
};

const port = Number(arg('port', 4173));
const shouldOpen = process.argv.includes('--open');
const lang = String(arg('lang', 'zh-CN'));

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('✗ 找不到 dist/index.html，请先在项目根目录执行：npm run build');
  process.exit(1);
}

// Zustand stores read these straight from localStorage on module init, so seeding
// them before the bundle runs is enough to land on the main shell in Chinese.
const seed = `<script>
(function () {
  try {
    var lang = ${JSON.stringify(lang)};
    localStorage.setItem('ark_sm_language', lang);
    localStorage.setItem('ark-remember-game', 'true');
    if (!localStorage.getItem('ark-active-game')) localStorage.setItem('ark-active-game', 'ASA');
    localStorage.setItem('ark-show-ase-mode', 'true');
  } catch (e) {}
})();
</script>`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = path.join(distDir, urlPath);

  // prevent escaping the dist directory
  if (!path.resolve(filePath).startsWith(distDir)) {
    res.writeHead(403).end('forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback: unknown routes render the app shell
    const candidate = path.join(distDir, urlPath, 'index.html');
    filePath = fs.existsSync(candidate) ? candidate : path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') {
    const html = fs.readFileSync(filePath, 'utf8').replace('</head>', `${seed}\n</head>`);
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log('');
  console.log('  中文界面预览已启动');
  console.log(`  地址：${url}`);
  console.log('');
  console.log('  说明：这是纯前端预览，界面与文案是完整的，但没有 Tauri 后端，');
  console.log('        开服 / 停服 / 备份 / 磁盘扫描等需要调用本机能力的操作会提示失败。');
  console.log('        关闭此窗口即停止服务（或按 Ctrl+C）。');
  console.log('');
  if (shouldOpen) {
    exec(`start "" "${url}"`, { shell: 'cmd.exe' });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`✗ 端口 ${port} 已被占用，换一个：node scripts/web-preview.mjs --port 4174`);
  } else {
    console.error('✗ 预览服务启动失败：', err.message);
  }
  process.exit(1);
});
