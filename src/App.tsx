import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Database,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Menu,
  Printer,
  Settings,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import { A4PaperPreview } from './components/A4PaperPreview';
import { DailyUpdateView } from './components/DailyUpdateView';
import { FloatingSpotifyPlayer } from './components/FloatingSpotifyPlayer';
import { GeminiKeySetupModal } from './components/GeminiKeySetupModal';
import { LessonPlannerView } from './components/LessonPlannerView';
import { OfficialArchiveModal } from './components/OfficialArchiveModal';
import { PrivacyGuaranteeModal } from './components/PrivacyGuaranteeModal';
import { SettingsModal, type SettingsModalTab } from './components/SettingsModal';
import { SpringPillTabs } from './components/SpringPillTabs';
import { StaffroomWalkIn } from './components/StaffroomWalkIn';
import { TeacherStudio, type StudioTab } from './components/TeacherStudio';
import {
  ACCENT_THEMES,
  applyAccentTheme,
  loadSavedAccentTheme,
  saveAccentTheme,
  type AccentThemeId,
} from './utils/accentTheme';
import { createStableId } from './utils/fileExtractor';
import { validateBackupJsonFile } from './utils/fileGuardrails';
import { getBoardBlueprintPresets } from './data/boards';
import { BLUEPRINT_PRESETS, PAPER_STRINGS } from './data/localization';
import {
  deleteSavedPaper,
  deleteSavedQuestion,
  duplicateSavedPaper,
  examPaperToSavedRecord,
  exportDatabasePayload,
  getAllSavedPapers,
  getAllSavedQuestions,
  importDatabasePayload,
  questionToBankRecord,
  upsertManyQuestions,
  upsertSavedPaper,
} from './db/indexedDb';
import {
  pushSinglePaperToSupabase,
  pushSingleQuestionToSupabase,
  syncWithSupabase,
} from './db/supabaseSync';
import type {
  AISettings,
  ExamPaperState,
  ExamQuestion,
  PaperLanguage,
  PreviewTab,
  QuestionTableData,
  ReferenceSourceItem,
  SecondaryLanguage,
  SectionId,
  WorkspaceMode,
} from './types/exam';
import type { LessonPlanState } from './types/lessonPlan';
import type {
  DatabaseBackupPayload,
  SavedPaperRecord,
  SavedQuestionRecord,
  SupabaseConfig,
} from './types/database';
import { copyFormattedPaperToClipboard, downloadFormattedPaperDoc } from './utils/exportPaper';
import {
  callGeminiDirect,
  getEnvGeminiKey,
  hasConfiguredGeminiKey,
  isMissingGeminiKeyError,
  QUESTION_LIST_SCHEMA,
} from './utils/geminiDirect';
import { lessonPlanToNotesText } from './utils/lessonPlanGenerator';
import {
  createInitialSamplePaper,
  generatePaperFromBank,
  regenerateSingleQuestion,
  relocalizePaperQuestions,
} from './utils/paperGenerator';
import {
  DEFAULT_SPOTIFY_SETTINGS,
  SPOTIFY_SETTINGS_STORAGE_KEY,
  type SpotifySettings,
} from './utils/spotifySearch';
import { installSpotlightTracker } from './utils/spotlightTracker';

const AI_SETTINGS_KEY = 'prashnapatra_ai_settings_v1';
const SUPABASE_CONFIG_KEY = 'prashnapatra_supabase_config_v1';
const ACTIVE_PAPER_ID_KEY = 'prashnapatra_active_paper_id_v1';

const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'gemini',
  apiKey: '',
  baseUrl: 'https://openrouter.ai/api/v1',
  model: 'gemini-2.5-flash',
};

const DEFAULT_SUPABASE_CONFIG: SupabaseConfig = {
  enabled: false,
  url: '',
  anonKey: '',
  autoSync: true,
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function sanitizeTableData(raw: unknown): QuestionTableData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as { caption?: unknown; headers?: unknown; rows?: unknown };
  if (!Array.isArray(obj.headers) || !Array.isArray(obj.rows) || obj.headers.length === 0) {
    return undefined;
  }
  const headers = obj.headers.map((h) => String(h ?? ''));
  const rows = obj.rows
    .filter((r): r is unknown[] => Array.isArray(r))
    .map((r) => r.map((cell) => String(cell ?? '')));
  if (rows.length === 0) return undefined;
  return {
    caption: obj.caption ? String(obj.caption) : undefined,
    headers,
    rows,
  };
}

