import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Camera,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AISettings, ExamPaperState } from '../types/exam';
import { prepareHandwrittenImage } from '../utils/dailyUpdateScanner';
import {
  gradeHandwrittenAnswerSheet,
  type GradedSheetReport,
} from '../utils/v3Tools';

interface AnswerSheetGraderModalProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaperState;
  aiSettings: AISettings;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

interface UploadedPage {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  dataUrl: string;
}

export const AnswerSheetGraderModal: React.FC<AnswerSheetGraderModalProps> = ({
  open,
  onClose,
  paper,
  aiSettings,
  onShowToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const slipRef = useRef<HTMLDivElement | null>(null);

  const [studentName, setStudentName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [pages, setPages] = useState<UploadedPage[]>([]);
  const [grading, setGrading] = useState(false);
  const [report, setReport] = useState<GradedSheetReport | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  if (!open) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const added: UploadedPage[] = [];
    for (const file of files) {
      try {
        const prepared = await prepareHandwrittenImage(file);
        added.push({
          id: `pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name || 'answer-sheet.jpg',
          mimeType: prepared.mimeType,
          base64: prepared.base64,
          dataUrl: prepared.dataUrl,
        });
      } catch (err) {
        onShowToast(
          err instanceof Error ? err.message : `Could not read ${file.name}.`,
          'error'
        );
      }
    }
    if (added.length > 0) {
      setPages((prev) => [...prev, ...added].slice(0, 6));
      setReport(null);
    }
  };

  const handleEvaluate = async () => {
    setGrading(true);
    try {
      const result = await gradeHandwrittenAnswerSheet({
        paper,
        attachments: pages.map((p) => ({
          name: p.name,
          mimeType: p.mimeType,
          base64: p.base64,
        })),
        studentName,
        rollNo,
        aiSettings,
      });
      setReport(result);
      onShowToast(
        result.usedOfflineFallback
          ? 'Prepared editable rubric slip (Offline CBSE Bank mode).'
          : `Graded ${result.items.length} question(s) — Score: ${result.totalAwarded}/${result.totalMax}`,
        result.usedOfflineFallback ? 'neutral' : 'success'
      );
    } finally {
      setGrading(false);
    }
  };

  const handleMarkAdjust = (idx: number, rawVal: string) => {
    if (!report) return;
    const item = report.items[idx];
    const parsed = Math.max(0, Math.min(item.maxMarks, Number(rawVal) || 0));
    const nextItems = report.items.map((it, i) =>
      i === idx
        ? {
            ...it,
            awardedMarks: parsed,
            status:
              parsed >= it.maxMarks
                ? ('correct' as const)
                : parsed > 0
                  ? ('partial' as const)
                  : ('incorrect' as const),
          }
        : it
    );
    const totalAwarded = Number(nextItems.reduce((s, r) => s + r.awardedMarks, 0).toFixed(1));
    const pct = report.totalMax > 0 ? Math.round((totalAwarded / report.totalMax) * 100) : 0;
    const grade =
      pct >= 91 ? 'A1' : pct >= 81 ? 'A2' : pct >= 71 ? 'B1' : pct >= 61 ? 'B2' : pct >= 51 ? 'C1' : pct >= 41 ? 'C2' : pct >= 33 ? 'D' : 'E';
    setReport({ ...report, items: nextItems, totalAwarded, percentage: pct, grade });
  };

  const handleDownloadPng = async () => {
    if (!slipRef.current || !report) return;
    setExportingPng(true);
    try {
      const dataUrl = await toPng(slipRef.current, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `feedback-slip-${(report.studentName || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
      onShowToast('Downloaded Student Feedback Slip PNG', 'success');
    } catch {
      onShowToast('Could not export slip PNG. Try Print Slip instead.', 'error');
    } finally {
      setExportingPng(false);
    }
  };

  const handlePrintSlip = () => {
    if (!slipRef.current) return;
    const html = slipRef.current.outerHTML;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`<!doctype html><html><head><title>Student Feedback Slip</title><style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 18px; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; }
        input { border: none; font-weight: 700; width: 42px; text-align: center; }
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
      aria-label="AI Handwritten Answer Sheet Grader"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex items-center justify-between gap-3 bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              📝 AI Handwritten Answer Sheet Grader
            </h2>
            <p className="text-[11.5px] text-slate-300 mt-0.5">
              Evaluates student answer photos against your active Answer Key ({paper.questions.length} Qs)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close grader"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto studio-scroll space-y-4 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Student Name (Optional — auto-detects from sheet)
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl accent-focus"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Roll No.
              </label>
              <input
                type="text"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="e.g., 14"
                className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl accent-focus"
              />
            </div>
          </div>

          {/* Photo Upload */}
          <div className="rounded-xl border border-dashed border-white/15 bg-[#0e1f3d]/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-200">
                Upload or snap up to 6 pages of the student&apos;s handwritten sheet.
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Upload / Snap Photo
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleUpload}
              />
            </div>

            {pages.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {pages.map((pg, idx) => (
                  <div
                    key={pg.id}
                    className="relative group rounded-lg overflow-hidden border border-[#8fd5f1]/20 bg-black/40 aspect-[3/4]"
                  >
                    <img
                      src={pg.dataUrl}
                      alt={`Page ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 text-[9.5px] font-mono bg-black/75 text-zinc-100 px-1.5 py-0.5 rounded">
                      P{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPages((prev) => prev.filter((p) => p.id !== pg.id))}
                      aria-label={`Remove page ${idx + 1}`}
                      className="absolute top-1 right-1 p-1 rounded bg-black/75 text-rose-300 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={grading || paper.questions.length === 0}
              onClick={handleEvaluate}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-50 cursor-pointer"
            >
              {grading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {grading
                ? 'Evaluating Handwritten Sheet Against Answer Key…'
                : pages.length > 0
                  ? `Grade ${pages.length} Uploaded Page${pages.length === 1 ? '' : 's'} with AI Vision`
                  : 'Open Editable Rubric Slip (or Upload Photo First)'}
            </button>
          </div>

          {/* Printable Feedback Slip */}
          {report && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>
                    {report.usedOfflineFallback
                      ? 'Offline Rubric Slip Ready — click any awarded mark to adjust.'
                      : 'AI Vision Evaluation Complete — adjust any mark inline before printing.'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={exportingPng}
                    onClick={handleDownloadPng}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:bg-white/[0.12] cursor-pointer"
                  >
                    {exportingPng ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    Export PNG
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintSlip}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Feedback Slip
                  </button>
                </div>
              </div>

              <div
                ref={slipRef}
                className="bg-white text-slate-900 rounded-xl p-5 border border-slate-300 shadow-lg space-y-3"
              >
                <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {paper.header.schoolName}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Student Evaluation &amp; Feedback Slip
                    </h3>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Class {paper.header.classLevel} · {paper.header.examTitle} · {paper.header.dateLabel}
                    </div>
                  </div>
                  <div className="text-right border border-slate-900 rounded-lg px-3 py-1.5 bg-slate-50 shrink-0">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Score</div>
                    <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                      {report.totalAwarded} / {report.totalMax}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700">
                      {report.percentage}% · Grade {report.grade}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 text-xs text-slate-800">
                  <div>
                    <span className="font-semibold">Student:</span> {report.studentName}
                  </div>
                  <div>
                    <span className="font-semibold">Roll No.:</span> {report.rollNo}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-1.5 w-10">Q#</th>
                        <th className="border border-slate-300 px-2 py-1.5">Question &amp; Feedback</th>
                        <th className="border border-slate-300 px-2 py-1.5">Missing Keywords / Steps</th>
                        <th className="border border-slate-300 px-2 py-1.5 w-24 text-center">Marks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.items.map((it, idx) => (
                        <tr key={`${it.questionNumber}-${idx}`}>
                          <td className="border border-slate-300 px-2 py-1.5 font-bold text-center">
                            Q{it.questionNumber}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5">
                            <div className="font-semibold text-slate-800">{it.questionSnippet}</div>
                            <div className="text-[11px] text-slate-600 mt-0.5">{it.remark}</div>
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-[11px] text-amber-900">
                            {it.missingKeywords.length > 0 ? it.missingKeywords.join(', ') : '—'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center whitespace-nowrap">
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              max={it.maxMarks}
                              value={it.awardedMarks}
                              onChange={(e) => handleMarkAdjust(idx, e.target.value)}
                              className="w-11 px-1 py-0.5 text-center font-bold border border-slate-300 rounded bg-slate-50 text-slate-900"
                            />
                            <span className="text-slate-600 font-medium"> / {it.maxMarks}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1.5">
                  <div>
                    <span className="font-bold text-slate-900">Examiner&apos;s Remark:</span>{' '}
                    <span className="text-slate-700">{report.overallRemark}</span>
                  </div>
                  {report.strengths.length > 0 && (
                    <div className="text-[11px] text-emerald-800">
                      <span className="font-bold">Strengths:</span> {report.strengths.join(' · ')}
                    </div>
                  )}
                  {report.improvements.length > 0 && (
                    <div className="text-[11px] text-amber-900">
                      <span className="font-bold">Focus Areas:</span> {report.improvements.join(' · ')}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 text-[11px] text-slate-600">
                  <span>Teacher&apos;s Signature: ____________________</span>
                  <span>Parent&apos;s Signature: ____________________</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
