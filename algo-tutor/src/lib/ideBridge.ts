import type {
  ApiMessage,
  MessageAttachment,
  PersistedData,
  ReplyMode,
  TutorProfile,
} from '../types';

/**
 * VS Code 扩展外壳与 Webview 之间的桥。
 *
 * Web 版本下所有函数都会安全退化（isIdeShell() 为 false），扩展里则由
 * 扩展宿主注入 `#shijie-ide-boot` 并通过 postMessage 通信。
 */

export interface IdeContext {
  fileName: string;
  language: string;
  code: string;
  startLine?: number;
  endLine?: number;
  importedAt: number;
  /** 代码来源：编辑器选区（默认）或系统剪贴板（桌面悬浮窗）。 */
  source?: 'selection' | 'clipboard';
}

export interface IdeBootPayload {
  data?: PersistedData | null;
  profile?: TutorProfile | null;
  theme?: 'light' | 'dark';
}

export interface IdeContextPayload {
  context: IdeContext | null;
  mode?: ReplyMode;
  prompt?: string;
  token?: number;
  /** 仅附加到当前会话的输入区，不切换到新会话（桌面剪贴板取代码）。 */
  attachOnly?: boolean;
}

/** 桌面端从本地同步服务收到远端更新后推给渲染层的载荷。 */
export interface SyncApplyPayload {
  sessions?: PersistedData['sessions'];
  reviewCards?: PersistedData['reviewCards'];
  profile?: TutorProfile | null;
  updatedAt?: number;
}

export interface IdeConfigPayload {
  id?: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  stream: boolean;
}

export class IdeRequestError extends Error {
  status: number;
  code: string;
  detail: string;

  constructor(message: string, status = 0, code = 'request_failed', detail = '') {
    super(message);
    this.name = 'IdeRequestError';
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

interface VsCodeApi {
  postMessage(message: unknown): void;
  getState?<T>(): T | undefined;
  setState?<T>(state: T): void;
}

export interface DesktopWindowState {
  pinned: boolean;
  maximized: boolean;
}

export interface DesktopBridge {
  postMessage(message: unknown): void;
  onMessage(handler: (message: unknown) => void): void;
  windowAction(action: 'minimize' | 'toggle-maximize' | 'close' | 'toggle-pin'): void;
  getWindowState(): Promise<DesktopWindowState>;
  onWindowState(handler: (state: DesktopWindowState) => void): void;
  importClipboard(): Promise<{ ok: boolean; reason?: string }>;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
}

interface StreamState {
  onDelta: (delta: string) => void;
  content: string;
  resolve: (value: { content: string }) => void;
  reject: (error: unknown) => void;
  signal?: AbortSignal;
  onAbort?: () => void;
}

const BOOT_ELEMENT_ID = 'shijie-ide-boot';
const RPC_TIMEOUT_MS = 60_000;

let cachedApi: VsCodeApi | null | undefined;
let cachedBoot: IdeBootPayload | null | undefined;
let rpcCounter = 0;

const contextListeners = new Set<(payload: IdeContextPayload) => void>();
const syncListeners = new Set<(payload: SyncApplyPayload) => void>();
const pendingRequests = new Map<string, PendingRequest>();
const streams = new Map<string, StreamState>();

function readBootFromDom(): IdeBootPayload | null {
  if (typeof document !== 'undefined') {
    const element = document.getElementById(BOOT_ELEMENT_ID);
    if (element?.textContent) {
      try {
        return JSON.parse(element.textContent) as IdeBootPayload;
      } catch {
        // fallthrough
      }
    }
  }
  if (typeof window !== 'undefined') {
    const injected = (window as unknown as { __SHIJIE_IDE_BOOT__?: IdeBootPayload })
      .__SHIJIE_IDE_BOOT__;
    if (injected && typeof injected === 'object') return injected;
  }
  return null;
}

export function getIdeBootPayload(): IdeBootPayload | null {
  if (cachedBoot !== undefined) return cachedBoot;
  cachedBoot = readBootFromDom();
  return cachedBoot;
}

function acquireApi(): VsCodeApi | null {
  if (cachedApi !== undefined) return cachedApi;
  if (typeof window === 'undefined') {
    cachedApi = null;
    return null;
  }
  const acquire = (window as unknown as { acquireVsCodeApi?: () => VsCodeApi })
    .acquireVsCodeApi;
  if (typeof acquire !== 'function') {
    cachedApi = null;
    return null;
  }
  try {
    cachedApi = acquire();
  } catch {
    cachedApi = null;
  }
  return cachedApi;
}

function getDesktopBridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { shijieDesktop?: DesktopBridge }).shijieDesktop;
  if (!candidate || typeof candidate.postMessage !== 'function') return null;
  return candidate;
}

