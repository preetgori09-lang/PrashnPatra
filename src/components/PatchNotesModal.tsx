import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  APP_VERSION,
  DISMISSED_VERSION_KEY,
  PATCH_NOTES,
} from '../data/patchNotes';

interface PatchNotesModalProps {
  open: boolean;
  onClose: () => void;
}

const ACCENT_STYLES: Record<string, string> = {
  emerald: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200',
  amber: 'bg-amber-500/15 border-amber-400/30 text-amber-200',
  indigo: 'bg-indigo-500/15 border-indigo-400/30 text-indigo-200',
  sky: 'bg-sky-500/15 border-sky-400/30 text-sky-200',
  violet: 'bg-violet-500/15 border-violet-400/30 text-violet-200',
};

export const PatchNotesModal: React.FC<PatchNotesModalProps> = ({ open, onClose }) => {
  const [dontShowNextTime, setDontShowNextTime] = useState(true);
  const latest = PATCH_NOTES[0];

  if (!open || !latest) return null;

  const handleClose = () => {
    if (dontShowNextTime) {
      try {
        localStorage.setItem(DISMISSED_VERSION_KEY, APP_VERSION);
      } catch {
        // ignore storage quota errors
      }
    }
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`What's New in PrashnPatra ${APP_VERSION}`}
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl bg-[#13284c]/95 backdrop-blur-2xl border border-white/15 shadow-[0_28px_90px_-20px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#8fd5f1]/16 bg-[#0b1d3a]/75 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-[#B8893A]/20 border border-[#B8893A]/45 text-amber-200">
              <Sparkles className="w-3 h-3" />
              <span>{APP_VERSION} · {latest.date}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-zinc-50 leading-tight">
              ✨ What&apos;s New in PrashnPatra
            </h2>
            <p className="text-xs text-slate-300">
              <span className="font-semibold text-zinc-200">{latest.title}</span> — {latest.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close release notes"
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Release Notes */}
        <div className="px-5 sm:px-6 py-4 overflow-y-auto studio-scroll space-y-3 flex-1">
          {latest.categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl bg-white/[0.04] border border-[#8fd5f1]/16 p-3.5 flex items-start gap-3"
            >
              <span
                className={`w-9 h-9 rounded-xl border flex items-center justify-center text-base shrink-0 ${
                  ACCENT_STYLES[cat.accent] || ACCENT_STYLES.indigo
                }`}
                aria-hidden="true"
              >
                {cat.icon}
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="text-xs sm:text-[13px] font-bold text-zinc-100">{cat.title}</h3>
                <p className="text-[11.5px] sm:text-xs text-slate-200 leading-relaxed">
                  {cat.summary}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[#8fd5f1]/16 bg-[#0b1d3a]/75 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowNextTime}
              onChange={(e) => setDontShowNextTime(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-white/25 accent-[#5b7cf0]"
            />
            <span>Don&apos;t show next time for this update ({APP_VERSION})</span>
          </label>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-[#5b7cf0] text-white hover:bg-[#4a6be0] transition-colors cursor-pointer active:scale-[0.98]"
          >
            Let&apos;s Go →
          </button>
        </div>
      </div>
    </div>
  );
};
