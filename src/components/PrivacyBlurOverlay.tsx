import React from 'react';
import { Eye, Lock } from 'lucide-react';

interface PrivacyBlurOverlayProps {
  active: boolean;
  onResume: () => void;
}

export const PrivacyBlurOverlay: React.FC<PrivacyBlurOverlayProps> = ({ active, onResume }) => {
  if (!active) return null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onResume}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onResume();
        }
      }}
      aria-label="Screen Hidden for Student Privacy. Click or Press Alt+H to Resume"
      className="no-print absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#070A11]/60 backdrop-blur-md cursor-pointer animate-modal-in"
    >
      <div
        data-spotlight=""
        className="spotlight-card max-w-md w-full rounded-2xl p-6 sm:p-7 text-center shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] space-y-4"
      >
        <div className="relative z-10 mx-auto w-12 h-12 rounded-2xl accent-badge border flex items-center justify-center">
          <Lock className="w-5 h-5" />
        </div>
        <div className="relative z-10 space-y-1.5">
          <h3 className="font-editorial text-2xl font-normal text-slate-50 leading-tight">
            🔒 Screen Hidden for Student Privacy
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Click anywhere here or press{' '}
            <kbd className="font-mono px-1.5 py-0.5 text-[11px] rounded bg-[#070A11] border border-white/[0.14] text-slate-100">
              Alt + H
            </kbd>{' '}
            to Resume
          </p>
        </div>
        <div className="relative z-10 pt-1">
          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white accent-btn-primary">
            <Eye className="w-3.5 h-3.5" />
            Resume Preview
          </span>
        </div>
      </div>
    </div>
  );
};
