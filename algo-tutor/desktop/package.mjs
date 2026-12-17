/**
 * 打包便携版 Windows 应用（@electron/packager）+ zip 压缩包。
 * 运行前需先 build（npm run build）。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { packager } from '@electron/packager';

const desktopDir = path.dirname(fileURLToPath(import.meta.url));
const releaseDir = path.join(desktopDir, 'release');
const appName = 'Shijie';
const platform = process.platform;
const arch = process.arch;
const folderName = `${appName}-${platform}-${arch}`;
const unpackedDir = path.join(releaseDir, folderName);
const desktopPkg = JSON.parse(await fs.readFile(path.join(desktopDir, 'package.json'), 'utf8'));

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

if (!(await exists(path.join(desktopDir, 'dist', 'main.cjs')))) {
  console.error('缺少 dist/main.cjs，请先执行 npm run build');
  process.exit(1);
}
if (!(await exists(path.join(desktopDir, 'media', 'webview', 'index.html')))) {
  console.error('缺少 media/webview/index.html，请先执行 npm run build');
  process.exit(1);
}

await fs.rm(releaseDir, { recursive: true, force: true });
await fs.mkdir(releaseDir, { recursive: true });

console.log(`[desktop] packaging ${platform}-${arch}...`);
const appPaths = await packager({
  dir: desktopDir,
  out: releaseDir,
  name: appName,
  executableName: appName,
  appVersion: desktopPkg.version,
  overwrite: true,
  asar: false,
  prune: false,
  platform,
  arch,
  ignore: [
    /node_modules/,
    /\/src(\/|$)/,
    /\/release(\/|$)/,
    /\/dist\/.*\.map$/,
    /build\.mjs$/,
    /package\.mjs$/,
    /package-lock\.json$/,
    /README(\.md)?$/,
  ],
});
console.log('[desktop] packaged:', appPaths.join(', '));

// 生成 zip：优先用系统 tar（Windows 10+ 自带），失败再用 PowerShell Compress-Archive。
const zipPath = path.join(releaseDir, `${folderName}.zip`);
let zipped = false;
try {
  const result = spawnSync('tar', ['-a', '-c', '-f', zipPath, '-C', releaseDir, folderName], {
    stdio: 'inherit',
  });
  zipped = result.status === 0 && (await exists(zipPath));
} catch {
  zipped = false;
}
if (!zipped && platform === 'win32') {
  const command = `Compress-Archive -Path '${unpackedDir}' -DestinationPath '${zipPath}' -Force`;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-Command', command], {
    stdio: 'inherit',
  });
  zipped = result.status === 0 && (await exists(zipPath));
}
if (zipped) {
  const stat = await fs.stat(zipPath);
  console.log(`[desktop] zip: ${zipPath} (${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
} else {
  console.warn('[desktop] zip skipped; use the unpacked folder directly.');
}
console.log(`[desktop] unpacked: ${unpackedDir}`);
