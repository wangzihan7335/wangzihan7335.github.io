/**
 * 扩展宿主侧的模型调用层。
 *
 * 这个模块不依赖 vscode，也不启动本地 HTTP 服务：
 * - 网页版原本由 server/index.mjs 代理的接口，在扩展里改成宿主直接 fetch；
 * - 内置演示模式直接复用 server/mock.mjs，离线也能完整跑通；
 * - host.mjs 负责 SecretStorage / 状态文件 / 消息协议，这里只做请求与解析。
 */

import {
  DEMO_MODEL_NAME,
  mockTitle,
  buildMockReply,
  buildMockReviewCards,
  gradeMockReview,
} from '../../server/mock.mjs';

export class ApiError extends Error {
  constructor(message, status = 0, code = 'request_failed', detail = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

export function serializeError(error) {
  if (error instanceof ApiError) {
    return { message: error.message, status: error.status, code: error.code, detail: error.detail };
  }
  return {
    message: String(error?.message || '模型服务暂时不可用，请稍后再试。').slice(0, 500),
    status: 502,
    code: 'unknown_error',
    detail: String(error?.stack || error || '').slice(0, 400),
  };
}

function createAbortError() {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ------------------------------------------------------------ config */

export function normalizeBaseUrl(baseUrl) {
  const raw = String(baseUrl || '').trim();
  if (raw.startsWith('mock://')) return raw;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ApiError('API Base URL 格式不正确，应以 http:// 或 https:// 开头。', 400, 'invalid_base_url');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ApiError('API Base URL 只支持 http/https。', 400, 'invalid_base_url');
  }
  return url.toString();
}

export function chatEndpointFor(baseUrl) {
  if (baseUrl.startsWith('mock://')) return baseUrl;
  const url = new URL(baseUrl);
  const pathname = url.pathname.replace(/\/+$/, '');
  if (/\/chat\/completions$/.test(pathname)) {
    url.pathname = pathname;
    return url.toString();
  }
  if (/\/v\d+$/.test(pathname)) {
    url.pathname = `${pathname}/chat/completions`;
  } else {
    url.pathname = `${pathname}/v1/chat/completions`.replace(/\/{2,}/g, '/');
  }
  return url.toString();
}

export function normalizeConfig(input = {}) {
  return {
    id: String(input.id || ''),
    name: String(input.name || '未命名模型').slice(0, 60),
    baseUrl: normalizeBaseUrl(input.baseUrl),
    apiKey: String(input.apiKey || '').trim(),
    model: String(input.model || 'deepseek-chat').trim(),
    temperature:
      typeof input.temperature === 'number' && Number.isFinite(input.temperature)
        ? Math.min(2, Math.max(0, input.temperature))
        : 0.6,
    stream: input.stream !== false,
  };
}

export function normalizeMessageContent(content) {
  if (typeof content === 'string') return content.slice(0, 120_000);
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const part of content.slice(0, 20)) {
    if (!part || typeof part !== 'object') continue;
    if (part.type === 'text' && typeof part.text === 'string') {
      parts.push({ type: 'text', text: part.text.slice(0, 120_000) });
      continue;
    }
    if (
      part.type === 'image_url' &&
      part.image_url &&
      typeof part.image_url.url === 'string' &&
      /^data:image\//.test(part.image_url.url) &&
      part.image_url.url.length <= 8_000_000
    ) {
      parts.push({ type: 'image_url', image_url: { url: part.image_url.url } });
    }
  }
  return parts;
}

export function normalizeMessages(input) {
  if (!Array.isArray(input) || input.length === 0) {
    throw new ApiError('对话消息为空。', 400, 'empty_messages');
  }
  if (input.length > 80) {
    throw new ApiError('当前会话消息过多，请新建一个题目会话再继续。', 400, 'too_many_messages');
  }
  return input
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant' || m.role === 'system'))
    .map((m) => ({ role: m.role, content: normalizeMessageContent(m.content) }))
    .filter((m) => (typeof m.content === 'string' ? m.content.length > 0 : m.content.length > 0));
}

/* ------------------------------------------------------------ upstream */

function friendlyUpstreamError(status, rawText) {
  let providerMessage = '';
  try {
    const parsed = JSON.parse(rawText);
    providerMessage = String(
      parsed?.error?.message || parsed?.message || parsed?.error?.code || parsed?.error || '',
    );
  } catch {
    providerMessage = String(rawText || '').slice(0, 500);
  }
  providerMessage = providerMessage.replace(/\s+/g, ' ').trim().slice(0, 500);

  if (status === 401 || status === 403) {
    return new ApiError(
      '模型鉴权失败：请检查 API Key 是否正确、是否有该模型的权限。',
      status,
      'auth_failed',
      providerMessage,
    );
  }
  if (status === 402 || /余额不足|insufficient.?quota|insufficient.?balance|quota.*exceeded/i.test(providerMessage)) {
    return new ApiError('账户余额不足或额度已用尽，请充值或更换 API Key。', 402, 'insufficient_balance', providerMessage);
  }
  if (status === 429) {
    return new ApiError('请求太频繁或超出速率限制，请稍后再试。', 429, 'rate_limited', providerMessage);
  }
  if (status === 404) {
    return new ApiError(
      '接口地址不存在（404）。请检查 Base URL；也可以直接填写完整的 /chat/completions 地址。',
      404,
      'endpoint_not_found',
      providerMessage,
    );
  }
  if (status === 400 || status === 422) {
    return new ApiError(
      `模型服务拒绝了请求：${providerMessage || '请检查模型名称与请求参数。'}`,
      400,
      'upstream_rejected',
      providerMessage,
    );
  }
  return new ApiError(
    `模型服务暂时不可用（HTTP ${status}）。${providerMessage ? `上游信息：${providerMessage}` : ''}`,
    502,
    'upstream_error',
    providerMessage,
  );
}

function authHeaders(config) {
  const apiKey = config.apiKey || '';
  if (!apiKey) {
    throw new ApiError('尚未填写 API Key。请打开右上角「模型设置」填写。', 400, 'missing_api_key');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    Accept: 'text/event-stream, application/json',
  };
}

function completionPayload(config, messages, overrides = {}) {
  return {
    model: config.model,
    messages,
    temperature: config.temperature,
    stream: overrides.stream ?? config.stream,
    ...overrides.extra,
  };
}

function readCompletionContent(payload) {
  const choices = payload?.choices;
  if (!Array.isArray(choices) || !choices.length) return '';
  const first = choices[0];
  const content = first?.message?.content ?? first?.delta?.content ?? '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  }
  return '';
}

async function fetchCompletion(config, messages, overrides = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutMs = overrides.timeoutMs || 45_000;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  // 在 try 外构造请求头：缺 key 时应返回 missing_api_key，而不是被当成网络异常。
  const headers = authHeaders(config);

  let response;
  try {
    response = await fetch(chatEndpointFor(config.baseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify(completionPayload(config, messages, overrides)),
      signal: controller.signal,
      redirect: 'error',
    });
  } catch (error) {
    if (error?.name === 'AbortError' && timedOut) {
      throw new ApiError('模型请求超时，请检查网络或稍后再试。', 504, 'timeout');
    }
    throw new ApiError(
      '无法连接模型服务，请检查 Base URL、网络连接或代理设置。',
      502,
      'network_error',
      String(error?.cause?.code || error?.message || error).slice(0, 300),
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw friendlyUpstreamError(response.status, text);
  }
  return response;
}

function readDelta(payload) {
  const choice = payload?.choices?.[0];
  const content = choice?.delta?.content ?? choice?.message?.content ?? '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  }
  return '';
}

/**
 * 流式对话。mock 配置会离线生成并切片模拟打字；真实配置直接连模型服务。
 * 返回完整文本；abort 时抛 name=AbortError 的错误。
 */
export async function streamChat(config, messages, options = {}) {
  const { onDelta = () => {}, signal, mockDelayMs = 12 } = options;

  if (config.baseUrl.startsWith('mock://')) {
    const text = buildMockReply(messages);
    let cursor = 0;
    while (cursor < text.length) {
      if (signal?.aborted) throw createAbortError();
      const size = 4 + Math.floor(Math.random() * 5);
      const chunk = text.slice(cursor, cursor + size);
      cursor += size;
      onDelta(chunk);
      if (mockDelayMs > 0) await sleep(mockDelayMs);
    }
    if (signal?.aborted) throw createAbortError();
    return text;
  }

  // 缺 key 应直接报 missing_api_key，不能落进网络异常的 catch。
  const headers = authHeaders(config);
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }

  let response;
  try {
    response = await fetch(chatEndpointFor(config.baseUrl), {
      method: 'POST',
      headers,
      body: JSON.stringify(completionPayload(config, messages, { stream: true })),
      signal: controller.signal,
      redirect: 'error',
    });
  } catch (error) {
    signal?.removeEventListener('abort', onAbort);
    if (signal?.aborted) throw createAbortError();
    if (error?.name === 'AbortError') throw createAbortError();
    throw new ApiError(
      '无法连接模型服务，请检查 Base URL、网络连接或代理设置。',
      502,
      'network_error',
      String(error?.cause?.code || error?.message || error).slice(0, 300),
    );
  }

  if (!response.ok) {
    signal?.removeEventListener('abort', onAbort);
    const text = await response.text().catch(() => '');
    throw friendlyUpstreamError(response.status, text);
  }

  const contentType = response.headers.get('content-type') || '';
  let streamed = '';
  try {
    if (!contentType.includes('text/event-stream')) {
      const payload = await response.json().catch(() => null);
      const content = readCompletionContent(payload);
      if (content) {
        streamed = content;
        onDelta(content);
      } else {
        throw new ApiError('模型返回了空内容，请检查模型名称或稍后再试。', 502, 'empty_completion');
      }
      return streamed;
    }

    const reader = response.body?.getReader();
    if (!reader) return '';
    const decoder = new TextDecoder();
    let buffer = '';
    let finished = false;

    const handleData = (rawData) => {
      const data = rawData.trim();
      if (!data) return;
      if (data === '[DONE]') {
        finished = true;
        return;
      }
      let payload;
      try {
        payload = JSON.parse(data);
      } catch {
        return;
      }
      if (payload.error) {
        const message = String(payload.error?.message || '模型服务返回了错误。').slice(0, 300);
        throw new ApiError(`模型服务出错：${message}`, 502, 'upstream_stream_error', message);
      }
      const delta = readDelta(payload);
      if (delta) {
        streamed += delta;
        onDelta(delta);
      }
    };

    try {
      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newline = buffer.indexOf('\n');
        while (newline !== -1) {
          const line = buffer.slice(0, newline).replace(/\r$/, '');
          buffer = buffer.slice(newline + 1);
          if (line.startsWith('data:')) handleData(line.slice(5));
          if (finished) break;
          newline = buffer.indexOf('\n');
        }
      }
      buffer += decoder.decode();
      const tail = buffer.trim();
      if (!finished && tail.startsWith('data:')) handleData(tail.slice(5));
    } finally {
      reader.releaseLock?.();
    }
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw createAbortError();
    throw error;
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
  return streamed;
}

/* --------------------------------------------------------------- title */

export async function requestTitle(config, problemInput) {
  const problem = String(problemInput || '').slice(0, 6000);
  if (!problem.trim()) {
    throw new ApiError('题目内容为空，无法生成标题。', 400, 'empty_problem');
  }
  if (config.baseUrl.startsWith('mock://')) {
    return mockTitle(problem);
  }
  const response = await fetchCompletion(
    config,
    [
      {
        role: 'system',
        content:
          '你是会话标题生成器。请根据用户提供的算法题，生成一个不超过 15 个汉字的中文短标题。' +
          '只输出标题本身，不要引号、标点、解释或任何前缀。突出算法主题。',
      },
      { role: 'user', content: problem },
    ],
    { stream: false, timeoutMs: 25_000, extra: { max_tokens: 40, temperature: 0.2 } },
  );
  const payload = await response.json().catch(() => null);
  let title = readCompletionContent(payload)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^(标题|题目|title)\s*[:：]\s*/i, '')
    .replace(/["'“”‘’`]/g, '')
    .replace(/\s+/g, '')
    .trim();
  title = Array.from(title).slice(0, 15).join('');
  return title || mockTitle(problem);
}

export async function testModel(config) {
  const startedAt = Date.now();
  if (config.baseUrl.startsWith('mock://')) {
    return {
      ok: true,
      content: '演示模型已就绪，无需 API Key。',
      model: DEMO_MODEL_NAME,
      latencyMs: Date.now() - startedAt,
    };
  }
  const response = await fetchCompletion(
    config,
    [
      { role: 'system', content: '你是连接测试助手。只回复四个字：连接成功' },
      { role: 'user', content: '请回复：连接成功' },
    ],
    { stream: false, timeoutMs: 30_000, extra: { max_tokens: 16, temperature: 0 } },
  );
  const payload = await response.json().catch(() => null);
  const content = readCompletionContent(payload);
  if (!content) {
    throw new ApiError('连接成功，但模型返回内容为空。请检查模型名称。', 502, 'empty_completion');
  }
  return {
    ok: true,
    content: content.slice(0, 100),
    model: config.model,
    latencyMs: Date.now() - startedAt,
  };
}

/* -------------------------------------------------------------- review */

const REVIEW_MODES = new Set(['explain', 'trace', 'code']);
const REVIEW_RATINGS = new Set(['again', 'hard', 'good', 'easy']);
const REVIEW_VERDICTS = new Set(['correct', 'partial', 'incorrect']);
const REVIEW_LANGUAGES = new Set(['python', 'javascript', 'typescript', 'cpp', 'java', 'c', 'go']);

function decodeJsonBlock(raw) {
  const text = String(raw || '').trim();
  let candidate = text;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidate = fenced[1].trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new ApiError('模型返回的复习卡格式不正确，请稍后重试。', 502, 'invalid_review_json');
  }
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw new ApiError('模型返回的复习卡格式不正确，请稍后重试。', 502, 'invalid_review_json');
  }
}

