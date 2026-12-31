import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Download, Loader2, Printer, Sparkles, X } from 'lucide-react';
import type { AISettings, ExamPaperState } from '../types/exam';
import {
  generateRevisionCheatSheet,
  type RevisionCheatSheet,
} from '../utils/practicalTools';

interface RevisionCheatSheetModalProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaperState;
  aiSettings: AISettings;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const RevisionCheatSheetModal: React.FC<RevisionCheatSheetModalProps> = ({
  open,
  onClose,
  paper,
  aiSettings,
  onShowToast,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [cheatSheet, setCheatSheet] = useState<RevisionCheatSheet | null>(null);

  if (!open) return null;

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await generateRevisionCheatSheet({ paper, aiSettings });
      setCheatSheet(res);
      onShowToast(
        res.usedOfflineFallback
          ? '1-page revision cheat-sheet ready (Offline CBSE Bank).'
          : 'Generated 1-Page Student Revision Cheat-Sheet!',
        res.usedOfflineFallback ? 'neutral' : 'success'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!sheetRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(sheetRef.current, {
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `revision-cheat-sheet-class-${paper.header.classLevel}.png`;
      a.click();
      onShowToast('Downloaded Revision Cheat-Sheet PNG!', 'success');
    } catch {
      onShowToast('Could not export PNG. Use Print / Save PDF instead.', 'error');
    } finally {
      setExporting(false);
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
      doc.write(`<!doctype html><html><head><title>1-Page Revision Sheet</title><style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 12mm; color: #0f172a; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .box { border: 1.5px solid #1e293b; border-radius: 8px; padding: 10px 12px; page-break-inside: avoid; }
        @media print { body { margin: 8mm; } }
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
      aria-label="1-Page Student Revision Cheat-Sheet"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex items-center justify-between bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              ⚡ 1-Page Student Revision Cheat-Sheet
            </h2>
            <p className="text-[11.5px] text-slate-300">
              Formulas, definitions, dates &amp; accounting rules — exportable as A4 PDF or PNG
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close cheat-sheet"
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
              ? 'Summarizing Chapter Essentials…'
              : `Generate 1-Page Revision Sheet (${paper.chapterFocus || 'Active Chapter'})`}
          </button>

          {cheatSheet && (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleDownloadPng}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:bg-white/[0.12] cursor-pointer"
                >
                  {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  Export PNG
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print A4 / Save PDF
                </button>
              </div>

              <div
                ref={sheetRef}
                className="bg-white text-slate-900 rounded-xl p-6 border-2 border-slate-900 shadow-lg space-y-4"
              >
                <div className="text-center border-b-2 border-slate-900 pb-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {paper.header.schoolName} · {paper.header.board}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {cheatSheet.title}
                  </h3>
                  <div className="text-xs font-semibold text-indigo-800 mt-0.5">
                    Chapter: {cheatSheet.chapter}
                  </div>
                </div>

                <div className="grid2 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="box border border-slate-800 rounded-lg p-3 space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-1">
                      📖 Key Definitions
                    </div>
                    <ul className="space-y-1.5 text-xs">
                      {cheatSheet.keyDefinitions.map((d, i) => (
                        <li key={i}>
                          <strong className="text-slate-900">{d.term}:</strong>{' '}
                          <span className="text-slate-700">{d.meaning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="box border border-slate-800 rounded-lg p-3 space-y-2 bg-slate-50">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-1">
                      ∑ Formulas / Rules / Golden Entries
                    </div>
                    <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-800 font-medium">
                      {cheatSheet.formulasOrRules.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="box border border-slate-800 rounded-lg p-3 space-y-2">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-slate-900 border-b border-slate-300 pb-1">
                      📌 Must-Remember Facts &amp; Dates
                    </div>
                    <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-700">
                      {cheatSheet.importantDatesOrFacts.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="box border border-emerald-700 rounded-lg p-3 space-y-2 bg-emerald-50">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-900 border-b border-emerald-200 pb-1">
                      💡 Exam-Hall Scoring Tips
                    </div>
                    <ul className="list-disc list-inside space-y-1.5 text-xs text-emerald-950">
                      {cheatSheet.quickTips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