export default function App() {
  const [paper, setPaper] = useState<ExamPaperState>(() => createInitialSamplePaper());
  const [activePaperId, setActivePaperId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_PAPER_ID_KEY) || createStableId('paper');
    } catch {
      return createStableId('paper');
    }
  });
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('exam');
  const [referenceText, setReferenceText] = useState<string>('');
  const [referenceSources, setReferenceSources] = useState<ReferenceSourceItem[]>([]);
  const [studioTab, setStudioTab] = useState<StudioTab>('builder');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('paper');
  const [printCombinedMode, setPrintCombinedMode] = useState(false);

  const [aiSettings, setAiSettings] = useState<AISettings>(() =>
    loadJsonStorage(AI_SETTINGS_KEY, DEFAULT_AI_SETTINGS)
  );
  const [spotifySettings, setSpotifySettings] = useState<SpotifySettings>(() =>
    loadJsonStorage(SPOTIFY_SETTINGS_STORAGE_KEY, DEFAULT_SPOTIFY_SETTINGS)
  );
  const [supabaseConfig, setSupabaseConfig] = useState<SupabaseConfig>(() =>
    loadJsonStorage(SUPABASE_CONFIG_KEY, DEFAULT_SUPABASE_CONFIG)
  );
  const hasServerGeminiKey = Boolean(getEnvGeminiKey());

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsModalTab>('ai');
  const [geminiSetupOpen, setGeminiSetupOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [confidentialMode, setConfidentialMode] = useState(false);
  const [accentTheme, setAccentTheme] = useState<AccentThemeId>(() => loadSavedAccentTheme());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [savedPapers, setSavedPapers] = useState<SavedPaperRecord[]>([]);
  const [savedQuestions, setSavedQuestions] = useState<SavedQuestionRecord[]>([]);
  const [dbHydrated, setDbHydrated] = useState(false);

  const lastSavedPaperJsonRef = useRef<string>('');
  const autoSaveTimerRef = useRef<number | null>(null);
  const supabaseConfigRef = useRef<SupabaseConfig>(supabaseConfig);
  supabaseConfigRef.current = supabaseConfig;

  const [toast, setToast] = useState<{ msg: string; tone?: 'neutral' | 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (msg: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
      setToast({ msg, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
    },
    []
  );

  // Apply & persist live accent color CSS custom properties
  useEffect(() => {
    applyAccentTheme(accentTheme);
    saveAccentTheme(accentTheme);
  }, [accentTheme]);

  // Global Alt+H keyboard shortcut for Staffroom Privacy Blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key.toLowerCase() === 'h' || e.code === 'KeyH')) {
        e.preventDefault();
        setPrivacyBlur((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Confidential Exam Mode: wipe active paper from memory & clear pointer on tab close
  useEffect(() => {
    if (!confidentialMode) return;

    const wipeConfidentialMemory = () => {
      try {
        localStorage.removeItem(ACTIVE_PAPER_ID_KEY);
      } catch {
        // Ignore storage errors
      }
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      setPaper(createInitialSamplePaper());
      setReferenceText('');
      setReferenceSources([]);
    };

    window.addEventListener('beforeunload', wipeConfidentialMemory);
    window.addEventListener('pagehide', wipeConfidentialMemory);
    return () => {
      window.removeEventListener('beforeunload', wipeConfidentialMemory);
      window.removeEventListener('pagehide', wipeConfidentialMemory);
    };
  }, [confidentialMode]);

  const handleToggleConfidentialMode = useCallback(
    (enabled: boolean) => {
      setConfidentialMode(enabled);
      if (enabled) {
        try {
          localStorage.removeItem(ACTIVE_PAPER_ID_KEY);
        } catch {
          // Ignore storage errors
        }
        showToast(
          '🛡️ Confidential Exam Mode ON — auto-save disabled; paper wipes on tab close.',
          'neutral'
        );
      } else {
        showToast('Confidential Exam Mode OFF — auto-save restored.', 'success');
      }
    },
    [showToast]
  );

  // Install delegated GPU-accelerated mouse-tracking spotlight border tracker
  useEffect(() => {
    return installSpotlightTracker();
  }, []);

  // Hydrate local IndexedDB on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [papers, questions] = await Promise.all([
          getAllSavedPapers(),
          getAllSavedQuestions(),
        ]);
        if (!active) return;

        if (papers.length > 0) {
          setSavedPapers(papers);
          const storedId = localStorage.getItem(ACTIVE_PAPER_ID_KEY);
          const match = papers.find((p) => p.id === storedId) || papers[0];
          if (match?.paper) {
            const cloned = JSON.parse(JSON.stringify(match.paper)) as ExamPaperState;
            lastSavedPaperJsonRef.current = JSON.stringify(cloned);
            setPaper(cloned);
            setActivePaperId(match.id);
          }
          setSavedQuestions(questions);
        } else {
          // Seed initial sample paper & questions into IndexedDB on first launch
          const initial = createInitialSamplePaper();
          const initialId = createStableId('paper');
          const initialRecord = examPaperToSavedRecord(initialId, initial);
          await upsertSavedPaper(initialRecord);
          const bankRecords = initial.questions.map((q) =>
            questionToBankRecord(q, {
              classLevel: initial.header.classLevel,
              subject: initial.header.subject,
              chapter: initial.chapterFocus || 'General',
              language: initial.language,
            })
          );
          await upsertManyQuestions(bankRecords);
          const [seededPapers, seededQs] = await Promise.all([
            getAllSavedPapers(),
            getAllSavedQuestions(),
          ]);
          if (active) {
            lastSavedPaperJsonRef.current = JSON.stringify(initial);
            setPaper(initial);
            setActivePaperId(initialId);
            setSavedPapers(seededPapers);
            setSavedQuestions(seededQs);
          }
        }
      } catch {
        // App still works in memory if IndexedDB is blocked in strict private mode
      } finally {
        if (active) setDbHydrated(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Persist active paper & ID safely to localStorage + dirty-checked debounced IndexedDB auto-save
  useEffect(() => {
    if (!dbHydrated || confidentialMode) return;
    try {
      localStorage.setItem(ACTIVE_PAPER_ID_KEY, activePaperId);
    } catch {
      // Ignore storage quota errors
    }

    const serialized = JSON.stringify(paper);
    if (serialized === lastSavedPaperJsonRef.current) return;

    const snapshotId = activePaperId;
    const snapshotPaper = JSON.parse(serialized) as ExamPaperState;

    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = window.setTimeout(async () => {
      autoSaveTimerRef.current = null;
      if (confidentialMode) return;
      try {
        const record = examPaperToSavedRecord(snapshotId, snapshotPaper);
        await upsertSavedPaper(record);
        lastSavedPaperJsonRef.current = serialized;
        const allPapers = await getAllSavedPapers();
        setSavedPapers(allPapers);

        const cloudCfg = supabaseConfigRef.current;
        if (cloudCfg.enabled && cloudCfg.autoSync && cloudCfg.url && cloudCfg.anonKey) {
          pushSinglePaperToSupabase(cloudCfg, record).catch(() => {});
        }
      } catch {
        // Silent fallback if browser quota is reached
      }
    }, 700);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [paper, activePaperId, dbHydrated, confidentialMode]);

  // Persist settings to localStorage
  const handleSaveAiSettings = (next: AISettings) => {
    setAiSettings(next);
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(next));
  };

  const handleSaveSpotifySettings = (next: SpotifySettings) => {
    setSpotifySettings(next);
    localStorage.setItem(SPOTIFY_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  };

  const handleSaveSupabaseConfig = (next: SupabaseConfig) => {
    setSupabaseConfig(next);
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(next));
  };

  // Auto-save newly generated or edited questions into My Question Bank (skipped in Confidential Exam Mode)
  const persistQuestionsToBank = useCallback(
    async (qs: ExamQuestion[], stateSnapshot: ExamPaperState) => {
      if (confidentialMode) return;
      try {
        const records = qs.map((q) =>
          questionToBankRecord(q, {
            classLevel: stateSnapshot.header.classLevel,
            subject: q.subject || stateSnapshot.header.subject,
            chapter: stateSnapshot.chapterFocus || 'General',
            language: stateSnapshot.language,
          })
        );
        await upsertManyQuestions(records);
        const updated = await getAllSavedQuestions();
        setSavedQuestions(updated);

        if (
          supabaseConfig.enabled &&
          supabaseConfig.autoSync &&
          supabaseConfig.url &&
          supabaseConfig.anonKey &&
          records.length === 1
        ) {
          pushSingleQuestionToSupabase(supabaseConfig, records[0]).catch(() => {});
        }
      } catch {
        // Ignore storage errors silently
      }
    },
    [supabaseConfig, confidentialMode]
  );

  // Clean up combined print mode after print dialog closes
  useEffect(() => {
    const afterPrint = () => setPrintCombinedMode(false);
    window.addEventListener('afterprint', afterPrint);
    return () => window.removeEventListener('afterprint', afterPrint);
  }, []);

  const handlePrintSingle = () => {
    if (workspaceMode === 'lesson' || workspaceMode === 'daily_update') {
      window.print();
      return;
    }
    setPrintCombinedMode(false);
    window.setTimeout(() => window.print(), 60);
  };

  const handlePrintCombined = () => {
    setPrintCombinedMode(true);
    window.setTimeout(() => window.print(), 100);
  };

  // Language switching (relocalizes header presets + bank-linked questions cleanly)
  const handleLanguageChange = (nextLang: PaperLanguage) => {
    setPaper((prev) => {
      const nextLocale = nextLang === 'bilingual' ? 'en' : nextLang;
      const strings = PAPER_STRINGS[nextLocale];
      const nextTitle =
        prev.header.examTitle === 'Unit Test — I' ||
        prev.header.examTitle === 'इकाई परीक्षा — १' ||
        prev.header.examTitle === 'घटक चाचणी — १'
          ? strings.examTitlePresets.unit_test
          : prev.header.examTitle === 'Mid-Term Examination' ||
              prev.header.examTitle === 'प्रथम सत्र परीक्षा'
            ? strings.examTitlePresets.mid_term
            : prev.header.examTitle === 'Annual Examination' ||
                prev.header.examTitle === 'वार्षिक परीक्षा'
              ? strings.examTitlePresets.annual
              : prev.header.examTitle;

      return {
        ...prev,
        language: nextLang,
        header: { ...prev.header, examTitle: nextTitle },
        questions: relocalizePaperQuestions(
          prev.questions,
          nextLang,
          prev.secondaryLanguage,
          prev.blueprint,
          Boolean(prev.pyqMode)
        ),
      };
    });
  };

  const handleSecondaryLanguageChange = (secLang: SecondaryLanguage) => {
    setPaper((prev) => ({
      ...prev,
      secondaryLanguage: secLang,
      questions: relocalizePaperQuestions(
        prev.questions,
        prev.language,
        secLang,
        prev.blueprint,
        Boolean(prev.pyqMode)
      ),
    }));
  };

  const handleHeaderChange = (patch: Partial<ExamPaperState['header']>) => {
    setPaper((prev) => ({
      ...prev,
      header: { ...prev.header, ...patch },
    }));
  };

  const handleApplyPreset = (presetId: string) => {
    const boardPresets = getBoardBlueprintPresets(paper.header.board, paper.header.classLevel);
    const preset =
      boardPresets.find((p) => p.id === presetId) ||
      BLUEPRINT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const nextBlueprint: ExamPaperState['blueprint'] = {
      A: { id: 'A', ...preset.sections.A },
      B: { id: 'B', ...preset.sections.B },
      C: { id: 'C', ...preset.sections.C },
      D: { id: 'D', ...preset.sections.D },
    };
    const strings = PAPER_STRINGS[paper.language === 'bilingual' ? 'en' : paper.language];
    const questions = generatePaperFromBank({
      subject: paper.header.subject,
      classLevel: paper.header.classLevel,
      language: paper.language,
      secondaryLanguage: paper.secondaryLanguage,
      blueprint: nextBlueprint,
      shuffle: true,
      selectedChapters: paper.selectedChapters,
      pyqMode: Boolean(paper.pyqMode),
    });
    const nextState: ExamPaperState = {
      ...paper,
      header: {
        ...paper.header,
        timeAllowed: preset.time,
        examTitle: strings.examTitlePresets[preset.examTitleKey],
      },
      blueprint: nextBlueprint,
      questions,
    };
    setPaper(nextState);
    void persistQuestionsToBank(questions, nextState);
    showToast(`Applied ${preset.label} blueprint`, 'success');
  };

  const handleUpdateSectionBlueprint = (
    sec: SectionId,
    patch: Partial<ExamPaperState['blueprint'][SectionId]>
  ) => {
    setPaper((prev) => {
      const updatedSec = { ...prev.blueprint[sec], ...patch };
      const nextBlueprint = { ...prev.blueprint, [sec]: updatedSec };

      // Preserve each existing question's own mark value so manual inline mark edits are never overwritten
      let nextQuestions = [...prev.questions];

      if (!updatedSec.enabled || updatedSec.count <= 0) {
        nextQuestions = nextQuestions.filter((q) => q.section !== sec);
      } else {
        const currentSecQs = nextQuestions.filter((q) => q.section === sec);
        if (currentSecQs.length > updatedSec.count) {
          let kept = 0;
          nextQuestions = nextQuestions.filter((q) => {
            if (q.section !== sec) return true;
            kept += 1;
            return kept <= updatedSec.count;
          });
        } else if (currentSecQs.length < updatedSec.count) {
          const needed = updatedSec.count - currentSecQs.length;
          const generatedExtra = generatePaperFromBank({
            subject: prev.header.subject,
            classLevel: prev.header.classLevel,
            language: prev.language,
            secondaryLanguage: prev.secondaryLanguage,
            blueprint: {
              ...nextBlueprint,
              A: { ...nextBlueprint.A, enabled: sec === 'A', count: sec === 'A' ? needed : 0 },
              B: { ...nextBlueprint.B, enabled: sec === 'B', count: sec === 'B' ? needed : 0 },
              C: { ...nextBlueprint.C, enabled: sec === 'C', count: sec === 'C' ? needed : 0 },
              D: { ...nextBlueprint.D, enabled: sec === 'D', count: sec === 'D' ? needed : 0 },
            },
            shuffle: true,
            selectedChapters: prev.selectedChapters,
            pyqMode: Boolean(prev.pyqMode),
          });
          // Insert after last question of this section
          const ordered: ExamQuestion[] = [];
          const sectionsOrder: SectionId[] = ['A', 'B', 'C', 'D'];
          for (const s of sectionsOrder) {
            ordered.push(...nextQuestions.filter((q) => q.section === s));
            if (s === sec) ordered.push(...generatedExtra);
          }
          nextQuestions = ordered;
        }
      }

      if (sec === 'D' && typeof patch.includeOrChoice === 'boolean') {
        nextQuestions = relocalizePaperQuestions(
          nextQuestions,
          prev.language,
          prev.secondaryLanguage,
          nextBlueprint,
          Boolean(prev.pyqMode)
        );
      }

      return {
        ...prev,
        blueprint: nextBlueprint,
        questions: nextQuestions,
      };
    });
  };

  const handleAddReferenceSources = (items: ReferenceSourceItem[]) => {
    if (items.length === 0) return;
    setReferenceSources((prev) => [...prev, ...items]);
  };

  const handleRemoveReferenceSource = (id: string) => {
    setReferenceSources((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearReferenceSources = () => {
    setReferenceSources([]);
  };

  const handleAddManualQuestion = (q: Omit<ExamQuestion, 'id'>) => {
    const created: ExamQuestion = {
      ...q,
      id: createStableId('man'),
    };
    const nextState: ExamPaperState = {
      ...paper,
      questions: [...paper.questions, created],
    };
    setPaper(nextState);
    void persistQuestionsToBank([created], nextState);
    showToast(`Added question to Section ${created.section} & saved to My Bank`, 'success');
  };

  const handleUpdateQuestion = (id: string, patch: Partial<ExamQuestion>) => {
    const target = paper.questions.find((q) => q.id === id);
    const nextQuestions = paper.questions.map((q) => (q.id === id ? { ...q, ...patch } : q));
    const nextState: ExamPaperState = { ...paper, questions: nextQuestions };
    setPaper(nextState);
    if (target && (patch.text || patch.answer || patch.options || patch.orText || patch.marks !== undefined)) {
      const updatedQ: ExamQuestion = { ...target, ...patch };
      void persistQuestionsToBank([updatedQ], nextState);
    }
  };

  const handleRegenerateQuestion = (id: string) => {
    setPaper((prev) => {
      const target = prev.questions.find((q) => q.id === id);
      if (!target) return prev;
      const usedBankIds = new Set(prev.questions.map((q) => q.bankId).filter(Boolean) as string[]);
      const swapped = regenerateSingleQuestion(
        target,
        usedBankIds,
        prev.header.subject,
        prev.header.classLevel,
        prev.language,
        prev.secondaryLanguage,
        Boolean(prev.blueprint[target.section]?.includeOrChoice),
        Boolean(prev.pyqMode)
      );
      if (!swapped) {
        showToast('No extra alternate question in this section yet.', 'neutral');
        return prev;
      }
      showToast('Question swapped', 'success');
      return {
        ...prev,
        questions: prev.questions.map((q) => (q.id === id ? swapped : q)),
      };
    });
  };

  const handleMoveQuestion = (id: string, direction: 'up' | 'down') => {
    setPaper((prev) => {
      const idx = prev.questions.findIndex((q) => q.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.questions.length) return prev;
      const copy = [...prev.questions];
      // If moving across section boundaries, adopt target question's section
      const moving = { ...copy[idx], section: copy[targetIdx].section };
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = moving;
      return { ...prev, questions: copy };
    });
  };

  const handleDeleteQuestion = (id: string) => {
    setPaper((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
    }));
  };

  // BYOK Gemini 2.5 Flash Generation (merges multi-file attachments & extracted text)
  const handleGenerateWithAI = async ({
    chapterName,
    instructions,
    referenceText: refNotes,
    attachments,
    paperOverride,
  }: {
    chapterName: string;
    instructions: string;
    referenceText?: string;
    attachments: Array<{ name: string; mimeType: string; base64: string }>;
    paperOverride?: ExamPaperState;
  }) => {
    if (!hasConfiguredGeminiKey(aiSettings)) {
      setGeminiSetupOpen(true);
      setAiError(null);
      return;
    }

    const basePaper = paperOverride || paper;
    setAiError(null);
    setAiGenerating(true);
    try {
      const langDesc =
        basePaper.language === 'hi'
          ? 'Hindi (Devanagari script, use (अ)/(ब)/(क)/(ड) answer markers)'
          : basePaper.language === 'mr'
            ? 'Marathi (Devanagari script, use (अ)/(ब)/(क)/(ड) answer markers)'
            : basePaper.language === 'bilingual'
              ? `Bilingual English (in text/options/answer) AND ${basePaper.secondaryLanguage === 'hi' ? 'Hindi' : 'Marathi'} translation (in textSecondary/optionsSecondary/answerSecondary)`
              : 'English';

      const blueprintSummary = (['A', 'B', 'C', 'D'] as SectionId[])
        .filter((s) => basePaper.blueprint[s].enabled && basePaper.blueprint[s].count > 0)
        .map((s) => {
          const bp = basePaper.blueprint[s];
          const orNote = s === 'D' && bp.includeOrChoice ? ' (include internal choice in orText & orAnswer)' : '';
          return `Section ${s}: exactly ${bp.count} questions × ${bp.marksPerQuestion} marks each${orNote}`;
        })
        .join('\n');

      const isCommerceSenior =
        basePaper.header.subject === 'accountancy' || basePaper.header.subject === 'economics';

      const commerceGuidance = isCommerceSenior
        ? `\nCBSE Class 11–12 ${basePaper.header.subject.toUpperCase()} Guidance:
- Follow the CBSE (NCERT) board pattern: include Assertion–Reason questions (use kind: "assertion_reason" with 4 options "(a) Both Assertion (A) and Reason (R) are true and R is the correct explanation of A", etc.) alongside MCQs in Section A, 3-mark short/numerical questions in Section B, 4-mark Case-Based / source-based questions (kind: "case_study") in Section C, and 6-mark long / comprehensive numericals with internal OR choice in Section D.
- Whenever a question or answer involves Accountancy Journal Entries, Ledger T-Accounts, Balance Sheets, Trial Balances, or Economics schedules / comparison tables, populate structured "tableData" (for question data) and/or "answerTableData" (for the solution table) as { caption, headers, rows }.`
        : '';

      const trimmedRef = refNotes?.trim() ? refNotes.trim().slice(0, 18000) : '';

      const systemInstruction = `You are a senior Indian school teacher and CBSE/ICSE/Maharashtra State Board paper setter. Return ONLY valid JSON with a top-level "questions" array. Every question must match the exact requested language, class level, board style, and section marks blueprint. Provide accurate answers and concise step-by-step markingScheme arrays for teachers.`;

      const selectedChapterList = basePaper.selectedChapters?.length
        ? basePaper.selectedChapters.join('; ')
        : '';

      const attachmentNote =
        attachments.length > 0
          ? `Use ALL ${attachments.length} attached textbook page(s)/document(s) (${attachments.map((a) => a.name).join(', ')}) as primary source material.`
          : '';

      const prompt = `Create a complete school exam paper:
Board: ${basePaper.header.board === 'Custom' ? basePaper.header.customBoardName || 'Indian School Board' : basePaper.header.board}
Class: ${basePaper.header.classLevel}
Subject: ${basePaper.header.subject}
Chapter / Topic: ${chapterName}
${selectedChapterList ? `Checked Syllabus Chapters: ${selectedChapterList}` : ''}
${basePaper.pyqMode ? 'PYQ Focus: Weight questions toward high-frequency past 10-year board exam & official specimen patterns, and tag items with ["PYQ Pattern"] or ["Competency Based"].' : ''}
Language: ${langDesc}
${instructions ? `Additional Teacher Notes: ${instructions}` : ''}
${attachmentNote}
${trimmedRef ? `\nReference Chapter / eBook Material:\n"""\n${trimmedRef}\n"""\nBase questions directly on this material while matching the blueprint.` : ''}
${commerceGuidance}

Blueprint:
${blueprintSummary}

For Section A use a mix of mcq (with 4 options array), assertion_reason, fill_blank, and true_false. For Section D provide detailed long/case_study questions with markingScheme steps.`;

      const data = await callGeminiDirect<{ questions?: Partial<ExamQuestion>[] }>(
        prompt,
        null,
        {
          systemInstruction,
          attachments,
          responseSchema: QUESTION_LIST_SCHEMA,
          aiSettings,
        }
      );

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('Gemini returned no questions. Try refining the chapter name or attached sources.');
      }

      const formatted: ExamQuestion[] = data.questions.map((raw, idx) => {
        const sec: SectionId =
          raw.section === 'A' || raw.section === 'B' || raw.section === 'C' || raw.section === 'D'
            ? raw.section
            : 'A';
        const parsedMarks = Number(raw.marks);
        return {
          id: `${createStableId('ai')}-${idx}`,
          section: sec,
          kind: raw.kind || (sec === 'A' ? 'mcq' : sec === 'D' ? 'long' : 'short'),
          marks:
            Number.isFinite(parsedMarks) && parsedMarks > 0
              ? parsedMarks
              : basePaper.blueprint[sec].marksPerQuestion,
          text: String(raw.text || 'Question text'),
          textSecondary: raw.textSecondary ? String(raw.textSecondary) : undefined,
          options: Array.isArray(raw.options) && raw.options.length > 0 ? raw.options.map(String) : undefined,
          optionsSecondary:
            Array.isArray(raw.optionsSecondary) && raw.optionsSecondary.length > 0
              ? raw.optionsSecondary.map(String)
              : undefined,
          orText: raw.orText ? String(raw.orText) : undefined,
          orTextSecondary: raw.orTextSecondary ? String(raw.orTextSecondary) : undefined,
          answer: String(raw.answer || 'Answer key pending.'),
          answerSecondary: raw.answerSecondary ? String(raw.answerSecondary) : undefined,
          orAnswer: raw.orAnswer ? String(raw.orAnswer) : undefined,
          markingScheme: Array.isArray(raw.markingScheme)
            ? raw.markingScheme.map(String)
            : undefined,
          tableData: sanitizeTableData(raw.tableData),
          orTableData: sanitizeTableData(raw.orTableData),
          answerTableData: sanitizeTableData(raw.answerTableData),
          tags:
            Array.isArray(raw.tags) && raw.tags.length > 0
              ? raw.tags.map(String)
              : basePaper.pyqMode
              ? ['PYQ Pattern']
              : undefined,
          sourceTag: 'ai',
          subject: basePaper.header.subject,
        };
      });

      const nextState: ExamPaperState = {
        ...basePaper,
        chapterFocus: chapterName,
        questions: formatted,
      };
      setPaper(nextState);
      void persistQuestionsToBank(formatted, nextState);
      showToast(`Generated ${formatted.length} Gemini questions & saved to My Bank`, 'success');
    } catch (err) {
      if (isMissingGeminiKeyError(err)) {
        setGeminiSetupOpen(true);
        setAiError(null);
        return;
      }
      setAiError(err instanceof Error ? err.message : 'Unable to generate questions with Gemini.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Bridge Lesson Planner -> Exam Paper Generator
  const handleGenerateExamFromLesson = (plan: LessonPlanState) => {
    const lessonNotes = lessonPlanToNotesText(plan);
    setReferenceText(lessonNotes);
    setReferenceSources([]);

    const nextState: ExamPaperState = {
      ...paper,
      chapterFocus: plan.chapterTitle,
      header: {
        ...paper.header,
        schoolName: plan.schoolName,
        board: plan.board,
        classLevel: plan.classLevel,
        subject: plan.subject,
      },
    };

    setPaper(nextState);
    setWorkspaceMode('exam');
    setStudioTab('builder');

    if (hasConfiguredGeminiKey(aiSettings)) {
      showToast(`Generating exam worksheet from "${plan.chapterTitle}" via Gemini 2.5 Flash…`, 'neutral');
      void handleGenerateWithAI({
        chapterName: plan.chapterTitle,
        instructions: 'Create a balanced assessment directly testing the learning objectives and concepts in this lesson plan.',
        referenceText: lessonNotes,
        attachments: [],
        paperOverride: nextState,
      });
    } else {
      showToast(`Loaded "${plan.chapterTitle}" notes into Exam Studio. Add a free Gemini key to generate.`, 'neutral');
      setGeminiSetupOpen(true);
    }
  };

  // Saved Papers Library actions — updates the exact active record cleanly without duplicating or clobbering others
  const handleSaveCurrentPaper = async () => {
    if (confidentialMode) {
      showToast(
        'Confidential Exam Mode is ON — turn it off to save papers to browser storage.',
        'neutral'
      );
      return;
    }
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    try {
      const targetId = activePaperId || createStableId('paper');
      const snapshot = JSON.parse(JSON.stringify(paper)) as ExamPaperState;
      const record = examPaperToSavedRecord(targetId, snapshot);
      await upsertSavedPaper(record);
      lastSavedPaperJsonRef.current = JSON.stringify(snapshot);
      if (targetId !== activePaperId) {
        setActivePaperId(targetId);
      }
      try {
        localStorage.setItem(ACTIVE_PAPER_ID_KEY, targetId);
      } catch {
        // Ignore quota errors
      }
      const list = await getAllSavedPapers();
      setSavedPapers(list);
      showToast('Saved!', 'success');
    } catch {
      showToast('Could not save paper to browser storage.', 'error');
    }
  };

  const handleCreateNewPaper = () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const freshId = createStableId('paper');
    const freshPaper = createInitialSamplePaper();
    lastSavedPaperJsonRef.current = JSON.stringify(freshPaper);
    setActivePaperId(freshId);
    setPaper(freshPaper);
    setReferenceText('');
    setReferenceSources([]);
    setAiError(null);
    setStudioTab('builder');
    if (!confidentialMode) {
      try {
        localStorage.setItem(ACTIVE_PAPER_ID_KEY, freshId);
      } catch {
        // Ignore quota errors
      }
    }
    showToast('Started a new paper draft', 'success');
  };

  const handleLoadPaper = (record: SavedPaperRecord) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const cloned = JSON.parse(JSON.stringify(record.paper)) as ExamPaperState;
    lastSavedPaperJsonRef.current = JSON.stringify(cloned);
    setPaper(cloned);
    setActivePaperId(record.id);
    setAiError(null);
    setStudioTab('builder');
    if (!confidentialMode) {
      try {
        localStorage.setItem(ACTIVE_PAPER_ID_KEY, record.id);
      } catch {
        // Ignore quota errors
      }
    }
    showToast(`Loaded "${record.title}"`, 'success');
  };

  const handleDuplicatePaper = async (record: SavedPaperRecord) => {
    const copy = await duplicateSavedPaper(record);
    const list = await getAllSavedPapers();
    setSavedPapers(list);
    showToast(`Duplicated "${copy.title}"`, 'success');
  };

  const handleDeletePaper = async (id: string) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    await deleteSavedPaper(id);
    const list = await getAllSavedPapers();
    setSavedPapers(list);
    if (id === activePaperId) {
      if (list.length > 0) {
        const cloned = JSON.parse(JSON.stringify(list[0].paper)) as ExamPaperState;
        lastSavedPaperJsonRef.current = JSON.stringify(cloned);
        setActivePaperId(list[0].id);
        setPaper(cloned);
      } else {
        handleCreateNewPaper();
      }
    }
    showToast('Deleted paper from Saved Papers');
  };

  const handleInsertSavedQuestion = (record: SavedQuestionRecord) => {
    const inserted: ExamQuestion = {
      id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      section: record.section,
      kind: record.kind,
      marks: record.marks,
      text: record.text,
      textSecondary: record.textSecondary,
      options: record.options ? [...record.options] : undefined,
      optionsSecondary: record.optionsSecondary ? [...record.optionsSecondary] : undefined,
      orText: record.orText,
      orTextSecondary: record.orTextSecondary,
      answer: record.answer,
      answerSecondary: record.answerSecondary,
      orAnswer: record.orAnswer,
      markingScheme: record.markingScheme ? [...record.markingScheme] : undefined,
      tableData: record.tableData,
      orTableData: record.orTableData,
      answerTableData: record.answerTableData,
      sourceTag: record.sourceTag || 'manual',
      subject: record.subject,
    };
    setPaper((prev) => ({
      ...prev,
      questions: [...prev.questions, inserted],
    }));
    showToast(`Inserted question into Section ${record.section}`, 'success');
  };

  const handleDeleteSavedQuestion = async (id: string) => {
    await deleteSavedQuestion(id);
    const list = await getAllSavedQuestions();
    setSavedQuestions(list);
    showToast('Removed question from My Bank');
  };

  // JSON Backup Export & Import
  const handleExportBackup = async () => {
    try {
      const payload = await exportDatabasePayload();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      a.download = `prashnapatra-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Exported database backup (.json)', 'success');
    } catch {
      showToast('Could not export backup file.', 'error');
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      validateBackupJsonFile(file);
      const text = await file.text();
      const parsed = JSON.parse(text) as DatabaseBackupPayload;
      const { papersImported, questionsImported } = await importDatabasePayload(parsed);
      const [papers, questions] = await Promise.all([
        getAllSavedPapers(),
        getAllSavedQuestions(),
      ]);
      setSavedPapers(papers);
      setSavedQuestions(questions);
      showToast(
        `Restored ${papersImported} papers and ${questionsImported} questions`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Invalid backup .json file. Please choose a valid PrashnaPatra export.',
        'error'
      );
    }
  };

  // Manual Supabase Cloud Sync
  const handleSyncNow = async () => {
    const [localPapers, localQuestions] = await Promise.all([
      getAllSavedPapers(),
      getAllSavedQuestions(),
    ]);
    const result = await syncWithSupabase(supabaseConfig, localPapers, localQuestions);
    for (const p of result.remotePapers) {
      await upsertSavedPaper(p);
    }
    await upsertManyQuestions(result.remoteQuestions);
    const [mergedPapers, mergedQuestions] = await Promise.all([
      getAllSavedPapers(),
      getAllSavedQuestions(),
    ]);
    setSavedPapers(mergedPapers);
    setSavedQuestions(mergedQuestions);
    handleSaveSupabaseConfig({
      ...supabaseConfig,
      lastSyncedAt: new Date().toISOString(),
    });
    showToast(
      `Synced ${mergedPapers.length} papers & ${mergedQuestions.length} questions`,
      'success'
    );
  };

  const handleCopyFormatted = async () => {
    try {
      await copyFormattedPaperToClipboard(paper, previewTab === 'answerKey');
      showToast(
        previewTab === 'answerKey'
          ? 'Copied formatted Answer Key for Word / Docs'
          : 'Copied formatted Question Paper for Word / Docs',
        'success'
      );
    } catch {
      showToast('Clipboard copy failed in this browser.', 'error');
    }
  };

  const handleDownloadDoc = () => {
    try {
      const filename = downloadFormattedPaperDoc(paper, previewTab === 'answerKey');
      showToast(`Exported ${filename}`, 'success');
    } catch {
      showToast('Unable to export .doc file.', 'error');
    }
  };

  const scrollToStudio = (tab?: StudioTab, mode: WorkspaceMode = 'exam') => {
    setWorkspaceMode(mode);
    if (tab) setStudioTab(tab);
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      const el = document.getElementById('studio-top') || document.getElementById('studio');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const handleReplayStaffroomIntro = () => {
    setMobileMenuOpen(false);
    window.dispatchEvent(new Event('prashnapatra:scroll-intro'));
  };

  return (
    <div className="print-root relative min-h-screen flex flex-col bg-[#070A11] text-slate-100">
      {/* Subtle Ambient Light Veils + Ultra-Fine Noise Grain behind workspace (no-print) */}
      <div
        aria-hidden="true"
        className="no-print fixed inset-0 pointer-events-none overflow-hidden z-0"
      >
        <div
          className="light-veil-indigo absolute -top-40 -left-24 w-[780px] h-[580px] rounded-full blur-3xl opacity-35 transition-colors duration-300"
          style={{
            background:
              'radial-gradient(circle at 40% 40%, var(--accent-veil) 0%, var(--accent-soft) 48%, transparent 74%)',
          }}
        />
        <div
          className="light-veil-emerald absolute -bottom-44 -right-24 w-[740px] h-[560px] rounded-full blur-3xl opacity-35"
          style={{
            background:
              'radial-gradient(circle at 55% 50%, rgba(15, 118, 110, 0.2) 0%, rgba(30, 58, 138, 0.14) 50%, transparent 74%)',
          }}
        />
        <div className="film-grain-overlay absolute inset-0 opacity-[0.03]" />
      </div>

      {/* Scroll-Driven "Harlow & Sons" Staffroom Walk-In Hero & Bone-Paper Overview (no-print) */}
      <StaffroomWalkIn
        onLaunchStudio={(mode = 'exam') => scrollToStudio('builder', mode)}
        studioAnchorId="studio-top"
      />

      {/* Sticky Frosted-Glass Command Bar (leads directly into main PrashnPatra Workspace) */}
      <header id="studio-top" className="no-print sticky top-0 z-40 h-[64px] px-4 sm:px-6 lg:px-10 bg-[#070A11]/85 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_4px_28px_rgba(0,0,0,0.55)]">
        <div className="max-w-[1600px] mx-auto h-full flex items-center justify-between gap-3">
          {/* Zone 1: Custom Geometric PrashnPatra Monogram + Wordmark */}
          <a
            href="#studio-top"
            onClick={(e) => {
              e.preventDefault();
              handleReplayStaffroomIntro();
            }}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-xl accent-badge border flex items-center justify-center shadow-sm transition-colors duration-300"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                <path
                  d="M6 4.5h8.5L19 9v10.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <path
                  d="M14.5 4.5V9H19"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.5 13h7M8.5 16.5h4.5"
                  stroke="#A5B4FC"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-slate-100">
              PrashnPatra
            </span>
          </a>

          {/* Zone 2: Liquid Spring-Physics Workspace Tabs */}
          <div className="hidden md:flex">
            <SpringPillTabs<WorkspaceMode>
              ariaLabel="Primary workspace navigation"
              value={workspaceMode}
              onChange={(mode) => scrollToStudio('builder', mode)}
              className="rounded-full"
              tabClassName="px-3.5 py-1.5 text-xs rounded-full"
              items={[
                {
                  id: 'exam',
                  label: (
                    <>
                      <span aria-hidden="true">📝</span>
                      <span>Exam Studio</span>
                    </>
                  ),
                },
                {
                  id: 'lesson',
                  label: (
                    <>
                      <span aria-hidden="true">📅</span>
                      <span>Visual Lesson Planner</span>
                    </>
                  ),
                },
                {
                  id: 'daily_update',
                  pillClassName: 'bg-[#059669] shadow-sm shadow-emerald-500/30',
                  label: (
                    <>
                      <span aria-hidden="true">📊</span>
                      <span>Daily Update</span>
                    </>
                  ),
                },
              ]}
            />
          </div>

          {/* Zone 3: Accent Color Dots + Staffroom Privacy Blur + 100% Private Badge + Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact 6-Dot Live Accent Color Switcher */}
            <div
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#0D121F]/90 border border-white/[0.08]"
              role="group"
              aria-label="Accent color theme"
            >
              {ACCENT_THEMES.map((preset) => {
                const isSelected = accentTheme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAccentTheme(preset.id);
                      showToast(`Accent theme: ${preset.label}`, 'neutral');
                    }}
                    aria-label={`${preset.label} accent color`}
                    aria-pressed={isSelected}
                    title={`${preset.label} (${preset.primary})`}
                    style={{ backgroundColor: preset.primary }}
                    className={`w-3.5 h-3.5 rounded-full transition-all duration-300 cursor-pointer ${
                      isSelected
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#070A11] scale-110'
                        : 'opacity-80 hover:opacity-100 hover:scale-110'
                    }`}
                  />
                );
              })}
            </div>

            {/* 1-Click Staffroom Privacy Blur Button (Alt+H) */}
            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              aria-pressed={privacyBlur}
              title="Staffroom Privacy Blur — hide preview pane when students walk by (Alt+H)"
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                privacyBlur
                  ? 'accent-btn-primary text-white border-white/25'
                  : 'bg-[#0D121F]/90 border-white/[0.08] text-slate-200 hover:text-white hover:border-white/20'
              }`}
            >
              {privacyBlur ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {privacyBlur ? '👁️ Blur ON' : '👁️ Privacy Blur'}
              </span>
            </button>

            {/* 100% Private & Local Trust Badge */}
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              title="Teacher Privacy & Data Guarantee — 100% Local in Your Browser"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 transition-colors duration-200 whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>🔒 100% Private &amp; Local</span>
            </button>

            <button
              type="button"
              data-spotlight=""
              onClick={() => scrollToStudio('questions', 'exam')}
              title={`Question Bank (${savedQuestions.length} saved)`}
              aria-label="Open Question Bank"
              className="spotlight-card hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-300 hover:text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <Database className="w-4 h-4 relative z-10" />
            </button>

            <button
              type="button"
              data-spotlight=""
              onClick={() => {
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              title="Settings, AI Keys & Cloud Sync"
              aria-label="Open Settings"
              className="spotlight-card hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-300 hover:text-white transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <Settings className="w-4 h-4 relative z-10" />
            </button>

            <button
              type="button"
              data-spotlight=""
              onClick={() => scrollToStudio('papers', 'exam')}
              className="spotlight-card hidden 2xl:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              title="Saved Papers & Teacher Desk"
            >
              <span className="relative z-10 w-6 h-6 rounded-full accent-pill text-white text-[11px] font-bold flex items-center justify-center transition-colors duration-300">
                <UserCheck className="w-3.5 h-3.5" />
              </span>
              <span className="relative z-10 text-xs font-semibold text-slate-100">
                Teacher Desk
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-xl text-slate-100 border border-white/[0.08] bg-[#0D121F]/90 hover:bg-white/[0.06] transition-all duration-200 active:scale-[0.98] cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="no-print md:hidden fixed inset-x-0 top-[64px] z-30 bg-[#0F172A]/95 backdrop-blur-xl border-b border-slate-800 px-5 py-4 space-y-2.5 shadow-2xl animate-modal-in"
          role="dialog"
          aria-label="Mobile navigation"
        >
          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'exam')}
            className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              workspaceMode === 'exam'
                ? 'accent-badge border'
                : 'text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            <span>📝 Exam Studio</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'lesson')}
            className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              workspaceMode === 'lesson'
                ? 'accent-badge border'
                : 'text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            <span>📅 Visual Lesson Planner</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'daily_update')}
            className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              workspaceMode === 'daily_update'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            <span>📊 Daily Update</span>
          </button>

          {/* Mobile Accent Picker + Privacy Notice */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {ACCENT_THEMES.map((preset) => {
                const isSelected = accentTheme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAccentTheme(preset.id)}
                    aria-label={`${preset.label} accent`}
                    style={{ backgroundColor: preset.primary }}
                    className={`w-4 h-4 rounded-full transition-all duration-300 cursor-pointer ${
                      isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0F172A] scale-110' : 'opacity-80'
                    }`}
                  />
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPrivacyModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
            >
              <Lock className="w-3 h-3" />
              <span>100% Private</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => scrollToStudio('questions', 'exam')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700 rounded-xl"
            >
              <Database className="w-3.5 h-3.5 accent-text" />
              Question Bank
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700 rounded-xl"
            >
              <Settings className="w-3.5 h-3.5 text-slate-300" />
              Settings
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handlePrintSingle();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white accent-btn-primary rounded-xl"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      )}

      {/* Interactive Split-Screen Studio on Architectural Obsidian Canvas (#070A11) */}
      <section
        id="studio"
        className="print-workspace relative z-10 pt-8 pb-16 px-4 sm:px-6 lg:px-8 text-slate-100"
      >
        <div className="no-print max-w-[1600px] mx-auto mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="mask-reveal-wrap">
              <div
                key={`kicker-${workspaceMode}`}
                className="mask-reveal-line flex items-center gap-2 text-xs font-medium accent-text"
              >
                <span>Editorial Workspace</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {workspaceMode === 'exam'
                    ? `Class ${paper.header.classLevel} · ${paper.header.board}`
                    : workspaceMode === 'lesson'
                      ? 'Multi-Page A4 Lesson Architecture'
                      : 'Class VII ROSE (2026–27) · Sheet Export'}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="mask-reveal-wrap">
                <h2
                  key={`heading-${workspaceMode}`}
                  className="mask-reveal-line font-editorial text-4xl sm:text-5xl font-normal tracking-tight text-slate-50 leading-none"
                >
                  {workspaceMode === 'exam'
                    ? 'Exam Studio'
                    : workspaceMode === 'lesson'
                      ? 'Visual Lesson Planner'
                      : 'Daily Class Update'}
                </h2>
              </div>

              <SpringPillTabs<WorkspaceMode>
                ariaLabel="Workspace mode"
                value={workspaceMode}
                onChange={setWorkspaceMode}
                className="rounded-full shadow-xs"
                tabClassName="px-3.5 py-1.5 text-xs rounded-full"
                items={[
                  {
                    id: 'exam',
                    label: (
                      <>
                        <FileText className="w-3.5 h-3.5" />
                        <span>Exam Studio</span>
                      </>
                    ),
                  },
                  {
                    id: 'lesson',
                    label: (
                      <>
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Lesson Planner</span>
                      </>
                    ),
                  },
                  {
                    id: 'daily_update',
                    pillClassName: 'bg-[#059669] shadow-sm shadow-emerald-500/30',
                    label: (
                      <>
                        <CalendarDays className="w-3.5 h-3.5" />
                        <span>Daily Update</span>
                      </>
                    ),
                  },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            {workspaceMode === 'exam' && confidentialMode && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 font-semibold">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                Confidential Zero-Save Active
              </span>
            )}
            <button
              type="button"
              data-spotlight=""
              onClick={handleReplayStaffroomIntro}
              title="Replay the Staffroom Walk-In Intro"
              className="spotlight-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[#D2A65A] hover:text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span className="relative z-10">↑ Staffroom Intro</span>
            </button>
            <button
              type="button"
              data-spotlight=""
              onClick={() => {
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              className="spotlight-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-slate-300 hover:text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <span className="relative z-10">AI Settings</span>
            </button>
            <button
              type="button"
              data-spotlight=""
              onClick={() => {
                setSettingsTab('cloud');
                setSettingsOpen(true);
              }}
              className="spotlight-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-slate-300 hover:text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <span className="relative z-10">Backup &amp; Cloud Sync</span>
            </button>
          </div>
        </div>

        {workspaceMode === 'daily_update' ? (
          <DailyUpdateView
            aiSettings={aiSettings}
            hasServerGeminiKey={hasServerGeminiKey}
            onOpenSettings={(t = 'ai') => {
              setSettingsTab(t);
              setSettingsOpen(true);
            }}
            onRequireGeminiKey={() => setGeminiSetupOpen(true)}
            onShowToast={showToast}
            privacyBlur={privacyBlur}
            onTogglePrivacyBlur={() => setPrivacyBlur((v) => !v)}
          />
        ) : workspaceMode === 'lesson' ? (
          <LessonPlannerView
            initialSchoolName={paper.header.schoolName}
            initialBoard={paper.header.board}
            initialClassLevel={paper.header.classLevel}
            initialSubject={paper.header.subject}
            aiSettings={aiSettings}
            hasServerGeminiKey={hasServerGeminiKey}
            onOpenSettings={(t = 'ai') => {
              setSettingsTab(t);
              setSettingsOpen(true);
            }}
            onRequireGeminiKey={() => setGeminiSetupOpen(true)}
            onGenerateExamFromLesson={handleGenerateExamFromLesson}
            onShowToast={showToast}
            privacyBlur={privacyBlur}
            onTogglePrivacyBlur={() => setPrivacyBlur((v) => !v)}
          />
        ) : (
          <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-white/[0.08] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.75)] flex flex-col lg:flex-row bg-[#0D121F]/85 backdrop-blur-xl">
            <TeacherStudio
              studioTab={studioTab}
              onStudioTabChange={setStudioTab}
              paper={paper}
              onLanguageChange={handleLanguageChange}
              onSecondaryLanguageChange={handleSecondaryLanguageChange}
              onHeaderChange={handleHeaderChange}
              onChapterFocusChange={(chapterFocus) => setPaper((prev) => ({ ...prev, chapterFocus }))}
              onSelectedChaptersChange={(selectedChapters) =>
                setPaper((prev) => ({ ...prev, selectedChapters }))
              }
              onTogglePyqMode={(pyqMode) => setPaper((prev) => ({ ...prev, pyqMode }))}
              onOpenArchiveHub={() => setArchiveOpen(true)}
              onApplyPreset={handleApplyPreset}
              onUpdateSectionBlueprint={handleUpdateSectionBlueprint}
              referenceText={referenceText}
              onReferenceTextChange={setReferenceText}
              referenceSources={referenceSources}
              onAddReferenceSources={handleAddReferenceSources}
              onRemoveReferenceSource={handleRemoveReferenceSource}
              onClearReferenceSources={handleClearReferenceSources}
              onAddManualQuestion={handleAddManualQuestion}
              onGenerateWithAI={handleGenerateWithAI}
              onShowToast={showToast}
              aiGenerating={aiGenerating}
              aiError={aiError}
              aiSettings={aiSettings}
              hasServerGeminiKey={hasServerGeminiKey}
              onOpenSettings={(t = 'ai') => {
                setSettingsTab(t);
                setSettingsOpen(true);
              }}
              onRequireGeminiKey={() => setGeminiSetupOpen(true)}
              savedPapers={savedPapers}
              savedQuestions={savedQuestions}
              activePaperId={activePaperId}
              onSaveCurrentPaper={handleSaveCurrentPaper}
              onCreateNewPaper={handleCreateNewPaper}
              onLoadPaper={handleLoadPaper}
              onDuplicatePaper={handleDuplicatePaper}
              onDeletePaper={handleDeletePaper}
              onInsertSavedQuestion={handleInsertSavedQuestion}
              onDeleteSavedQuestion={handleDeleteSavedQuestion}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              confidentialMode={confidentialMode}
              onToggleConfidentialMode={handleToggleConfidentialMode}
              onOpenPrivacyModal={() => setPrivacyModalOpen(true)}
            />

            <A4PaperPreview
              paper={paper}
              previewTab={previewTab}
              onPreviewTabChange={setPreviewTab}
              onHeaderChange={handleHeaderChange}
              onUpdateQuestion={handleUpdateQuestion}
              onRegenerateQuestion={handleRegenerateQuestion}
              onMoveQuestion={handleMoveQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onCopyFormatted={handleCopyFormatted}
              onDownloadDoc={handleDownloadDoc}
              onSaveToBank={handleSaveCurrentPaper}
              onPrintSingle={handlePrintSingle}
              onPrintCombined={handlePrintCombined}
              printCombinedMode={printCombinedMode}
              isGenerating={aiGenerating}
              privacyBlur={privacyBlur}
              onTogglePrivacyBlur={() => setPrivacyBlur((v) => !v)}
            />
          </main>
        )}
      </section>

      {/* Quiet Obsidian Editorial Footer */}
      <footer className="no-print relative z-10 border-t border-white/[0.08] bg-[#070A11]/90 py-8 px-5 sm:px-8 lg:px-12 mt-auto">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-sm text-slate-100">PrashnPatra</span>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>🔒 100% Private &amp; Local</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>BYOK Gemini 2.5 Flash</span>
            <span aria-hidden="true">·</span>
            <span>English, हिंदी &amp; मराठी</span>
            <span aria-hidden="true">·</span>
            <span>IndexedDB Local Persistence</span>
          </div>
        </div>
      </footer>

      {/* Settings Drawer/Modal (BYOK AI + Spotify + Supabase Cloud Sync + Backup) */}
      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        onClose={() => setSettingsOpen(false)}
        aiSettings={aiSettings}
        onSaveAiSettings={handleSaveAiSettings}
        hasServerGeminiKey={hasServerGeminiKey}
        spotifySettings={spotifySettings}
        onSaveSpotifySettings={handleSaveSpotifySettings}
        supabaseConfig={supabaseConfig}
        onSaveSupabaseConfig={handleSaveSupabaseConfig}
        onSyncNow={handleSyncNow}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        savedPaperCount={savedPapers.length}
        savedQuestionCount={savedQuestions.length}
        confidentialMode={confidentialMode}
        onToggleConfidentialMode={handleToggleConfidentialMode}
      />

      {/* 1-Min Free Gemini API Key Setup Modal */}
      <GeminiKeySetupModal
        open={geminiSetupOpen}
        onClose={() => setGeminiSetupOpen(false)}
        aiSettings={aiSettings}
        onSaveAiSettings={handleSaveAiSettings}
        onOpenFullSettings={() => {
          setSettingsTab('ai');
          setSettingsOpen(true);
        }}
        onSavedAndReady={() => showToast('Gemini 2.5 Flash key saved locally — ready to generate!', 'success')}
      />

      {/* Teacher Privacy & Data Guarantee Modal */}
      <PrivacyGuaranteeModal
        open={privacyModalOpen}
        onClose={() => setPrivacyModalOpen(false)}
      />

      {/* Official Board Books & Past Papers Hub Modal */}
      <OfficialArchiveModal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        activeBoard={paper.header.board}
        activeClassLevel={paper.header.classLevel}
        activeSubject={paper.header.subject}
      />

      {/* Collapsible Floating Bottom-Left Spotify Focus Player (hidden on print) */}
      <FloatingSpotifyPlayer
        spotifySettings={spotifySettings}
        onOpenSpotifySettings={() => {
          setSettingsTab('spotify');
          setSettingsOpen(true);
        }}
        onShowToast={showToast}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl border animate-modal-in ${
            toast.tone === 'success'
              ? 'bg-[#059669] text-white border-emerald-400/50'
              : toast.tone === 'error'
                ? 'bg-red-600 text-white border-red-400/50'
                : 'bg-slate-900 text-slate-100 border-indigo-500/30'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
