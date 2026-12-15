/**
 * 扩展宿主的“后端”：状态文件、SecretStorage、消息协议、RPC 与流式转发。
 * 不依赖 vscode，方便在 Node 里直接做协议/密钥/流式测试。
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ApiError,
  normalizeConfig,
  normalizeMessages,
  requestReviewCards,
  requestTitle,
  reviewGrade,
  serializeError,
  streamChat,
  testModel,
} from './hostApi.mjs';

export const SECRET_MASK = '••••••••';
const SECRET_PREFIX = 'shijie.apiKey.';
const STATE_FILE = 'state.json';
const PROFILE_FILE = 'profile.json';
const LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const DEPTHS = new Set(['brief', 'standard', 'deep']);

function normalizeProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    level: LEVELS.has(raw.level) ? raw.level : 'intermediate',
    depth: DEPTHS.has(raw.depth) ? raw.depth : 'standard',
  };
}

function statePathFor(stateDir) {
  return path.join(stateDir, STATE_FILE);
}

function profilePathFor(stateDir) {
  return path.join(stateDir, PROFILE_FILE);
}

async function readJson(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeJson(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(value, null, 2), 'utf8');
}

export function createHost({ stateDir, secrets, post, getTheme }) {
  const stateFile = statePathFor(stateDir);
  const profileFile = profilePathFor(stateDir);
  const streams = new Map();
  let knownConfigIds = new Set();
  let opChain = Promise.resolve();

  const enqueue = (task) => {
    const run = opChain.then(task, task);
    opChain = run.catch(() => {});
    return run;
  };

  async function resolveConfig(rawConfig) {
    const config = normalizeConfig(rawConfig || {});
    if (config.baseUrl.startsWith('mock://')) return config;
    if (!config.apiKey || config.apiKey === SECRET_MASK) {
      const id = config.id || String(rawConfig?.id || '');
      config.apiKey = id ? (await secrets.get(SECRET_PREFIX + id).catch(() => undefined)) || '' : '';
    }
    return config;
  }

  async function getBootPayload() {
    let state = await readJson(stateFile);
    let data = null;
    if (state && typeof state === 'object') {
      const rawConfigs = Array.isArray(state.configs) ? state.configs : [];
      const maskedConfigs = [];
      const keylessConfigs = [];
      const ids = new Set();
      let migrated = false;
      for (const raw of rawConfigs) {
        if (!raw || typeof raw !== 'object') continue;
        const id = String(raw.id || '');
        if (!id) continue;
        ids.add(id);
        let hasSecret = false;
        const legacyKey = typeof raw.apiKey === 'string' ? raw.apiKey.trim() : '';
        if (legacyKey && legacyKey !== SECRET_MASK) {
          await secrets.store(SECRET_PREFIX + id, legacyKey).catch(() => {});
          migrated = true;
          hasSecret = true;
        } else if (legacyKey === SECRET_MASK) {
          migrated = true;
          hasSecret = Boolean(await secrets.get(SECRET_PREFIX + id).catch(() => undefined));
        } else {
          hasSecret = Boolean(await secrets.get(SECRET_PREFIX + id).catch(() => undefined));
        }
        const keyless = { ...raw, apiKey: '' };
        keylessConfigs.push(keyless);
        maskedConfigs.push({ ...raw, apiKey: hasSecret ? SECRET_MASK : '' });
      }
      knownConfigIds = ids;
      if (migrated) {
        await writeJson(stateFile, { ...state, configs: keylessConfigs }).catch(() => {});
      }
      data = {
        version: 1,
        sessions: Array.isArray(state.sessions) ? state.sessions : [],
        configs: maskedConfigs,
        activeConfigId: state.activeConfigId ?? null,
        reviewCards: Array.isArray(state.reviewCards) ? state.reviewCards : [],
      };
    }
    const rawProfile = await readJson(profileFile);
    return {
      data,
      profile: normalizeProfile(rawProfile),
      theme: getTheme?.() || 'light',
    };
  }

  async function handlePersistData(data) {
    if (!data || typeof data !== 'object') return;
    const previous = await readJson(stateFile);
    const previousIds = new Set(
      Array.isArray(previous?.configs)
        ? previous.configs.map((config) => String(config?.id || '')).filter(Boolean)
        : [],
    );
    const nextIds = new Set();
    const keylessConfigs = [];
    for (const raw of Array.isArray(data.configs) ? data.configs : []) {
      if (!raw || typeof raw !== 'object') continue;
      const id = String(raw.id || '');
      if (!id) continue;
      nextIds.add(id);
      const typedKey = typeof raw.apiKey === 'string' ? raw.apiKey.trim() : '';
      if (typedKey && typedKey !== SECRET_MASK) {
        await secrets.store(SECRET_PREFIX + id, typedKey).catch(() => {});
      }
      keylessConfigs.push({ ...raw, apiKey: '' });
    }
    for (const id of previousIds) {
      if (!nextIds.has(id)) await secrets.delete(SECRET_PREFIX + id).catch(() => {});
    }
    knownConfigIds = nextIds;
    await writeJson(stateFile, {
      version: 1,
      sessions: Array.isArray(data.sessions) ? data.sessions : [],
      configs: keylessConfigs,
      activeConfigId: data.activeConfigId ?? null,
      reviewCards: Array.isArray(data.reviewCards) ? data.reviewCards : [],
    });
  }

  function handlePersistProfile(profile) {
    const normalized = normalizeProfile(profile) || { level: 'intermediate', depth: 'standard' };
    return writeJson(profileFile, normalized);
  }

  function postRpcResult(id, result) {
    post({ type: 'rpc-result', id, result });
  }

  function postRpcError(id, error) {
    post({ type: 'rpc-error', id, error: serializeError(error) });
  }

  async function handleRpc(id, method, params) {
    try {
      let result;
      switch (method) {
        case 'title': {
          const config = await resolveConfig(params?.config);
          result = { title: await requestTitle(config, params?.problem) };
          break;
        }
        case 'testModel': {
          const config = await resolveConfig(params?.config);
          result = await testModel(config);
          break;
        }
        case 'reviewCards': {
          const config = await resolveConfig(params?.config);
          result = { cards: await requestReviewCards(config, params?.context) };
          break;
        }
        case 'reviewGrade': {
          const config = await resolveConfig(params?.config);
          result = { grade: await reviewGrade(config, params?.card, params?.answer) };
          break;
        }
        default:
          throw new ApiError(`未知请求：${String(method)}`, 400, 'unknown_method');
      }
      postRpcResult(id, result);
    } catch (error) {
      postRpcError(id, error);
    }
  }

  function beginStream(id, rawConfig, rawMessages) {
    const controller = new AbortController();
    streams.set(id, controller);
    (async () => {
      try {
        const config = await resolveConfig(rawConfig);
        const messages = normalizeMessages(rawMessages);
        await streamChat(config, messages, {
          signal: controller.signal,
          onDelta: (delta) => post({ type: 'stream-delta', id, delta }),
        });
        if (!controller.signal.aborted) post({ type: 'stream-done', id });
      } catch (error) {
        if (controller.signal.aborted || error?.name === 'AbortError') return;
        post({ type: 'stream-error', id, error: serializeError(error) });
      } finally {
        if (streams.get(id) === controller) streams.delete(id);
      }
    })();
  }

  async function handleMessage(message) {
    if (!message || typeof message !== 'object') return;
    switch (message.type) {
      case 'ready':
        return;
      case 'persist-data':
        return enqueue(() => handlePersistData(message.data));
      case 'persist-profile':
        return enqueue(() => handlePersistProfile(message.profile));
      case 'rpc':
        return handleRpc(message.id, message.method, message.params);
      case 'stream-start':
        beginStream(String(message.id ?? ''), message.config, message.messages);
        return;
      case 'stream-cancel': {
        const controller = streams.get(String(message.id ?? ''));
        controller?.abort();
        return;
      }
      default:
        return;
    }
  }

  function dispose() {
    for (const controller of streams.values()) controller.abort();
    streams.clear();
  }

  return { handleMessage, getBootPayload, dispose };
}