function stringList(raw, maxItems, maxLength) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxLength));
}

function normalizeReviewCardDraft(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw;
  const mode = REVIEW_MODES.has(item.mode) ? item.mode : 'explain';
  const prompt = String(item.prompt || '').trim().slice(0, 3000);
  const reference = String(item.reference || '').trim().slice(0, 8000);
  if (!prompt || !reference) return null;
  const language = REVIEW_LANGUAGES.has(String(item.language || '').toLowerCase())
    ? String(item.language).toLowerCase()
    : undefined;
  return {
    mode,
    title: (String(item.title || '').trim() || '复习卡').slice(0, 80),
    prompt,
    reference,
    hints: stringList(item.hints, 3, 180),
    rubric: stringList(item.rubric, 5, 180),
    snippet: String(item.snippet || '').trim().slice(0, 5000) || undefined,
    language,
    pointName: String(item.pointName || '').trim().slice(0, 60) || undefined,
  };
}

function normalizeReviewGrade(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new ApiError('模型没有返回有效的批改结果，请稍后重试。', 502, 'invalid_review_grade');
  }
  const verdict = REVIEW_VERDICTS.has(raw.verdict) ? raw.verdict : 'partial';
  const suggestedRating = REVIEW_RATINGS.has(raw.suggestedRating)
    ? raw.suggestedRating
    : verdict === 'correct'
      ? 'good'
      : verdict === 'partial'
        ? 'hard'
        : 'again';
  const numericScore = Number(raw.score);
  return {
    verdict,
    score: Number.isFinite(numericScore) ? Math.max(0, Math.min(100, Math.round(numericScore))) : 60,
    feedback:
      String(raw.feedback || '').trim().slice(0, 1000) ||
      'AI 没有给出具体反馈，请对照参考答案再检查一遍。',
    missing: stringList(raw.missing, 5, 160),
    suggestedRating,
  };
}

