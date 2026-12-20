import React from 'react';
import { Database, EyeOff, Lock, ServerOff, ShieldCheck, X } from 'lucide-react';

interface PrivacyGuaranteeModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyGuaranteeModal: React.FC<PrivacyGuaranteeModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060B]/80 backdrop-blur-md p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-guarantee-title"
      onClick={onClose}
    >
      <div
        data-spotlight=""
        className="spotlight-card w-full max-w-lg text-slate-100 rounded-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#070A11]/65">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-emerald-400" />
            </span>
            <div>
              <h2
                id="privacy-guarantee-title"
                className="font-editorial text-2xl font-normal text-slate-50 leading-tight"
              >
                Teacher Privacy &amp; Data Guarantee
              </h2>
              <p className="text-[11px] text-emerald-300 font-medium">
                100% Private &amp; Local Architecture
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Close privacy notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 p-6 space-y-3.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#070A11]/75 border border-white/[0.08]">
            <Database className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-100">
                100% Local in Your Browser (IndexedDB)
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                All generated exam papers, visual lesson plans, daily updates, and question banks stay strictly on your own device inside your browser&apos;s IndexedDB storage.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#070A11]/75 border border-white/[0.08]">
            <ServerOff className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-100">
                Zero Papers Stored on Developer Servers
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Zero papers, answer keys, notes, or handwritten register photos are ever uploaded to or stored on the developer&apos;s servers.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#070A11]/75 border border-white/[0.08]">
            <ShieldCheck className="w-4 h-4 accent-text shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-100">
                Direct Encrypted HTTPS to Google AI
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                When you choose AI Power or Handwriting Scan, requests travel directly from your browser over encrypted HTTPS to Google&apos;s API using your own key.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#070A11]/75 border border-white/[0.08]">
            <EyeOff className="w-4 h-4 accent-text shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-100">
                Staffroom Blur (Alt+H) &amp; Confidential Zero-Save Mode
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Press <kbd className="font-mono px-1 py-0.5 text-[10px] rounded bg-slate-900 border border-slate-700 text-slate-200">Alt+H</kbd> anytime to blur the preview sheet when students walk past, or switch on Confidential Exam Mode on shared school PCs to disable draft saving and auto-wipe on tab close.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 px-6 py-3.5 border-t border-white/[0.08] bg-[#070A11]/65 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white rounded-xl accent-btn-primary cursor-pointer active:scale-[0.98]"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
