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
import { SpringPillTabs } from './SpringPillTabs';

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
  confidentialMode?: boolean;
  onToggleConfidentialMode?: (enabled: boolean) => void;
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
  confidentialMode = false,
  onToggleConfidentialMode,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141821]/55 backdrop-blur-sm p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        data-spotlight=""
        className="spotlight-card w-full max-w-xl text-[#141821] rounded-2xl shadow-[0_24px_64px_-20px_rgba(20,24,33,0.34)] overflow-hidden flex flex-col max-h-[90vh] animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-[#141821]/14 bg-[#EFEAE0]">
          <div>
            <h2 id="settings-modal-title" className="font-editorial text-2xl font-normal text-[#141821] leading-tight">
              Settings &amp; Local Backup
            </h2>
            <p className="text-xs text-[#525866] mt-0.5">
              Saved 100% locally in your browser. Bring your own free Gemini API key.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#525866] hover:text-[#141821] hover:bg-[#141821]/[0.05] transition-colors cursor-pointer"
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
                    <span>Gemini API Key</span>
                  </>
                ),
              },
              {
                id: 'spotify',
                label: (
                  <>
                    <Music className="w-3.5 h-3.5" />
                    <span>Focus Player (Spotify)</span>
                  </>
                ),
              },
              {
                id: 'cloud',
                label: (
                  <>
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Backup &amp; Cloud Sync</span>
                  </>
                ),
              },
            ]}
          />
        </div>

        <div className="px-6 py-5 overflow-y-auto studio-scroll space-y-5 flex-1">
          {tab === 'ai' ? (
            <>
              <div className="text-xs text-[#3B4252] bg-white border border-[#141821]/14 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span>
                  {hasServerGeminiKey
                    ? 'A Gemini API key is configured. Enter your own key below anytime to override it.'
                    : 'Get a free Google Gemini API key (1-min setup) to power Exam Studio, Visual Lesson Planner, and Daily Update Photo Scanner.'}
                </span>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 accent-text hover:underline font-semibold whitespace-nowrap shrink-0"
                >
                  Get Free Key
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2E3440] mb-2">
                  Provider
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleProviderChange('gemini')}
                    className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all duration-200 ease-out cursor-pointer active:scale-[0.98] ${
                      aiSettings.provider === 'gemini'
                        ? 'border-[#B8893A] bg-[#B8893A]/15 text-[#141821] font-semibold ring-1 ring-[#B8893A]/30'
                        : 'border-[#141821]/14 bg-white text-[#3B4252] hover:border-[#141821]/18'
                    }`}
                  >
                    <div>Google Gemini</div>
                    <div className="text-[11px] font-normal text-[#525866] mt-0.5">
                      Free AI Studio Key
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProviderChange('openai')}
                    className={`px-3.5 py-2.5 rounded-xl border text-left text-xs transition-all duration-200 ease-out cursor-pointer active:scale-[0.98] ${
                      aiSettings.provider === 'openai'
                        ? 'border-[#B8893A] bg-[#B8893A]/15 text-[#141821] font-semibold ring-1 ring-[#B8893A]/30'
                        : 'border-[#141821]/14 bg-white text-[#3B4252] hover:border-[#141821]/18'
                    }`}
                  >
                    <div>OpenAI-Compatible</div>
                    <div className="text-[11px] font-normal text-[#525866] mt-0.5">
                      OpenRouter / Groq / Custom
                    </div>
                  </button>
                </div>
              </div>

              {aiSettings.provider === 'openai' && (
                <div>
                  <label className="block text-xs font-semibold text-[#2E3440] mb-1.5">
                    Base URL
                  </label>
                  <input
                    type="url"
                    value={aiSettings.baseUrl}
                    onChange={(e) => onSaveAiSettings({ ...aiSettings, baseUrl: e.target.value })}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full px-3 py-2 text-sm bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#2E3440]">
                    API Key (saved only in localStorage)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="text-[11px] font-semibold text-[#8A6321] hover:text-[#8A6321] hover:underline cursor-pointer"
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
                  className="w-full px-3 py-2 text-sm font-mono bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2E3440] mb-1.5">
                  Model Name
                </label>
                <input
                  type="text"
                  value={aiSettings.model}
                  onChange={(e) => onSaveAiSettings({ ...aiSettings, model: e.target.value })}
                  placeholder={aiSettings.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini'}
                  className="w-full px-3 py-2 text-sm font-mono bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                />
                <p className="text-[11px] text-[#525866] mt-1">
                  Default model: <code className="font-mono text-[#2E3440]">gemini-2.5-flash</code> — calls Google Gemini directly from your browser.
                </p>
              </div>
            </>
          ) : tab === 'spotify' ? (
            <>
              <div className="text-xs text-[#3B4252] bg-white border border-[#141821]/14 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-3">
                <span>
                  Optional: Enter a Spotify Developer app&apos;s Client ID &amp; Secret to search Spotify tracks, playlists, and albums directly inside the Focus Player. Leave blank to use Zero-Config instant song search.
                </span>
                <a
                  href="https://developer.spotify.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#8A6321] hover:text-[#8A6321] hover:underline font-semibold whitespace-nowrap shrink-0"
                >
                  Spotify Dashboard
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2E3440] mb-1.5">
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
                  className="w-full px-3 py-2 text-sm font-mono bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#2E3440]">
                    Spotify Client Secret (saved in localStorage)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSpotifySecret((s) => !s)}
                    className="text-[11px] font-semibold text-[#8A6321] hover:text-[#8A6321] hover:underline cursor-pointer"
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
                  className="w-full px-3 py-2 text-sm font-mono bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                />
              </div>

              {(spotifySettings.clientId || spotifySettings.clientSecret) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onSaveSpotifySettings({ clientId: '', clientSecret: '' })}
                    className="text-xs text-[#525866] hover:text-[#141821] underline cursor-pointer"
                  >
                    Clear Spotify Credentials (use Zero-Config Search)
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              {onToggleConfidentialMode && (
                <div className="pb-4 border-b border-[#141821]/14">
                  <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[#F1EEE8] border border-[#141821]/14">
                    <div>
                      <div className="text-xs font-semibold text-[#141821]">
                        🛡️ Confidential Exam Mode (Zero-Save)
                      </div>
                      <p className="text-[11px] text-[#525866] mt-0.5">
                        Disables IndexedDB/localStorage auto-save for the active paper and auto-wipes it when the tab closes.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={confidentialMode}
                      onClick={() => onToggleConfidentialMode(!confidentialMode)}
                      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                        confidentialMode ? 'bg-amber-500' : 'bg-[#E9E4D8]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          confidentialMode ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
              <div className="space-y-2.5 pb-4 border-b border-[#141821]/14">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141821]">
                  <Database className="w-4 h-4 text-[#8A6321]" />
                  Local Browser Database (IndexedDB)
                </div>
                <p className="text-xs text-[#525866] tabular-nums">
                  {savedPaperCount} saved papers · {savedQuestionCount} questions in your personal bank. Automatically stored on this computer with zero setup.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#141821] bg-white border border-[#141821]/18 rounded-xl hover:bg-[#E2DCD0] hover:border-[#B8893A]/45 transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#8A6321]" />
                    Export Database (.json)
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#141821] bg-white border border-[#141821]/18 rounded-xl hover:bg-[#E2DCD0] hover:border-emerald-700/30 transition-all duration-200 ease-out cursor-pointer active:scale-[0.98]">
                    <Upload className="w-3.5 h-3.5 text-emerald-700" />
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
                    <div className="text-sm font-semibold text-[#141821]">
                      Optional Cloud Sync (Supabase)
                    </div>
                    <p className="text-xs text-[#525866] mt-0.5">
                      Connect your free Supabase tables (<code className="text-[#2E3440] font-mono">saved_papers</code> &amp; <code className="text-[#2E3440] font-mono">question_bank</code>) to sync across devices.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2E3440] cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={supabaseConfig.enabled}
                      onChange={(e) =>
                        onSaveSupabaseConfig({ ...supabaseConfig, enabled: e.target.checked })
                      }
                      className="rounded border-[#141821]/18 bg-[#F7F4ED] accent-indigo-500"
                    />
                    Enable
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E3440] mb-1">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={supabaseConfig.url}
                    onChange={(e) =>
                      onSaveSupabaseConfig({ ...supabaseConfig, url: e.target.value })
                    }
                    placeholder="https://xyzcompany.supabase.co"
                    className="w-full px-3 py-2 text-sm bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2E3440] mb-1">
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
                    className="w-full px-3 py-2 text-sm font-mono bg-white text-[#141821] placeholder:text-[#525866] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#3B4252] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={supabaseConfig.autoSync}
                    onChange={(e) =>
                      onSaveSupabaseConfig({ ...supabaseConfig, autoSync: e.target.checked })
                    }
                    className="rounded border-[#141821]/18 bg-[#F7F4ED] accent-indigo-500"
                  />
                  Automatically sync when saving papers or questions
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={testingCloud || !supabaseConfig.url || !supabaseConfig.anonKey}
                    onClick={handleTestCloud}
                    className="px-3 py-2 text-xs font-semibold border border-[#141821]/18 bg-white rounded-xl text-[#141821] hover:bg-[#E2DCD0] disabled:opacity-40 cursor-pointer"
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
                    <span className="text-[11px] text-[#525866]">
                      Last synced {new Date(supabaseConfig.lastSyncedAt).toLocaleString()}
                    </span>
                  )}
                </div>

                {cloudFeedback && (
                  <p
                    className={`text-xs px-3 py-2 rounded-xl border ${
                      cloudFeedback.kind === 'ok'
                        ? 'bg-emerald-50 border-emerald-700/25 text-emerald-900'
                        : 'bg-rose-50 border-rose-700/25 text-rose-900'
                    }`}
                  >
                    {cloudFeedback.msg}
                  </p>
                )}

                <details className="pt-1">
                  <summary className="text-xs font-medium text-[#525866] hover:text-[#141821] cursor-pointer">
                    View one-time Supabase SQL schema (saved_papers &amp; question_bank)
                  </summary>
                  <div className="mt-2 relative">
                    <button
                      type="button"
                      onClick={handleCopySql}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-white border border-[#141821]/18 rounded-lg text-[#141821] hover:border-[#B8893A]/55 cursor-pointer shadow-sm"
                    >
                      {copiedSql ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                      {copiedSql ? 'Copied' : 'Copy SQL'}
                    </button>
                    <pre className="p-3 pr-20 text-[11px] bg-white border border-[#141821]/14 rounded-xl overflow-x-auto text-[#2E3440] font-mono max-h-48">
                      {SUPABASE_SQL_SCHEMA}
                    </pre>
                  </div>
                </details>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-[#141821]/14 flex items-center justify-end gap-2 bg-[#EFEAE0]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white accent-btn-primary rounded-xl cursor-pointer active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
