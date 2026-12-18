import React, { useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  Music,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import type { AISettings, AIProvider } from '../types/exam';
import type { SupabaseConfig } from '../types/database';
import type { SpotifySettings } from '../utils/spotifySearch';
import { SUPABASE_SQL_SCHEMA, testSupabaseConnection } from '../db/supabaseSync';

export type SettingsModalTab = 'ai' | 'cloud' | 'spotify';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsModalTab;
  onClose: () => void;
  aiSettings: AISettings;
  onSaveAiSettings: (next: AISettings) => void;
  hasServerGeminiKey: boolean;
  spotifySettings: SpotifySettings;
  onSaveSpotifySettings: (next: SpotifySettings) => void;
  supabaseConfig: SupabaseConfig;
  onSaveSupabaseConfig: (next: SupabaseConfig) => void;
  onSyncNow: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  savedPaperCount: number;
  savedQuestionCount: number;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab = 'ai',
  onClose,
  aiSettings,
  onSaveAiSettings,
  hasServerGeminiKey,
  spotifySettings,
  onSaveSpotifySettings,
  supabaseConfig,
  onSaveSupabaseConfig,
  onSyncNow,
  onExportBackup,
  onImportBackup,
  savedPaperCount,
  savedQuestionCount,
}) => {
  const [tab, setTab] = useState<SettingsModalTab>(initialTab);
  const [testingCloud, setTestingCloud] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [showSpotifySecret, setShowSpotifySecret] = useState(false);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/75 backdrop-blur-md p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#0F172A] text-slate-100 rounded-2xl shadow-[0_25px_60px_rgba(2,6,23,0.85)] border border-slate-800 overflow-hidden flex flex-col max-h-[90vh] animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div>
            <h2 id="settings-modal-title" className="font-display text-base font-bold text-slate-100">
              Settings &amp; Optional Sync
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Saved locally in your browser. Zero API key or cloud setup required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 ease-out whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                tab === 'ai'
                  ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              AI Settings (Optional)
            </button>
            <button
              type="button"
              onClick={() => setTab('spotify')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 ease-out whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                tab === 'spotify'
                  ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              Focus Player (Spotify)
            </button>
            <button
              type="button"
              onClick={() => setTab('cloud')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 ease-out whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                tab === 'cloud'
                  ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Backup &amp; Cloud Sync
            </button>
          </div>
        </div>

        <div className="px-6 py-5 overflow-y-auto studio-scroll space-y-5 flex-1">
          {tab === 'ai' ? (
            <>
              <div className="text-xs text-slate-300 bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span>
                  {hasServerGeminiKey
                    ? 'AI generation is ready out of the box here. Optionally enter your own key below to use a custom provider or model.'
                    : 'Get a free API key from Google AI Studio if you want AI generation from chapter names, PDFs, or images.'}
                </span>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline font-semibold whitespace-nowrap shrink-0"
                >
                  AI Studio
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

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
                        ? 'border-indigo-500 bg-indigo-500/20 text-white font-semibold ring-1 ring-indigo-500/30'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>Google Gemini</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">
                      Free AI Studio Key
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProviderChange('openai')}
                    className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all duration-200 ease-out cursor-pointer active:scale-[0.98] ${
                      aiSettings.provider === 'openai'
                        ? 'border-indigo-500 bg-indigo-500/20 text-white font-semibold ring-1 ring-indigo-500/30'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>OpenAI-Compatible</div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">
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
                    className="w-full px-3 py-2 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-200">
                    API Key (saved only in localStorage)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
                  >
                    {showKey ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showKey ? 'text' : 'password'}
                  value={aiSettings.apiKey}
                  onChange={(e) => onSaveAiSettings({ ...aiSettings, apiKey: e.target.value })}
                  placeholder={aiSettings.provider === 'gemini' ? 'AIza...' : 'sk-...'}
                  autoComplete="off"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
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
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Default for Gemini: gemini-2.5-flash. Instant Zero-Key Mode works without any key.
                </p>
              </div>
            </>
          ) : tab === 'spotify' ? (
            <>
              <div className="text-xs text-slate-300 bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span>
                  Optional: Enter a Spotify Developer app&apos;s Client ID &amp; Secret to search Spotify tracks, playlists, and albums directly inside the Focus Player. Leave blank to use Zero-Config instant song search.
                </span>
                <a
                  href="https://developer.spotify.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline font-semibold whitespace-nowrap shrink-0"
                >
                  Spotify Dashboard
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Spotify Client ID (saved in localStorage)
                </label>
                <input
                  type="text"
                  value={spotifySettings.clientId}
                  onChange={(e) =>
                    onSaveSpotifySettings({ ...spotifySettings, clientId: e.target.value })
                  }
                  placeholder="e.g. 4f9a1b2c3d..."
                  autoComplete="off"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-200">
                    Spotify Client Secret (saved in localStorage)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSpotifySecret((s) => !s)}
                    className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 hover:underline cursor-pointer"
                  >
                    {showSpotifySecret ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showSpotifySecret ? 'text' : 'password'}
                  value={spotifySettings.clientSecret}
                  onChange={(e) =>
                    onSaveSpotifySettings({ ...spotifySettings, clientSecret: e.target.value })
                  }
                  placeholder="Enter Spotify Client Secret"
                  autoComplete="off"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              {(spotifySettings.clientId || spotifySettings.clientSecret) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onSaveSpotifySettings({ clientId: '', clientSecret: '' })}
                    className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    Clear Spotify Credentials (use Zero-Config Search)
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-2.5 pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <Database className="w-4 h-4 text-indigo-400" />
                  Local Browser Database (IndexedDB)
                </div>
                <p className="text-xs text-slate-400 tabular-nums">
                  {savedPaperCount} saved papers · {savedQuestionCount} questions in your personal bank. Automatically stored on this computer with zero setup.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700/80 hover:border-indigo-500/40 transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-400" />
                    Export Database (.json)
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-700/80 hover:border-emerald-500/40 transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]">
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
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
                    <div className="text-sm font-semibold text-slate-100">
                      Optional Cloud Sync (Supabase)
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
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
                      className="rounded border-slate-700 bg-slate-900 accent-indigo-500"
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
                    className="w-full px-3 py-2 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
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
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supabaseConfig.autoSync}
                    onChange={(e) =>
                      onSaveSupabaseConfig({ ...supabaseConfig, autoSync: e.target.checked })
                    }
                    className="rounded border-slate-700 bg-slate-900 accent-indigo-500"
                  />
                  Automatically sync when saving papers or questions
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={testingCloud || !supabaseConfig.url || !supabaseConfig.anonKey}
                    onClick={handleTestCloud}
                    className="px-3 py-2 text-xs font-semibold border border-slate-700 bg-slate-800 rounded-xl text-slate-100 hover:bg-slate-700/80 disabled:opacity-40 cursor-pointer"
                  >
                    {testingCloud ? 'Testing…' : 'Test Connection'}
                  </button>
                  <button
                    type="button"
                    disabled={syncing || !supabaseConfig.url || !supabaseConfig.anonKey}
                    onClick={handleRunSync}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/25 disabled:opacity-40 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing…' : 'Sync Now'}
                  </button>
                  {supabaseConfig.lastSyncedAt && (
                    <span className="text-[11px] text-slate-400">
                      Last synced {new Date(supabaseConfig.lastSyncedAt).toLocaleString()}
                    </span>
                  )}
                </div>

                {cloudFeedback && (
                  <p
                    className={`text-xs px-3 py-2 rounded-xl border ${
                      cloudFeedback.kind === 'ok'
                        ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-200'
                        : 'bg-red-950/50 border-red-500/30 text-red-200'
                    }`}
                  >
                    {cloudFeedback.msg}
                  </p>
                )}

                <details className="pt-1">
                  <summary className="text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer">
                    View one-time Supabase SQL schema (saved_papers &amp; question_bank)
                  </summary>
                  <div className="mt-2 relative">
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-slate-800 border border-slate-700 rounded-lg text-slate-100 hover:border-indigo-500/50 cursor-pointer shadow-sm"
                    >
                      {copiedSql ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedSql ? 'Copied' : 'Copy SQL'}
                    </button>
                    <pre className="p-3 pr-20 text-[11px] bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto text-slate-200 font-mono max-h-48">
                      {SUPABASE_SQL_SCHEMA}
                    </pre>
                  </div>
                </details>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-800 flex items-center justify-end gap-2 bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 rounded-xl transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
