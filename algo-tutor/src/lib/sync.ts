import type { ModelConfig, PersistedData, ReviewCard, Session, TutorProfile } from '../types';
import { normalizeProfile } from './profile';
import { normalizePersisted, normalizeReviewCards, normalizeSessions } from './storage';

/**
 * 网页版 ↔ 桌面悬浮窗的本地数据互通。
 *
 * 传输只发生在浏览器与桌面端 127.0.0.1 上的同步服务之间；会话、复习卡、
 * 回答偏好会同步，API Key 与模型配置永远不离开各自的本机。
 */

export const SYNC_BASE = 'http://127.0.0.1:17327';
export const SYNC_META_KEY = 'shijie-algo-tutor:sync:v1';
export const DESKTOP_RELEASE_TAG = 'desktop-v0.2.0';
export const DESKTOP_RELEASE_URL =
  'https://github.com/wangzihan7335/wangzihan7335.github.io/releases/tag/' + DESKTOP_RELEASE_TAG;
export const DESKTOP_DOWNLOAD_URL =
  'https://github.com/wangzihan7335/wangzihan7335.github.io/releases/download/' +
  DESKTOP_RELEASE_TAG +
  '/Shijie-win32-x64.zip';
export const BACKUP_FORMAT = 'shijie-backup';

export interface SyncSnapshot {
  version: 1;
  updatedAt: number;
  sessions: Session[];
  reviewCards: ReviewCard[];
  profile: TutorProfile | null;
}

export interface SyncData {
  sessions: Session[];
  reviewCards: ReviewCard[];
  profile: TutorProfile;
}

export interface SyncMeta {
  connected: boolean;
  lastSyncedHash: string;
  lastSyncAt: number;
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: 1;
  exportedAt: number;
  sessions: Session[];
  reviewCards: ReviewCard[];
  configs: ModelConfig[];
  activeConfigId: string | null;
  profile: TutorProfile;
}

export class SyncError extends Error {
  kind: 'unreachable' | 'http' | 'invalid' | 'permission';

  constructor(message: string, kind: SyncError['kind'] = 'unreachable') {
    super(message);
    this.name = 'SyncError';
    this.kind = kind;
  }
}

