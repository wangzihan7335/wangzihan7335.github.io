import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChatMessage,
  EffectiveReplyMode,
  KnowledgePoint,
  Mastery,
  MessageAttachment,
  MicroCard,
  MicroCardSet,
  ModelConfig,
  Note,
  ReplyMode,
  ReviewCard,
  ReviewCardDraft,
  ReviewGrade,
  ReviewRating,
  Session,
  Theme,
  Toast,
  TutorProfile,
} from './types';
import {
  buildKnowledgeResultContent,
  isCompletionIntent,
  makeFallbackTitle,
  parseAssistantContent,
  sessionToApiMessages,
} from './lib/protocol';
import {
  createId,
  loadPersistedData,
  normalizeReviewCards,
  normalizeSessions,
  persistData,
} from './lib/storage';
import { buildSystemPrompt } from './lib/prompt';
import {
  containsCode,
  loadProfile,
  MODE_BADGES,
  normalizeProfile,
  resolveReplyMode,
  saveProfile,
} from './lib/profile';
import { requestReviewCards, requestTitle, streamChat, userMessageForError } from './lib/api';
import {
  buildReviewContext,
  createReviewCardFromDraft,
  dueReviewCards,
  scheduleReviewCard,
} from './lib/review';
import { findOriginalQuestion } from './lib/question';
import type { CodeLanguage } from './lib/code';
import {
  getIdeBootPayload,
  ideContextToAttachment,
  isDesktopShell,
  isIdeShell,
  onIdeContext,
  onIdeSyncApply,
  readyIde,
  type IdeContext,
  type IdeContextPayload,
} from './lib/ideBridge';
import { createBackup, mergeBackup, parseBackup, type SyncData } from './lib/sync';
import { useDesktopSync } from './hooks/useDesktopSync';
import { useMediaQuery } from './hooks/useMediaQuery';
import { Sidebar } from './components/Sidebar';
import { ChatHeader } from './components/ChatHeader';
import { DesktopBar } from './components/DesktopBar';
import { Welcome } from './components/Welcome';
import { ChatView } from './components/ChatView';
import { Composer } from './components/Composer';
import { SettingsModal } from './components/SettingsModal';
import { DesktopSyncModal } from './components/DesktopSyncModal';
import { NoteDrawer } from './components/NoteDrawer';
import { QuestionSheet } from './components/QuestionSheet';
import { ReviewWorkspace } from './components/ReviewWorkspace';
import { MasteryWorkspace } from './components/MasteryWorkspace';
import { CommandPalette } from './components/CommandPalette';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ToastStack } from './components/ToastStack';
import { cn } from './lib/utils';

const SIDEBAR_PREF_KEY = 'shijie-algo-tutor:sidebar-collapsed';
const THEME_KEY = 'shijie-algo-tutor:theme';

