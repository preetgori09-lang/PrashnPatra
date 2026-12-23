import React, { useState } from 'react';
import { ExternalLink, Eye, EyeOff, KeyRound, Lock, Sparkles, X } from 'lucide-react';
import { DEFAULT_GEMINI_MODEL, GEMINI_KEY_SETUP_URL } from '../utils/geminiDirect';
import type { AISettings } from '../types/exam';

interface GeminiKeySetupModalProps {
  open: boolean;
  onClose: () => void;
  aiSettings: AISettings;
  onSaveAiSettings: (next: AISettings) => void;
  onOpenFullSettings?: () => void;
  onSavedAndReady?: () => void;
}

export const GeminiKeySetupModal: React.FC<GeminiKeySetupModalProps> = ({
  open,
  onClose,
  aiSettings,
  onSaveAiSettings,
  onOpenFullSettings,
  onSavedAndReady,
}) => {
  const [keyInput, setKeyInput] = useState(aiSettings.apiKey || '');
  const [showKey, setShowKey] = useState(false);

  React.useEffect(() => {
    if (open) {
      setKeyInput(aiSettings.apiKey || '');
      setShowKey(false);
    }
  }, [open, aiSettings.apiKey]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) return;
    onSaveAiSettings({
      ...aiSettings,
      provider: 'gemini',
      apiKey: cleaned,
      model:
        aiSettings.provider === 'gemini' && aiSettings.model?.trim()
          ? aiSettings.model.trim()
          : DEFAULT_GEMINI_MODEL,
    });
    onClose();
    onSavedAndReady?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/80 backdrop-blur-sm p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-key-setup-title"
      onClick={onClose}
    >
      <div
        data-spotlight=""
        className="spotlight-card w-full max-w-lg text-[#F1F5F9] rounded-2xl shadow-[0_24px_64px_-20px_rgba(20,24,33,0.35)] overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 flex items-start justify-between gap-3 px-6 py-4 border-b border-white/[0.08] bg-[#050507]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl accent-badge border flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="gemini-key-setup-title"
                className="font-editorial italic text-2xl font-normal text-[#F1F5F9] leading-tight"
              >
                Get Free Gemini Key (1-Min Setup)
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Powers Exam Studio, Lesson Planner &amp; Daily Update Photo Scanner
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close setup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="relative z-10 p-6 space-y-5">
          <ol className="space-y-2.5 text-xs text-[#CBD5E1] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="hw-mono text-[11px] font-medium w-5 h-5 rounded-md accent-badge border flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span className="flex-1">
                Open Google AI Studio using your Google account (free tier available, no billing needed).
                <a
                  href={GEMINI_KEY_SETUP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-1.5 inline-flex items-center gap-1 accent-text font-semibold hover:underline"
                >
                  Open Google AI Studio
                  <ExternalLink className="w-3 h-3" />
                </a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="hw-mono text-[11px] font-medium w-5 h-5 rounded-md accent-badge border flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Click <strong className="text-[#F1F5F9]">&ldquo;Create API key&rdquo;</strong> and copy the key starting with <code className="hw-mono text-[#F1F5F9] bg-[#141926] px-1 rounded">AIza…</code>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="hw-mono text-[11px] font-medium w-5 h-5 rounded-md accent-badge border flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Paste it below. Your key stays strictly in this browser&apos;s <code className="hw-mono text-[#F1F5F9] bg-[#141926] px-1 rounded">localStorage</code> and calls Google Gemini directly over HTTPS.
              </span>
            </li>
          </ol>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="quick-gemini-key-input" className="text-xs font-semibold text-[#F1F5F9]">
                Paste Your Free Gemini API Key
              </label>
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="inline-flex items-center gap-1 text-[11px] accent-text font-semibold hover:underline cursor-pointer"
              >
                {showKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {showKey ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="quick-gemini-key-input"
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="AIzaSy..."
              autoComplete="off"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm hw-mono bg-[#141926] text-[#F1F5F9] placeholder:text-[#8A919E] border border-white/[0.14] rounded-xl accent-focus"
            />
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-300">
              <Lock className="w-3 h-3 shrink-0" />
              <span>Model: gemini-2.5-flash · Stored 100% locally in your browser</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {onOpenFullSettings ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullSettings();
                }}
                className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] underline cursor-pointer"
              >
                Open Full Settings
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-[#F1F5F9] bg-[#141926] hover:bg-[#141926] border border-white/[0.08] rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!keyInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white accent-btn-primary rounded-xl disabled:opacity-40 cursor-pointer active:scale-[0.98]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Save Key &amp; Continue
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
