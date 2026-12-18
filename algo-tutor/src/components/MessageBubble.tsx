import { useState } from 'react';
import { Check, ChevronDown, Copy, StickyNote } from 'lucide-react';
import type {
  ChatMessage,
  EffectiveReplyMode,
  Mastery,
  MicroCard,
  MicroCardSet,
  ModelConfig,
  Session,
} from '../types';
import { MASTERY_META } from '../types';
import { describeKnowledgeResult, parseAssistantContent } from '../lib/protocol';
import { FOLLOW_UPS, MODE_BADGES } from '../lib/profile';
import { copyText } from '../lib/utils';
import { Markdown } from './Markdown';
import { KnowledgePanel } from './KnowledgePanel';
import { MicroCardCoach } from './MicroCardCoach';
import { BrandMark } from './Brand';
import { AttachmentList } from './AttachmentList';

interface MessageBubbleProps {
  message: ChatMessage;
  session: Session;
  config: ModelConfig | null;
  isStreaming: boolean;
  isKnowledgeOwner: boolean;
  onSelectMastery: (id: number, mastery: Mastery) => void;
  onSubmitKnowledge: () => void;
  onAllNone: () => void;
  onOpenNote: () => void;
  onSendCardMessage: (message: string) => void;
  onQueueMicroCard: (set: MicroCardSet, card: MicroCard) => void;
  onQuickFollowUp: (text: string, mode: EffectiveReplyMode) => void;
  onCorrectMode: (messageId: string, mode: EffectiveReplyMode) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function MessageBubble({
  message,
  session,
  config,
  isStreaming,
  isKnowledgeOwner,
  onSelectMastery,
  onSubmitKnowledge,
  onAllNone,
  onOpenNote,
  onSendCardMessage,
  onQueueMicroCard,
  onQuickFollowUp,
  onCorrectMode,
  onToast,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const isNoteSource = Boolean(
    session.note?.sourceMessageId && session.note.sourceMessageId === message.id,
  );
  const isLastMessage = session.messages[session.messages.length - 1]?.id === message.id;

  if (message.role === 'user') {
    if (message.kind === 'knowledge-result') {
      const view = describeKnowledgeResult(session.knowledgePoints, message.content);
      return (
        <article className="message user-message knowledge-result-message">
          <span className="message-label">你 · 已自评</span>
          <div className="knowledge-result-note">
            {view.items.map((item) => (
              <span
                className={`result-chip result-${item.mastery}`}
                key={`${item.id}-${item.mastery}`}
              >
                {item.name}
                <b>{MASTERY_META[item.mastery].label}</b>
              </span>
            ))}
          </div>
        </article>
      );
    }

    return (
      <article className="message user-message">
        <span className="message-label">你</span>
        {message.content.trim() && (
          <div className="user-bubble">
            <Markdown content={message.content} variant="user" />
          </div>
        )}
        {Boolean(message.attachments?.length) && (
          <AttachmentList attachments={message.attachments || []} variant="message" />
        )}
      </article>
    );
  }

  const parsed = parseAssistantContent(message.content, { streaming: isStreaming });
  const cleanContent = parsed.clean;
  const showThinking = isStreaming && !cleanContent;
  const showKnowledge =
    isKnowledgeOwner && !isStreaming && session.knowledgePoints.length > 0;

  const handleCopy = async () => {
    const ok = await copyText(cleanContent);
    if (!ok) {
      onToast('复制失败，请手动选择文本。', 'error');
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
    onToast('已复制。', 'success');
  };

  return (
    <article className={`message assistant-message ${isNoteSource ? 'is-note-source' : ''}`}>
      {isStreaming && <span className="stream-progress" aria-hidden="true" />}
      <div className="assistant-head">
        <BrandMark size={17} />
        <span className="assistant-name">拾阶</span>
        {message.replyMode &&
          (isLastMessage && !isStreaming && !message.error && !message.stopped ? (
            <span className="mode-badge-wrap">
              <button
                type="button"
                className="mode-badge is-button"
                onClick={() => setModeMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={modeMenuOpen}
                title="回答方式不对？点这里换一种"
              >
                {MODE_BADGES[message.replyMode]}
                <ChevronDown size={11} />
              </button>
              {modeMenuOpen && (
                <div className="mode-menu" role="menu" aria-label="换个回答方式">
                  <span className="mode-menu-label">换个回答方式</span>
                  {(Object.keys(MODE_BADGES) as EffectiveReplyMode[])
                    .filter((mode) => mode !== message.replyMode)
                    .map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        role="menuitem"
                        className="mode-menu-item"
                        onClick={() => {
                          setModeMenuOpen(false);
                          onCorrectMode(message.id, mode);
                        }}
                      >
                        {MODE_BADGES[mode]}
                      </button>
                    ))}
                </div>
              )}
            </span>
          ) : (
            <span className="mode-badge">{MODE_BADGES[message.replyMode]}</span>
          ))}
        {isStreaming && <span className="live-badge">正在想…</span>}
        {isNoteSource && !isStreaming && (
          <button type="button" className="note-inline-badge" onClick={onOpenNote}>
            笔记 · 已收录
          </button>
        )}
      </div>

      <div className="assistant-body">
        {showThinking ? (
          <div className="thinking-row" aria-label="助教正在思考">
            <span className="thinking-dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        ) : (
          cleanContent && <Markdown content={cleanContent} variant="assistant" />
        )}

        {isStreaming && cleanContent && <span className="stream-caret" aria-hidden="true" />}

        {showKnowledge && (
          <KnowledgePanel
            points={session.knowledgePoints}
            submitted={Boolean(session.knowledgeSubmitted)}
            onSelect={onSelectMastery}
            onAllNone={onAllNone}
            onSubmit={onSubmitKnowledge}
          />
        )}

        {!isStreaming && parsed.microCards && (
          <MicroCardCoach
            data={parsed.microCards}
            config={config}
            onSendMessage={onSendCardMessage}
            onQueueCard={onQueueMicroCard}
            onToast={onToast}
          />
        )}

        {message.stopped && <p className="message-note stopped-note">已停下，保留到这里。</p>}

        {message.error && (
          <div className="message-error" role="alert">
            <strong>没有写完</strong>
            <p>{message.error}</p>
          </div>
        )}

        {!isStreaming && cleanContent && (
          <div className="message-actions">
            <button
              type="button"
              className={`message-action ${copied ? 'is-copied' : ''}`}
              onClick={handleCopy}
              title="复制回复"
              aria-label="复制回复"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
            {isNoteSource && (
              <button
                type="button"
                className="message-action"
                onClick={onOpenNote}
                title="查看复习笔记"
                aria-label="查看复习笔记"
              >
                <StickyNote size={13} />
              </button>
            )}
          </div>
        )}

        {isLastMessage &&
          !isStreaming &&
          message.replyMode &&
          !message.error &&
          !message.stopped &&
          cleanContent && (
            <div className="follow-up-row">
              <span className="follow-up-label">接着问</span>
              {FOLLOW_UPS[message.replyMode].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="follow-up-chip"
                  onClick={() => onQuickFollowUp(item.text, item.mode)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
      </div>
    </article>
  );
}
