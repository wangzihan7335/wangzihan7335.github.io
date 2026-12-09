import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  BookOpenCheck,
  Layers,
  Map as MapIcon,
  MessageSquare,
  Plus,
  Search,
  Settings2,
  StickyNote,
  SunMoon,
  X,
} from 'lucide-react';
import type { ReviewCard, Session } from '../types';
import {
  PALETTE_KIND_LABEL,
  searchPalette,
  type PaletteResult,
  type PaletteResultKind,
} from '../lib/search';
import { cn, truncate } from '../lib/utils';

interface CommandPaletteProps {
  open: boolean;
  sessions: Session[];
  reviewCards: ReviewCard[];
  onClose: () => void;
  onNewSession: () => void;
  onOpenReview: () => void;
  onOpenMastery: () => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  onSelectSession: (sessionId: string) => void;
  onOpenNote: (sessionId: string) => void;
  onQuickAsk: (question: string) => void;
}

interface PaletteAction {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  keywords: string;
  run: () => void;
}

const KIND_ICONS: Record<PaletteResultKind, LucideIcon> = {
  session: BookOpen,
  message: MessageSquare,
  knowledge: Layers,
  note: StickyNote,
  review: BookOpenCheck,
};

const KIND_ORDER: PaletteResultKind[] = ['session', 'message', 'knowledge', 'note', 'review'];

type FlatItem =
  | { id: string; type: 'action'; action: PaletteAction }
  | { id: string; type: 'result'; result: PaletteResult };