export async function requestReviewCards(config, contextInput) {
  const context = String(contextInput || '').trim().slice(0, 18000);
  if (!context) {
    throw new ApiError('当前会话还没有足够内容来生成复习卡。', 400, 'empty_review_context');
  }
  if (config.baseUrl.startsWith('mock://')) {
    return buildMockReviewCards(context);
  }

  const system = [
    '你是算法学习复习卡生成器。根据用户的学习记录，生成 1-3 张原子化、可独立作答的复习卡。',
    '只输出严格 JSON，不要 markdown 代码围栏，不要解释。JSON 结构：',
    '{"cards":[{"mode":"explain|trace|code","title":"短标题","pointName":"对应知识点",',
    '"prompt":"只呈现问题，不能包含答案","reference":"标准答案/参考代码/参考推演",',
    '"hints":["2-3 条递进提示"],"rubric":["2-4 条评分要点"],',
    '"snippet":"仅 trace 模式需要：要推演的短代码","language":"仅 code 模式需要：python/javascript/typescript/cpp/java/c/go"}]}',
    '要求：',
    '1. explain 卡要求用户复述概念、关键条件或原因；',
    '2. trace 卡给出一段 5-15 行代码，要求用户逐轮推演变量；',
    '3. code 卡要求用户不看答案重写核心代码；prompt 不能出现完整解法。',
    '4. 内容必须来自学习记录，不要凭空扩展；若材料不足，少生成几张。',
    '5. 所有文本使用中文；reference 可以包含代码。',
  ].join('\n');
  const user = `以下是学习记录：\n\n${context}\n\n请生成复习卡。`;
  const response = await fetchCompletion(
    config,
    [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    { stream: false, timeoutMs: 60_000, extra: { max_tokens: 2200, temperature: 0.35 } },
  );
  const payload = await response.json().catch(() => null);
  const content = readCompletionContent(payload);
  if (!content.trim()) {
    throw new ApiError('模型没有返回复习卡，请稍后重试。', 502, 'empty_review_cards');
  }
  const parsed = decodeJsonBlock(content);
  const rawCards = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.cards) ? parsed.cards : [];
  const cards = rawCards.map(normalizeReviewCardDraft).filter(Boolean).slice(0, 3);
  if (!cards.length) {
    throw new ApiError('模型没有生成可用的复习卡，请稍后重试。', 502, 'invalid_review_cards');
  }
  return cards;
}

