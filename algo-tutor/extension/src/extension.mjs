import * as vscode from 'vscode';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHost } from './host.mjs';

let panel = null;
let host = null;
let panelCreating = null;
let webviewReady = false;
let pendingContexts = [];

function getTheme() {
  const kind = vscode.window.activeColorTheme?.kind;
  return kind === vscode.ColorThemeKind.Dark || kind === vscode.ColorThemeKind.HighContrast ? 'dark' : 'light';
}

function renderHtml(template, mediaRoot, webview, boot) {
  const nonce = crypto.randomBytes(16).toString('base64');
  const mediaUri = vscode.Uri.joinPath(mediaRoot);
  let html = template.replace(/(src|href)="(\.?\/?[^":]+)"/g, (match, attr, target) => {
    if (/^(https?:|data:|blob:|#)/i.test(target)) return match;
    const relative = target.replace(/^\.\//, '').replace(/^\//, '');
    if (!relative) return match;
    const uri = webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, ...relative.split('/')));
    return `${attr}="${uri}"`;
  });

  html = html.replace(/<script>/g, `<script nonce="${nonce}">`);

  const bootJson = JSON.stringify(boot)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
  const csp = [
    "default-src 'none'",
    `img-src ${webview.cspSource} data: blob: https:`,
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `script-src ${webview.cspSource} 'nonce-${nonce}'`,
    `font-src ${webview.cspSource} data:`,
    "connect-src 'none'",
    "media-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  const headExtras = [
    `<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
    `<script id="shijie-ide-boot" type="application/json" nonce="${nonce}">${bootJson}</script>`,
  ].join('\n    ');
  html = html.replace('</head>', `    ${headExtras}\n  </head>`);
  return html;
}

function postToWebview(message) {
  if (!panel) return;
  Promise.resolve(panel.webview.postMessage(message)).catch(() => {});
}

function pushContext(payload) {
  const message = { type: 'context', ...payload };
  if (panel && webviewReady) {
    postToWebview(message);
  } else {
    pendingContexts.push(message);
  }
}

function flushPending() {
  if (!panel || !webviewReady || !pendingContexts.length) return;
  const latest = pendingContexts[pendingContexts.length - 1];
  pendingContexts = [];
  postToWebview(latest);
}

async function ensurePanel(context) {
  if (panel) {
    panel.reveal(vscode.ViewColumn.Beside, false);
    return panel;
  }
  if (panelCreating) return panelCreating;

  panelCreating = (async () => {
    const mediaRoot = vscode.Uri.joinPath(context.extensionUri, 'media');
    const webviewRoot = vscode.Uri.joinPath(mediaRoot, 'webview');
    const indexFile = path.join(webviewRoot.fsPath, 'index.html');
    let template;
    try {
      template = await fs.readFile(indexFile, 'utf8');
    } catch {
      vscode.window.showErrorMessage(
        '拾阶扩展界面尚未构建。请在 algo-tutor 目录运行 npm run build:extension 后重试。',
      );
      return null;
    }

    const created = vscode.window.createWebviewPanel(
      'shijie.tutor',
      '拾阶',
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false },
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [mediaRoot],
      },
    );
    panel = created;
    webviewReady = false;
    pendingContexts = [];

    const hostInstance = createHost({
      stateDir: context.globalStorageUri.fsPath,
      secrets: context.secrets,
      post: postToWebview,
      getTheme,
    });
    host = hostInstance;

    created.webview.onDidReceiveMessage((message) => {
      if (message?.type === 'ready') {
        webviewReady = true;
        flushPending();
      }
      hostInstance.handleMessage(message).catch((error) => {
        console.error('[shijie] host message failed', error);
      });
    });

    created.onDidDispose(() => {
      hostInstance.dispose();
      if (host === hostInstance) {
        host = null;
        panel = null;
        webviewReady = false;
        pendingContexts = [];
      }
    });

    try {
      const boot = await hostInstance.getBootPayload();
      created.webview.html = renderHtml(template, webviewRoot, created.webview, boot);
    } catch (error) {
      console.error('[shijie] panel boot failed', error);
      created.dispose();
      throw error;
    }
    return created;
  })();

  try {
    return await panelCreating;
  } finally {
    panelCreating = null;
  }
}

function readSelectionContext() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage('请先打开一个代码文件并选中一段代码。');
    return null;
  }
  const selection = editor.selection;
  if (selection.isEmpty) {
    vscode.window.showWarningMessage('请先在编辑器中选中一段代码。');
    return null;
  }
  const raw = editor.document.getText(selection);
  if (!raw.trim()) {
    vscode.window.showWarningMessage('选中的内容为空，请重新选择一段代码。');
    return null;
  }
  const code = raw.length > 30_000 ? `${raw.slice(0, 30_000)}\n…（已截断）` : raw;
  let fileName = '';
  try {
    fileName = vscode.workspace.asRelativePath(editor.document.uri, false) || path.basename(editor.document.fileName);
  } catch {
    fileName = path.basename(editor.document.fileName || 'selection');
  }
  const startLine = selection.start.line + 1;
  const endLine =
    selection.end.character === 0 && selection.end.line > selection.start.line
      ? selection.end.line
      : selection.end.line + 1;
  return {
    fileName: fileName || 'selection',
    language: editor.document.languageId || 'plaintext',
    code,
    startLine,
    endLine,
    importedAt: Date.now(),
  };
}

async function openTutor(context) {
  await ensurePanel(context);
}

async function askSelection(context, mode, prompt) {
  const selection = readSelectionContext();
  if (!selection) return;
  const created = await ensurePanel(context);
  if (!created) return;
  created.reveal(vscode.ViewColumn.Beside, false);
  pushContext({ context: selection, mode, prompt, token: Date.now() });
}

export function activate(context) {
  const disposables = [
    vscode.commands.registerCommand('shijie.openTutor', () => {
      ensurePanel(context).catch((error) => {
        console.error('[shijie] openTutor failed', error);
        vscode.window.showErrorMessage('打开拾阶面板失败，请查看扩展宿主日志。');
      });
    }),
    vscode.commands.registerCommand('shijie.explainSelection', () => {
      askSelection(context, 'quick', '解释这段代码。').catch((error) => {
        console.error('[shijie] explainSelection failed', error);
        vscode.window.showErrorMessage('发送选中代码失败，请查看扩展宿主日志。');
      });
    }),
    vscode.commands.registerCommand('shijie.diagnoseSelection', () => {
      askSelection(context, 'diagnose', '检查这段代码哪里有问题。').catch((error) => {
        console.error('[shijie] diagnoseSelection failed', error);
        vscode.window.showErrorMessage('发送选中代码失败，请查看扩展宿主日志。');
      });
    }),
    vscode.commands.registerCommand('shijie.reviewSelection', () => {
      askSelection(context, 'review', '复盘这段代码：分析思路、指出问题，并给出优化后的代码。').catch(
        (error) => {
          console.error('[shijie] reviewSelection failed', error);
          vscode.window.showErrorMessage('发送选中代码失败，请查看扩展宿主日志。');
        },
      );
    }),
  ];
  context.subscriptions.push(...disposables);
}

export function deactivate() {
  host?.dispose();
  host = null;
  panel?.dispose();
  panel = null;
  webviewReady = false;
  pendingContexts = [];
}