/** 当前是否运行在桌面悬浮窗（Electron）中。 */
export function isDesktopShell(): boolean {
  return getDesktopBridge() !== null;
}

/** 当前是否运行在 VS Code（或兼容的 IDE）Webview / 桌面悬浮窗中。 */
export function isIdeShell(): boolean {
  return acquireApi() !== null || getDesktopBridge() !== null;
}

function post(message: unknown): boolean {
  const api = acquireApi();
  if (!api) {
    const desktop = getDesktopBridge();
    if (!desktop) return false;
    try {
      desktop.postMessage(message);
      return true;
    } catch {
      return false;
    }
  }
  try {
    api.postMessage(message);
    return true;
  } catch {
    return false;
  }
}

function toError(payload: unknown): IdeRequestError {
  if (payload && typeof payload === 'object') {
    const item = payload as {
      message?: unknown;
      status?: unknown;
      code?: unknown;
      detail?: unknown;
    };
    const status = typeof item.status === 'number' ? item.status : 0;
    const code = typeof item.code === 'string' ? item.code : 'request_failed';
    const detail = typeof item.detail === 'string' ? item.detail : '';
    const message =
      typeof item.message === 'string' && item.message
        ? item.message
        : '模型请求失败，请稍后再试。';
    return new IdeRequestError(message, status, code, detail);
  }
  return new IdeRequestError('模型请求失败，请稍后再试。');
}

function handleMessage(raw: unknown): void {
  const message = raw as
    | {
        type?: string;
        id?: string;
        result?: unknown;
        error?: unknown;
        delta?: string;
        context?: IdeContext | null;
        mode?: ReplyMode;
        prompt?: string;
        token?: number;
        attachOnly?: boolean;
        sessions?: PersistedData['sessions'];
        reviewCards?: PersistedData['reviewCards'];
        profile?: TutorProfile | null;
        updatedAt?: number;
      }
    | null
    | undefined;
  if (!message || typeof message !== 'object') return;

  switch (message.type) {
    case 'context': {
      const payload: IdeContextPayload = {
        context: message.context ?? null,
        ...(message.mode ? { mode: message.mode } : {}),
        ...(typeof message.prompt === 'string' ? { prompt: message.prompt } : {}),
        ...(typeof message.token === 'number' ? { token: message.token } : {}),
        ...(message.attachOnly ? { attachOnly: true } : {}),
      };
      for (const listener of contextListeners) listener(payload);
      break;
    }
    case 'sync-apply': {
      const payload: SyncApplyPayload = {
        ...(Array.isArray(message.sessions) ? { sessions: message.sessions } : {}),
        ...(Array.isArray(message.reviewCards) ? { reviewCards: message.reviewCards } : {}),
        ...(message.profile ? { profile: message.profile } : {}),
        ...(typeof message.updatedAt === 'number' ? { updatedAt: message.updatedAt } : {}),
      };
      for (const listener of syncListeners) listener(payload);
      break;
    }
    case 'rpc-result': {
      if (!message.id) break;
      const pending = pendingRequests.get(message.id);
      if (!pending) break;
      pendingRequests.delete(message.id);
      pending.resolve(message.result);
      break;
    }
    case 'rpc-error': {
      if (!message.id) break;
      const pending = pendingRequests.get(message.id);
      if (!pending) break;
      pendingRequests.delete(message.id);
      pending.reject(toError(message.error));
      break;
    }
    case 'stream-delta': {
      if (!message.id) break;
      const stream = streams.get(message.id);
      if (!stream || typeof message.delta !== 'string' || !message.delta) break;
      stream.content += message.delta;
      stream.onDelta(message.delta);
      break;
    }
    case 'stream-done': {
      if (!message.id) break;
      const stream = streams.get(message.id);
      if (!stream) break;
      cleanupStream(message.id);
      stream.resolve({ content: stream.content });
      break;
    }
    case 'stream-error': {
      if (!message.id) break;
      const stream = streams.get(message.id);
      if (!stream) break;
      cleanupStream(message.id);
      stream.reject(toError(message.error));
      break;
    }
    default:
      break;
  }
}

