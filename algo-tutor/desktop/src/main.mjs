/**
 * 拾阶 · 悬浮陪练（Electron 主进程）
 *
 * 复用 VS Code 扩展的后端宿主（extension/src/host.mjs）：
 * - state 与 profile 存在桌面版自己的 userData 目录
 * - API Key 用系统安全存储（Electron safeStorage / DPAPI）加密保存
 * - 渲染层仍是 algo-tutor 的 Web 前端，通过 preload 暴露的桥接通信
 *
 * 全局快捷键 Ctrl+Alt+Space：呼出/隐藏窗口；呼出时若剪贴板像代码，自动带入输入区。
 */
import {
  app,
  BrowserWindow,
  Menu,
  clipboard,
  globalShortcut,
  ipcMain,
  safeStorage,
  screen,
  shell,
} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { createHost } from '../../extension/src/host.mjs';
import { createSyncServer, DEFAULT_SYNC_PORT } from './sync-server.mjs';

const APP_TITLE = '拾阶 · 悬浮陪练';
const DEFAULT_WIDTH = 440;
const DEFAULT_HEIGHT = 720;
const MIN_WIDTH = 360;
const MIN_HEIGHT = 520;
const CLIPBOARD_MAX_CHARS = 100000;
const HOTKEY = process.platform === 'darwin' ? 'Command+Alt+Space' : 'Control+Alt+Space';
const FALLBACK_HOTKEY =
  process.platform === 'darwin' ? 'Command+Alt+Shift+Space' : 'Control+Alt+Shift+Space';

if (process.env.SHIJIE_DEBUG_PORT) {
  app.commandLine.appendSwitch('remote-debugging-port', process.env.SHIJIE_DEBUG_PORT);
}
if (process.env.SHIJIE_USER_DATA) {
  app.setPath('userData', path.resolve(process.env.SHIJIE_USER_DATA));
}

let win = null;
let host = null;
let syncServer = null;
let stateDir = '';
let prefsFile = '';
let bootPayload = null;
let pinned = true;
let rendererReady = false;
let pendingMessages = [];
let lastAutoClipboard = '';
let saveTimer = null;

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeJsonFile(file, value) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
  } catch (error) {
    console.error('[shijie] write failed', file, error);
  }
}

/** 简单的 safeStorage 封装：加密不可用时退回 base64（并打标），避免悄悄丢 Key。 */
function createDesktopSecrets(file) {
  let cache = null;
  const load = () => {
    if (cache) return cache;
    const raw = readJsonFile(file);
    cache = raw && typeof raw === 'object' ? raw : {};
    return cache;
  };
  const save = () => writeJsonFile(file, cache);
  const canEncrypt = () => {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  };
  return {
    async get(key) {
      const all = load();
      const stored = all[key];
      if (typeof stored !== 'string' || !stored) return undefined;
      try {
        if (stored.startsWith('enc:')) {
          if (!canEncrypt()) return undefined;
          return safeStorage.decryptString(Buffer.from(stored.slice(4), 'base64'));
        }
        if (stored.startsWith('raw:')) {
          return Buffer.from(stored.slice(4), 'base64').toString('utf8');
        }
        // 兼容没有前缀的旧值
        return Buffer.from(stored, 'base64').toString('utf8');
      } catch {
        return undefined;
      }
    },
    async store(key, value) {
      const all = load();
      const text = String(value ?? '');
      try {
        if (canEncrypt()) {
          all[key] = 'enc:' + safeStorage.encryptString(text).toString('base64');
        } else {
          all[key] = 'raw:' + Buffer.from(text, 'utf8').toString('base64');
        }
      } catch {
        all[key] = 'raw:' + Buffer.from(text, 'utf8').toString('base64');
      }
      save();
    },
    async delete(key) {
      const all = load();
      if (key in all) {
        delete all[key];
        save();
      }
    },
  };
}

/* ------------------------------- 窗口偏好 ------------------------------- */

function defaultPrefs() {
  return { x: null, y: null, width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, pinned: true };
}

function loadPrefs() {
  const raw = readJsonFile(prefsFile);
  const prefs = defaultPrefs();
  if (!raw || typeof raw !== 'object') return prefs;
  if (Number.isFinite(raw.width)) prefs.width = Math.max(MIN_WIDTH, Math.round(raw.width));
  if (Number.isFinite(raw.height)) prefs.height = Math.max(MIN_HEIGHT, Math.round(raw.height));
  if (Number.isFinite(raw.x)) prefs.x = Math.round(raw.x);
  if (Number.isFinite(raw.y)) prefs.y = Math.round(raw.y);
  prefs.pinned = raw.pinned !== false;
  return prefs;
}

