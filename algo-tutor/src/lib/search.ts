import type { ReviewCard, Session } from '../types';
import { MASTERY_META } from '../types';
import { parseAssistantContent } from './protocol';
import { markdownToPlainText } from './utils';

export type PaletteResultKind = 'session' | 'message' | 'knowledge' | 'note' | 'review';

export interface PaletteResult {
  id: string;
  kind: PaletteResultKind;
  title: string;
  snippet: string;
  sessionId?: string;
  messageId?: string;
  updatedAt: number;
  score: number;
}

const LIMITS: Record<PaletteResultKind, number> = {
  session: 4,
  message: 6,
  knowledge: 6,
  note: 4,
  review: 4,
};

function termsOf(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function matches(haystack: string, terms: string[]): boolean {
  if (!terms.length) return false;
  const lower = haystack.toLowerCase();
  return terms.every((term) => lower.includes(term));
}

function scoreOf(text: string, query: string, terms: string[]): number {
  if (!matches(text, terms)) return 0;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  if (lower === q) return 100;
  if (lower.startsWith(q)) return 80;
  if (lower.includes(q)) return 60;
  return 40;
}

function snippetAround(text: string, terms: string[], radius = 36): string {
  const plain = text.replace(/\s+/g, ' ').trim();
  if (!plain) return '';
  const lower = plain.toLowerCase();
  let index = -1;
  for (const term of terms) {
    const found = lower.indexOf(term);
    if (found >= 0 && (index < 0 || found < index)) index = found;
  }
  if (index < 0) {
    return plain.length > radius * 2 ? `${plain.slice(0, radius * 2)}…` : plain;
  }
  const start = Math.max(0, index - radius);
  const end = Math.min(plain.length, index + radius);
  return `${start > 0 ? '…' : ''}${plain.slice(start, end)}${end < plain.length ? '…' : ''}`;
}

function messageText(content: string, role: 'user' | 'assistant'): string {
  if (role === 'user') return content;
  const parsed = parseAssistantContent(content);
  return parsed.clean || content;
}

/**
 * 全局搜索：题目名、对话内容、知识点、笔记、复习卡。
 * 结果按类型分组，组内按匹配度与时间排序，每组有条数上限。
 */
export function searchPalette(
  sessions: Session[],
  reviewCards: ReviewCard[],
  rawQuery: string,
): PaletteResult[] {
  const query = rawQuery.trim();
  // 空查询时列出最近题目，方便在桌面悬浮窗等没有侧边栏的形态里回到历史会话。
  if (!query) {
    return [...sessions]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5)
      .map((session) => ({
        id: `session:${session.id}`,
        kind: 'session' as const,
        title: session.title,
        snippet: `${session.messages.filter((message) => message.role === 'user').length} 个问题${
          session.note ? ' · 有笔记' : ''
        }${session.knowledgePoints.length ? ` · ${session.knowledgePoints.length} 个知识点` : ''}`,
        sessionId: session.id,
        updatedAt: session.updatedAt,
        score: 100,
      }));
  }
  const terms = termsOf(query);
  const buckets: Record<PaletteResultKind, PaletteResult[]> = {
    session: [],
    message: [],
    knowledge: [],
    note: [],
    review: [],
  };

  const sortedSessions = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
  const seenPoints = new Set<string>();

  for (const session of sortedSessions) {
    const sessionScore = scoreOf(session.title, query, terms);
    if (sessionScore) {
      buckets.session.push({
        id: `session:${session.id}`,
        kind: 'session',
        title: session.title,
        snippet: `${session.messages.filter((message) => message.role === 'user').length} 个问题${
          session.note ? ' · 有笔记' : ''
        }${session.knowledgePoints.length ? ` · ${session.knowledgePoints.length} 个知识点` : ''}`,
        sessionId: session.id,
        updatedAt: session.updatedAt,
        score: sessionScore,
      });
    }

    // 对话内容：每个会话最多两条，优先最近的消息。
    let messageHits = 0;
    for (let i = session.messages.length - 1; i >= 0 && messageHits < 2; i -= 1) {
      const message = session.messages[i];
      const text = messageText(message.content, message.role);
      if (!text.trim()) continue;
      const score = scoreOf(text, query, terms);
      if (!score) continue;
      messageHits += 1;
      buckets.message.push({
        id: `message:${session.id}:${message.id}`,
        kind: 'message',
        title: session.title,
        snippet: `${message.role === 'user' ? '你' : '拾阶'}：${snippetAround(text, terms)}`,
        sessionId: session.id,
        messageId: message.id,
        updatedAt: message.createdAt,
        score,
      });
    }

    for (const point of session.knowledgePoints) {
      const name = point.name.trim();
      if (!name) continue;
      const key = `${session.id}:${point.id}`;
      if (seenPoints.has(key)) continue;
      const score = scoreOf(`${name} ${name} ${point.role || ''}`, query, terms);
      if (!score) continue;
      seenPoints.add(key);
      const mastery = point.mastery ? MASTERY_META[point.mastery].label : '未评估';
      buckets.knowledge.push({
        id: `knowledge:${session.id}:${point.id}`,
        kind: 'knowledge',
        title: name,
        snippet: `${point.role || '知识点'} · ${mastery} · ${session.title}`,
        sessionId: session.id,
        updatedAt: session.updatedAt,
        score,
      });
    }

    if (session.note) {
      const plain = markdownToPlainText(session.note.markdown);
      const score = scoreOf(`${session.note.title} ${plain}`, query, terms);
      if (score) {
        buckets.note.push({
          id: `note:${session.note.id}`,
          kind: 'note',
          title: session.note.title,
          snippet: snippetAround(plain, terms),
          sessionId: session.id,
          updatedAt: session.note.createdAt,
          score,
        });
      }
    }
  }

  for (const card of reviewCards) {
    const haystack = `${card.title} ${card.prompt} ${card.pointName || ''} ${card.sessionTitle}`;
    const score = scoreOf(haystack, query, terms);
    if (!score) continue;
    buckets.review.push({
      id: `review:${card.id}`,
      kind: 'review',
      title: card.title,
      snippet: `${card.prompt.replace(/\s+/g, ' ').trim().slice(0, 70)}${
        card.sessionTitle ? ` · ${card.sessionTitle}` : ''
      }`,
      sessionId: card.sessionId,
      updatedAt: card.createdAt,
      score,
    });
  }

  const order: PaletteResultKind[] = ['session', 'message', 'knowledge', 'note', 'review'];
  const results: PaletteResult[] = [];
  for (const kind of order) {
    const bucket = buckets[kind]
      .sort((a, b) => b.score - a.score || b.updatedAt - a.updatedAt)
      .slice(0, LIMITS[kind]);
    results.push(...bucket);
  }
  return results;
}

export const PALETTE_KIND_LABEL: Record<PaletteResultKind, string> = {
  session: '题目',
  message: '对话',
  knowledge: '知识点',
  note: '笔记',
  review: '复习卡',
};