function cleanupStream(id: string): void {
  const stream = streams.get(id);
  if (!stream) return;
  streams.delete(id);
  if (stream.signal && stream.onAbort) {
    stream.signal.removeEventListener('abort', stream.onAbort);
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('message', (event) => handleMessage(event.data));
  const desktop = getDesktopBridge();
  if (desktop) desktop.onMessage((message) => handleMessage(message));
}

function nextId(prefix: string): string {
  rpcCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${rpcCounter}`;
}

/** 调用扩展宿主上的同名服务（标题生成、模型测试、复习卡、批改等）。 */
export function ideRequest<T>(method: string, params: unknown): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = nextId('rpc');
    if (!post({ type: 'rpc', id, method, params })) {
      reject(new IdeRequestError('扩展通信不可用，请重新打开面板。', 0, 'ide_bridge_unavailable'));
      return;
    }
    const timer = window.setTimeout(() => {
      if (!pendingRequests.has(id)) return;
      pendingRequests.delete(id);
      reject(new IdeRequestError('扩展处理超时，请稍后重试。', 0, 'ide_timeout'));
    }, RPC_TIMEOUT_MS);
    pendingRequests.set(id, {
      resolve: (value) => {
        window.clearTimeout(timer);
        resolve(value as T);
      },
      reject: (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    });
  });
}

/** IDE 内流式对话：扩展宿主转发上游/离线 mock 的增量，Webview 只负责渲染。 */
export function ideStreamChat(options: {
  config: IdeConfigPayload;
  messages: ApiMessage[];
  signal?: AbortSignal;
  onDelta: (delta: string) => void;
}): Promise<{ content: string }> {
  return new Promise((resolve, reject) => {
    const id = nextId('stream');
    if (!post({ type: 'stream-start', id, config: options.config, messages: options.messages })) {
      reject(new IdeRequestError('扩展通信不可用，请重新打开面板。', 0, 'ide_bridge_unavailable'));
      return;
    }

    const state: StreamState = {
      onDelta: options.onDelta,
      content: '',
      resolve,
      reject,
    };

    if (options.signal) {
      const onAbort = () => {
        if (!streams.has(id)) return;
        cleanupStream(id);
        post({ type: 'stream-cancel', id });
        reject(new DOMException('Aborted', 'AbortError'));
      };
      state.signal = options.signal;
      state.onAbort = onAbort;
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    streams.set(id, state);
  });
}

export function onIdeContext(handler: (payload: IdeContextPayload) => void): () => void {
  contextListeners.add(handler);
  return () => {
    contextListeners.delete(handler);
  };
}

/** 监听桌面端推来的数据同步结果（网页版里不会触发）。 */
export function onIdeSyncApply(handler: (payload: SyncApplyPayload) => void): () => void {
  syncListeners.add(handler);
  return () => {
    syncListeners.delete(handler);
  };
}

export function readyIde(): void {
  post({ type: 'ready' });
}

/** 桌面悬浮窗：窗口控制与剪贴板。Web / VS Code 下安全无操作。 */
export function desktopWindowAction(
  action: 'minimize' | 'toggle-maximize' | 'close' | 'toggle-pin',
): void {
  getDesktopBridge()?.windowAction(action);
}

export function getDesktopWindowState(): Promise<DesktopWindowState | null> {
  const desktop = getDesktopBridge();
  if (!desktop) return Promise.resolve(null);
  return desktop.getWindowState().catch(() => null);
}

export function onDesktopWindowState(handler: (state: DesktopWindowState) => void): void {
  getDesktopBridge()?.onWindowState(handler);
}

export function importDesktopClipboard(): Promise<{ ok: boolean; reason?: string }> {
  const desktop = getDesktopBridge();
  if (!desktop) return Promise.resolve({ ok: false, reason: 'unavailable' });
  return desktop.importClipboard().catch(() => ({ ok: false, reason: 'failed' }));
}

export function persistIdeData(data: PersistedData): void {
  post({ type: 'persist-data', data });
}

export function persistIdeProfile(profile: TutorProfile): void {
  post({ type: 'persist-profile', profile });
}

/** 把编辑器选区包装成一次性文本附件（跟普通上传文件一样进入上下文）。 */
export function ideContextToAttachment(context: IdeContext): MessageAttachment {
  const raw = context.code || '';
  const maxLength = 30_000;
  const lineRange =
    context.startLine && context.endLine
      ? ` (L${context.startLine}–${context.endLine})`
      : context.startLine
        ? ` (L${context.startLine})`
        : '';
  const name = `${context.fileName || 'selected-code'}${lineRange}`;
  return {
    id: `ide_${context.importedAt}_${raw.length}`,
    name,
    mime: 'text/plain',
    size: raw.length,
    kind: 'text',
    text: raw.slice(0, maxLength),
    truncated: raw.length > maxLength,
  };
}
