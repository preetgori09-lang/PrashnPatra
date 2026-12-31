import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import type { ExamPaperState } from '../types/exam';

interface SmartboardVivaOverlayProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaperState;
}

export const SmartboardVivaOverlay: React.FC<SmartboardVivaOverlayProps> = ({
  open,
  onClose,
  paper,
}) => {
  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [maxRoll, setMaxRoll] = useState(40);
  const [pickedRoll, setPickedRoll] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);

  const questions = paper.questions;
  const safeIdx = questions.length > 0 ? Math.min(index, questions.length - 1) : 0;
  const currentQ = questions[safeIdx];

  useEffect(() => {
    if (!open) return;
    setShowAnswer(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setShowAnswer(false);
        setIndex((prev) => (questions.length ? (prev + 1) % questions.length : 0));
      }
      if (e.key === 'ArrowLeft') {
        setShowAnswer(false);
        setIndex((prev) =>
          questions.length ? (prev - 1 + questions.length) % questions.length : 0
        );
      }
      if (e.key === ' ') {
        e.preventDefault();
        setShowAnswer((s) => !s);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, questions.length]);

  if (!open) return null;

  const handleRollPick = () => {
    if (rolling) return;
    setRolling(true);
    let ticks = 0;
    const cap = Math.max(1, Math.min(60, maxRoll));
    const timer = window.setInterval(() => {
      ticks += 1;
      setPickedRoll(Math.floor(Math.random() * cap) + 1);
      if (ticks >= 12) {
        window.clearInterval(timer);
        setPickedRoll(Math.floor(Math.random() * cap) + 1);
        setRolling(false);
      }
    }, 65);
  };

  return (
    <div
      className="no-print fixed inset-0 z-[70] bg-[#0b1d3a]/95 backdrop-blur-2xl flex flex-col text-zinc-100 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Smartboard Oral Viva and Rapid-Fire Mode"
    >
      {/* Top Smartboard Bar */}
      <div className="px-5 sm:px-8 py-4 border-b border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-3 bg-[#0D0E14]/90">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#B8893A]/20 border border-[#B8893A]/45 text-amber-200 whitespace-nowrap">
            🎤 Viva / Smartboard Mode
          </span>
          <span className="text-xs sm:text-sm text-slate-300 truncate">
            Class {paper.header.classLevel} · {paper.header.examTitle}
          </span>
        </div>

        {/* Random Roll No Picker */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.06] border border-[#8fd5f1]/20 text-xs">
            <span className="text-slate-300">Roll 1–</span>
            <input
              type="number"
              min={2}
              max={60}
              value={maxRoll}
              onChange={(e) => setMaxRoll(Math.max(2, Math.min(60, Number(e.target.value) || 40)))}
              aria-label="Maximum roll number"
              className="w-11 bg-transparent text-zinc-100 font-mono font-bold text-center focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleRollPick}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-100 cursor-pointer transition-all active:scale-95"
          >
            <Dices className={`w-4 h-4 ${rolling ? 'animate-spin' : ''}`} />
            {pickedRoll !== null ? `🎲 Roll No. ${pickedRoll}` : '🎲 Pick Random Roll No.'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/[0.06] border border-[#8fd5f1]/20 text-slate-200 hover:text-white hover:bg-white/[0.12] cursor-pointer"
            aria-label="Exit Smartboard Mode"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Flashcard Stage */}
      <div className="flex-1 flex flex-col items-center justify-center p-5 sm:p-10 overflow-y-auto">
        {!currentQ ? (
          <div className="text-slate-300 text-lg">
            No questions in this paper yet. Add or generate questions first.
          </div>
        ) : (
          <div className="w-full max-w-4xl rounded-3xl bg-[#13284c]/90 border border-[#8fd5f1]/20 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.8)] p-6 sm:p-10 space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-white/[0.08] border border-[#8fd5f1]/20 text-zinc-200">
                  Question {safeIdx + 1} / {questions.length}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/[0.05] border border-[#8fd5f1]/16 text-slate-300">
                  Section {currentQ.section}
                </span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-400/35 text-amber-200">
                {currentQ.marks} Mark{currentQ.marks > 1 ? 's' : ''}
              </span>
            </div>

            <div className="text-2xl sm:text-3xl lg:text-4xl font-semibold leading-snug text-zinc-50 whitespace-pre-wrap">
              {currentQ.text}
            </div>

            {currentQ.textSecondary && (
              <div className="devanagari-text text-xl sm:text-2xl text-slate-200 leading-relaxed">
                {currentQ.textSecondary}
              </div>
            )}

            {currentQ.options && currentQ.options.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {currentQ.options.map((opt, i) => (
                  <div
                    key={i}
                    className="px-4 py-3 rounded-2xl bg-white/[0.05] border border-[#8fd5f1]/16 text-lg sm:text-xl text-zinc-200"
                  >
                    <span className="font-bold text-amber-300 mr-2">
                      ({String.fromCharCode(97 + i)})
                    </span>
                    {opt}
                  </div>
                ))}
              </div>
            )}

            {/* Answer Reveal Card */}
            {showAnswer && (
              <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 p-5 space-y-2 animate-modal-in">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Answer Key
                </div>
                <div className="text-xl sm:text-2xl font-semibold text-emerald-100 whitespace-pre-wrap">
                  {currentQ.answer}
                </div>
                {currentQ.markingScheme && currentQ.markingScheme.length > 0 && (
                  <div className="text-sm text-emerald-200/85 pt-2 border-t border-emerald-400/20">
                    Key points: {currentQ.markingScheme.join(' · ')}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="px-5 sm:px-8 py-4 border-t border-[#8fd5f1]/16 bg-[#0D0E14]/90 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={questions.length <= 1}
          onClick={() => {
            setShowAnswer(false);
            setIndex((prev) => (prev - 1 + questions.length) % questions.length);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-white/[0.07] hover:bg-white/[0.12] border border-[#8fd5f1]/20 text-zinc-100 disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <button
          type="button"
          onClick={() => setShowAnswer((s) => !s)}
          className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold cursor-pointer transition-all active:scale-95 ${
            showAnswer
              ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-200'
              : 'accent-btn-primary'
          }`}
        >
          {showAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {showAnswer ? 'Hide Answer' : '👁️ Reveal Answer'}
        </button>

        <button
          type="button"
          disabled={questions.length <= 1}
          onClick={() => {
            setShowAnswer(false);
            setIndex((prev) => (prev + 1) % questions.length);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-white/[0.07] hover:bg-white/[0.12] border border-[#8fd5f1]/20 text-zinc-100 disabled:opacity-40 cursor-pointer"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
