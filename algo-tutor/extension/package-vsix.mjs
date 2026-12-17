/**
 * 用 @vscode/vsce 打包 VSIX（需先运行 node extension/build.mjs）。
 * 输出：extension/shijie-algo-tutor-<version>.vsix（版本取自 package.json）
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const vsce = path.join(root, 'node_modules', '@vscode', 'vsce', 'vsce');
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
const outputName = `shijie-algo-tutor-${pkg.version}.vsix`;

execFileSync(
  process.execPath,
  [
    vsce,
    'package',
    '--no-dependencies',
    '--allow-missing-repository',
    '--skip-license',
    '--out',
    outputName,
  ],
  { cwd: __dirname, stdio: 'inherit' },
);
