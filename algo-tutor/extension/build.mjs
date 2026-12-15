/**
 * 构建扩展：
 * 1. 构建网页版（Vite），把 dist 复制到 extension/media/webview；
 * 2. 用 esbuild 把扩展宿主入口（含 server/mock.mjs）打成 dist/extension.cjs。
 *
 * 用法：node extension/build.mjs [--skip-web]
 */

import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const skipWeb = process.argv.includes('--skip-web');

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

if (!skipWeb) {
  // Node 24 下 execFileSync('npm.cmd') 会 EINVAL，直接调用 Vite 的 JS 入口更稳定。
  const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  execFileSync(process.execPath, [viteBin, 'build'], { cwd: root, stdio: 'inherit' });
}

const webDist = path.join(root, 'dist');
if (!(await exists(path.join(webDist, 'index.html')))) {
  throw new Error('未找到 dist/index.html，请先运行 npm run build。');
}

const mediaRoot = path.join(__dirname, 'media');
const webviewOut = path.join(mediaRoot, 'webview');
await rm(webviewOut, { recursive: true, force: true });
await mkdir(mediaRoot, { recursive: true });
await cp(webDist, webviewOut, { recursive: true });

const hostOut = path.join(__dirname, 'dist', 'extension.cjs');
await rm(path.join(__dirname, 'dist'), { recursive: true, force: true });
await build({
  entryPoints: [path.join(__dirname, 'src', 'extension.mjs')],
  outfile: hostOut,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['vscode'],
  sourcemap: false,
  logLevel: 'info',
});

console.log('extension build ok:', path.relative(root, hostOut));
