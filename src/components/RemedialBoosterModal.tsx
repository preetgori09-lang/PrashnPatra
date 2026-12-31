import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Printer, Sparkles, X } from 'lucide-react';
import type { AISettings, ExamPaperState } from '../types/exam';
import {
  generateRemedialBoosterSheet,
  type RemedialBoosterSheet,
} from '../utils/practicalTools';

interface RemedialBoosterModalProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaperState;
  aiSettings: AISettings;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const RemedialBoosterModal: React.FC<RemedialBoosterModalProps> = ({
  open,
  onClose,
  paper,
  aiSettings,
  onShowToast,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [sheet, setSheet] = useState<RemedialBoosterSheet | null>(null);

  if (!open) return null;

  const handleGenerate = async () => {
    setLoading(true);
    setShowAnswers(false);
    try {
      const res = await generateRemedialBoosterSheet({ paper, aiSettings });
      setSheet(res);
      onShowToast(
        res.usedOfflineFallback
          ? 'Remedial booster worksheet ready (Offline CBSE Bank).'
          : 'Generated hint-assisted Remedial Booster Worksheet!',
        res.usedOfflineFallback ? 'neutral' : 'success'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!sheetRef.current) return;
    const html = sheetRef.current.outerHTML;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!doctype html><html><head><title>Remedial Booster Worksheet</title><style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 14mm; color: #0f172a; }
        .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; page-break-inside: avoid; }
        @media print { body { margin: 10mm; } }
      </style></head><body>${html}</body></html>`);
      doc.close();
      iframe.contentWindow?.focus();
      setTimeout(() => {
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 800);
      }, 200);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Remedial Booster Worksheet Generator"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex items-center justify-between gap-3 bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              🌱 Remedial Booster Worksheet
            </h2>
            <p className="text-[11.5px] text-slate-300">
              Scaffolded, hint-assisted practice sheet tailored for slow learners
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close remedial sheet"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4 flex-1">
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading
              ? 'Building Scaffolded Revision Sheet…'
              : `Create Remedial Booster Sheet (${paper.chapterFocus || 'Active Chapter'})`}
          </button>

          {sheet && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAnswers((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:bg-white/[0.12] cursor-pointer"
                >
                  {showAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showAnswers ? 'Hide Answer Key' : 'Show Answer Key'}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print A4 Sheet
                </button>
              </div>

              <div
                ref={sheetRef}
                className="bg-white text-slate-900 rounded-xl p-6 border border-slate-300 shadow-lg space-y-3.5"
              >
                <div className="text-center border-b-2 border-emerald-700 pb-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {paper.header.schoolName}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">{sheet.title}</h3>
                  <div className="text-xs text-slate-600">{sheet.subtitle}</div>
                </div>

                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 font-medium">
                  💚 {sheet.encouragementNote}
                </div>

                <div className="flex flex-wrap gap-6 text-xs text-slate-700 pb-1 border-b border-dashed border-slate-300">
                  <span>Name: _____________________</span>
                  <span>Roll No.: ______</span>
                  <span>Date: {paper.header.dateLabel}</span>
                </div>

                <div className="space-y-3">
                  {sheet.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="card border border-slate-300 rounded-lg p-3 space-y-1.5"
                    >
                      <div className="text-sm font-bold text-slate-900">
                        {idx + 1}. {it.question}
                      </div>
                      <div className="text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                        <strong>Hint:</strong> {it.hint}
                      </div>
                      <div className="text-xs text-slate-700 pt-1">
                        <strong>Starter:</strong> {it.starterFrame}
                      </div>
                      {showAnswers && (
                        <div className="text-xs font-semibold text-emerald-700 pt-1 border-t border-slate-200">
                          Answer: {it.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