export async function reviewGrade(config, card, answerInput) {
  const answer = String(answerInput || '').trim().slice(0, 12_000);
  if (!card || !REVIEW_MODES.has(card.mode)) {
    throw new ApiError('复习卡内容不正确，无法批改。', 400, 'invalid_review_card');
  }
  if (!answer) {
    throw new ApiError('先写下你的答案，再交给 AI 批改。', 400, 'empty_review_answer');
  }
  if (config.baseUrl.startsWith('mock://')) {
    return gradeMockReview(card, answer);
  }

  const system = [
    '你是严格但克制的算法复习卡批改器。根据卡片问题和参考答案，评价用户答案。',
    '特别要求：代码题只做逻辑审查，不运行代码、不依赖编译器或测试结果，也不能声称“编译通过/测试通过”。',
    '不要直接贴出完整正确答案；先指出用户做对了什么，再指出缺失或错误，最后给一个下一步提示。',
    '只输出严格 JSON，不要 markdown 代码围栏。结构：',
    '{"verdict":"correct|partial|incorrect","score":0-100,"feedback":"2-4 句具体反馈",',
    '"missing":["最多 4 条未覆盖要点"],"suggestedRating":"again|hard|good|easy"}',
    '评分标准：思路正确且边界完整为 correct；思路接近但缺关键条件为 partial；核心错误为 incorrect。',
    'suggestedRating：incorrect=again，partial=hard，correct=good，答得完整且能举反例= easy。',
  ].join('\n');
  const cardForPrompt = {
    mode: card.mode,
    title: String(card.title || '').slice(0, 120),
    prompt: String(card.prompt || '').slice(0, 3000),
    reference: String(card.reference || '').slice(0, 8000),
    rubric: Array.isArray(card.rubric) ? card.rubric.slice(0, 5) : [],
  };
  const user = [
    '【复习卡】',
    JSON.stringify(cardForPrompt, null, 2),
    '',
    '【用户答案】',
    answer,
    '',
    '请只返回批改 JSON。',
  ].join('\n');
  const response = await fetchCompletion(
    config,
    [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    { stream: false, timeoutMs: 45_000, extra: { max_tokens: 900, temperature: 0.2 } },
  );
  const payload = await response.json().catch(() => null);
  const content = readCompletionContent(payload);
  if (!content.trim()) {
    throw new ApiError('模型没有返回批改结果，请稍后重试。', 502, 'empty_review_grade');
  }
  const parsed = decodeJsonBlock(content);
  return normalizeReviewGrade(parsed);
}