function hashString(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ code, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16)}${h2.toString(16)}`;
}

/** 用于比较两份数据是否一致的内容哈希（与顺序、updatedAt 无关）。 */
export function hashSyncData(data: SyncData): string {
  const sessions = [...data.sessions].sort((a, b) => a.id.localeCompare(b.id));
  const reviewCards = [...data.reviewCards].sort((a, b) => a.id.localeCompare(b.id));
  const text = JSON.stringify({
    sessions,
    reviewCards,
    profile: { level: data.profile.level, depth: data.profile.depth },
  });
  return `${text.length}:${hashString(text)}`;
}

export function dataFromPersisted(data: PersistedData, profile: TutorProfile): SyncData {
  return {
    sessions: data.sessions,
    reviewCards: data.reviewCards,
    profile: { level: profile.level, depth: profile.depth },
  };
}

export function normalizeSyncSnapshot(raw: unknown): SyncSnapshot {
  if (!raw || typeof raw !== 'object') {
    throw new SyncError('桌面端返回的数据格式不正确。', 'invalid');
  }
  const item = raw as Partial<SyncSnapshot>;
  return {
    version: 1,
    updatedAt: Number(item.updatedAt) || 0,
    sessions: normalizeSessions(item.sessions),
    reviewCards: normalizeReviewCards(item.reviewCards),
    profile: item.profile ? normalizeProfile(item.profile) : null,
  };
}

export async function queryLoopbackPermission(): Promise<PermissionState | 'unsupported'> {
  try {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'unsupported';
    const status = await navigator.permissions.query({
      name: 'loopback-network',
    } as unknown as PermissionDescriptor);
    return status.state;
  } catch {
    return 'unsupported';
  }
}

async function requestJson(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; timeoutMs?: number } = {},
): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  let response: Response;
  try {
    response = await fetch(SYNC_BASE + path, {
      method: options.method ?? 'GET',
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new SyncError('连接桌面悬浮窗超时。请确认悬浮窗已打开；如果浏览器询问本地网络权限，请选择允许。', 'unreachable');
    }
    throw new SyncError(
      '连不上桌面悬浮窗。请确认它已打开；如果浏览器询问「允许访问本地网络」，请选择允许后重试。',
      'unreachable',
    );
  } finally {
    window.clearTimeout(timer);
  }
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error?: unknown }).error)
        : `HTTP ${response.status}`;
    throw new SyncError(`桌面端同步失败（${detail}）。`, 'http');
  }
  return payload;
}

export async function pingDesktop(timeoutMs = 6000): Promise<boolean> {
  const payload = await requestJson('/shijie-sync/ping', { timeoutMs });
  return Boolean(payload && typeof payload === 'object' && (payload as { ok?: unknown }).ok);
}

export async function fetchDesktopSnapshot(timeoutMs = 20_000): Promise<SyncSnapshot> {
  const payload = await requestJson('/shijie-sync/snapshot', { timeoutMs });
  const snapshot =
    payload && typeof payload === 'object' ? (payload as { snapshot?: unknown }).snapshot : null;
  return normalizeSyncSnapshot(snapshot);
}

export async function pushDesktopSnapshot(
  data: SyncData,
  timeoutMs = 25_000,
): Promise<{ updatedAt: number }> {
  const payload = await requestJson('/shijie-sync/apply', {
    method: 'POST',
    timeoutMs,
    body: data,
  });
  const updatedAt =
    payload && typeof payload === 'object' && typeof (payload as { updatedAt?: unknown }).updatedAt === 'number'
      ? (payload as { updatedAt: number }).updatedAt
      : Date.now();
  return { updatedAt };
}

export function loadSyncMeta(): SyncMeta {
  try {
    const raw = window.localStorage.getItem(SYNC_META_KEY);
    if (!raw) return { connected: false, lastSyncedHash: '', lastSyncAt: 0 };
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    return {
      connected: Boolean(parsed.connected),
      lastSyncedHash: typeof parsed.lastSyncedHash === 'string' ? parsed.lastSyncedHash : '',
      lastSyncAt: Number(parsed.lastSyncAt) || 0,
    };
  } catch {
    return { connected: false, lastSyncedHash: '', lastSyncAt: 0 };
  }
}

export function saveSyncMeta(meta: SyncMeta): void {
  try {
    window.localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // 本地存储不可用时只影响下次自动连接。
  }
}

function reviewScore(card: ReviewCard): number {
  return Math.max(card.lastReviewedAt ?? 0, card.createdAt || 0);
}

/**
 * 合并两份数据：同一会话/复习卡取更新时间较新的一份；偏好取桌面端。
 * 这样首次连接时即使两端各有历史题，也能并集保留，而不是互相覆盖。
 */
export function mergeSyncData(local: SyncData, remote: SyncData): SyncData {
  const sessions = new Map<string, Session>();
  for (const session of local.sessions) sessions.set(session.id, session);
  for (const session of remote.sessions) {
    const existing = sessions.get(session.id);
    if (!existing || session.updatedAt > existing.updatedAt) sessions.set(session.id, session);
  }

  const cards = new Map<string, ReviewCard>();
  for (const card of local.reviewCards) cards.set(card.id, card);
  for (const card of remote.reviewCards) {
    const existing = cards.get(card.id);
    if (!existing || reviewScore(card) > reviewScore(existing)) cards.set(card.id, card);
  }

  return {
    sessions: [...sessions.values()].sort((a, b) => b.updatedAt - a.updatedAt),
    reviewCards: [...cards.values()].sort((a, b) => a.dueAt - b.dueAt),
    profile: remote.profile ?? local.profile,
  };
}

export function createBackup(data: PersistedData, profile: TutorProfile): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: Date.now(),
    sessions: data.sessions,
    reviewCards: data.reviewCards,
    configs: data.configs.map((config) => ({ ...config, apiKey: '' })),
    activeConfigId: data.activeConfigId,
    profile: { level: profile.level, depth: profile.depth },
  };
}

export function parseBackup(text: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('不是有效的 JSON 文件。');
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('备份文件内容为空或不完整。');
  const item = parsed as Partial<BackupFile>;
  if (item.format !== BACKUP_FORMAT || item.version !== 1) {
    throw new Error('这不是拾阶导出的备份文件。');
  }
  const sessions = normalizeSessions(item.sessions);
  const reviewCards = normalizeReviewCards(item.reviewCards);
  const normalized = normalizePersisted({
    configs: Array.isArray(item.configs) ? item.configs : [],
    sessions: [],
    reviewCards: [],
  });
  const configs = normalized.configs.map((config) => ({ ...config, apiKey: '' }));
  if (!sessions.length && !reviewCards.length && !configs.length) {
    throw new Error('备份文件里没有可导入的数据。');
  }
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: Number(item.exportedAt) || Date.now(),
    sessions,
    reviewCards,
    configs,
    activeConfigId: normalized.activeConfigId,
    profile: normalizeProfile(item.profile),
  };
}

export function mergeBackup(
  local: SyncData,
  backup: BackupFile,
  localConfigs: ModelConfig[],
): {
  data: SyncData;
  configs: ModelConfig[];
  addedSessions: number;
  addedCards: number;
  addedConfigs: number;
} {
  const merged = mergeSyncData(
    local,
    { sessions: backup.sessions, reviewCards: backup.reviewCards, profile: backup.profile },
  );
  // 备份里的回答偏好不覆盖本机，避免导入旧备份把设置改回去。
  merged.profile = local.profile;
  const existingSessionIds = new Set(local.sessions.map((session) => session.id));
  const existingCardIds = new Set(local.reviewCards.map((card) => card.id));
  const existingConfigIds = new Set(localConfigs.map((config) => config.id));
  const addedConfigs = backup.configs.filter((config) => !existingConfigIds.has(config.id));
  return {
    data: merged,
    configs: [...localConfigs, ...addedConfigs],
    addedSessions: merged.sessions.filter((session) => !existingSessionIds.has(session.id)).length,
    addedCards: merged.reviewCards.filter((card) => !existingCardIds.has(card.id)).length,
    addedConfigs: addedConfigs.length,
  };
}
