/**
 * 桌面悬浮窗的本地同步服务。
 *
 * 只监听 127.0.0.1，供网页版在用户显式点击「连接桌面悬浮窗」后读写
 * 会话、复习卡与回答偏好。API Key 与模型配置不经过这里。
 */
import http from 'node:http';

export const DEFAULT_SYNC_PORT = 17327;
export const SYNC_APP_ID = 'shijie-desktop';

const ALLOWED_ORIGINS = new Set([
  'https://shejie.onrender.com',
  'http://127.0.0.1:8787',
  'http://localhost:8787',
  'http://127.0.0.1:5173',
  'http://localhost:5173',
]);

const MAX_BODY_BYTES = 40 * 1024 * 1024;

function corsHeadersFor(origin) {
  const allowed = origin && ALLOWED_ORIGINS.has(origin);
  return {
    ...(allowed
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Private-Network': 'true',
          'Access-Control-Max-Age': '600',
        }
      : {}),
    Vary: 'Origin',
  };
}

function sendJson(res, status, payload, origin) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...corsHeadersFor(origin),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('body_too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/**
 * @param {{
 *   getSnapshot: () => Promise<object> | object,
 *   applySnapshot: (snapshot: object) => Promise<{ ok?: boolean }> | { ok?: boolean },
 *   port?: number,
 *   version?: string,
 *   log?: (message: string) => void,
 * }} options
 */
export function createSyncServer({ getSnapshot, applySnapshot, port = DEFAULT_SYNC_PORT, version = '', log }) {
  let server = null;
  let actualPort = port;

  const handler = async (req, res) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const allowedOrigin = !origin || ALLOWED_ORIGINS.has(origin);

    if (req.method === 'OPTIONS') {
      if (!allowedOrigin) {
        sendJson(res, 403, { ok: false, error: 'origin_not_allowed' }, origin);
        return;
      }
      res.writeHead(204, { ...corsHeadersFor(origin), 'Content-Length': '0' });
      res.end();
      return;
    }

    if (!allowedOrigin) {
      sendJson(res, 403, { ok: false, error: 'origin_not_allowed' }, origin);
      return;
    }

    let url;
    try {
      url = new URL(req.url || '/', `http://127.0.0.1:${actualPort}`);
    } catch {
      sendJson(res, 400, { ok: false, error: 'bad_request' }, origin);
      return;
    }

    try {
      if (req.method === 'GET' && url.pathname === '/shijie-sync/ping') {
        sendJson(res, 200, { ok: true, app: SYNC_APP_ID, version }, origin);
        return;
      }
      if (req.method === 'GET' && url.pathname === '/shijie-sync/snapshot') {
        const snapshot = await getSnapshot();
        sendJson(res, 200, { ok: true, snapshot }, origin);
        return;
      }
      if (req.method === 'POST' && url.pathname === '/shijie-sync/apply') {
        const raw = await readBody(req);
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {
          sendJson(res, 400, { ok: false, error: 'invalid_json' }, origin);
          return;
        }
        const result = await applySnapshot(parsed);
        if (result && result.ok === false) {
          sendJson(res, 400, { ok: false, error: 'apply_rejected' }, origin);
          return;
        }
        sendJson(res, 200, { ok: true, updatedAt: result?.updatedAt ?? Date.now() }, origin);
        return;
      }
      sendJson(res, 404, { ok: false, error: 'not_found' }, origin);
    } catch (error) {
      log?.(`[shijie] sync request failed: ${error instanceof Error ? error.message : String(error)}`);
      sendJson(res, 500, { ok: false, error: 'server_error' }, origin);
    }
  };

  return {
    get port() {
      return actualPort;
    },
    start() {
      return new Promise((resolve, reject) => {
        server = http.createServer(handler);
        server.on('error', (error) => {
          server = null;
          reject(error);
        });
        server.listen(port, '127.0.0.1', () => {
          const address = server.address();
          if (address && typeof address === 'object') actualPort = address.port;
          resolve({ port: actualPort });
        });
      });
    },
    close() {
      return new Promise((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        const closing = server;
        server = null;
        closing.close(() => resolve());
        closing.closeAllConnections?.();
      });
    },
  };
}
