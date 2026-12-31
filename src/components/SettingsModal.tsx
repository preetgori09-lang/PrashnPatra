import React, { useState } from 'react';
import {
  Building2,
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  Music,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AISettings, AIProvider } from '../types/exam';
import type { SupabaseConfig } from '../types/database';
import type { SpotifySettings } from '../utils/spotifySearch';
import {
  compressLogoImage,
  DEFAULT_SCHOOL_BRANDING,
  type SchoolBranding,
} from '../utils/schoolBranding';
import { SUPABASE_SQL_SCHEMA, testSupabaseConnection } from '../db/supabaseSync';
import { getGeminiPoolStatus } from '../utils/geminiDirect';
import { SpringPillTabs } from './SpringPillTabs';

export type SettingsModalTab = 'ai' | 'branding' | 'cloud';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsModalTab;
  focusKeyInput?: boolean;
  onClose: () => void;
  aiSettings: AISettings;
  onSaveAiSettings: (next: AISettings) => void;
  hasServerGeminiKey: boolean;
  supabaseConfig: SupabaseConfig;
  onSaveSupabaseConfig: (next: SupabaseConfig) => void;
  onSyncNow: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  savedPaperCount: number;
  savedQuestionCount: number;
  confidentialMode?: boolean;
  onToggleConfidentialMode?: (enabled: boolean) => void;
  schoolBranding?: SchoolBranding;
  onUpdateSchoolBranding?: (next: SchoolBranding) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab = 'ai',
  focusKeyInput = false,
  onClose,
  aiSettings,
  onSaveAiSettings,
  hasServerGeminiKey,
  supabaseConfig,
  onSaveSupabaseConfig,
  onSyncNow,
  onExportBackup,
  onImportBackup,
  savedPaperCount,
  savedQuestionCount,
  confidentialMode = false,
  onToggleConfidentialMode,
  schoolBranding = DEFAULT_SCHOOL_BRANDING,
  onUpdateSchoolBranding,
}) => {
  const [tab, setTab] = useState<SettingsModalTab>(initialTab);
  const [testingCloud, setTestingCloud] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const personalKeyInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  React.useEffect(() => {
    if (!open || !focusKeyInput || tab !== 'ai') return;
    const timer = window.setTimeout(() => {
      personalKeyInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      personalKeyInputRef.current?.focus();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open, focusKeyInput, tab]);

  if (!open) return null;

  const handleProviderChange = (provider: AIProvider) => {
    onSaveAiSettings({
      ...aiSettings,
      provider,
      baseUrl:
        provider === 'openai'
          ? aiSettings.baseUrl || 'https://openrouter.ai/api/v1'
          : aiSettings.baseUrl,
      model:
        provider === 'gemini'
          ? aiSettings.provider === 'openai'
            ? 'gemini-2.5-flash'
            : aiSettings.model || 'gemini-2.5-flash'
          : aiSettings.provider === 'gemini'
            ? 'meta-llama/llama-3.3-70b-instruct:free'
            : aiSettings.model || 'gpt-4o-mini',
    });
  };

  const handleTestCloud = async () => {
    setTestingCloud(true);
    setCloudFeedback(null);
    try {
      await testSupabaseConnection(supabaseConfig);
      setCloudFeedback({
        kind: 'ok',
        msg: 'Connected to Supabase successfully. Tables are reachable.',
      });
    } catch (err) {
      setCloudFeedback({
        kind: 'err',
        msg: err instanceof Error ? err.message : 'Connection failed.',
      });
    } finally {
      setTestingCloud(false);
    }
  };

  const handleRunSync = async () => {
    setSyncing(true);
    setCloudFeedback(null);
    try {
      await onSyncNow();
      setCloudFeedback({
        kind: 'ok',
        msg: 'Cloud sync completed successfully.',
      });
    } catch (err) {
      setCloudFeedback({
        kind: 'err',
        msg: err instanceof Error ? err.message : 'Sync failed.',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1d3a]/80 backdrop-blur-sm p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        data-spotlight=""
        className="spotlight-card w-full max-w-xl text-zinc-100 rounded-2xl shadow-[0_24px_64px_-20px_rgba(20,24,33,0.34)] overflow-hidden flex flex-col max-h-[90vh] animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-[#8fd5f1]/16 bg-[#13284c]/90">
          <div>
            <h2 id="settings-modal-title" className="font-editorial text-2xl font-normal text-zinc-100 leading-tight">
              Settings &amp; Local Backup
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Saved 100% locally in your browser. Bring your own free Gemini API key.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 px-6 pt-4">
          <SpringPillTabs<SettingsModalTab>
            ariaLabel="Settings section"
            value={tab}
            onChange={setTab}
            className="rounded-xl"
            tabClassName="px-3 py-1.5 text-xs rounded-lg"
            items={[
              {
                id: 'ai',
                label: (
                  <>
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Gemini Key</span>
                  </>
                ),
              },
              {
                id: 'branding',
                label: (
                  <>
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Logo &amp; Watermark</span>
                  </>
                ),
              },
              {
                id: 'cloud',
                label: (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Backup</span>
                  </>
                ),
              },
            ]}
          />
        </div>

        <div className="px-6 py-5 overflow-y-auto studio-scroll space-y-5 flex-1">
          {tab === 'ai' ? (
            <>
              {(() => {
                const pool = getGeminiPoolStatus(aiSettings);
                return (
                  <div className="text-xs text-slate-200 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <span>
                      {pool.activeKeys > 0
                        ? `Auto-rotating AI pool active (${pool.activeKeys} of ${pool.totalKeys} key${pool.totalKeys === 1 ? '' : 's'} ready today). If a key hits its daily free limit, it rests until tomorrow and rotates automatically.`
                        : 'Using Built-In Offline CBSE Bank — everything works with zero setup. Power users can optionally add a personal Gemini key below.'}
                    </span>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-200 hover:text-white hover:underline font-medium whitespace-nowrap shrink-0"
                    >
                      AI Studio
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-2">
                  Provider
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleProviderChange('gemini')}
                    className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all duration-200 ease-out cursor-pointer active:scale-[0.98] ${
                      aiSettings.provider === 'gemini'
                        ? 'border-[#B8893A] bg-[#B8893A]/15 text-zinc-100 font-semibold ring-1 ring-[#B8893A]/30'
                        : 'border-[#8fd5f1]/16 bg-white/[0.06] text-slate-200 hover:border-[#8fd5f1]/20'
                    }`}
                  >
                    <div>Google Gemini</div>
                    <div className="text-[11px] font-normal text-slate-300 mt-0.5">
                      Free AI Studio Key
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProviderChange('openai')}
                    className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all duration-200 ease-out cursor-pointer active:scale-[0.98] ${
                      aiSettings.provider === 'openai'
                        ? 'border-[#B8893A] bg-[#B8893A]/15 text-zinc-100 font-semibold ring-1 ring-[#B8893A]/30'
                        : 'border-[#8fd5f1]/16 bg-white/[0.06] text-slate-200 hover:border-[#8fd5f1]/20'
                    }`}
                  >
                    <div>OpenAI-Compatible</div>
                    <div className="text-[11px] font-normal text-slate-300 mt-0.5">
                      OpenRouter / Groq / Custom
                    </div>
                  </button>
                </div>
              </div>

              {aiSettings.provider === 'openai' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Base URL
                  </label>
                  <input
                    type="url"
                    value={aiSettings.baseUrl}
                    onChange={(e) => onSaveAiSettings({ ...aiSettings, baseUrl: e.target.value })}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full px-3 py-2 text-sm bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-200">
                    Use Personal Gemini Key (Optional · saved only in localStorage)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="text-[11px] font-semibold text-[var(--accent-light)] hover:text-[var(--accent-light)] hover:underline cursor-pointer"
                  >
                    {showKey ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  ref={personalKeyInputRef}
                  id="personal-gemini-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={aiSettings.apiKey}
                  onChange={(e) => onSaveAiSettings({ ...aiSettings, apiKey: e.target.value })}
                  placeholder={aiSettings.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                  autoComplete="off"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Model Name
                </label>
                <input
                  type="text"
                  value={aiSettings.model}
                  onChange={(e) => onSaveAiSettings({ ...aiSettings, model: e.target.value })}
                  placeholder={aiSettings.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
                <p className="text-[11px] text-slate-300 mt-1">
                  Default model: <code className="font-mono text-slate-200">gemini-2.5-flash</code> — calls Google Gemini directly from your browser.
                </p>
              </div>
            </>
          ) : tab === 'branding' ? (
            <>
              <div className="text-xs text-slate-200 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl px-3.5 py-2.5">
                Upload your school crest or logo once — it automatically appears centered above the School Name on A4 Exam Papers, Visual Lesson Plans, Daily Update Sheets, and Complete Chapter Pack PDFs. Saved 100% locally in your browser.
              </div>

              <div className="p-4 rounded-xl bg-[#13284c]/90 border border-[#8fd5f1]/16 space-y-3">
                <div className="text-xs font-semibold text-zinc-100">
                  🏫 Official School Logo
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-20 h-20 rounded-xl border border-dashed border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl flex items-center justify-center overflow-hidden shrink-0">
                    {schoolBranding.logoDataUrl ? (
                      <img
                        src={schoolBranding.logoDataUrl}
                        alt="School logo preview"
                        className="w-full h-full object-contain p-1.5"
                      />
                    ) : (
                      <Building2 className="w-7 h-7 text-[#8A919E]" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer active:scale-[0.98]">
                        <Upload className="w-3.5 h-3.5" />
                        {schoolBranding.logoDataUrl ? 'Change School Logo' : 'Upload School Logo'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file || !onUpdateSchoolBranding) return;
                            setLogoError(null);
                            try {
                              const dataUrl = await compressLogoImage(file);
                              onUpdateSchoolBranding({ ...schoolBranding, logoDataUrl: dataUrl });
                            } catch (err) {
                              setLogoError(
                                err instanceof Error ? err.message : 'Could not load logo image.'
                              );
                            }
                          }}
                        />
                      </label>
                      {schoolBranding.logoDataUrl && onUpdateSchoolBranding && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSchoolBranding({ ...schoolBranding, logoDataUrl: '' })
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300">
                      PNG, JPG, or WebP. Automatically compressed to a crisp 280px print crest.
                    </p>
                  </div>
                </div>
                {logoError && (
                  <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-lg px-3 py-2">
                    {logoError}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#13284c]/90 border border-[#8fd5f1]/16 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">
                      Print Diagonal Watermark
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Renders subtly at 6% opacity diagonally across the center of printed A4 sheets.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={schoolBranding.watermarkEnabled}
                    onClick={() =>
                      onUpdateSchoolBranding?.({
                        ...schoolBranding,
                        watermarkEnabled: !schoolBranding.watermarkEnabled,
                      })
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                      schoolBranding.watermarkEnabled ? 'accent-pill' : 'bg-white/[0.06]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-[#13284c]/90 shadow-xs transition-transform duration-200 ${
                        schoolBranding.watermarkEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-200 mb-1">
                    Custom Watermark Text
                  </label>
                  <input
                    type="text"
                    value={schoolBranding.watermarkText}
                    onChange={(e) =>
                      onUpdateSchoolBranding?.({
                        ...schoolBranding,
                        watermarkText: e.target.value,
                      })
                    }
                    placeholder="CONFIDENTIAL • SCHOOL COPY"
                    className="w-full px-3 py-2 text-xs font-mono bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              {onToggleConfidentialMode && (
                <div className="pb-4 border-b border-[#8fd5f1]/16">
                  <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#0b1d3a] border border-[#8fd5f1]/16">
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">
                        🛡️ Confidential Exam Mode (Zero-Save)
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Disables IndexedDB/localStorage auto-save for the active paper and auto-wipes it when the tab closes.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={confidentialMode}
                      onClick={() => onToggleConfidentialMode(!confidentialMode)}
                      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                        confidentialMode ? 'bg-amber-500' : 'bg-white/[0.06]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-[#13284c]/90 shadow-xs transition-transform duration-200 ${
                          confidentialMode ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
              <div className="space-y-2.5 pb-4 border-b border-[#8fd5f1]/16">
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                  <Database className="w-4 h-4 text-[var(--accent-light)]" />
                  Local Browser Database (IndexedDB)
                </div>
                <p className="text-xs text-slate-300 tabular-nums">
                  {savedPaperCount} saved papers · {savedQuestionCount} questions in your personal bank. Automatically stored on this computer with zero setup.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:bg-white/[0.12] hover:border-[#B8893A]/45 transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                    Export Database (.json)
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:bg-white/[0.12] hover:border-emerald-400/35 transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]">
                    <Upload className="w-3.5 h-3.5 text-emerald-300" />
                    Import Database (.json)
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportBackup(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-zinc-100">
                      Optional Cloud Sync (Supabase)
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Connect your free Supabase tables (<code className="text-slate-200 font-mono">saved_papers</code> &amp; <code className="text-slate-200 font-mono">question_bank</code>) to sync across devices.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={supabaseConfig.enabled}
                      onChange={(e) =>
                        onSaveSupabaseConfig({ ...supabaseConfig, enabled: e.target.checked })
                      }
                      className="rounded border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl accent-indigo-500"
                    />
                    Enable
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={supabaseConfig.url}
                    onChange={(e) =>
                      onSaveSupabaseConfig({ ...supabaseConfig, url: e.target.value })
                    }
                    placeholder="https://xyzcompany.supabase.co"
                    className="w-full px-3 py-2 text-sm bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    Anon Public Key
                  </label>
                  <input
                    type="password"
                    value={supabaseConfig.anonKey}
                    onChange={(e) =>
                      onSaveSupabaseConfig({ ...supabaseConfig, anonKey: e.target.value })
                    }
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                    autoComplete="off"
                    className="w-full px-3 py-2 text-sm font-mono bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supabaseConfig.autoSync}
                    onChange={(e) =>
                      onSaveSupabaseConfig({ ...supabaseConfig, autoSync: e.target.checked })
                    }
                    className="rounded border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl accent-indigo-500"
                  />
                  Automatically sync when saving papers or questions
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={testingCloud || !supabaseConfig.url || !supabaseConfig.anonKey}
                    onClick={handleTestCloud}
                    className="px-3 py-2 text-xs font-semibold border border-[#8fd5f1]/20 bg-white/[0.06] rounded-xl text-zinc-100 hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
                  >
                    {testingCloud ? 'Testing…' : 'Test Connection'}
                  </button>
                  <button
                    type="button"
                    disabled={syncing || !supabaseConfig.url || !supabaseConfig.anonKey}
                    onClick={handleRunSync}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#B8893A] hover:bg-[#D2A65A] rounded-xl shadow-lg shadow-[#B8893A]/25 disabled:opacity-40 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing…' : 'Sync Now'}
                  </button>
                  {supabaseConfig.lastSyncedAt && (
                    <span className="text-[11px] text-slate-300">
                      Last synced {new Date(supabaseConfig.lastSyncedAt).toLocaleString()}
                    </span>
                  )}
                </div>

                {cloudFeedback && (
                  <p
                    className={`text-xs px-3 py-2 rounded-xl border ${
                      cloudFeedback.kind === 'ok'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                    }`}
                  >
                    {cloudFeedback.msg}
                  </p>
                )}

                <details className="pt-1">
                  <summary className="text-xs font-medium text-slate-300 hover:text-zinc-100 cursor-pointer">
                    View one-time Supabase SQL schema (saved_papers &amp; question_bank)
                  </summary>
                  <div className="mt-2 relative">
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg text-zinc-100 hover:border-[#B8893A]/55 cursor-pointer shadow-sm"
                    >
                      {copiedSql ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                      {copiedSql ? 'Copied' : 'Copy SQL'}
                    </button>
                    <pre className="p-3 pr-20 text-[11px] bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl overflow-x-auto text-slate-200 font-mono max-h-48">
                      {SUPABASE_SQL_SCHEMA}
                    </pre>
                  </div>
                </details>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-[#8fd5f1]/16 flex items-center justify-end gap-2 bg-[#13284c]/90">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
