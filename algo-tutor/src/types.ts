export type Mastery = 'high' | 'medium' | 'low' | 'none';

export type MessageKind = 'text' | 'knowledge' | 'knowledge-result';

/** 回答模式：自动按内容判断，其余为手动选择。 */
export type ReplyMode = 'auto' | 'quick' | 'diagnose' | 'practice' | 'review';

/** 实际生效的回答模式（auto 在前端已解析掉）。 */
export type EffectiveReplyMode = Exclude<ReplyMode, 'auto'>;

/** 用户自评的算法水平。 */
export type TutorLevel = 'beginner' | 'intermediate' | 'advanced';

/** 偏好的讲解深度。 */
export type TutorDepth = 'brief' | 'standard' | 'deep';

export interface TutorProfile {
  level: TutorLevel;
  depth: TutorDepth;
}

export type Theme = 'light' | 'dark';

export type AttachmentKind = 'text' | 'image';

export interface MessageAttachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: AttachmentKind;
  /** 文本 / 代码文件的纯文本内容。 */
  text?: string;
  /** 图片压缩后的 data URL。 */
  dataUrl?: string;
  width?: number;
  height?: number;
  /** 文件过大时只截取了前一段文本。 */
  truncated?: boolean;
}

export interface KnowledgePoint {
  id: number;
  name: string;
  /** 这个知识点在本题中承担的具体作用，用于帮助自评和后续复习。 */
  role?: string;
  /** 行为化自检问题：让用户判断自己能否独立完成该知识点在本题中的动作。 */
  check?: string;
  mastery?: Mastery;
}

/**
 * 卡在代码/思路时，AI 先诊断再生成的定向知识卡。
 * 30-60 秒微内容，末尾带一道微型提取题。
 */
export interface MicroCard {
  id: number;
  title: string;
  /** 这张卡针对的知识缺口。 */
  gap: string;
  /** 预计阅读秒数。 */
  seconds: number;
  content: string;
  question: string;
  reference?: string;
  hints?: string[];
  rubric?: string[];
}

export interface MicroCardSet {
  diagnosis?: string;
  cards: MicroCard[];
}

export interface Note {
  id: string;
  title: string;
  markdown: string;
  createdAt: number;
  /** 生成这条笔记的助手消息，用于在聊天流里标记「已收录」。 */
  sourceMessageId?: string;
}

export type ReviewMode = 'explain' | 'trace' | 'code';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type ReviewVerdict = 'correct' | 'partial' | 'incorrect';

/**
 * AI 生成阶段的卡片草稿；前端再补 id、来源会话与复习调度字段。
 */
export interface ReviewCardDraft {
  mode: ReviewMode;
  title: string;
  prompt: string;
  reference: string;
  hints?: string[];
  rubric?: string[];
  /** trace 模式展示的代码片段。 */
  snippet?: string;
  /** code 模式使用的语言；未指定时回退 Python。 */
  language?: string;
  pointName?: string;
}

export interface ReviewCard extends ReviewCardDraft {
  id: string;
  sessionId: string;
  sessionTitle: string;
  createdAt: number;
  dueAt: number;
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  lastReviewedAt?: number;
  lastResult?: ReviewRating;
  lastVerdict?: ReviewVerdict;
  lastScore?: number;
  lastFeedback?: string;
  attempts?: number;
}

export interface ReviewGrade {
  verdict: ReviewVerdict;
  score: number;
  feedback: string;
  missing: string[];
  suggestedRating: ReviewRating;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  kind?: MessageKind;
  createdAt: number;
  /** 随消息一起发送的文件与图片。 */
  attachments?: MessageAttachment[];
  /** 用户主动停止生成时保留的半截消息。 */
  stopped?: boolean;
  /** 生成失败时的错误提示，正文可能保留部分内容。 */
  error?: string;
  /** 这条助手回复实际使用的回答模式，用于在消息顶部显示徽标。 */
  replyMode?: EffectiveReplyMode;
}

export interface Session {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  knowledgePoints: KnowledgePoint[];
  /** 是否已提交过 knowledge 卡片。 */
  knowledgeSubmitted?: boolean;
  note?: Note;
  pinned?: boolean;
}

export interface ModelConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  stream: boolean;
}

export interface PersistedData {
  version: 1;
  sessions: Session[];
  configs: ModelConfig[];
  activeConfigId: string | null;
  reviewCards: ReviewCard[];
}

export interface ApiTextPart {
  type: 'text';
  text: string;
}

export interface ApiImagePart {
  type: 'image_url';
  image_url: { url: string };
}

export type ApiContent = string | Array<ApiTextPart | ApiImagePart>;

export interface ApiMessage {
  role: 'system' | 'user' | 'assistant';
  content: ApiContent;
}

export interface Toast {
  id: string;
  tone: 'success' | 'error' | 'info';
  message: string;
}

export const MASTERY_META: Record<
  Mastery,
  { label: string; short: string; hint: string; tone: string }
> = {
  high: { label: '高', short: '高', hint: '能独立讲清并写出', tone: 'high' },
  medium: { label: '中', short: '中', hint: '知道思路，但需要提示', tone: 'medium' },
  low: { label: '低', short: '低', hint: '听过，自己写不出来', tone: 'low' },
  none: { label: '不会', short: '不会', hint: '没接触过', tone: 'none' },
};