export function CommandPalette({
  open,
  sessions,
  reviewCards,
  onClose,
  onNewSession,
  onOpenReview,
  onOpenMastery,
  onOpenSettings,
  onToggleTheme,
  onSelectSession,
  onOpenNote,
  onQuickAsk,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const actions = useMemo<PaletteAction[]>(
    () => [
      {
        id: 'new',
        label: '新建题目',
        hint: '从一道题开始',
        icon: Plus,
        keywords: '新建 题目 会话 开始',
        run: onNewSession,
      },
      {
        id: 'review',
        label: '今日复习',
        hint: '间隔重复 · 主动回忆',
        icon: BookOpenCheck,
        keywords: '复习 卡片 今日 到期',
        run: onOpenReview,
      },
      {
        id: 'mastery',
        label: '知识地图',
        hint: '全局掌握度与弱项',
        icon: MapIcon,
        keywords: '知识 地图 掌握度 弱项 评估',
        run: onOpenMastery,
      },
      {
        id: 'settings',
        label: '打开设置',
        hint: '模型与回答偏好',
        icon: Settings2,
        keywords: '设置 模型 偏好 配置',
        run: onOpenSettings,
      },
      {
        id: 'theme',
        label: '切换主题',
        hint: '浅色 / 深色',
        icon: SunMoon,
        keywords: '主题 深色 浅色 外观 夜间',
        run: onToggleTheme,
      },
    ],
    [onNewSession, onOpenReview, onOpenMastery, onOpenSettings, onToggleTheme],
  );

  const results = useMemo(
    () => searchPalette(sessions, reviewCards, query),
    [sessions, reviewCards, query],
  );

  const terms = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [query],
  );

  const visibleActions = useMemo(() => {
    const matched = actions.filter(
      (action) =>
        !terms.length ||
        terms.every((term) => `${action.label} ${action.keywords}`.toLowerCase().includes(term)),
    );
    const trimmed = query.trim();
    const quickAsk: PaletteAction | null = trimmed
      ? {
          id: 'ask',
          label: `快速提问：${truncate(trimmed, 28)}`,
          hint: '新建会话 · 直接给答案',
          icon: Search,
          keywords: '',
          run: () => onQuickAsk(trimmed),
        }
      : null;
    return quickAsk ? [quickAsk, ...matched] : matched;
  }, [actions, terms, query, onQuickAsk]);

  const flatItems = useMemo<FlatItem[]>(() => {
    const items: FlatItem[] = [];
    for (const action of visibleActions) {
      items.push({ id: `action:${action.id}`, type: 'action', action });
    }
    for (const result of results) {
      items.push({ id: `result:${result.id}`, type: 'result', result });
    }
    return items;
  }, [visibleActions, results]);

  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    flatItems.forEach((item, index) => map.set(item.id, index));
    return map;
  }, [flatItems]);

  const kindGroups = useMemo(
    () =>
      KIND_ORDER.map((kind) => ({
        kind,
        items: results.filter((result) => result.kind === kind),
      })).filter((group) => group.items.length > 0),
    [results],
  );

  const safeIndex = Math.min(activeIndex, Math.max(0, flatItems.length - 1));

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>('.command-result.is-active');
    node?.scrollIntoView({ block: 'nearest' });
  }, [open, safeIndex, flatItems.length]);

  if (!open) return null;

  const runFlatItem = (item: FlatItem | undefined) => {
    if (!item) return;
    onClose();
    if (item.type === 'action') {
      item.action.run();
      return;
    }
    const result = item.result;
    if (result.kind === 'review' && result.sessionId) {
      onSelectSession(result.sessionId);
      onOpenReview();
      return;
    }
    if (result.kind === 'note' && result.sessionId) {
      onOpenNote(result.sessionId);
      return;
    }
    if (result.sessionId) onSelectSession(result.sessionId);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, flatItems.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runFlatItem(flatItems[safeIndex]);
    }
  };

  return createPortal(
    <div className="command-palette-backdrop" onMouseDown={onClose}>
      <div
        className="command-palette"
        role="dialog"
        aria-modal="true"
        aria-label="全局搜索与快捷操作"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="command-input-wrap">
          <Search size={16} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="搜索题目、对话、知识点、笔记、复习卡…"
            aria-label="全局搜索"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
          <button
            type="button"
            className="command-close"
            aria-label="关闭全局搜索"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        </div>

        <div className="command-results" ref={listRef}>
          {visibleActions.length > 0 && (
            <div className="command-group">
              <div className="command-group-label">快捷动作</div>
              {visibleActions.map((action) => {
                const index = indexById.get(`action:${action.id}`) ?? 0;
                const Icon = action.icon;
                return (
                  <button
                    type="button"
                    key={action.id}
                    className={cn('command-result', index === safeIndex && 'is-active')}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => runFlatItem({ id: `action:${action.id}`, type: 'action', action })}
                  >
                    <span className="command-result-icon">
                      <Icon size={15} />
                    </span>
                    <span className="command-result-main">
                      <span className="command-result-title">{action.label}</span>
                      <span className="command-result-snippet">{action.hint}</span>
                    </span>
                    <span className="command-result-kind">动作</span>
                  </button>
                );
              })}
            </div>
          )}

          {kindGroups.map((group) => (
            <div className="command-group" key={group.kind}>
              <div className="command-group-label">
                {PALETTE_KIND_LABEL[group.kind]}
                <span>{group.items.length}</span>
              </div>
              {group.items.map((result) => {
                const index = indexById.get(`result:${result.id}`) ?? 0;
                const Icon = KIND_ICONS[result.kind];
                return (
                  <button
                    type="button"
                    key={result.id}
                    className={cn('command-result', index === safeIndex && 'is-active')}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() =>
                      runFlatItem({ id: `result:${result.id}`, type: 'result', result })
                    }
                  >
                    <span className="command-result-icon">
                      <Icon size={15} />
                    </span>
                    <span className="command-result-main">
                      <span className="command-result-title">{result.title}</span>
                      <span className="command-result-snippet">{result.snippet}</span>
                    </span>
                    <span className="command-result-kind">{PALETTE_KIND_LABEL[result.kind]}</span>
                  </button>
                );
              })}
            </div>
          ))}

          {!flatItems.length && (
            <div className="command-empty">
              <Search size={20} />
              <strong>没有找到。</strong>
              <p>试试题目名、知识点，或笔记里的一个词。</p>
            </div>
          )}
        </div>

        <div className="command-footer">
          <span>↑↓ 选择</span>
          <span>Enter 打开</span>
          <span>Esc 关闭</span>
          <span className="command-footer-brand">
            <X size={11} /> 拾阶
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
