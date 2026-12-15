/**
 * 用 @vscode/vsce 打包 VSIX（需先运行 node extension/build.mjs）。
 * 输出：extension/shijie-algo-tutor-0.1.0.vsix
 */

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const vsce = path.join(root, 'node_modules', '@vscode', 'vsce', 'vsce');

execFileSync(
  process.execPath,
  [
    vsce,
    'package',
    '--no-dependencies',
    '--allow-missing-repository',
    '--skip-license',
    '--out',
    'shijie-algo-tutor-0.1.0.vsix',
  ],
  { cwd: __dirname, stdio: 'inherit' },
);