function clampWindowBounds(prefs) {
  const primary = screen.getPrimaryDisplay();
  let display = primary;
  if (Number.isFinite(prefs.x) && Number.isFinite(prefs.y)) {
    const probeX = prefs.x + Math.min(prefs.width, 120);
    const probeY = prefs.y + 24;
    const found = screen
      .getAllDisplays()
      .find(
        (item) =>
          probeX >= item.workArea.x &&
          probeX <= item.workArea.x + item.workArea.width &&
          probeY >= item.workArea.y &&
          probeY <= item.workArea.y + item.workArea.height,
      );
    if (found) display = found;
  }
  const area = display.workArea;
  const width = Math.min(
    Math.max(prefs.width, MIN_WIDTH),
    Math.max(MIN_WIDTH, area.width - 24),
  );
  const height = Math.min(
    Math.max(prefs.height, MIN_HEIGHT),
    Math.max(MIN_HEIGHT, area.height - 24),
  );
  let x;
  let y;
  if (Number.isFinite(prefs.x) && Number.isFinite(prefs.y)) {
    x = Math.min(Math.max(prefs.x, area.x), area.x + area.width - width);
    y = Math.min(Math.max(prefs.y, area.y), area.y + area.height - height);
  } else {
    x = area.x + area.width - width - 20;
    y = area.y + Math.max(40, Math.min(90, Math.round((area.height - height) * 0.18)));
  }
  return { x, y, width, height };
}

function saveWindowPrefs() {
  if (!win || win.isDestroyed()) return;
  try {
    const bounds = win.getNormalBounds();
    writeJsonFile(prefsFile, {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      pinned,
    });
  } catch {
    // ignore
  }
}

function scheduleSaveWindowPrefs() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveWindowPrefs, 250);
}

function getWindowState() {
  return {
    pinned,
    maximized: Boolean(win && !win.isDestroyed() && win.isMaximized()),
  };
}

function emitWindowState() {
  if (!win || win.isDestroyed()) return;
  try {
    win.webContents.send('shijie:window-state-changed', getWindowState());
  } catch {
    // ignore
  }
}

function setPinned(next) {
  pinned = Boolean(next);
  if (win && !win.isDestroyed()) {
    win.setAlwaysOnTop(pinned, pinned ? 'floating' : 'normal');
  }
  emitWindowState();
  saveWindowPrefs();
}

function showWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  if (pinned) win.setAlwaysOnTop(true, 'floating');
  win.focus();
  if (typeof win.moveTop === 'function') win.moveTop();
}

/* ----------------------------- 剪贴板 → 上下文 ---------------------------- */

function normalizeTag(tag) {
  const value = String(tag || '').trim().toLowerCase();
  if (['python', 'py', 'python3'].includes(value)) return 'python';
  if (['js', 'javascript', 'jsx', 'node'].includes(value)) return 'javascript';
  if (['ts', 'typescript', 'tsx'].includes(value)) return 'typescript';
  if (['cpp', 'c++', 'cc', 'cxx', 'c'].includes(value)) return 'cpp';
  if (['java'].includes(value)) return 'java';
  if (['go', 'golang'].includes(value)) return 'go';
  if (['rust', 'rs'].includes(value)) return 'rust';
  if (['sql'].includes(value)) return 'sql';
  if (['json'].includes(value)) return 'json';
  if (['csharp', 'cs', 'c#'].includes(value)) return 'csharp';
  return 'text';
}

