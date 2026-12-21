import { useState, useEffect } from 'react';
import { Check, X, RotateCw, Loader2 } from 'lucide-react';
import type { Discovery, QuizQuestion } from '../types';
import { generateFreshQuiz } from '../lib/api';

interface QuizPanelProps {
  discovery: Discovery;
  bestScore?: number;
  onQuizComplete: (scorePercent: number, passed: boolean) => void;
}

export function QuizPanel({ discovery, bestScore = 0, onQuizComplete }: QuizPanelProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(discovery.questions);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [scorePercent, setScorePercent] = useState<number | null>(null);
  const [loadingFresh, setLoadingFresh] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setQuestions(discovery.questions);
    setAnswers({});
    setSubmitted(false);
    setScorePercent(null);
    setError(null);
    setRevealedHints({});
  }, [discovery.id, discovery.questions]);

  const isCorrect = (q: QuizQuestion, index: number): boolean => {
    const userAns = (answers[index] || '').trim().toLowerCase();
    const expected = q.answer.trim().toLowerCase();
    if (!userAns) return false;
    return userAns === expected || (q.type === 'fill_blank' && expected.includes(userAns) && userAns.length >= 3);
  };

  const handleSubmit = () => {
    if (questions.length === 0) return;
    let correct = 0;
    questions.forEach((q, idx) => {
      if (isCorrect(q, idx)) correct += 1;
    });
    const pct = Math.round((correct / questions.length) * 100);
    setScorePercent(pct);
    setSubmitted(true);
    onQuizComplete(pct, pct >= 66);
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
    setScorePercent(null);
    setRevealedHints({});
  };

  const handleGenerateFresh = async () => {
    setLoadingFresh(true);
    setError(null);
    try {
      const fresh = await generateFreshQuiz(discovery);
      if (fresh.length === 0) {
        throw new Error('Could not generate new questions right now.');
      }
      setQuestions(fresh);
      setAnswers({});
      setSubmitted(false);
      setScorePercent(null);
      setRevealedHints({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate fresh questions.');
    } finally {
      setLoadingFresh(false);
    }
  };

  const answeredCount = questions.filter((_, idx) => Boolean((answers[idx] || '').trim())).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  return (
    <section
      id="discovery-quiz"
      aria-labelledby="quiz-heading"
      className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-6 md:p-8 scroll-mt-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 mb-6 border-b border-[#E6EBE6] dark:border-[#21312A]">
        <div>
          <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1.5">
            Test Your Knowledge
          </p>
          <h3
            id="quiz-heading"
            className="font-serif text-2xl font-medium text-[#14201C] dark:text-[#EEF3F0]"
          >
            Quick recall check
          </h3>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#4E5D57] dark:text-[#9EB0A8]">
          {bestScore > 0 && (
            <span className="tabular-nums font-medium text-[#174C3C] dark:text-[#E9B949]">
              Best score: {bestScore}%
            </span>
          )}
          <button
            type="button"
            onClick={handleGenerateFresh}
            disabled={loadingFresh}
            className="group inline-flex items-center gap-1.5 font-medium text-[#174C3C] dark:text-[#7FD1AE] hover:underline disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {loadingFresh ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCw className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-90" />
            )}
            Try different questions
          </button>
        </div>
      </div>

      {error && (
        <p className="kv-dropdown-in text-sm text-[#B91C1C] dark:text-[#FCA5A5] mb-5 p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#5C2323]">
          {error}
        </p>
      )}

      <div className="space-y-8">
        {questions.map((q, idx) => {
          const correct = submitted && isCorrect(q, idx);
          const wrong = submitted && !correct;
          const cleanAnswer = q.answer.trim();
          const hintVisible = Boolean(revealedHints[idx]);

          return (
            <div key={idx} className="space-y-3">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums shrink-0">
                  Q{idx + 1}.
                </span>
                <p className="text-[15px] font-medium text-[#14201C] dark:text-[#EEF3F0] leading-relaxed">
                  {q.prompt}
                </p>
              </div>

              {q.type === 'fill_blank' ? (
                <div className="pl-7 space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={answers[idx] || ''}
                      disabled={submitted}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && allAnswered && !submitted) {
                          handleSubmit();
                        }
                      }}
                      placeholder="Type your answer..."
                      className="w-full max-w-sm px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] focus:outline-none focus:border-[#174C3C] dark:focus:border-[#E9B949] disabled:opacity-75"
                    />
                    {!submitted && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="text-xs font-medium text-[#174C3C] dark:text-[#7FD1AE] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {hintVisible ? 'Hide hint' : 'Need a hint?'}
                      </button>
                    )}
                  </div>
                  {hintVisible && !submitted && cleanAnswer.length > 0 && (
                    <p className="kv-dropdown-in text-xs text-[#4E5D57] dark:text-[#9EB0A8]">
                      Hint: starts with <span className="font-mono font-medium text-[#14201C] dark:text-[#EEF3F0]">“{cleanAnswer[0].toUpperCase()}”</span> ({cleanAnswer.length} {cleanAnswer.length === 1 ? 'letter' : 'letters'}).
                    </p>
                  )}
                </div>
              ) : (
                <div className="pl-7 grid gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const selected = answers[idx] === opt;
                    const isRightOption = opt.trim().toLowerCase() === q.answer.trim().toLowerCase();

                    let style =
                      'border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#E2ECE7] hover:border-[#174C3C] dark:hover:border-[#6CC39F] hover:bg-[#EFF5F0] dark:hover:bg-[#192822]';

                    if (submitted) {
                      if (isRightOption) {
                        style =
                          'border-[#174C3C] dark:border-[#6CC39F] bg-[#DDE9DF]/80 dark:bg-[#183329] text-[#143D30] dark:text-[#B9EBD6]';
                      } else if (selected && !isRightOption) {
                        style =
                          'border-[#B91C1C] dark:border-[#F87171] bg-[#FEF2F2] dark:bg-[#2C1616] text-[#991B1B] dark:text-[#FECACA]';
                      }
                    } else if (selected) {
                      style =
                        'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF] dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949] font-medium';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [idx]: opt }))
                        }
                        className={`text-left px-4 py-3 text-sm leading-snug rounded-lg border transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer disabled:cursor-default disabled:hover:translate-y-0 ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {submitted && (
                <div
                  className={`kv-dropdown-in ml-7 mt-2 p-3.5 rounded-lg text-sm leading-relaxed flex items-start gap-2.5 ${
                    correct
                      ? 'bg-[#DDE9DF]/70 dark:bg-[#183329] text-[#143D30] dark:text-[#B9EBD6]'
                      : 'bg-[#FEF2F2] dark:bg-[#2C1616] text-[#7F1D1D] dark:text-[#FECACA]'
                  }`}
                >
                  {correct ? (
                    <Check className="w-4 h-4 mt-0.5 shrink-0" />
                  ) : (
                    <X className="w-4 h-4 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="font-medium mb-0.5">
                      {correct ? 'Correct' : `Expected answer: ${q.answer}`}
                    </p>
                    <p className={wrong ? 'opacity-90' : 'opacity-90'}>{q.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 pt-6 border-t border-[#E6EBE6] dark:border-[#21312A] flex flex-wrap items-center justify-between gap-4">
        {submitted && scorePercent !== null ? (
          <>
            <p className="text-sm text-[#14201C] dark:text-[#EEF3F0] tabular-nums">
              You scored <span className="font-semibold">{scorePercent}%</span>
              {scorePercent >= 66
                ? ' — Nice work, your progress has been recorded.'
                : ' — Good try! Read the explanations above and give it another go.'}
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="kv-btn-secondary px-4 py-2 text-sm font-medium rounded-lg cursor-pointer"
            >
              Retake quiz
            </button>
          </>
        ) : (
          <>
            <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
              {answeredCount} of {questions.length} answered
              {allAnswered ? ' — ready to check!' : ''}
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!allAnswered}
              className="kv-btn-primary px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer"
            >
              Check answers
            </button>
          </>
        )}
      </div>
    </section>
  );
}
