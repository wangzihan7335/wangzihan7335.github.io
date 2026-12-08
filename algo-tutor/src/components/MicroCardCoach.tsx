import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, RotateCcw } from 'lucide-react';
import type { MicroCard, MicroCardSet, ModelConfig, ReviewGrade } from '../types';
import { gradeMicroCard } from '../lib/api';
import { Markdown } from './Markdown';

interface MicroCardCoachProps {
  data: MicroCardSet;
  config: ModelConfig | null;
  onSendMessage: (message: string) => void;
  onQueueCard: (set: MicroCardSet, card: MicroCard) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function MicroCardCoach({
  data,
  config,
  onSendMessage,
  onQueueCard,
  onToast,
}: MicroCardCoachProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [grade, setGrade] = useState<ReviewGrade | null>(null);
  const [grading, setGrading] = useState(false);
  const [queued, setQueued] = useState(false);
  const [continued, setContinued] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const selected = data.cards.find((card) => card.id === selectedId) || null;
  const understood = grade?.verdict === 'correct';

  useEffect(() => {
    if (!grade) return;
    const frame = requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [grade]);

  const handleSelect = (card: MicroCard) => {
    setSelectedId(card.id);
    setAnswer('');
    setGrade(null);
    setQueued(false);
    setContinued(false);
  };

  const handleGrade = async () => {
    if (!selected || !config || !answer.trim() || grading) return;
    setGrading(true);
    try {
      const result = await gradeMicroCard(config, selected, answer.trim());
      setGrade(result);
      if (result.verdict === 'correct' && !queued) {
        setQueued(true);
        onQueueCard(data, selected);
      }
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'AI 评估失败，请稍后重试。', 'error');
    } finally {
      setGrading(false);
    }
  };

  const handleContinue = () => {
    if (!selected) return;
    setContinued(true);
    const answerForMessage = answer.trim().replace(/[。！？.!?]+$/, '');
    onSendMessage(
      `我已经理解了知识卡「${selected.title}」。我的卡片回答是：${answerForMessage}。请回到原题，用提问引导我应用，不要直接给完整答案。`,
    );
  };

  const handleSimpler = () => {
    if (!selected) return;
    setContinued(true);
    onSendMessage(
      `这张知识卡我还是没理解。请基于我刚才的回答，生成一张更基础的定向知识卡，先不要直接给完整答案。`,
    );
  };

  const handleExplain = () => {
    if (!selected) return;
    setContinued(true);
    onSendMessage(
      `这张知识卡我还是没理解。请直接讲解这个知识点，不要生成新卡片，也不要直接给完整答案。`,
    );
  };

  const handleRetry = () => {
    setAnswer('');
    setGrade(null);
  };

  return (
    <section className="microcard-panel" aria-label="定向知识卡">
      <header className="microcard-head">
        <div>
          <span className="microcard-eyebrow">
            <BookOpen size={12} />
            定向知识卡
          </span>
          <p className="microcard-caption">
            先补一个最小的知识缺口，再回到原题。
          </p>
        </div>
        <span className="microcard-count">{data.cards.length} 张</span>
      </header>

      {data.diagnosis && (
        <div className="microcard-diagnosis">
          <span>AI 诊断</span>
          <p>{data.diagnosis}</p>
        </div>
      )}

      {!selected ? (
        <div className="microcard-choices">
          {data.cards.map((card, index) => (
            <button
              type="button"
              className="microcard-choice"
              key={card.id}
              onClick={() => handleSelect(card)}
            >
              <span className="microcard-choice-top">
                <span className="microcard-choice-index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="microcard-choice-time">约 {card.seconds} 秒</span>
              </span>
              <strong>{card.title}</strong>
              {card.gap && <span className="microcard-choice-gap">{card.gap}</span>}
              <span className="microcard-choice-open">
                学这张
                <ArrowRight size={13} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="microcard-study">
          <div className="microcard-study-top">
            <button
              type="button"
              className="link-button microcard-back"
              onClick={() => setSelectedId(null)}
            >
              <ArrowLeft size={13} />
              换一张
            </button>
            <span className="microcard-duration">约 {selected.seconds} 秒</span>
          </div>

          <h3>{selected.title}</h3>
          {selected.gap && <p className="microcard-gap">针对缺口：{selected.gap}</p>}
          <div className="microcard-content">
            <Markdown content={selected.content} variant="assistant" />
          </div>

          <div className="microcard-question">
            <label htmlFor="microcard-answer">卡片问题：{selected.question}</label>
            <textarea
              id="microcard-answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="用自己的话回答，AI 会判断你是否真的理解了。"
              rows={4}
              disabled={Boolean(grade) || continued}
            />
            <div className="microcard-question-actions">
              <span className="microcard-required">必须回答后才能进入下一步</span>
              {!grade && (
                <button
                  type="button"
                  className="ink-button microcard-submit"
                  disabled={!answer.trim() || grading || !config}
                  onClick={() => void handleGrade()}
                >
                  {grading ? 'AI 评估中…' : '提交回答'}
                </button>
              )}
            </div>
            {!config && (
              <p className="microcard-warning">先在「模型设置」里配置可用模型，才能评估回答。</p>
            )}
          </div>

          {grade && (
            <div
              ref={resultRef}
              className={`microcard-result ${understood ? 'is-understood' : 'is-not-understood'}`}
              aria-live="polite"
            >
              <div className="microcard-result-head">
                <span>{understood ? <Check size={14} /> : <RotateCcw size={14} />}</span>
                <strong>{understood ? '已理解，卡片已加入复习队列' : '还没完全掌握'}</strong>
                <span className="microcard-score">{grade.score} 分</span>
              </div>
              <p className="microcard-feedback">{grade.feedback}</p>
              {grade.missing.length > 0 && (
                <ul className="microcard-missing">
                  {grade.missing.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}

              {understood ? (
                <div className="microcard-next">
                  <button
                    type="button"
                    className="ink-button"
                    onClick={handleContinue}
                    disabled={continued}
                  >
                    {continued ? '已回到原题' : '回到原题，继续应用'}
                    {!continued && <ArrowRight size={14} />}
                  </button>
                  {continued && <span className="microcard-sent">请继续完成对话。</span>}
                </div>
              ) : (
                <div className="microcard-next microcard-next--split">
                  <button
                    type="button"
                    className="link-button"
                    onClick={handleRetry}
                    disabled={continued}
                  >
                    再试一次
                  </button>
                  <button
                    type="button"
                    className="link-button"
                    onClick={handleSimpler}
                    disabled={continued}
                  >
                    生成更基础的卡
                  </button>
                  <button
                    type="button"
                    className="ink-button"
                    onClick={handleExplain}
                    disabled={continued}
                  >
                    直接讲解
                  </button>
                </div>
              )}
              {continued && <p className="microcard-sent">已发送到对话，继续跟着助教走。</p>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
