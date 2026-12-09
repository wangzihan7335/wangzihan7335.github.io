import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronRight, Map as MapIcon, Search, X } from 'lucide-react';
import type { Session } from '../types';
import {
  MASTERY_GROUPS,
  MASTERY_STATUS_META,
  buildMasteryTopics,
  masteryGroupOf,
  masteryStats,
  type MasteryGroupKey,
  type MasteryTopic,
} from '../lib/mastery';
import { cn, relativeTime } from '../lib/utils';

interface MasteryWorkspaceProps {
  open: boolean;
  sessions: Session[];
  onClose: () => void;
  onOpenSession: (sessionId: string) => void;
}

type FilterKey = 'all' | MasteryGroupKey;

const STAT_ITEMS: Array<{ key: MasteryGroupKey; label: string }> = [
  { key: 'mastered', label: '已掌握' },
  { key: 'learning', label: '在学' },
  { key: 'weak', label: '待巩固' },
  { key: 'unrated', label: '未评估' },
];

function MasteryRow({
  topic,
  expanded,
  onToggle,
  onOpenSession,
}: {
  topic: MasteryTopic;
  expanded: boolean;
  onToggle: () => void;
  onOpenSession: (sessionId: string) => void;
}) {
  const meta = MASTERY_STATUS_META[topic.status];
  return (
    <div className={cn('mastery-row', expanded && 'is-expanded')}>
      <button
        type="button"
        className="mastery-row-main"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <span className={cn('mastery-pill', `tone-${meta.tone}`)}>{meta.short}</span>
        <span className="mastery-row-body">
          <strong className="mastery-row-name">{topic.name}</strong>
          <span className="mastery-row-meta">
            {topic.role || '知识点'} · {topic.sessionCount} 道题 · {relativeTime(topic.lastUpdatedAt)}
          </span>
        </span>
        <span className="mastery-row-count">
          {topic.assessments.length ? `${topic.assessments.length} 次评估` : '还没评估'}
        </span>
        <ChevronDown size={15} className="mastery-row-chevron" />
      </button>

      {expanded && (
        <div className="mastery-row-detail">
          {topic.assessments.length ? (
            topic.assessments.map((assessment) => {
              const assessmentMeta = MASTERY_STATUS_META[assessment.mastery];
              return (
                <button
                  type="button"
                  className="mastery-session-link"
                  key={`${assessment.sessionId}:${assessment.pointId}`}
                  onClick={() => onOpenSession(assessment.sessionId)}
                >
                  <span className="mastery-session-title">{assessment.sessionTitle}</span>
                  <span className={cn('mastery-pill', `tone-${assessmentMeta.tone}`)}>
                    {assessmentMeta.short}
                  </span>
                  <span className="mastery-session-time">{relativeTime(assessment.updatedAt)}</span>
                  <ChevronRight size={13} />
                </button>
              );
            })
          ) : (
            <p className="mastery-unrated-hint">
              这个知识点还没做过自评。打开对应会话，补一次掌握度选择即可。
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function MasteryWorkspace({
  open,
  sessions,
  onClose,
  onOpenSession,
}: MasteryWorkspaceProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const topics = useMemo(() => buildMasteryTopics(sessions), [sessions]);
  const stats = useMemo(() => masteryStats(topics), [topics]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setFilter('all');
      setExpandedKey(null);
    }
  }, [open]);

  if (!open) return null;

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = topics.filter((topic) => {
    if (filter !== 'all' && masteryGroupOf(topic.status) !== filter) return false;
    if (!trimmedQuery) return true;
    const haystack = [
      topic.name,
      topic.role || '',
      ...topic.assessments.map((assessment) => assessment.sessionTitle),
    ]
      .join(' ')
      .toLowerCase();
    return trimmedQuery.split(/\s+/).every((term) => haystack.includes(term));
  });
  const visibleGroups = MASTERY_GROUPS.map((group) => ({
    ...group,
    items: filtered.filter((topic) => masteryGroupOf(topic.status) === group.key),
  })).filter((group) => group.items.length > 0);

  return createPortal(
    <div
      className="review-workspace mastery-workspace"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mastery-title"
    >
      <header className="review-workspace-head">
        <div className="review-workspace-title">
          <span className="review-eyebrow">知识地图 · 全局掌握度</span>
          <h2 id="mastery-title">知识地图</h2>
        </div>
        <div className="review-head-right">
          <span className="mastery-head-count">{stats.total} 个知识点</span>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭知识地图">
            <X size={18} />
          </button>
        </div>
      </header>

      <div className="review-workspace-body">
        <div className="mastery-home">
          <section className="mastery-hero">
            <span className="mastery-kicker">
              <MapIcon size={13} />
              把学过的，摊开看。
            </span>
            <h3>先看弱项，再决定今天练什么。</h3>
            <p>
              所有题目的知识点自评汇总在这里。同一名称取最近一次评估；点开一行可以看到每道题的评估记录。
            </p>
            <div className="mastery-stats">
              {STAT_ITEMS.map((item) => (
                <div className={cn('mastery-stat', `tone-${item.key}`)} key={item.key}>
                  <strong>{stats[item.key]}</strong>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
            {stats.total > 0 && (
              <div className="mastery-bar" aria-hidden="true">
                {STAT_ITEMS.map((item) =>
                  stats[item.key] > 0 ? (
                    <span
                      key={item.key}
                      className={`tone-${item.key}`}
                      style={{ width: `${(stats[item.key] / stats.total) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
            )}
          </section>

          <div className="mastery-toolbar">
            <div className="mastery-filters" role="tablist" aria-label="按掌握度筛选">
              <button
                type="button"
                className={cn('mastery-filter', filter === 'all' && 'is-active')}
                onClick={() => setFilter('all')}
                aria-pressed={filter === 'all'}
              >
                全部 <span>{stats.total}</span>
              </button>
              {MASTERY_GROUPS.map((group) => (
                <button
                  type="button"
                  key={group.key}
                  className={cn('mastery-filter', filter === group.key && 'is-active')}
                  onClick={() => setFilter(group.key)}
                  aria-pressed={filter === group.key}
                >
                  {group.label} <span>{stats[group.key]}</span>
                </button>
              ))}
            </div>
            <label className="mastery-search">
              <Search size={13} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索知识点"
                aria-label="搜索知识点"
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setQuery('')}
                  aria-label="清除搜索"
                >
                  <X size={12} />
                </button>
              )}
            </label>
          </div>

          {visibleGroups.length ? (
            visibleGroups.map((group) => (
              <section className="mastery-group" key={group.key}>
                <div className="mastery-group-head">
                  <span className="mastery-group-label">{group.label}</span>
                  <span className="mastery-group-hint">
                    {group.hint} · {group.items.length}
                  </span>
                </div>
                <div className="mastery-list">
                  {group.items.map((topic) => (
                    <MasteryRow
                      key={topic.key}
                      topic={topic}
                      expanded={expandedKey === topic.key}
                      onToggle={() =>
                        setExpandedKey((current) => (current === topic.key ? null : topic.key))
                      }
                      onOpenSession={onOpenSession}
                    />
                  ))}
                </div>
              </section>
            ))
          ) : (
            <div className="mastery-empty">
              <span className="mastery-empty-mark">
                <MapIcon size={22} />
              </span>
              <h3>{topics.length ? '没有匹配的知识点' : '知识地图还是空的'}</h3>
              <p>
                {topics.length
                  ? '换个筛选条件或关键词试试。'
                  : '完成一次学习对话，并提交掌握度自评后，这里会汇成一张地图。'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
