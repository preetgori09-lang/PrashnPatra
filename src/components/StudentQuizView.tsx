import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { SharedQuizPayload } from '../utils/quizShare';

interface StudentQuizViewProps {
  quiz: SharedQuizPayload;
  onExitToStudio?: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const StudentQuizView: React.FC<StudentQuizViewProps> = ({ quiz, onExitToStudio }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(quiz.durationMin * 60);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [submitted]);

  const currentQ = quiz.questions[currentIdx];

  const results = useMemo(() => {
    let earnedMarks = 0;
    let totalMarks = 0;
    let correctCount = 0;
    quiz.questions.forEach((q, idx) => {
      totalMarks += q.m;
      if (answers[idx] === q.c) {
        earnedMarks += q.m;
        correctCount += 1;
      }
    });
    const pct = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
    return { earnedMarks, totalMarks, correctCount, pct };
  }, [answers, quiz.questions]);

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleRetake = () => {
    setAnswers({});
    setFlagged({});
    setCurrentIdx(0);
    setSecondsLeft(quiz.durationMin * 60);
    setSubmitted(false);
  };

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="min-h-screen bg-[#0b1d3a] text-zinc-100 flex flex-col">
      {/* Minimal Distraction-Free Header */}
      <header className="sticky top-0 z-30 bg-[#13284c]/90 backdrop-blur-xl backdrop-blur-xl border-b border-[#8fd5f1]/16 px-4 sm:px-8 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--accent-light)] truncate">
              {quiz.school ? `${quiz.school} · ` : ''}
              {quiz.board} · Class {quiz.classLevel} · {quiz.subject}
            </div>
            <h1 className="font-editorial italic text-2xl sm:text-3xl leading-tight text-zinc-100 truncate">
              {quiz.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!submitted && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-xs font-semibold border tabular-nums ${
                  secondsLeft < 60
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 animate-pulse'
                    : 'bg-[#13284c]/90 border-[#8fd5f1]/16 text-zinc-100'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                <span>{formatClock(secondsLeft)}</span>
              </div>
            )}
            {onExitToStudio && (
              <button
                type="button"
                onClick={onExitToStudio}
                className="text-xs font-semibold text-slate-300 hover:text-zinc-100 px-2.5 py-1.5 rounded-lg border border-[#8fd5f1]/16 bg-white/[0.06] cursor-pointer"
              >
                Exit Quiz
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {!submitted ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-6 items-start">
            {/* Active Question Card */}
            <div className="bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 rounded-2xl p-5 sm:p-7 shadow-[0_14px_40px_-20px_rgba(20,24,33,0.18)] space-y-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#8fd5f1]/16">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                  <span className="font-bold text-zinc-100">
                    Question {currentIdx + 1} of {quiz.questions.length}
                  </span>
                  <span>·</span>
                  <span className="px-2 py-0.5 rounded bg-[#13284c]/90 border border-[#8fd5f1]/16 text-[var(--accent-light)] font-semibold">
                    {currentQ.m} Mark{currentQ.m > 1 ? 's' : ''}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) => ({ ...prev, [currentIdx]: !prev[currentIdx] }))
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    flagged[currentIdx]
                      ? 'bg-amber-500/15 border-amber-500/45 text-amber-300'
                      : 'bg-white/[0.06] border-[#8fd5f1]/16 text-slate-300 hover:text-zinc-100'
                  }`}
                >
                  <Flag className="w-3 h-3" />
                  {flagged[currentIdx] ? 'Flagged' : 'Flag'}
                </button>
              </div>

              <div className="text-base sm:text-lg font-medium leading-relaxed text-zinc-100 whitespace-pre-wrap">
                {currentQ.t}
              </div>

              <div className="space-y-2.5">
                {currentQ.o.map((opt, oIdx) => {
                  const selected = answers[currentIdx] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: oIdx }))}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border text-left text-sm transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#B8893A]/14 border-[#B8893A] text-zinc-100 font-semibold shadow-xs'
                          : 'bg-white/[0.06] border-[#8fd5f1]/16 text-slate-200 hover:border-[#B8893A]/55'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                          selected
                            ? 'bg-[#B8893A] text-white'
                            : 'bg-[#0b1d3a] text-slate-300 border border-[#8fd5f1]/16'
                        }`}
                      >
                        {OPTION_LETTERS[oIdx] || oIdx + 1}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#8fd5f1]/16 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/[0.06] border border-[#8fd5f1]/16 text-zinc-100 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>

                {currentIdx < quiz.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(quiz.questions.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#13284c]/90 hover:bg-white/[0.12] cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubmitted(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer"
                  >
                    Submit Quiz
                  </button>
                )}
              </div>
            </div>

            {/* Question Palette */}
            <aside className="bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-zinc-100">Question Palette</span>
                <span className="font-mono text-slate-300 tabular-nums">
                  {answeredCount}/{quiz.questions.length} done
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {quiz.questions.map((_, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = answers[idx] !== undefined;
                  const isFlagged = Boolean(flagged[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      className={`h-9 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer ${
                        isCurrent
                          ? 'ring-2 ring-white/80 ring-offset-1 ring-offset-[#13284c]'
                          : ''
                      } ${
                        isFlagged
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : isAnswered
                            ? 'bg-emerald-600 border-emerald-400/35 text-white'
                            : 'bg-white/[0.06] border-[#8fd5f1]/16 text-slate-300'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#8fd5f1]/16 space-y-1 text-[11px] text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Answered
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500 inline-block" /> Flagged for review
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded bg-[#13284c]/90 border border-[#8fd5f1]/20 inline-block" /> Unanswered
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="w-full py-2.5 rounded-xl text-xs font-semibold text-white bg-[#B8893A] hover:bg-[#D2A65A] cursor-pointer"
              >
                Finish &amp; Check Score
              </button>
            </aside>
          </div>
        ) : (
          /* Results & Step-by-Step Review */
          <div className="space-y-6">
            <div className="bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-sm">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-light)] font-semibold">
                Practice Quiz Summary
              </div>
              <div className="font-editorial text-5xl sm:text-6xl text-zinc-100 tabular-nums">
                {results.earnedMarks} / {results.totalMarks}
              </div>
              <div className="text-sm text-slate-200">
                You answered <strong>{results.correctCount}</strong> out of{' '}
                <strong>{quiz.questions.length}</strong> questions correctly ({results.pct}% accuracy).
              </div>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#13284c]/90 hover:bg-white/[0.12] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake Quiz
                </button>
              </div>
            </div>

            <div className="space-y-3.5">
              <h2 className="font-editorial italic text-2xl text-zinc-100">
                Detailed Answer Explanations
              </h2>
              {quiz.questions.map((q, idx) => {
                const picked = answers[idx];
                const isCorrect = picked === q.c;
                return (
                  <div
                    key={idx}
                    className={`bg-[#13284c]/90 rounded-2xl border p-5 space-y-3 ${
                      isCorrect ? 'border-emerald-400/35' : 'border-rose-400/35'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-semibold text-zinc-100">
                        Q{idx + 1}. {q.t}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                          isCorrect
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                            : 'bg-rose-500/15 text-rose-300 border border-rose-400/35'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {isCorrect ? `+${q.m}M` : picked === undefined ? 'Skipped' : `0/${q.m}M`}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {q.o.map((opt, oIdx) => {
                        const isAns = oIdx === q.c;
                        const isPicked = oIdx === picked;
                        return (
                          <div
                            key={oIdx}
                            className={`px-3 py-2 rounded-lg border ${
                              isAns
                                ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200 font-semibold'
                                : isPicked
                                  ? 'bg-rose-500/15 border-rose-400/50 text-rose-300 line-through'
                                  : 'bg-[#13284c]/70 backdrop-blur-xl border-[#8fd5f1]/16 text-slate-300'
                            }`}
                          >
                            ({OPTION_LETTERS[oIdx] || oIdx + 1}) {opt}
                          </div>
                        );
                      })}
                    </div>

                    {q.e && (
                      <div className="text-xs text-slate-200 bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 rounded-lg px-3 py-2">
                        <strong className="text-[var(--accent-light)]">Explanation:</strong> {q.e}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
