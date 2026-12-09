import type { Mastery, Session } from '../types';

/** 全局掌握度：未自评的知识点记为 unrated。 */
export type MasteryStatus = Mastery | 'unrated';

export type MasteryGroupKey = 'weak' | 'learning' | 'mastered' | 'unrated';

export interface MasteryAssessment {
  sessionId: string;
  sessionTitle: string;
  pointId: number;
  mastery: Mastery;
  updatedAt: number;
  role?: string;
}

export interface MasteryTopic {
  key: string;
  name: string;
  status: MasteryStatus;
  role?: string;
  assessments: MasteryAssessment[];
  /** 出现过这个知识点的会话数（含未自评）。 */
  sessionCount: number;
  lastUpdatedAt: number;
}

export const MASTERY_GROUPS: Array<{ key: MasteryGroupKey; label: string; hint: string }> = [
  { key: 'weak', label: '待巩固', hint: '不会 / 低' },
  { key: 'learning', label: '在学', hint: '中' },
  { key: 'mastered', label: '已掌握', hint: '高' },
  { key: 'unrated', label: '未评估', hint: '还没自评' },
];

export const MASTERY_STATUS_META: Record<
  MasteryStatus,
  { label: string; short: string; tone: string }
> = {
  none: { label: '不会', short: '不会', tone: 'none' },
  low: { label: '低', short: '低', tone: 'low' },
  medium: { label: '中', short: '中', tone: 'medium' },
  high: { label: '高', short: '高', tone: 'high' },
  unrated: { label: '未评估', short: '未评估', tone: 'unrated' },
};

const STATUS_RANK: Record<MasteryStatus, number> = {
  none: 0,
  low: 1,
  medium: 2,
  unrated: 3,
  high: 4,
};

/**
 * 知识点名称归一化：去首尾空格、连续空白合并、英文小写。
 * 只做「同一个写法」的合并，不做同义词归并，避免把不同概念误合并。
 */
export function normalizePointName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function masteryGroupOf(status: MasteryStatus): MasteryGroupKey {
  if (status === 'high') return 'mastered';
  if (status === 'medium') return 'learning';
  if (status === 'unrated') return 'unrated';
  return 'weak';
}

interface DraftTopic {
  key: string;
  names: Map<string, number>;
  sessionIds: Set<string>;
  assessments: MasteryAssessment[];
  lastUpdatedAt: number;
}

/**
 * 把所有会话里的知识点汇总成全局主题。
 * 同一名称的多个评估中，以最近一次（session.updatedAt 最大）的掌握度为准；
 * 默认排序：不会 → 低 → 中 → 未评估 → 高，同级按最近更新。
 */
export function buildMasteryTopics(sessions: Session[]): MasteryTopic[] {
  const drafts = new Map<string, DraftTopic>();
  const ordered = [...sessions].sort((a, b) => a.updatedAt - b.updatedAt);

  for (const session of ordered) {
    for (const point of session.knowledgePoints) {
      const name = point.name.trim();
      if (!name) continue;
      const key = normalizePointName(name);
      let draft = drafts.get(key);
      if (!draft) {
        draft = {
          key,
          names: new Map(),
          sessionIds: new Set(),
          assessments: [],
          lastUpdatedAt: 0,
        };
        drafts.set(key, draft);
      }
      draft.names.set(name, (draft.names.get(name) ?? 0) + 1);
      draft.sessionIds.add(session.id);
      if (point.mastery) {
        draft.assessments.push({
          sessionId: session.id,
          sessionTitle: session.title,
          pointId: point.id,
          mastery: point.mastery,
          updatedAt: session.updatedAt,
          ...(point.role ? { role: point.role } : {}),
        });
      }
      draft.lastUpdatedAt = Math.max(draft.lastUpdatedAt, session.updatedAt);
    }
  }

  const topics: MasteryTopic[] = [];
  for (const draft of drafts.values()) {
    draft.assessments.sort((a, b) => b.updatedAt - a.updatedAt);
    const displayName =
      [...draft.names.entries()].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'),
      )[0]?.[0] ?? draft.key;
    const latest = draft.assessments[0];
    topics.push({
      key: draft.key,
      name: displayName,
      status: latest?.mastery ?? 'unrated',
      ...(latest?.role ? { role: latest.role } : {}),
      assessments: draft.assessments,
      sessionCount: draft.sessionIds.size,
      lastUpdatedAt: draft.lastUpdatedAt,
    });
  }

  topics.sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      b.lastUpdatedAt - a.lastUpdatedAt ||
      a.name.localeCompare(b.name, 'zh-CN'),
  );
  return topics;
}

export interface MasteryStats {
  total: number;
  mastered: number;
  learning: number;
  weak: number;
  unrated: number;
}

export function masteryStats(topics: MasteryTopic[]): MasteryStats {
  const stats: MasteryStats = {
    total: topics.length,
    mastered: 0,
    learning: 0,
    weak: 0,
    unrated: 0,
  };
  for (const topic of topics) {
    const group = masteryGroupOf(topic.status);
    stats[group] += 1;
  }
  return stats;
}