function detectLanguage(code) {
  const sample = String(code || '').slice(0, 8000);
  if (!sample.trim()) return 'text';
  if (/^[\[{]/.test(sample.trim())) {
    try {
      JSON.parse(sample);
      return 'json';
    } catch {
      // not JSON
    }
  }
  if (/#include\s*<|std::|cout\s*<<|cin\s*>>|printf\s*\(|scanf\s*\(/.test(sample)) return 'cpp';
  if (/using\s+System\b|System\.out|public\s+static\s+void\s+main|import\s+java\./.test(sample)) {
    return 'java';
  }
  if (/^\s*package\s+main\b|func\s+\w+\s*\(|fmt\.Print/m.test(sample)) return 'go';
  if (/\bfn\s+\w+\s*\(|let\s+mut\s+|println!\s*\(/.test(sample)) return 'rust';
  if (/\bdef\s+\w+\s*\(|^\s*import\s+\w+|^\s*from\s+\w+\s+import\b|\bprint\s*\(/m.test(sample)) {
    return 'python';
  }
  if (/\binterface\s+\w+|:\s*(string|number|boolean|void)\b|type\s+\w+\s*=/.test(sample)) {
    return 'typescript';
  }
  if (/\b(function|const|let|var)\s+\w+|=>|console\.log\s*\(|document\.|window\./.test(sample)) {
    return 'javascript';
  }
  if (/\bSELECT\b[\s\S]+\bFROM\b|CREATE\s+TABLE|INSERT\s+INTO/i.test(sample)) return 'sql';
  return 'text';
}

function looksLikeCode(text) {
  const sample = String(text || '').trim();
  if (sample.length < 8) return false;
  if (/^[\[{]/.test(sample)) {
    try {
      JSON.parse(sample);
      return true;
    } catch {
      // not JSON
    }
  }
  const signals = [
    /(^|\n)\s*(def|class|function|async\s+function|const|let|var|import|from|#include|public|private|protected|static|void|int|long|double|float|char|bool|return|if|else|for|while|switch|struct|using|namespace|package|interface|enum|typedef)\b/,
    /(^|\n)\s*(#(?!include)\w|\/\/|\/\*|\*)/,
    /(^|\n)\s*[A-Za-z_][\w.]*\s*\([^)]*\)\s*\{/,
    /=>|::|->|!=|==|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=/,
    /[{};]\s*$/m,
    /^\s{2,}\S/m,
    /(print|console\.log|System\.out|cout\s*<<|printf|scanf|std::cin)\b/,
    /^\s*(for|while|if)\b.*[:{]\s*$/m,
    /\b(let|const|var)\s+\w+\s*=/,
  ];
  let hits = 0;
  for (const pattern of signals) {
    if (pattern.test(sample)) hits += 1;
  }
  if (hits >= 2) return true;
  return /(^|\n)\s*(def\s+\w+\s*\(|class\s+\w+|function\s+\w+\s*\(|#include\s*<)/.test(sample);
}

function extractClipboardText(raw) {
  const text = String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/^\uFEFF/, '')
    .trim();
  if (!text) return { ok: false, reason: 'empty' };
  const fence = text.match(/^```([^\n]*)\n([\s\S]*?)\n```$/);
  if (fence) {
    const inner = fence[2].trim();
    if (!inner) return { ok: false, reason: 'empty' };
    const tag = normalizeTag(fence[1]);
    return {
      ok: true,
      code: inner,
      language: tag !== 'text' ? tag : detectLanguage(inner),
      fenced: true,
    };
  }
  return { ok: true, code: text, language: detectLanguage(text), fenced: false };
}

async function readClipboardContext({ requireCode }) {
  let raw = '';
  try {
    raw = await clipboard.readText();
  } catch {
    return { ok: false, reason: 'empty' };
  }
  const extracted = extractClipboardText(raw);
  if (!extracted.ok) return extracted;
  if (requireCode && !extracted.fenced && !looksLikeCode(extracted.code)) {
    return { ok: false, reason: 'not-code' };
  }
  const code = extracted.code.slice(0, CLIPBOARD_MAX_CHARS);
  const language = extracted.language || detectLanguage(code);
  return {
    ok: true,
    context: {
      fileName: language === 'text' ? '剪贴板内容' : '剪贴板代码',
      language,
      code,
      importedAt: Date.now(),
      source: 'clipboard',
    },
  };
}

function deliverContext(context) {
  if (!context) return;
  sendToRenderer({ type: 'context', context, attachOnly: true, token: Date.now() });
}

async function handleHotkey() {
  if (!win || win.isDestroyed()) return;
  if (win.isVisible() && win.isFocused()) {
    win.hide();
    return;
  }
  showWindow();
  const result = await readClipboardContext({ requireCode: true });
  if (result.ok && result.context.code !== lastAutoClipboard) {
    lastAutoClipboard = result.context.code;
    deliverContext(result.context);
  }
}

/* --------------------------------- 渲染层通信 -------------------------------- */

function sendToRenderer(message) {
  if (!win || win.isDestroyed()) return;
  if (!rendererReady) {
    pendingMessages.push(message);
    return;
  }
  try {
    win.webContents.send('shijie:host-message', message);
  } catch (error) {
    console.error('[shijie] send failed', error);
  }
}

function flushPending() {
  if (!rendererReady || !win || win.isDestroyed()) return;
  const queued = pendingMessages;
  pendingMessages = [];
  for (const message of queued) {
    try {
      win.webContents.send('shijie:host-message', message);
    } catch {
      // ignore
    }
  }
}

function openExternalSafe(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      void shell.openExternal(url);
    }
  } catch {
    // ignore
  }
}

function registerIpc() {
  ipcMain.on('shijie:get-boot', (event) => {
    event.returnValue = bootPayload;
  });

  ipcMain.on('shijie:webview-message', (_event, message) => {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'ready') {
      rendererReady = true;
      flushPending();
    }
    void host
      ?.handleMessage(message)
      .then(async () => {
        if (message.type === 'persist-data' || message.type === 'persist-profile') {
          // 让页面刷新/重载后拿到的仍是新快照；否则会读回启动时的旧数据。
          const nextBoot = await host.getBootPayload();
          if (nextBoot) delete nextBoot.theme;
          bootPayload = nextBoot;
        }
      })
      .catch((error) => console.error('[shijie] host message failed', error));
  });

  ipcMain.handle('shijie:window-state', () => getWindowState());

  ipcMain.on('shijie:window-action', (_event, action) => {
    if (!win || win.isDestroyed() || typeof action !== 'string') return;
    switch (action) {
      case 'minimize':
        win.minimize();
        break;
      case 'toggle-maximize':
        if (win.isMaximized()) win.unmaximize();
        else win.maximize();
        break;
      case 'close':
        win.close();
        break;
      case 'toggle-pin':
        setPinned(!pinned);
        break;
      default:
        break;
    }
  });

  ipcMain.handle('shijie:clipboard-import', async () => {
    const result = await readClipboardContext({ requireCode: false });
    if (!result.ok) return result;
    lastAutoClipboard = result.context.code;
    deliverContext(result.context);
    return { ok: true };
  });
}

/* ---------------------------------- 窗口 ---------------------------------- */

function createWindow(prefs) {
  const bounds = clampWindowBounds(prefs);
  Menu.setApplicationMenu(null);

  win = new BrowserWindow({
    title: APP_TITLE,
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    frame: false,
    show: false,
    backgroundColor: '#f3eee3',
    alwaysOnTop: pinned,
    fullscreenable: false,
    maximizable: true,
    minimizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternalSafe(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) {
      event.preventDefault();
      openExternalSafe(url);
    }
  });
  win.webContents.on('did-start-loading', () => {
    rendererReady = false;
  });
  win.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error('[shijie] load failed', code, description, url);
  });
  win.once('ready-to-show', () => {
    if (!win || win.isDestroyed()) return;
    win.show();
    if (pinned) win.setAlwaysOnTop(true, 'floating');
    win.focus();
  });
  win.on('move', scheduleSaveWindowPrefs);
  win.on('resize', scheduleSaveWindowPrefs);
  win.on('maximize', emitWindowState);
  win.on('unmaximize', emitWindowState);
  win.on('closed', () => {
    win = null;
  });

  win
    .loadFile(path.join(__dirname, '..', 'media', 'webview', 'index.html'))
    .catch((error) => console.error('[shijie] loadFile failed', error));
}

function registerGlobalShortcut() {
  const combos = [HOTKEY, FALLBACK_HOTKEY];
  for (const combo of combos) {
    try {
      const ok = globalShortcut.register(combo, handleHotkey);
      console.log(`[shijie] shortcut ${combo}: ${ok ? 'registered' : 'unavailable'}`);
      if (ok) return;
    } catch (error) {
      console.error('[shijie] shortcut error', combo, error);
    }
  }
}

async function start() {
  app.setAppUserModelId('com.shijie.tutor');
  const userData = app.getPath('userData');
  stateDir = path.join(userData, 'shijie');
  prefsFile = path.join(userData, 'window.json');
  const secrets = createDesktopSecrets(path.join(stateDir, 'secrets.json'));
  host = createHost({
    stateDir,
    secrets,
    post: (message) => sendToRenderer(message),
    getTheme: undefined,
  });
  const syncPort = Number(process.env.SHIJIE_SYNC_PORT) || DEFAULT_SYNC_PORT;
  syncServer = createSyncServer({
    getSnapshot: () => host.getSyncSnapshot(),
    applySnapshot: (snapshot) => host.applySyncSnapshot(snapshot),
    port: syncPort,
    version: app.getVersion(),
    log: (message) => console.log(message),
  });
  try {
    const started = await syncServer.start();
    console.log(`[shijie] sync server http://127.0.0.1:${started.port}`);
  } catch (error) {
    syncServer = null;
    console.error('[shijie] sync server unavailable', error);
  }
  bootPayload = await host.getBootPayload();
  if (bootPayload) delete bootPayload.theme;
  const prefs = loadPrefs();
  pinned = prefs.pinned;
  registerIpc();
  createWindow(prefs);
  registerGlobalShortcut();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showWindow();
  });
  app.on('window-all-closed', () => {
    app.quit();
  });
  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    clearTimeout(saveTimer);
    saveWindowPrefs();
    host?.dispose();
    syncServer?.close().catch(() => {});
    syncServer = null;
  });
  app.whenReady().then(start).catch((error) => {
    console.error('[shijie] start failed', error);
    app.quit();
  });
}
