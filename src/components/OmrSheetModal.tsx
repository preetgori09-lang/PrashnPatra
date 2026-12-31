import React, { useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { ExamPaperState } from '../types/exam';

interface OmrSheetModalProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaperState;
}

export const OmrSheetModal: React.FC<OmrSheetModalProps> = ({ open, onClose, paper }) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const detectedMcqs = paper.questions.filter(
    (q) => q.kind === 'mcq' || (q.options && q.options.length > 0)
  ).length;
  const [mcqCount, setMcqCount] = useState(Math.max(1, detectedMcqs || 10));

  if (!open) return null;

  const actualCount = Math.max(1, Math.min(100, mcqCount));
  const numbers = Array.from({ length: actualCount }, (_, i) => i + 1);
  const cols = actualCount <= 20 ? 1 : actualCount <= 40 ? 2 : 3;
  const perCol = Math.ceil(actualCount / cols);
  const columns = Array.from({ length: cols }, (_, c) =>
    numbers.slice(c * perCol, (c + 1) * perCol)
  );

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
      doc.write(`<!doctype html><html><head><title>OMR Answer Sheet</title><style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 10mm; color: #000; background: #fff; }
        .bubble { display: inline-flex; width: 20px; height: 20px; border: 1.5px solid #000; border-radius: 999px; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; }
        .roll-box { display: inline-block; width: 22px; height: 24px; border: 1.5px solid #000; margin-right: 2px; }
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
      aria-label="1-Click OMR Answer Sheet Generator"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-3 bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              🔘 1-Click OMR Answer Sheet Generator
            </h2>
            <p className="text-[11.5px] text-slate-300">
              Crisp black-and-white A4 bubble sheet matched to your {detectedMcqs} MCQ(s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-slate-200 flex items-center gap-1.5">
              MCQs:
              <input
                type="number"
                min={1}
                max={100}
                value={mcqCount}
                onChange={(e) => setMcqCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                className="w-14 px-2 py-1 rounded-lg bg-[#0e1f3d] border border-white/15 text-zinc-100 font-mono text-xs text-center"
              />
            </label>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print A4 OMR
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
              aria-label="Close OMR sheet"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll flex-1">
          <div
            ref={sheetRef}
            className="bg-white text-black border-2 border-black p-6 mx-auto max-w-[210mm] space-y-5"
          >
            <div className="text-center border-b-2 border-black pb-3">
              <div className="text-lg font-extrabold uppercase tracking-wide">
                {paper.header.schoolName}
              </div>
              <div className="text-sm font-bold mt-0.5">
                OMR RESPONSE SHEET — {paper.header.examTitle}
              </div>
              <div className="text-xs mt-0.5">
                Class {paper.header.classLevel} · {paper.header.board} · Date: {paper.header.dateLabel} · Total MCQs: {actualCount}
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-4 border border-black p-3 text-xs">
              <div className="space-y-2 flex-1 min-w-[220px]">
                <div><strong>Student Name:</strong> __________________________________</div>
                <div><strong>Class / Div:</strong> ______________ &nbsp; <strong>Date:</strong> _____________</div>
                <div className="pt-1 flex items-center gap-2">
                  <strong>Question Paper Set:</strong>
                  {(['A', 'B', 'C'] as const).map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 font-bold">
                      <span className="bubble inline-flex w-5 h-5 border-[1.5px] border-black rounded-full items-center justify-center text-[10px]">
                        {s}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-[11px] mb-1">ROLL NUMBER</div>
                <div className="flex gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="roll-box inline-block w-6 h-7 border-[1.5px] border-black" />
                  ))}
                </div>
                <div className="text-[9.5px] mt-1">Fill bubbles fully with black/blue pen.</div>
              </div>
            </div>

            <div
              className={`grid gap-6 ${
                cols === 1 ? 'grid-cols-1 max-w-xs mx-auto' : cols === 2 ? 'grid-cols-2' : 'grid-cols-3'
              }`}
            >
              {columns.map((col, cIdx) => (
                <div key={cIdx} className="border border-black p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold border-b border-black pb-1 mb-1">
                    <span>Q#</span>
                    <span className="flex gap-2.5 pr-1">
                      <span>A</span><span>B</span><span>C</span><span>D</span>
                    </span>
                  </div>
                  {col.map((num) => (
                    <div key={num} className="flex items-center justify-between text-xs py-0.5">
                      <span className="font-bold tabular-nums w-7">{String(num).padStart(2, '0')}.</span>
                      <div className="flex gap-2">
                        {(['A', 'B', 'C', 'D'] as const).map((opt) => (
                          <span
                            key={opt}
                            className="bubble inline-flex w-5 h-5 border-[1.5px] border-black rounded-full items-center justify-center text-[10px] font-bold"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="border-t border-black pt-4 flex items-center justify-between text-xs">
              <span><strong>Student Signature:</strong> ______________________</span>
              <span><strong>Invigilator Signature:</strong> ______________________</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
