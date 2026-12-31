import React, { useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Printer, Sparkles, X } from 'lucide-react';
import { getSubjectsForGradeAndStream, inferStreamForSubject } from '../data/boards';
import type { AISettings, SubjectKey } from '../types/exam';
import {
  generateProxyWorksheet,
  type ProxyActivityType,
  type ProxyWorksheetData,
} from '../utils/v3Tools';

interface ProxyWorksheetModalProps {
  open: boolean;
  onClose: () => void;
  defaultClassLevel: number;
  defaultSubject: SubjectKey;
  schoolName: string;
  aiSettings: AISettings;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const ProxyWorksheetModal: React.FC<ProxyWorksheetModalProps> = ({
  open,
  onClose,
  defaultClassLevel,
  defaultSubject,
  schoolName,
  aiSettings,
  onShowToast,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [classLevel, setClassLevel] = useState(defaultClassLevel);
  const [subject, setSubject] = useState<SubjectKey>(defaultSubject);
  const [activityType, setActivityType] = useState<ProxyActivityType>('riddles');
  const [generating, setGenerating] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [worksheet, setWorksheet] = useState<ProxyWorksheetData | null>(null);

  if (!open) return null;

  const availableSubjects = getSubjectsForGradeAndStream(
    classLevel,
    classLevel >= 11 ? inferStreamForSubject(subject) : undefined
  );

  const handleGenerate = async () => {
    setGenerating(true);
    setShowAnswers(false);
    try {
      const validSubject = availableSubjects.some((s) => s.key === subject)
        ? subject
        : availableSubjects[0]?.key || subject;
      const data = await generateProxyWorksheet({
        classLevel,
        subject: validSubject,
        activityType,
        aiSettings,
      });
      setWorksheet(data);
      onShowToast(
        data.usedOfflineFallback
          ? 'Emergency worksheet ready (Offline CBSE Bank).'
          : 'Generated 15-minute Proxy Period worksheet!',
        data.usedOfflineFallback ? 'neutral' : 'success'
      );
    } finally {
      setGenerating(false);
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
      doc.write(`<!doctype html><html><head><title>Proxy Period Worksheet</title><style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 16mm; color: #0f172a; }
        h3 { margin: 0 0 4px; }
        .item { margin-bottom: 14px; padding-bottom: 8px; border-bottom: 1px dashed #cbd5e1; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
        th, td { border: 1px solid #334155; padding: 6px 10px; text-align: left; }
        .write-line { border-bottom: 1px dotted #94a3b8; height: 22px; margin-top: 6px; }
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
      aria-label="Proxy Period Emergency Worksheet Generator"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex items-center justify-between gap-3 bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              🚨 Proxy Period Mode — 5-Minute Emergency Worksheet
            </h2>
            <p className="text-[11.5px] text-slate-300 mt-0.5">
              Instant 15-minute engaging activity ready to project or print in 1 click
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close proxy worksheet modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Class
              </label>
              <select
                value={classLevel}
                onChange={(e) => {
                  const lvl = Number(e.target.value);
                  setClassLevel(lvl);
                  const allowed = getSubjectsForGradeAndStream(lvl);
                  if (!allowed.some((s) => s.key === subject) && allowed[0]) {
                    setSubject(allowed[0].key);
                  }
                }}
                className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl accent-focus [color-scheme:dark]"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((c) => (
                  <option key={c} value={c} className="bg-[#0e1f3d] text-zinc-100">
                    Class {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={
                  availableSubjects.some((s) => s.key === subject)
                    ? subject
                    : availableSubjects[0]?.key || subject
                }
                onChange={(e) => setSubject(e.target.value as SubjectKey)}
                className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl accent-focus [color-scheme:dark]"
              >
                {availableSubjects.map((s) => (
                  <option key={s.key} value={s.key} className="bg-[#0e1f3d] text-zinc-100">
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Activity Type
              </label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as ProxyActivityType)}
                className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl accent-focus [color-scheme:dark]"
              >
                <option value="riddles" className="bg-[#0e1f3d] text-zinc-100">
                  Brain Teasers &amp; Riddles
                </option>
                <option value="revision_quiz" className="bg-[#0e1f3d] text-zinc-100">
                  Quick Revision Quiz
                </option>
                <option value="word_scramble" className="bg-[#0e1f3d] text-zinc-100">
                  Word Scramble &amp; Match
                </option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-50 cursor-pointer"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {generating ? 'Generating Emergency Worksheet…' : 'Generate 15-Minute Worksheet'}
          </button>

          {worksheet && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAnswers((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:bg-white/[0.12] cursor-pointer"
                >
                  {showAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showAnswers ? 'Hide Answers' : 'Show Answers'}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Worksheet (1-Click)
                </button>
              </div>

              <div
                ref={sheetRef}
                className="bg-white text-slate-900 rounded-xl p-6 border border-slate-300 shadow-lg space-y-4"
              >
                <div className="text-center border-b-2 border-slate-900 pb-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {schoolName}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {worksheet.title}
                  </h3>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {worksheet.subtitle} · Time: {worksheet.durationMinutes} Minutes
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 text-xs text-slate-700 pb-2 border-b border-dashed border-slate-300">
                  <span>Name: _______________________</span>
                  <span>Roll No.: _______</span>
                  <span>Div.: _____</span>
                </div>

                <div className="space-y-3">
                  {worksheet.items.map((item, i) => (
                    <div key={i} className="item pb-2.5 border-b border-dashed border-slate-200">
                      <div className="text-sm font-semibold text-slate-900">
                        {i + 1}. {item.prompt}
                      </div>
                      {item.hint && (
                        <div className="text-[11.5px] italic text-slate-500 mt-0.5">
                          Hint: {item.hint}
                        </div>
                      )}
                      {showAnswers ? (
                        <div className="text-xs font-semibold text-emerald-700 mt-1">
                          Answer: {item.answer}
                        </div>
                      ) : (
                        <div className="write-line border-b border-dotted border-slate-400 h-5 mt-1" />
                      )}
                    </div>
                  ))}
                </div>

                {worksheet.matchPairs && worksheet.matchPairs.length > 0 && (
                  <div className="pt-1">
                    <div className="text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
                      Match the Column
                    </div>
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-400 px-2.5 py-1.5">Column A</th>
                          <th className="border border-slate-400 px-2.5 py-1.5 w-16 text-center">Match</th>
                          <th className="border border-slate-400 px-2.5 py-1.5">Column B</th>
                        </tr>
                      </thead>
                      <tbody>
                        {worksheet.matchPairs.map((pair, idx) => (
                          <tr key={idx}>
                            <td className="border border-slate-400 px-2.5 py-1.5 font-semibold">
                              {idx + 1}. {pair.left}
                            </td>
                            <td className="border border-slate-400 px-2.5 py-1.5 text-center font-mono">
                              {showAnswers ? String.fromCharCode(65 + idx) : '(   )'}
                            </td>
                            <td className="border border-slate-400 px-2.5 py-1.5">
                              {String.fromCharCode(65 + idx)}. {pair.right}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-950">
                  <span className="font-bold">⭐ Bonus Challenge:</span> {worksheet.bonusChallenge}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
