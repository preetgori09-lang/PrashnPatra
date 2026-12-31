import React from 'react';
import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react';
import type { ExamPaperState } from '../types/exam';
import { auditPaperForHod } from '../utils/practicalTools';

interface HodAuditModalProps {
  open: boolean;
  onClose: () => void;
  paper: ExamPaperState;
}

export const HodAuditModal: React.FC<HodAuditModalProps> = ({ open, onClose, paper }) => {
  if (!open) return null;
  const report = auditPaperForHod(paper);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="HOD Pre-Check Paper Auditor"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#13284c]/95 border border-[#8fd5f1]/20 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#8fd5f1]/16 flex items-center justify-between bg-[#0b1d3a]/80">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-100">
              🔍 HOD Pre-Check Paper Auditor
            </h2>
            <p className="text-[11.5px] text-slate-300">
              {report.totalQuestions} Qs · {report.totalMarks} Marks · {report.mcqCount} MCQs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close HOD Pre-Check"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-[#8fd5f1]/16 px-4 py-3">
            <div>
              <div className="text-xs font-semibold text-slate-300">Audit Readiness Score</div>
              <div className="text-2xl font-black text-zinc-100 tabular-nums">
                {report.overallScore}%
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                {report.passCount} Pass
              </span>
              {report.warnCount > 0 && (
                <span className="px-2 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                  {report.warnCount} Review
                </span>
              )}
              {report.failCount > 0 && (
                <span className="px-2 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-400/30">
                  {report.failCount} Fix
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {report.checks.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl bg-[#0e1f3d]/70 border border-[#8fd5f1]/16 px-3.5 py-2.5 text-xs"
              >
                {item.status === 'pass' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : item.status === 'warn' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-100">{item.label}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
