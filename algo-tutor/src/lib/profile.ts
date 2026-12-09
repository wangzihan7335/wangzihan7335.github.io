import type {
  EffectiveReplyMode,
  ReplyMode,
  TutorDepth,
  TutorLevel,
  TutorProfile,
} from '../types';

const PROFILE_KEY = 'shijie-algo-tutor:profile:v1';

export const DEFAULT_PROFILE: TutorProfile = {
  level: 'intermediate',
  depth: 'standard',
};

export const REPLY_MODES: Array<{ id: ReplyMode; label: string; hint: string }> = [
  { id: 'auto', label: '自动', hint: '按内容判断' },
  { id: 'quick', label: '快速了解', hint: '直接讲清楚' },
  { id: 'diagnose', label: '找错误', hint: '定位第一个错' },
  { id: 'practice', label: '带我思考', hint: '一步步引导' },
  { id: 'review', label: '复盘代码', hint: '完整检查与优化' },
];

export const MODE_BADGES: Record<EffectiveReplyMode, string> = {
  quick: '快速了解',
  diagnose: '找错误',
  practice: '带我思考',
  review: '代码复盘',
};

export const TUTOR_LEVELS: Array<{ id: TutorLevel; label: string; hint: string }> = [
  { id: 'beginner', label: '新手', hint: '多用类比，先讲概念' },
  { id: 'intermediate', label: '有基础', hint: '直接讲关键一步' },
  { id: 'advanced', label: '熟练', hint: '少讲基础，直给边界' },
];

export const TUTOR_DEPTHS: Array<{ id: TutorDepth; label: string; hint: string }> = [
  { id: 'brief', label: '简洁', hint: '只看结论和重点' },
  { id: 'standard', label: '标准', hint: '结论加必要解释' },
  { id: 'deep', label: '讲透', hint: '把原理和边界讲全' },
];

// —— 自动模式：先用确定性规则判断意图，避免让模型自己猜 ——

const DIAGNOSE_RE =
  /哪里错|错在|哪错|报错|错误在哪|为什么.{0,10}(错|报错|不对|失败|超时)|找.{0,4}(bug|错误)|有\s*bug|死循环|越界|崩溃|跑不通|运行不了|没过|异常/;
const REVIEW_RE =
  /检查.{0,6}代码|代码.{0,4}(审查|复盘)|给出.{0,8}(正确|优化).{0,6}代码|优化.{0,6}(这段)?代码|复盘.{0,4}代码|看看.{0,4}代码|审查/;
const QUICK_RE =
  /什么是|是什么|是什么意思|怎么用|有什么用|区别|原理|为什么.{0,8}(更快|更慢|更好|更差|不一样|不同)|介绍一下|解释一下|优缺点|适用场景|复杂度/;
const PRACTICE_RE =
  /怎么做|怎么写|如何做|如何写|没思路|不会做|卡住|卡在|提示|下一步|这题|这道题|带我|思路|帮我看看/;

/** 从消息文本中粗略判断是否带代码（围栏代码块或明显代码行）。 */
export function containsCode(text: string): boolean {
  return /```/.test(text) || /^\s*(def|class|function|for|while|if|return|#include|int\s+main)\b/m.test(text);
}

/**
 * 自动模式下的意图判断。
 * - 带代码：优先找错；明确要求检查/优化时进入代码复盘；默认按找错处理。
 * - 不带代码：明确问“是什么/为什么”走快速了解；明确要过程/提示走带练；其余按带练。
 */
export function pickAutoMode(text: string, hasCode = containsCode(text)): EffectiveReplyMode {
  const plain = text.replace(/```[\s\S]*?```/g, ' ');

  if (hasCode) {
    if (DIAGNOSE_RE.test(plain)) return 'diagnose';
    if (REVIEW_RE.test(plain)) return 'review';
    return 'diagnose';
  }

  if (DIAGNOSE_RE.test(plain)) return 'diagnose';
  if (QUICK_RE.test(plain) && !PRACTICE_RE.test(plain)) return 'quick';
  return 'practice';
}

/** 把用户选择的模式（可能是 auto）解析成实际生效的模式。 */
export function resolveReplyMode(
  mode: ReplyMode,
  text: string,
  hasCode = containsCode(text),
): EffectiveReplyMode {
  if (mode !== 'auto') return mode;
  return pickAutoMode(text, hasCode);
}

function isLevel(value: unknown): value is TutorLevel {
  return TUTOR_LEVELS.some((item) => item.id === value);
}

function isDepth(value: unknown): value is TutorDepth {
  return TUTOR_DEPTHS.some((item) => item.id === value);
}

export function loadProfile(): TutorProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<TutorProfile> | null;
    return {
      level: isLevel(parsed?.level) ? parsed.level : DEFAULT_PROFILE.level,
      depth: isDepth(parsed?.depth) ? parsed.depth : DEFAULT_PROFILE.depth,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile: TutorProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // localStorage 不可用时静默回退到默认值，不阻塞回答。
  }
}