function readSidebarPreference(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

function readInitialTheme(): Theme {
  const bootTheme = getIdeBootPayload()?.theme;
  if (bootTheme === 'light' || bootTheme === 'dark') return bootTheme;
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore
  }
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function createSession(title: string): Session {
  const now = Date.now();
  return {
    id: createId('ses'),
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
    knowledgePoints: [],
    knowledgeSubmitted: false,
  };
}

function noteTitleFromMarkdown(markdown: string, fallback: string): string {
  const heading = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim();
  if (heading) {
    const cleaned = heading.replace(/^复习笔记\s*[·:：-]\s*/, '').trim();
    if (cleaned) return cleaned.slice(0, 40);
  }
  return fallback.slice(0, 40);
}

export default function App() {
  const initial = useMemo(() => loadPersistedData(), []);
  const [sessions, setSessions] = useState<Session[]>(initial.sessions);
  const [configs, setConfigs] = useState<ModelConfig[]>(initial.configs);
  const [activeConfigId, setActiveConfigId] = useState<string | null>(initial.activeConfigId);
  const [profile, setProfile] = useState<TutorProfile>(loadProfile);
  const [reviewCards, setReviewCards] = useState<ReviewCard[]>(initial.reviewCards);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState<{ sessionId: string; messageId: string } | null>(
    null,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [masteryOpen, setMasteryOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [reviewGenerating, setReviewGenerating] = useState(false);
  const [reviewClock, setReviewClock] = useState(() => Date.now());
  const [deleteTarget, setDeleteTarget] = useState<Session | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarPreference);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [focusToken, setFocusToken] = useState(() => (isIdeShell() ? 1 : 0));
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const isMobile = useMediaQuery('(max-width: 900px)');
  const [ideContext, setIdeContext] = useState<IdeContext | null>(null);
  const [replyModeRequest, setReplyModeRequest] = useState<{
    mode: ReplyMode;
    token: number;
  } | null>(null);
  const ideShell = isIdeShell();
  const desktopShell = isDesktopShell();
  const activeStreamRef = useRef<AbortController | null>(null);
  const activeSessionIdRef = useRef<string | null>(activeSessionId);
  activeSessionIdRef.current = activeSessionId;
  const reviewCardsRef = useRef<ReviewCard[]>(reviewCards);
  reviewCardsRef.current = reviewCards;
  const reviewGeneratingRef = useRef(false);

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );
  const originalQuestion = useMemo(
    () => findOriginalQuestion(activeSession),
    [activeSession],
  );
  const activeConfig = useMemo(
    () => configs.find((config) => config.id === activeConfigId) ?? configs[0] ?? null,
    [configs, activeConfigId],
  );
  const isStreamingHere = Boolean(streaming && streaming.sessionId === activeSessionId);
  const isStreamingElsewhere = Boolean(streaming && streaming.sessionId !== activeSessionId);
  const dueCards = useMemo(
    () => dueReviewCards(reviewCards, reviewClock),
    [reviewCards, reviewClock],
  );
  const activeSessionCardCount = activeSession
    ? reviewCards.filter((card) => card.sessionId === activeSession.id).length
    : 0;
  const masteredPoints = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const session of sessions) {
      for (const point of session.knowledgePoints) {
        if (point.mastery !== 'high') continue;
        const name = point.name.trim();
        if (!name || seen.has(name)) continue;
        seen.add(name);
        names.push(name);
        if (names.length >= 8) return names;
      }
    }
    return names;
  }, [sessions]);
  const canGenerateReview = Boolean(
    activeSession &&
      activeConfig &&
      !activeSessionCardCount &&
      activeSession.messages.some((message) => message.role === 'assistant'),
  );

  useEffect(() => {
    const timer = window.setInterval(() => setReviewClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      persistData({ version: 1, sessions, configs, activeConfigId, reviewCards });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [sessions, configs, activeConfigId, reviewCards]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_PREF_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
        setTheme(event.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!ideShell) return;
    readyIde();
    return onIdeContext((payload: IdeContextPayload) => {
      const hasPrompt =
        typeof payload.prompt === 'string' && payload.prompt.trim().length > 0;
      const hasContext = Boolean(payload.context);
      const attachOnly = payload.attachOnly === true;
      setIdeContext(payload.context ?? null);
      if (attachOnly) {
        // 桌面悬浮窗从剪贴板带入代码：只附加到当前输入区，不切换会话，也不清空已输入内容。
        if (hasPrompt) setDraft(payload.prompt ?? '');
        setNoteOpen(false);
        setQuestionOpen(false);
        setMobileSidebarOpen(false);
        setPaletteOpen(false);
      } else if (hasPrompt || hasContext) {
        if (activeStreamRef.current) {
          activeStreamRef.current.abort();
          activeStreamRef.current = null;
        }
        setActiveSessionId(null);
        setNoteOpen(false);
        setQuestionOpen(false);
        setMobileSidebarOpen(false);
        setDraft(payload.prompt ?? '');
      } else if (typeof payload.prompt === 'string') {
        setDraft(payload.prompt);
      }
      if (payload.mode) {
        setReplyModeRequest({
          mode: payload.mode,
          token: payload.token ?? Date.now(),
        });
      }
      if (payload.token !== undefined || hasPrompt || hasContext) {
        setFocusToken((token) => token + 1);
      }
    });
  }, [ideShell]);

  useEffect(() => {
    if (!ideShell) return;
    return onIdeSyncApply((payload) => {
      if (Array.isArray(payload.sessions)) {
        setSessions(normalizeSessions(payload.sessions));
      }
      if (Array.isArray(payload.reviewCards)) {
        setReviewCards(normalizeReviewCards(payload.reviewCards));
      }
      if (payload.profile) {
        setProfile(normalizeProfile(payload.profile));
      }
      if (Array.isArray(payload.sessions)) {
        setActiveSessionId((current) =>
          current && payload.sessions!.some((session) => session.id === current)
            ? current
            : null,
        );
      }
      setNoteOpen(false);
      setQuestionOpen(false);
    });
  }, [ideShell]);

  const toggleTheme = () => setTheme((current) => (current === 'light' ? 'dark' : 'light'));

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!isMobile) setMobileSidebarOpen(false);
  }, [isMobile]);

  useEffect(() => {
    setQuestionOpen(false);
  }, [activeSessionId]);

  useEffect(() => {
    const overlaysOpen =
      settingsOpen ||
      syncOpen ||
      noteOpen ||
      questionOpen ||
      reviewOpen ||
      masteryOpen ||
      paletteOpen ||
      Boolean(deleteTarget) ||
      mobileSidebarOpen;
    if (!overlaysOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [
    settingsOpen,
    syncOpen,
    noteOpen,
    questionOpen,
    reviewOpen,
    masteryOpen,
    paletteOpen,
    deleteTarget,
    mobileSidebarOpen,
  ]);

  useEffect(() => {
    return () => {
      activeStreamRef.current?.abort();
    };
  }, []);

  const addToast = (message: string, tone: Toast['tone'] = 'info') => {
    const id = createId('toast');
    setToasts((previous) => [...previous.slice(-3), { id, message, tone }]);
    window.setTimeout(
      () => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id));
      },
      tone === 'error' ? 5200 : 3200,
    );
  };

  const dismissToast = (id: string) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  };

  const applySyncData = useCallback((data: SyncData) => {
    setSessions(data.sessions);
    setReviewCards(data.reviewCards);
    setProfile(data.profile);
    setActiveSessionId((current) =>
      current && data.sessions.some((session) => session.id === current) ? current : null,
    );
    setNoteOpen(false);
    setQuestionOpen(false);
  }, []);

  const sync = useDesktopSync({
    sessions,
    reviewCards,
    profile,
    onApplyRemote: applySyncData,
    onToast: addToast,
  });

  const ensureConfig = (): boolean => {
    if (activeConfig) return true;
    addToast('还没有可用的模型配置，请先添加一个。', 'error');
    setSettingsOpen(true);
    return false;
  };

  const updateSession = (id: string, updater: (session: Session) => Session) => {
    setSessions((previous) =>
      previous.map((session) => (session.id === id ? updater(session) : session)),
    );
  };

  const applyAssistantTitle = (sessionId: string, title: string) => {
    if (!title) return;
    setSessions((previous) =>
      previous.map((session) =>
        session.id === sessionId ? { ...session, title: title.slice(0, 15) } : session,
      ),
    );
  };

  const maybeBackfillTitle = (
    sessionSnapshot: Session,
    parsedTitle: string | undefined,
    config: ModelConfig,
  ) => {
    if (parsedTitle) return;
    const firstUserMessage = sessionSnapshot.messages.find((message) => message.role === 'user');
    const firstProblem = firstUserMessage?.content;
    if (!firstProblem) return;
    const attachmentText = (firstUserMessage.attachments ?? [])
      .filter((attachment) => attachment.kind === 'text' && attachment.text)
      .map((attachment) => attachment.text)
      .join('\n')
      .slice(0, 2000);
    const problemForTitle = [firstProblem, attachmentText].filter(Boolean).join('\n\n');
    const fallback = makeFallbackTitle(firstProblem);
    requestTitle(config, problemForTitle)
      .then((title) => {
        if (!title) return;
        setSessions((previous) =>
          previous.map((session) =>
            session.id === sessionSnapshot.id &&
            (session.title === fallback || session.title === '新的算法题')
              ? { ...session, title: title.slice(0, 15) }
              : session,
          ),
        );
      })
      .catch(() => {
        // 标题生成只是锦上添花，失败时保留题目前 15 字作为兜底。
      });
  };

  const generateReviewCardsForSession = async (
    sessionSnapshot: Session,
    config: ModelConfig,
    options: { silent?: boolean } = {},
  ): Promise<number> => {
    if (reviewGeneratingRef.current) return 0;
    if (reviewCardsRef.current.some((card) => card.sessionId === sessionSnapshot.id)) {
      if (!options.silent) addToast('这个会话已经生成过复习卡了。', 'info');
      return 0;
    }
    const context = buildReviewContext(sessionSnapshot);
    if (!context.trim()) {
      if (!options.silent) addToast('当前会话还没有足够内容来生成复习卡。', 'info');
      return 0;
    }

    reviewGeneratingRef.current = true;
    setReviewGenerating(true);
    try {
      const drafts = await requestReviewCards(config, context);
      const now = Date.now();
      const cards = drafts
        .slice(0, 3)
        .map((draft) => createReviewCardFromDraft(draft, sessionSnapshot, now));
      if (!cards.length) {
        throw new Error('AI 没有生成可用的复习卡。');
      }
      setReviewCards((previous) => [...cards, ...previous]);
      setReviewClock(Date.now());
      addToast(
        `已生成 ${cards.length} 张复习卡，可在左侧「今日复习」查看。`,
        'success',
      );
      return cards.length;
    } catch (error) {
      console.error('生成复习卡失败：', error);
      if (!options.silent) {
        addToast(userMessageForError(error).message, 'error');
      }
      return 0;
    } finally {
      reviewGeneratingRef.current = false;
      setReviewGenerating(false);
    }
  };

  const handleOpenReview = () => {
    setNoteOpen(false);
    setReviewOpen(true);
    setMobileSidebarOpen(false);
  };

  const handleGenerateReviewCards = () => {
    if (!activeSession || !activeConfig) {
      addToast('先打开一次学习会话，再生成复习卡。', 'info');
      return;
    }
    if (activeSessionCardCount > 0) {
      addToast('当前会话已经有复习卡了。', 'info');
      return;
    }
    void generateReviewCardsForSession(activeSession, activeConfig);
  };

  const handleRateReviewCard = (
    card: ReviewCard,
    rating: ReviewRating,
    grade: ReviewGrade,
  ) => {
    setReviewCards((previous) =>
      previous.map((item) =>
        item.id === card.id ? scheduleReviewCard(item, rating, grade) : item,
      ),
    );
    setReviewClock(Date.now());
  };

  const startAssistantReply = (
    sessionSnapshot: Session,
    options: { pendingNote: boolean; isFirstExchange: boolean; replyMode?: ReplyMode },
  ) => {
    if (activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请稍候。', 'info');
      return;
    }
    if (!activeConfig) {
      ensureConfig();
      return;
    }

    const lastUserMessage = [...sessionSnapshot.messages]
      .reverse()
      .find((message) => message.role === 'user');
    const lastUserContent = lastUserMessage?.content ?? '';
    const lastUserHasCode =
      containsCode(lastUserContent) ||
      (lastUserMessage?.attachments ?? []).some(
        (attachment) => attachment.kind === 'text' && containsCode(attachment.text ?? ''),
      );
    const effectiveMode = resolveReplyMode(
      options.replyMode ?? 'auto',
      lastUserContent,
      lastUserHasCode,
    );

    const config = activeConfig;
    const sessionId = sessionSnapshot.id;
    const assistantId = createId('msg');
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      kind: 'text',
      createdAt: Date.now(),
      replyMode: effectiveMode,
    };
    setSessions((previous) =>
      previous.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              messages: [...session.messages, assistantMessage],
              updatedAt: Date.now(),
            }
          : session,
      ),
    );
    setStreaming({ sessionId, messageId: assistantId });
    const controller = new AbortController();
    activeStreamRef.current = controller;

    const apiMessages = [
      {
        role: 'system' as const,
        content: buildSystemPrompt(effectiveMode, profile, masteredPoints),
      },
      ...sessionToApiMessages(sessionSnapshot),
    ];
    let fullContent = '';
    let titleApplied = false;
    let pendingNote = options.pendingNote;

    const finalizeSuccess = () => {
      const parsed = parseAssistantContent(fullContent);
      if (!fullContent.trim()) {
        updateSession(sessionId, (session) => ({
          ...session,
          messages: session.messages.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  error: '模型返回了空内容。请检查模型名称、API Key，或稍后重试。',
                }
              : message,
          ),
          updatedAt: Date.now(),
        }));
        addToast('模型没有返回内容，请检查模型设置。', 'error');
        return;
      }

      const now = Date.now();
      const noteTitle = parsed.title || sessionSnapshot.title;
      const noteContent = pendingNote && parsed.clean.trim() ? parsed.clean : '';
      const createdNote: Note | null = noteContent
        ? {
            id: createId('note'),
            title: noteTitleFromMarkdown(noteContent, noteTitle),
            markdown: noteContent,
            createdAt: now,
            sourceMessageId: assistantId,
          }
        : null;
      setSessions((previous) =>
        previous.map((session) => {
          if (session.id !== sessionId) return session;
          const title = parsed.title || session.title;
          let knowledgePoints = session.knowledgePoints;
          let knowledgeSubmitted = session.knowledgeSubmitted;
          if (parsed.points.length) {
            knowledgePoints = parsed.points.map((point) => ({ ...point }));
            knowledgeSubmitted = false;
          }
          return {
            ...session,
            title,
            note: createdNote || session.note,
            knowledgePoints,
            knowledgeSubmitted,
            updatedAt: now,
            messages: session.messages.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    content: fullContent,
                    kind: parsed.points.length ? 'knowledge' : 'text',
                    error: undefined,
                  }
                : message,
            ),
          };
        }),
      );
      if (!parsed.title && options.isFirstExchange) {
        maybeBackfillTitle(sessionSnapshot, parsed.title, config);
      }
      if (createdNote) {
        addToast('复习笔记已生成并保存。', 'success');
        if (activeSessionIdRef.current === sessionId) setNoteOpen(true);
        const reviewSession: Session = {
          ...sessionSnapshot,
          title: noteTitle,
          note: createdNote,
          messages: [
            ...sessionSnapshot.messages,
            {
              id: assistantId,
              role: 'assistant',
              content: fullContent,
              kind: parsed.points.length ? 'knowledge' : 'text',
              createdAt: now,
            },
          ],
          knowledgePoints: parsed.points.length
            ? parsed.points.map((point) => ({
                ...point,
                mastery: sessionSnapshot.knowledgePoints.find((item) => item.id === point.id)
                  ?.mastery,
              }))
            : sessionSnapshot.knowledgePoints,
          updatedAt: now,
        };
        void generateReviewCardsForSession(reviewSession, config, { silent: true });
      } else if (parsed.points.length) {
        addToast('已拆出知识点，请按真实情况选择掌握程度。', 'info');
      }
      pendingNote = false;
    };

    const finalizeStopped = () => {
      const stoppedContent = fullContent;
      setSessions((previous) =>
        previous.map((session) => {
          if (session.id !== sessionId) return session;
          if (!stoppedContent.trim()) {
            return {
              ...session,
              messages: session.messages.filter((message) => message.id !== assistantId),
              updatedAt: Date.now(),
            };
          }
          return {
            ...session,
            updatedAt: Date.now(),
            messages: session.messages.map((message) =>
              message.id === assistantId
                ? { ...message, content: stoppedContent, stopped: true }
                : message,
            ),
          };
        }),
      );
      addToast('已停止生成，前半段已保留。', 'info');
    };

    const finalizeError = (error: unknown) => {
      const friendly = userMessageForError(error);
      const detail = friendly.detail ? ` ${friendly.detail}` : '';
      setSessions((previous) =>
        previous.map((session) => {
          if (session.id !== sessionId) return session;
          return {
            ...session,
            updatedAt: Date.now(),
            messages: session.messages.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    content: fullContent,
                    error: `${friendly.message}${detail}`.trim(),
                  }
                : message,
            ),
          };
        }),
      );
      console.error('模型请求失败：', error);
      addToast(friendly.message, 'error');
    };

    streamChat({
      config,
      messages: apiMessages,
      signal: controller.signal,
      onDelta: (delta) => {
        fullContent += delta;
        if (!titleApplied) {
          const titleMatch = fullContent.match(/```[ \t]*title[ \t]*\r?\n([\s\S]*?)```/i);
          if (titleMatch?.[1]) {
            const parsed = parseAssistantContent(fullContent);
            if (parsed.title) {
              titleApplied = true;
              applyAssistantTitle(sessionId, parsed.title);
            }
          }
        }
        setSessions((previous) =>
          previous.map((session) => {
            if (session.id !== sessionId) return session;
            return {
              ...session,
              messages: session.messages.map((message) =>
                message.id === assistantId ? { ...message, content: fullContent } : message,
              ),
            };
          }),
        );
      },
    })
      .then(() => {
        finalizeSuccess();
      })
      .catch((error) => {
        const aborted =
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === 'AbortError');
        if (aborted) finalizeStopped();
        else finalizeError(error);
      })
      .finally(() => {
        activeStreamRef.current = null;
        setStreaming(null);
      });
  };

  const sendTurn = (
    baseSession: Session,
    content: string,
    kind: 'text' | 'knowledge-result',
    options: {
      pendingNote?: boolean;
      knowledgeSubmitted?: boolean;
      attachments?: MessageAttachment[];
      replyMode?: ReplyMode;
    } = {},
  ) => {
    if (activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请先停止或稍候。', 'info');
      return;
    }
    const trimmed = content.trim();
    const attachments = options.attachments || [];
    if (!trimmed && !attachments.length) return;
    if (!ensureConfig()) return;
    const now = Date.now();
    const userMessage: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: kind === 'knowledge-result' ? trimmed : content,
      kind,
      createdAt: now,
      ...(attachments.length ? { attachments } : {}),
    };
    const isNewSession = !sessions.some((session) => session.id === baseSession.id);
    const nextSession: Session = {
      ...baseSession,
      knowledgeSubmitted:
        options.knowledgeSubmitted ?? baseSession.knowledgeSubmitted,
      messages: [...baseSession.messages, userMessage],
      updatedAt: now,
    };
    if (isNewSession) {
      setSessions((previous) => [nextSession, ...previous]);
      setActiveSessionId(nextSession.id);
    } else {
      setSessions((previous) =>
        previous.map((session) => (session.id === nextSession.id ? nextSession : session)),
      );
    }
    setDraft('');
    setMobileSidebarOpen(false);
    startAssistantReply(nextSession, {
      pendingNote: Boolean(options.pendingNote),
      isFirstExchange: !baseSession.messages.some((message) => message.role === 'assistant'),
      replyMode: options.replyMode,
    });
  };

  const handleSend = (
    attachments: MessageAttachment[] = [],
    mode: ReplyMode = 'auto',
  ): boolean => {
    if (isStreamingElsewhere) {
      addToast('另一条会话正在生成，请等它结束或先停止。', 'info');
      return false;
    }
    if (activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请先停止或稍候。', 'info');
      return false;
    }
    const ideAttachment = ideContext ? ideContextToAttachment(ideContext) : null;
    const allAttachments = ideAttachment ? [...attachments, ideAttachment] : attachments;
    const content = draft.trim() || (ideAttachment ? '请帮我看看这段代码。' : '');
    if (!content && !allAttachments.length) return false;
    if (!ensureConfig()) return false;
    const fallbackSource = content || allAttachments[0]?.name || '附件提问';
    const baseSession = activeSession ?? createSession(makeFallbackTitle(fallbackSource));
    sendTurn(baseSession, content, 'text', {
      attachments: allAttachments,
      replyMode: mode,
      pendingNote:
        activeSession !== null &&
        activeSession.messages.some((message) => message.role === 'assistant') &&
        isCompletionIntent(content),
    });
    setIdeContext(null);
    return true;
  };

  const handleSendCode = ({
    code,
    language,
    prompt,
    attachments = [],
  }: {
    code: string;
    language: CodeLanguage;
    prompt?: string;
    attachments?: MessageAttachment[];
  }): boolean => {
    if (isStreamingElsewhere) {
      addToast('另一条会话正在生成，请等它结束或先停止。', 'info');
      return false;
    }
    if (activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请先停止或稍候。', 'info');
      return false;
    }
    const trimmed = code.trim();
    if (!trimmed) return false;
    if (!ensureConfig()) return false;
    const instruction = prompt?.trim() || '';
    const longestBackticks = Math.max(2, ...(trimmed.match(/`+/g) || []).map((run) => run.length));
    const fence = '`'.repeat(longestBackticks + 1);
    const content = instruction
      ? [instruction, '', `${fence}${language}`, trimmed, fence].join('\n')
      : [`${fence}${language}`, trimmed, fence].join('\n');
    const baseSession = activeSession ?? createSession(makeFallbackTitle(content));
    setIdeContext(null);
    sendTurn(baseSession, content, 'text', {
      pendingNote: false,
      attachments,
      // 没有额外提示词时，仅提交代码默认按「复盘代码」处理。
      replyMode: instruction ? 'auto' : 'review',
    });
    return true;
  };

  const handleQuickAction = (text: string) => {
    if (!activeSession) return;
    if (isStreamingElsewhere) {
      addToast('另一条会话正在生成，请等它结束或先停止。', 'info');
      return;
    }
    sendTurn(activeSession, text, 'text', {
      pendingNote: isCompletionIntent(text),
      replyMode: 'practice',
    });
  };

  const handleSendCardMessage = (text: string) => {
    if (!activeSession) return;
    if (isStreamingElsewhere || activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请先停止或稍候。', 'info');
      return;
    }
    if (!ensureConfig()) return;
    sendTurn(activeSession, text, 'text', { pendingNote: false, replyMode: 'practice' });
  };

  const handleQuickFollowUp = (text: string, mode: EffectiveReplyMode) => {
    if (!activeSession) return;
    if (isStreamingElsewhere || activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请先停止或稍候。', 'info');
      return;
    }
    sendTurn(activeSession, text, 'text', {
      pendingNote: isCompletionIntent(text),
      replyMode: mode,
    });
  };

  /** 点模式徽标纠正：丢掉这条回答，用同一问题按新模式重新生成。 */
  const handleCorrectMode = (messageId: string, mode: EffectiveReplyMode) => {
    if (!activeSession) return;
    if (isStreamingElsewhere || activeStreamRef.current) {
      addToast('当前还有一轮生成在进行中，请先停止或稍候。', 'info');
      return;
    }
    if (!ensureConfig()) return;
    const index = activeSession.messages.findIndex((message) => message.id === messageId);
    if (index < 0) return;
    let userIndex = -1;
    for (let i = index - 1; i >= 0; i -= 1) {
      if (activeSession.messages[i].role === 'user') {
        userIndex = i;
        break;
      }
    }
    if (userIndex < 0) return;
    const truncated: Session = {
      ...activeSession,
      messages: activeSession.messages.slice(0, userIndex + 1),
      updatedAt: Date.now(),
    };
    setSessions((previous) =>
      previous.map((session) => (session.id === truncated.id ? truncated : session)),
    );
    addToast(`已按「${MODE_BADGES[mode]}」重新回答。`, 'success');
    startAssistantReply(truncated, {
      pendingNote: false,
      isFirstExchange: !truncated.messages.some((message) => message.role === 'assistant'),
      replyMode: mode,
    });
  };

  const handleQueueMicroCard = (set: MicroCardSet, card: MicroCard) => {
    if (!activeSession) return;
    const draft: ReviewCardDraft = {
      mode: 'explain',
      title: card.title.slice(0, 80),
      prompt: card.question,
      reference: card.reference || card.content,
      ...(card.hints?.length ? { hints: card.hints } : {}),
      ...(card.rubric?.length ? { rubric: card.rubric } : {}),
      pointName: (set.diagnosis || card.title).slice(0, 80),
    };
    setReviewCards((previous) => {
      if (
        previous.some(
          (item) => item.sessionId === activeSession.id && item.prompt === draft.prompt,
        )
      ) {
        return previous;
      }
      return [...previous, createReviewCardFromDraft(draft, activeSession)];
    });
    addToast('知识卡已加入复习队列。', 'success');
  };

  const handleNewSession = () => {
    setActiveSessionId(null);
    setDraft('');
    setIdeContext(null);
    setNoteOpen(false);
    setMobileSidebarOpen(false);
    if (!isMobile) setFocusToken((token) => token + 1);
  };

  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
    setNoteOpen(false);
    setMobileSidebarOpen(false);
  };

  const handleOpenMastery = () => {
    setPaletteOpen(false);
    setMobileSidebarOpen(false);
    setMasteryOpen(true);
  };

  const handleOpenSessionFromMastery = (id: string) => {
    setMasteryOpen(false);
    handleSelectSession(id);
  };

  const handleOpenNoteForSession = (id: string) => {
    const target = sessions.find((session) => session.id === id);
    if (!target?.note) return;
    setPaletteOpen(false);
    setMasteryOpen(false);
    setActiveSessionId(id);
    setNoteOpen(true);
    setMobileSidebarOpen(false);
  };

  const handleQuickAsk = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setPaletteOpen(false);
    setMobileSidebarOpen(false);
    setIdeContext(null);
    const baseSession = createSession(makeFallbackTitle(trimmed));
    sendTurn(baseSession, trimmed, 'text', { replyMode: 'quick' });
  };

  const handleRenameSession = (id: string, title: string) => {
    const cleaned = title.trim().slice(0, 30);
    if (!cleaned) {
      addToast('标题不能为空。', 'error');
      return;
    }
    updateSession(id, (session) => ({ ...session, title: cleaned }));
    setReviewCards((previous) =>
      previous.map((card) =>
        card.sessionId === id ? { ...card, sessionTitle: cleaned } : card,
      ),
    );
    addToast('会话已重命名。', 'success');
  };

  const handleTogglePin = (id: string) => {
    updateSession(id, (session) => ({ ...session, pinned: !session.pinned }));
  };

  const handleDeleteSession = (session: Session) => {
    setDeleteTarget(session);
  };

  const confirmDeleteSession = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    if (streaming?.sessionId === targetId) {
      activeStreamRef.current?.abort();
    }
    const remaining = sessions.filter((session) => session.id !== targetId);
    if (activeSessionId === targetId) {
      const next = remaining.slice().sort((a, b) => b.updatedAt - a.updatedAt)[0];
      setActiveSessionId(next?.id ?? null);
    }
    setSessions(remaining);
    setReviewCards((previous) =>
      previous.filter((card) => card.sessionId !== targetId),
    );
    setDeleteTarget(null);
    setNoteOpen(false);
    addToast('会话已删除。', 'success');
  };

  const handleSelectMastery = (pointId: number, mastery: Mastery) => {
    if (!activeSession || activeSession.knowledgeSubmitted) return;
    updateSession(activeSession.id, (session) => ({
      ...session,
      knowledgePoints: session.knowledgePoints.map((point) =>
        point.id === pointId ? { ...point, mastery } : point,
      ),
    }));
  };

  const handleAllNone = () => {
    if (!activeSession || activeSession.knowledgeSubmitted) return;
    updateSession(activeSession.id, (session) => ({
      ...session,
      knowledgePoints: session.knowledgePoints.map((point) => ({
        ...point,
        mastery: 'none' as Mastery,
      })),
    }));
  };

  const handleSubmitKnowledge = () => {
    if (!activeSession || activeSession.knowledgeSubmitted) return;
    const points = activeSession.knowledgePoints;
    if (!points.length) return;
    if (points.some((point) => !point.mastery)) {
      addToast('请先把每个知识点的掌握程度都选完。', 'error');
      return;
    }
    if (!ensureConfig()) return;
    sendTurn(activeSession, buildKnowledgeResultContent(points), 'knowledge-result', {
      knowledgeSubmitted: true,
      replyMode: 'practice',
    });
  };

  const handleStop = () => {
    activeStreamRef.current?.abort();
  };

  const handleToggleSidebar = () => {
    if (isMobile) setMobileSidebarOpen((open) => !open);
    else setSidebarCollapsed((collapsed) => !collapsed);
  };

  const handleOpenSettings = () => {
    setMobileSidebarOpen(false);
    setSettingsOpen(true);
  };

  const handleOpenSync = () => {
    setMobileSidebarOpen(false);
    setPaletteOpen(false);
    setSyncOpen(true);
  };

  const handleExportBackup = () => {
    try {
      const backup = createBackup(
        { version: 1, sessions, configs, activeConfigId, reviewCards },
        profile,
      );
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `shijie-backup-${stamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      addToast('已导出备份（不含 API Key）。', 'success');
    } catch {
      addToast('导出备份失败，请稍后再试。', 'error');
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const backup = parseBackup(text);
      const result = mergeBackup(
        { sessions, reviewCards, profile },
        backup,
        configs,
      );
      setSessions(result.data.sessions);
      setReviewCards(result.data.reviewCards);
      if (result.addedConfigs > 0) setConfigs(result.configs);
      setActiveSessionId((current) =>
        current && result.data.sessions.some((session) => session.id === current)
          ? current
          : null,
      );
      setNoteOpen(false);
      setQuestionOpen(false);
      const parts = [`${result.addedSessions} 个会话`, `${result.addedCards} 张复习卡`];
      if (result.addedConfigs > 0) parts.push(`${result.addedConfigs} 个模型配置`);
      addToast(`已导入备份：新增 ${parts.join('、')}。`, 'success');
    } catch (error) {
      addToast(error instanceof Error ? error.message : '导入备份失败。', 'error');
    }
  };

  const handleOpenNote = () => {
    if (!activeSession?.note) return;
    setNoteOpen(true);
  };

  const handleOpenQuestion = () => {
    if (!originalQuestion) return;
    setQuestionOpen(true);
  };

  const handlePickExample = (prompt: string) => {
    setDraft(prompt);
    setIdeContext(null);
    if (!isMobile) setFocusToken((token) => token + 1);
  };

  const handleSaveSettings = (
    nextConfigs: ModelConfig[],
    nextActiveId: string | null,
    nextProfile: TutorProfile,
  ) => {
    setConfigs(nextConfigs);
    setActiveConfigId(nextActiveId);
    setProfile(nextProfile);
  };

  const hasAssistantMessage = Boolean(
    activeSession?.messages.some((message) => message.role === 'assistant'),
  );
  const sidebarVisible = !sidebarCollapsed || isMobile;

  return (
    <div
      className={cn(
        'app-shell',
        ideShell && 'ide-shell',
        desktopShell && 'desktop-shell',
        sidebarCollapsed && !isMobile && 'sidebar-is-collapsed',
        mobileSidebarOpen && 'mobile-sidebar-is-open',
      )}
    >
      <svg className="hand-drawn-defs" aria-hidden="true" focusable="false">
        <defs>
          <filter id="sketch-line" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.04"
              numOctaves="2"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="1.5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        config={activeConfig}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        isMobile={isMobile}
        onToggleCollapse={handleToggleSidebar}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNew={handleNewSession}
        onSelect={handleSelectSession}
        onRename={handleRenameSession}
        onDelete={handleDeleteSession}
        onTogglePin={handleTogglePin}
        onOpenSettings={handleOpenSettings}
        reviewDueCount={dueCards.length}
        onOpenReview={handleOpenReview}
        onOpenMastery={handleOpenMastery}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenSync={handleOpenSync}
      />

      {mobileSidebarOpen && (
        <button
          type="button"
          className="sidebar-scrim"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="关闭侧边栏"
        />
      )}

      <main className="main-panel">
        {desktopShell && <DesktopBar onNew={handleNewSession} onToast={addToast} />}
        <ChatHeader
          session={activeSession}
          config={activeConfig}
          isStreamingHere={isStreamingHere}
          sidebarCollapsed={!sidebarVisible}
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleSidebar={handleToggleSidebar}
          onOpenSettings={handleOpenSettings}
          onOpenNote={handleOpenNote}
          onOpenQuestion={handleOpenQuestion}
          onOpenPalette={() => setPaletteOpen(true)}
        />

        <div className="main-body">
          {activeSession ? (
            <ChatView
              key={activeSession.id}
              session={activeSession}
              config={activeConfig}
              streamingMessageId={isStreamingHere ? (streaming?.messageId ?? null) : null}
              onSelectMastery={handleSelectMastery}
              onSubmitKnowledge={handleSubmitKnowledge}
              onAllNone={handleAllNone}
              onOpenNote={handleOpenNote}
              onSendCardMessage={handleSendCardMessage}
              onQueueMicroCard={handleQueueMicroCard}
              onQuickFollowUp={handleQuickFollowUp}
              onCorrectMode={handleCorrectMode}
              onToast={addToast}
            />
          ) : (
            <Welcome
              config={activeConfig}
              onPickExample={handlePickExample}
              onOpenSettings={handleOpenSettings}
              isStreaming={Boolean(streaming)}
              onOpenSync={handleOpenSync}
              showDesktopLink={!ideShell}
            />
          )}
        </div>

        <Composer
          value={draft}
          onChange={setDraft}
          onSend={handleSend}
          onSendCode={handleSendCode}
          onStop={handleStop}
          isStreamingHere={isStreamingHere}
          isStreamingElsewhere={isStreamingElsewhere}
          hasSession={Boolean(activeSession)}
          hasAssistantMessage={hasAssistantMessage}
          focusToken={focusToken}
          ideContext={ideContext}
          onRemoveIdeContext={() => setIdeContext(null)}
          replyModeRequest={replyModeRequest}
          onQuickAction={handleQuickAction}
          onToast={addToast}
        />
      </main>

      <SettingsModal
        open={settingsOpen}
        configs={configs}
        activeConfigId={activeConfig?.id ?? null}
        profile={profile}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onToast={addToast}
      />

      <DesktopSyncModal
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        sync={sync}
        onExport={handleExportBackup}
        onImport={(file) => void handleImportBackup(file)}
      />

      <QuestionSheet
        open={questionOpen}
        session={activeSession}
        question={originalQuestion}
        onClose={() => setQuestionOpen(false)}
      />

      <NoteDrawer
        open={noteOpen}
        session={activeSession}
        onClose={() => setNoteOpen(false)}
        onToast={addToast}
      />

      <ReviewWorkspace
        open={reviewOpen}
        dueCards={dueCards}
        allCards={reviewCards}
        config={activeConfig}
        activeSession={activeSession}
        generating={reviewGenerating}
        canGenerate={canGenerateReview}
        onClose={() => setReviewOpen(false)}
        onGenerate={handleGenerateReviewCards}
        onRate={handleRateReviewCard}
        onToast={addToast}
      />

      <MasteryWorkspace
        open={masteryOpen}
        sessions={sessions}
        onClose={() => setMasteryOpen(false)}
        onOpenSession={handleOpenSessionFromMastery}
      />

      <CommandPalette
        open={paletteOpen}
        sessions={sessions}
        reviewCards={reviewCards}
        onClose={() => setPaletteOpen(false)}
        onNewSession={handleNewSession}
        onOpenReview={handleOpenReview}
        onOpenMastery={handleOpenMastery}
        onOpenSettings={handleOpenSettings}
        onToggleTheme={toggleTheme}
        onSelectSession={handleSelectSession}
        onOpenNote={handleOpenNoteForSession}
        onQuickAsk={handleQuickAsk}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="删除这条会话？"
        description={
          deleteTarget
            ? `「${deleteTarget.title}」的对话、知识点选择、复习笔记与复习卡都会被删除，且无法恢复。`
            : ''
        }
        confirmLabel="删除会话"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteSession}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
