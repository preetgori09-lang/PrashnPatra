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
import { AnswerSheetGraderModal } from './components/AnswerSheetGraderModal';
import { DailyUpdateView } from './components/DailyUpdateView';
import { FloatingSpotifyPlayer } from './components/FloatingSpotifyPlayer';
import { FloatingSymbolToolbar } from './components/FloatingSymbolToolbar';
import { GeminiKeySetupModal } from './components/GeminiKeySetupModal';
import { HodAuditModal } from './components/HodAuditModal';
import { LessonPlannerView } from './components/LessonPlannerView';
import { OfficialArchiveModal } from './components/OfficialArchiveModal';
import { OmrSheetModal } from './components/OmrSheetModal';
import { PatchNotesModal } from './components/PatchNotesModal';
import { PrivacyGuaranteeModal } from './components/PrivacyGuaranteeModal';
import { ProxyWorksheetModal } from './components/ProxyWorksheetModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RemedialBoosterModal } from './components/RemedialBoosterModal';
import { RevisionCheatSheetModal } from './components/RevisionCheatSheetModal';
import { SeatingPlanModal } from './components/SeatingPlanModal';
import { SettingsModal, type SettingsModalTab } from './components/SettingsModal';
import { SmartboardVivaOverlay } from './components/SmartboardVivaOverlay';
import { SpringPillTabs } from './components/SpringPillTabs';
import { HaldenBowlHero } from './components/HaldenBowlHero';
import { StaffroomStickyNotes } from './components/StaffroomStickyNotes';
import { StudentQuizView } from './components/StudentQuizView';
import { TeacherStudio, type StudioTab } from './components/TeacherStudio';
import { APP_VERSION, DISMISSED_VERSION_KEY } from './data/patchNotes';
import { transformSingleQuestion } from './utils/practicalTools';
import type { ParsedVoiceCommand } from './utils/v3Tools';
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
import { exportCompleteChapterPackPdf } from './utils/exportChapterPackPdf';
import {
  callGeminiDirect,
  getGeminiPoolStatus,
  isMissingGeminiKeyError,
  QUESTION_LIST_SCHEMA,
} from './utils/geminiDirect';
import { createStarterLessonPlan, lessonPlanToNotesText } from './utils/lessonPlanGenerator';
import { parseNotesToQuestions } from './utils/notesParser';
import {
  createInitialSamplePaper,
  generatePaperFromBank,
  regenerateSingleQuestion,
  relocalizePaperQuestions,
} from './utils/paperGenerator';
import { generateThreePaperSets, type PaperSetCode } from './utils/paperSets';
import {
  decodeQuizFromLocation,
  encodeQuizShareUrl,
  type SharedQuizPayload,
} from './utils/quizShare';
import {
  loadSchoolBranding,
  saveSchoolBranding,
  type SchoolBranding,
} from './utils/schoolBranding';
import {
  DEFAULT_SPOTIFY_SETTINGS,
  SPOTIFY_SETTINGS_STORAGE_KEY,
  type SpotifySettings,
} from './utils/spotifySearch';
import { installSpotlightTracker } from './utils/spotlightTracker';

const ACTIVE_LESSON_SNAPSHOT_KEY = 'prashnapatra_active_lesson_snapshot_v1';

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
  const [, setKeyPoolVersion] = useState(0);
  useEffect(() => {
    const refreshPool = () => setKeyPoolVersion((v) => v + 1);
    window.addEventListener('prashnapatra:key-pool-updated', refreshPool);
    window.addEventListener('storage', refreshPool);
    return () => {
      window.removeEventListener('prashnapatra:key-pool-updated', refreshPool);
      window.removeEventListener('storage', refreshPool);
    };
  }, []);

  const geminiPoolStatus = getGeminiPoolStatus(aiSettings);
  const hasServerGeminiKey = geminiPoolStatus.activeKeys > 0;
  const [usingOfflineBank, setUsingOfflineBank] = useState<boolean>(
    () => geminiPoolStatus.usingOfflineFallback
  );

  const keyStatusMode: 'personal' | 'school' | 'offline' =
    geminiPoolStatus.activeKeys === 0
      ? 'offline'
      : geminiPoolStatus.hasPersonalKey
        ? 'personal'
        : 'school';

  const openPersonalKeySettings = () => {
    setMobileMenuOpen(false);
    setSettingsTab('ai');
    setFocusKeyInput(true);
    setSettingsOpen(true);
  };

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsModalTab>('ai');
  const [focusKeyInput, setFocusKeyInput] = useState(false);
  const [geminiSetupOpen, setGeminiSetupOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [graderOpen, setGraderOpen] = useState(false);
  const [vivaOpen, setVivaOpen] = useState(false);
  const [proxyOpen, setProxyOpen] = useState(false);
  const [omrOpen, setOmrOpen] = useState(false);
  const [remedialOpen, setRemedialOpen] = useState(false);
  const [seatingOpen, setSeatingOpen] = useState(false);
  const [hodAuditOpen, setHodAuditOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [patchNotesOpen, setPatchNotesOpen] = useState(false);
  const [privacyBlur, setPrivacyBlur] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISSED_VERSION_KEY) !== APP_VERSION) {
        const timer = window.setTimeout(() => setPatchNotesOpen(true), 800);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors
    }
    return undefined;
  }, []);
  const [confidentialMode, setConfidentialMode] = useState(false);
  const [accentTheme, setAccentTheme] = useState<AccentThemeId>(() => loadSavedAccentTheme());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'setup' | 'preview'>('setup');

  // V2 Features: Shared Student Quiz, School Branding, Paper Sets A/B/C, Chapter Pack PDF
  const [sharedQuiz, setSharedQuiz] = useState<SharedQuizPayload | null>(() =>
    decodeQuizFromLocation()
  );
  const [schoolBranding, setSchoolBranding] = useState<SchoolBranding>(() =>
    loadSchoolBranding()
  );
  const [generatedSets, setGeneratedSets] = useState<Record<PaperSetCode, ExamPaperState> | null>(
    null
  );
  const [activeSet, setActiveSet] = useState<PaperSetCode>('A');
  const [exportingChapterPack, setExportingChapterPack] = useState(false);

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

  // Persist school logo & diagonal print watermark locally
  useEffect(() => {
    saveSchoolBranding(schoolBranding);
  }, [schoolBranding]);

  // Active paper reflects Set A / B / C when generated, otherwise master paper
  const activePaper = generatedSets ? generatedSets[activeSet] : paper;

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
    if (generatedSets) {
      setGeneratedSets((prev) => {
        if (!prev) return null;
        const updated = { ...prev };
        (['A', 'B', 'C'] as PaperSetCode[]).forEach((code) => {
          updated[code] = {
            ...updated[code],
            questions: updated[code].questions.map((q) =>
              q.id === id ? { ...q, ...patch } : q
            ),
          };
        });
        return updated;
      });
    }
    if (target && (patch.text || patch.answer || patch.options || patch.orText || patch.marks !== undefined || patch.diagramSvg !== undefined)) {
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

  // Automatic multi-key Gemini rotation with seamless offline CBSE Bank + Notes Synthesizer fallback
  const applyOfflinePaperFallback = (
    basePaper: ExamPaperState,
    chapterName: string,
    refNotes?: string
  ) => {
    const trimmedRef = (refNotes || '').trim();
    const notesResult =
      trimmedRef.length >= 40
        ? parseNotesToQuestions({
            notesText: trimmedRef,
            paperLanguage: basePaper.language,
            blueprint: basePaper.blueprint,
          })
        : null;

    let fallbackQuestions: ExamQuestion[] = [];
    if (notesResult && notesResult.questions.length > 0) {
      fallbackQuestions = notesResult.questions.map((q, idx) => ({
        ...q,
        id: `${createStableId('off')}-${idx}`,
        subject: basePaper.header.subject,
      }));
    } else {
      fallbackQuestions = generatePaperFromBank({
        subject: basePaper.header.subject,
        classLevel: basePaper.header.classLevel,
        language: basePaper.language,
        secondaryLanguage: basePaper.secondaryLanguage,
        blueprint: basePaper.blueprint,
        shuffle: true,
        selectedChapters:
          (basePaper.selectedChapters?.length ?? 0) > 0
            ? basePaper.selectedChapters
            : chapterName
              ? [chapterName]
              : undefined,
        pyqMode: basePaper.pyqMode,
      });
    }

    const nextState: ExamPaperState = {
      ...basePaper,
      chapterFocus: chapterName,
      questions: fallbackQuestions,
    };
    setGeneratedSets(null);
    setActiveSet('A');
    setPaper(nextState);
    setUsingOfflineBank(true);
    setAiError(null);
    void persistQuestionsToBank(fallbackQuestions, nextState);
    showToast(
      `Using Built-In Offline CBSE Bank — generated ${fallbackQuestions.length} ready-to-print questions`,
      'success'
    );
  };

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
    const basePaper = paperOverride || paper;
    setAiError(null);
    setMobilePane('preview');

    // If no active Gemini keys exist (none configured or all resting today), fall back instantly
    if (getGeminiPoolStatus(aiSettings).activeKeys === 0) {
      applyOfflinePaperFallback(basePaper, chapterName, refNotes);
      return;
    }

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
      setGeneratedSets(null);
      setActiveSet('A');
      setPaper(nextState);
      setUsingOfflineBank(false);
      void persistQuestionsToBank(formatted, nextState);
      showToast(`Generated ${formatted.length} Gemini questions & saved to My Bank`, 'success');
    } catch (err) {
      if (isMissingGeminiKeyError(err)) {
        applyOfflinePaperFallback(basePaper, chapterName, refNotes);
        return;
      }
      // Friendly seamless fallback even if upstream temporarily fails
      applyOfflinePaperFallback(basePaper, chapterName, refNotes);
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

    void handleGenerateWithAI({
      chapterName: plan.chapterTitle,
      instructions: 'Create a balanced assessment directly testing the learning objectives and concepts in this lesson plan.',
      referenceText: lessonNotes,
      attachments: [],
      paperOverride: nextState,
    });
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
    setGeneratedSets(null);
    setActiveSet('A');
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
    setGeneratedSets(null);
    setActiveSet('A');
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
      await copyFormattedPaperToClipboard(activePaper, previewTab === 'answerKey');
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
      const filename = downloadFormattedPaperDoc(activePaper, previewTab === 'answerKey');
      showToast(`Exported ${filename}`, 'success');
    } catch {
      showToast('Unable to export .doc file.', 'error');
    }
  };

  const handleGeneratePaperSets = () => {
    if (paper.questions.length === 0) {
      showToast('Add or generate questions before creating Sets A / B / C.', 'error');
      return;
    }
    const sets = generateThreePaperSets(paper);
    setGeneratedSets(sets);
    setActiveSet('A');
    showToast('Generated Sets A, B & C with shuffled MCQs & synced Answer Keys!', 'success');
  };

  const handleSelectPaperSet = (setCode: PaperSetCode) => {
    setActiveSet(setCode);
  };

  const handleClearPaperSets = () => {
    setGeneratedSets(null);
    setActiveSet('A');
    showToast('Returned to master paper view');
  };

  const handleShareQuizLink = async () => {
    const { url, count } = encodeQuizShareUrl(activePaper);
    if (count === 0) {
      showToast('No MCQ questions found to share. Add Section A MCQs first.', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        `Copied shareable Student Quiz link (${count} MCQ${count === 1 ? '' : 's'})! Paste in WhatsApp.`,
        'success'
      );
    } catch {
      showToast('Could not copy link automatically. Please allow clipboard access.', 'error');
    }
  };

  const handleExportChapterPack = async (lessonPlanOverride?: LessonPlanState) => {
    setExportingChapterPack(true);
    try {
      let lessonPlan = lessonPlanOverride;
      if (!lessonPlan) {
        try {
          const raw = localStorage.getItem(ACTIVE_LESSON_SNAPSHOT_KEY);
          if (raw) {
            lessonPlan = JSON.parse(raw) as LessonPlanState;
          }
        } catch {
          // fallback below
        }
      }
      if (!lessonPlan) {
        lessonPlan = createStarterLessonPlan({
          schoolName: activePaper.header.schoolName,
          board: activePaper.header.board,
          classLevel: activePaper.header.classLevel,
          subject: activePaper.header.subject,
          chapterTitle: activePaper.chapterFocus || activePaper.header.examTitle || 'Chapter Pack',
          periodCount: 4,
          duration: 40,
          teacherName: 'Subject Teacher',
          referenceNotes: '',
        });
      }
      const filename = await exportCompleteChapterPackPdf({
        paper: activePaper,
        lessonPlan,
        branding: schoolBranding,
        setBadge: generatedSets ? activeSet : undefined,
      });
      showToast(`Exported Complete Chapter Pack: ${filename}`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? `Chapter Pack failed: ${err.message}` : 'Could not export Chapter Pack PDF.',
        'error'
      );
    } finally {
      setExportingChapterPack(false);
    }
  };

  const handleExitStudentQuiz = () => {
    try {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, '', cleanUrl);
    } catch {
      // ignore history errors
    }
    setSharedQuiz(null);
  };

  const switchMobilePane = useCallback((pane: 'setup' | 'preview') => {
    setMobilePane(pane);
    window.setTimeout(() => {
      const el = document.getElementById('studio-top') || document.getElementById('studio');
      if (el && window.innerWidth < 1024) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  }, []);

  const scrollToStudio = (tab?: StudioTab, mode: WorkspaceMode = 'exam', nextMobilePane?: 'setup' | 'preview') => {
    setWorkspaceMode(mode);
    if (tab) setStudioTab(tab);
    if (nextMobilePane) setMobilePane(nextMobilePane);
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

  // Distraction-free Student Practice Quiz Mode when opened via ?quiz=... or #quiz=...
  if (sharedQuiz) {
    return <StudentQuizView quiz={sharedQuiz} onExitToStudio={handleExitStudentQuiz} />;
  }

  return (
    <div className="print-root relative min-h-screen flex flex-col bg-[#0b1d3a] text-zinc-100">
      {/* Subtle Ambient Obsidian Radial Glow + Film Grain (no-print) */}
      <div
        aria-hidden="true"
        className="no-print fixed inset-0 pointer-events-none overflow-hidden z-0"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(91, 124, 240, 0.14), transparent 60%)',
          }}
        />
        <div className="film-grain-overlay absolute inset-0 opacity-[0.02]" />
      </div>

      {/* 3-Scene Halden Bowl-Glow & Letter-Reveal Scroll Hero (no-print) */}
      <HaldenBowlHero
        onLaunchStudio={(mode = 'exam') => scrollToStudio('builder', mode)}
        onOpenArchive={() => setArchiveOpen(true)}
        onOpenQuickGuide={() => setPatchNotesOpen(true)}
        studioAnchorId="studio-top"
      />

      {/* Sticky Frosted Smoked-Glass Command Bar (both mobile & desktop) */}
      <header
        id="studio-top"
        className="no-print sticky top-0 z-40 h-[64px] px-4 sm:px-6 lg:px-10 bg-[#13284c]/90 backdrop-blur-xl text-zinc-100 border-b border-[#8fd5f1]/16 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_12px_32px_rgba(0,0,0,0.65)]"
      >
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
              className="w-8 h-8 rounded-lg accent-badge border flex items-center justify-center shadow-xs transition-colors duration-300"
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
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="hw-display text-[15px] font-black tracking-wide text-zinc-100">
              PrashnPatra
            </span>
          </a>

          {/* Zone 2: Liquid Spring-Physics Workspace Tabs (Desktop lg+) */}
          <div className="hidden lg:flex">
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

          {/* Zone 3: Desktop Actions (lg+) + Single Slim Mobile Menu Button (< 1024px) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact 6-Dot Live Accent Color Switcher (Desktop lg+) */}
            <div
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16"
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
                        ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-[#13284c] scale-110'
                        : 'opacity-80 hover:opacity-100 hover:scale-110'
                    }`}
                  />
                );
              })}
            </div>

            {/* 1-Click Staffroom Privacy Blur Button (Alt+H, Desktop lg+) */}
            <button
              type="button"
              onClick={() => setPrivacyBlur((prev) => !prev)}
              aria-pressed={privacyBlur}
              title="Staffroom Privacy Blur — hide preview pane when students walk by (Alt+H)"
              className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                privacyBlur
                  ? 'accent-btn-primary border-transparent'
                  : 'bg-[#13284c]/90 backdrop-blur-xl border-[#8fd5f1]/16 text-zinc-100 hover:border-[#B8893A]/60'
              }`}
            >
              {privacyBlur ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>{privacyBlur ? '👁️ Blur ON' : '👁️ Privacy Blur'}</span>
            </button>

            {/* 100% Private & Local Trust Badge (Desktop xl+) */}
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              title="Teacher Privacy & Data Guarantee — 100% Local in Your Browser"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/15 transition-colors duration-200 whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>🔒 100% Private &amp; Local</span>
            </button>

            <button
              type="button"
              onClick={() => setSeatingOpen(true)}
              title="Exam Hall Seating Plan & Desk Roll-No. Slip Generator"
              className="no-print hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 text-zinc-100 hover:border-[#B8893A]/60 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <span>🪑 Seating Plan</span>
            </button>

            <div className="no-print hidden lg:inline-flex">
              <StaffroomStickyNotes />
            </div>

            <button
              type="button"
              data-spotlight=""
              onClick={() => scrollToStudio('questions', 'exam')}
              title={`Question Bank (${savedQuestions.length} saved)`}
              aria-label="Open Question Bank"
              className="spotlight-card hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full text-zinc-100 hover:border-[#B8893A]/50 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <Database className="w-4 h-4 relative z-10" />
            </button>

            {/* Live API Key Source Indicator Pill (no-print, 1-click to Personal Key input) */}
            <button
              type="button"
              onClick={openPersonalKeySettings}
              title={
                keyStatusMode === 'personal'
                  ? 'Personal Gemini API key active — click to edit or clear'
                  : keyStatusMode === 'school'
                    ? `School Gemini key pool active (${geminiPoolStatus.activeKeys} ready) — click to add your personal key`
                    : 'All free keys resting / offline fallback active — click to add a personal key'
              }
              className={`no-print hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold backdrop-blur-xl border whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${
                keyStatusMode === 'personal'
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/20'
                  : keyStatusMode === 'school'
                    ? 'bg-indigo-500/15 border-[#B8893A]/45 text-amber-100 hover:bg-indigo-500/25'
                    : 'bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  keyStatusMode === 'personal'
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                    : keyStatusMode === 'school'
                      ? 'bg-[#E3B76B] animate-pulse shadow-[0_0_8px_rgba(227,183,107,0.75)]'
                      : 'bg-amber-400'
                }`}
              />
              <span>
                {keyStatusMode === 'personal'
                  ? '🔑 Personal Key Active'
                  : keyStatusMode === 'school'
                    ? '🏫 School Key Active (By Preet)'
                    : '📚 Offline CBSE Bank'}
              </span>
            </button>

            <button
              type="button"
              data-spotlight=""
              onClick={() => {
                setFocusKeyInput(false);
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              title="Settings, AI Keys & Cloud Sync"
              aria-label="Open Settings"
              className="spotlight-card hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-full text-zinc-100 hover:border-[#B8893A]/50 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <Settings className="w-4 h-4 relative z-10" />
            </button>

            <div className="hidden xl:flex">
              <PWAInstallButton variant="compact" />
            </div>

            <button
              type="button"
              data-spotlight=""
              onClick={() => scrollToStudio('papers', 'exam')}
              className="spotlight-card hidden 2xl:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              title="Saved Papers & Teacher Desk"
            >
              <span className="relative z-10 w-6 h-6 rounded-full accent-pill text-[11px] font-bold flex items-center justify-center transition-colors duration-300">
                <UserCheck className="w-3.5 h-3.5" />
              </span>
              <span className="relative z-10 text-xs font-semibold text-zinc-100">
                Teacher Desk
              </span>
            </button>

            {/* Mobile / Tablet (< 1024px) single clean Menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-100 border border-[#8fd5f1]/16 bg-white/[0.06] hover:bg-white/[0.12] transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="w-4 h-4" />
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Slide-Over Utility Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Menu & Quick Tools"
        >
          <div
            className="absolute inset-0 bg-[#0b1d3a]/80 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[min(86vw,340px)] h-full bg-[#13284c]/92 backdrop-blur-xl border-l border-[#8fd5f1]/16 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),-24px_0_60px_rgba(0,0,0,0.75)] flex flex-col animate-modal-in overflow-y-auto">
            <div className="h-[64px] px-5 border-b border-[#8fd5f1]/16 flex items-center justify-between bg-[#0b1d3a]/80 shrink-0">
              <div className="flex items-center gap-2">
                <span className="hw-display text-sm font-black tracking-wide text-zinc-100">
                  PrashnPatra
                </span>
                <span className="text-[10px] hw-mono uppercase tracking-wider text-[var(--accent-light)] font-semibold">
                  Menu
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:bg-white/[0.10] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 p-5 space-y-5">
              {/* Privacy Blur Quick Action */}
              <div className="space-y-2">
                <div className="text-[10.5px] hw-mono uppercase tracking-wider text-slate-300">
                  Staffroom Privacy
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPrivacyBlur((prev) => !prev);
                    setMobileMenuOpen(false);
                  }}
                  aria-pressed={privacyBlur}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    privacyBlur
                      ? 'accent-btn-primary border-transparent'
                      : 'bg-white/[0.06] border-[#8fd5f1]/16 text-zinc-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {privacyBlur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{privacyBlur ? 'Privacy Blur is ON' : '👁️ Privacy Blur'}</span>
                  </span>
                  <span className="text-[10px] hw-mono opacity-75">Alt+H</span>
                </button>
              </div>

              {/* Accent Color Switcher */}
              <div className="space-y-2.5 pt-4 border-t border-[#8fd5f1]/16">
                <div className="text-[10.5px] hw-mono uppercase tracking-wider text-slate-300">
                  Accent Theme
                </div>
                <div className="grid grid-cols-6 gap-2 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl p-2.5">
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
                        title={preset.label}
                        style={{ backgroundColor: preset.primary }}
                        className={`w-6 h-6 mx-auto rounded-full transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-white/80 ring-offset-2 ring-offset-[#13284c] scale-110'
                            : 'opacity-80 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Workspace Shortcuts */}
              <div className="space-y-2 pt-4 border-t border-[#8fd5f1]/16">
                <div className="text-[10.5px] hw-mono uppercase tracking-wider text-slate-300">
                  Teacher Desk &amp; Tools
                </div>
                <button
                  type="button"
                  onClick={() => scrollToStudio('papers', 'exam', 'setup')}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:bg-white/[0.10] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <UserCheck className="w-4 h-4 accent-text" />
                    <span>Saved Papers</span>
                  </span>
                  <span className="hw-mono text-[10.5px] text-slate-300 tabular-nums">
                    {savedPapers.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToStudio('questions', 'exam', 'setup')}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:bg-white/[0.10] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Database className="w-4 h-4 accent-text" />
                    <span>Question Bank</span>
                  </span>
                  <span className="hw-mono text-[10.5px] text-slate-300 tabular-nums">
                    {savedQuestions.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProxyOpen(true);
                  }}
                  className="no-print w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/12 border border-rose-400/30 hover:bg-rose-500/20 cursor-pointer"
                >
                  <span>🚨 Proxy Period Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSeatingOpen(true);
                  }}
                  className="no-print w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:bg-white/[0.10] cursor-pointer"
                >
                  <span>🪑 Seating Plan Maker</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setPatchNotesOpen(true);
                  }}
                  className="no-print w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-indigo-200 bg-indigo-500/15 border border-indigo-400/30 hover:bg-indigo-500/25 cursor-pointer"
                >
                  <span>✨ {APP_VERSION} • What&apos;s New</span>
                </button>
                <button
                  type="button"
                  onClick={openPersonalKeySettings}
                  className={`no-print w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                    keyStatusMode === 'personal'
                      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                      : keyStatusMode === 'school'
                        ? 'bg-indigo-500/15 border-[#B8893A]/45 text-amber-100'
                        : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        keyStatusMode === 'personal'
                          ? 'bg-emerald-400'
                          : keyStatusMode === 'school'
                            ? 'bg-[#E3B76B] animate-pulse'
                            : 'bg-amber-400'
                      }`}
                    />
                    <span>
                      {keyStatusMode === 'personal'
                        ? '🔑 Personal Key Active'
                        : keyStatusMode === 'school'
                          ? '🏫 School Key Active (By Preet)'
                          : '📚 Offline CBSE Bank'}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setFocusKeyInput(false);
                    setSettingsTab('ai');
                    setSettingsOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:bg-white/[0.10] cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-300" />
                  <span>Settings &amp; Gemini API Key</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setSettingsTab('cloud');
                    setSettingsOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:bg-white/[0.10] cursor-pointer"
                >
                  <Database className="w-4 h-4 text-slate-300" />
                  <span>Backup &amp; Cloud Sync</span>
                </button>
                <button
                  type="button"
                  onClick={handleReplayStaffroomIntro}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--accent-light)] bg-white/[0.06] border border-[#B8893A]/35 hover:bg-white/[0.10] cursor-pointer"
                >
                  <span>↑ Back to Glass Hero</span>
                </button>
                <PWAInstallButton variant="drawer" />
              </div>
            </div>

            <div className="p-5 pt-4 border-t border-[#8fd5f1]/16 bg-[#0b1d3a] space-y-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPrivacyModalOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>🔒 100% Private &amp; Local Guarantee</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handlePrintSingle();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save A4 PDF</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Interactive Split-Screen Studio on Deep Obsidian Canvas (#0b1d3a) */}
      <section
        id="studio"
        className="print-workspace relative z-10 pt-6 lg:pt-8 pb-24 lg:pb-16 px-4 sm:px-6 lg:px-8 bg-[#0b1d3a] text-zinc-100"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(91, 124, 240, 0.14), transparent 60%)',
        }}
      >
        <div className="no-print max-w-[1600px] mx-auto mb-4 lg:mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="mask-reveal-wrap">
              <div
                key={`kicker-${workspaceMode}`}
                className="mask-reveal-line flex items-center gap-2 text-xs font-medium accent-text"
              >
                <span className="hw-mono uppercase tracking-wider text-[11px]">Editorial Workspace</span>
                <span aria-hidden="true" className="text-zinc-100/30">·</span>
                <span className="hw-mono text-[11px] text-slate-300 tabular-nums">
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
                  className="mask-reveal-line font-editorial italic text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-zinc-100 leading-none"
                >
                  {workspaceMode === 'exam'
                    ? 'Exam Studio'
                    : workspaceMode === 'lesson'
                      ? 'Visual Lesson Planner'
                      : 'Daily Class Update'}
                </h2>
              </div>

              <div className="hidden lg:flex">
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
                      pillClassName: 'bg-[#059669] shadow-sm shadow-emerald-700/20',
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
          </div>

          <div className="hidden lg:flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
            {workspaceMode === 'exam' && confidentialMode && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 font-semibold">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                Confidential Zero-Save Active
              </span>
            )}
            <button
              type="button"
              data-spotlight=""
              onClick={handleReplayStaffroomIntro}
              title="Back to the 3D Glass Hero"
              className="spotlight-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[var(--accent-light)] hover:text-zinc-100 font-medium transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span className="relative z-10">↑ Glass Hero</span>
            </button>
            <button
              type="button"
              data-spotlight=""
              onClick={() => {
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              className="spotlight-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-zinc-100 hover:border-[#B8893A]/50 font-medium transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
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
              className="spotlight-card inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-zinc-100 hover:border-[#B8893A]/50 font-medium transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
            >
              <span className="relative z-10">Backup &amp; Cloud Sync</span>
            </button>
          </div>
        </div>

        {/* Sticky Mobile / Tablet Segmented Switcher: Setup & Inputs vs Live Preview & Export */}
        <div className="lg:hidden sticky top-[64px] z-30 no-print -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 mb-4 bg-[#0b1d3a]/95 backdrop-blur-xl border-y border-[#8fd5f1]/16">
          <SpringPillTabs<'setup' | 'preview'>
            ariaLabel="Mobile workspace view switcher"
            value={mobilePane}
            onChange={(pane) => switchMobilePane(pane)}
            fullWidth
            className="rounded-xl shadow-xs"
            tabClassName="py-2 px-3 text-xs rounded-lg"
            items={[
              { id: 'setup', label: '⚙️ Setup & Inputs' },
              { id: 'preview', label: '📄 Live Preview & Export' },
            ]}
          />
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
            mobilePane={mobilePane}
            onMobileSwitchToPreview={() => switchMobilePane('preview')}
            schoolBranding={schoolBranding}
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
            mobilePane={mobilePane}
            onMobileSwitchToPreview={() => switchMobilePane('preview')}
            schoolBranding={schoolBranding}
            onExportChapterPack={handleExportChapterPack}
            exportingChapterPack={exportingChapterPack}
          />
        ) : (
          <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-[#8fd5f1]/16 shadow-[0_18px_48px_-20px_rgba(20,24,33,0.18)] flex flex-col lg:flex-row bg-[#13284c]/90 backdrop-blur-xl">
            <TeacherStudio
              studioTab={studioTab}
              onStudioTabChange={setStudioTab}
              paper={activePaper}
              onLanguageChange={handleLanguageChange}
              onSecondaryLanguageChange={handleSecondaryLanguageChange}
              onHeaderChange={handleHeaderChange}
              onChapterFocusChange={(chapterFocus) => setPaper((prev) => ({ ...prev, chapterFocus }))}
              onSelectedChaptersChange={(selectedChapters) =>
                setPaper((prev) => ({ ...prev, selectedChapters }))
              }
              onTogglePyqMode={(pyqMode) => setPaper((prev) => ({ ...prev, pyqMode }))}
              onToggleWritingLines={(includeWritingLines) =>
                setPaper((prev) => ({ ...prev, includeWritingLines }))
              }
              onToggleGlossaryBox={(includeGlossaryBox) =>
                setPaper((prev) => ({ ...prev, includeGlossaryBox }))
              }
              onOpenProxyModal={() => setProxyOpen(true)}
              onVoicePaperCommand={async (cmd: ParsedVoiceCommand) => {
                const nextBlueprint = { ...paper.blueprint };
                if (cmd.sections) {
                  (['A', 'B', 'C', 'D'] as SectionId[]).forEach((sec) => {
                    const patch = cmd.sections?.[sec];
                    if (patch) {
                      nextBlueprint[sec] = { ...nextBlueprint[sec], ...patch };
                    }
                  });
                }
                const nextPaper: ExamPaperState = {
                  ...paper,
                  header: {
                    ...paper.header,
                    classLevel: cmd.classLevel ?? paper.header.classLevel,
                    subject: cmd.subject ?? paper.header.subject,
                  },
                  chapterFocus: cmd.chapterName || paper.chapterFocus,
                  blueprint: nextBlueprint,
                };
                setPaper(nextPaper);
                switchMobilePane('preview');
                await handleGenerateWithAI({
                  chapterName: cmd.chapterName || nextPaper.chapterFocus || 'General Chapter',
                  instructions: cmd.instructions || '',
                  referenceText: referenceText || undefined,
                  attachments: [],
                  paperOverride: nextPaper,
                });
              }}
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
              usingOfflineBank={usingOfflineBank}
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
              mobilePane={mobilePane}
              onMobileSwitchToPreview={() => switchMobilePane('preview')}
              schoolBranding={schoolBranding}
              onUpdateSchoolBranding={setSchoolBranding}
            />

            <A4PaperPreview
              paper={activePaper}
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
              mobilePane={mobilePane}
              schoolBranding={schoolBranding}
              aiSettings={aiSettings}
              onRequireGeminiKey={() => setGeminiSetupOpen(true)}
              onShowToast={showToast}
              generatedSetsActive={Boolean(generatedSets)}
              activeSetCode={activeSet}
              onGenerateSets={handleGeneratePaperSets}
              onSelectSet={handleSelectPaperSet}
              onClearSets={handleClearPaperSets}
              onShareQuizLink={handleShareQuizLink}
              onExportChapterPack={() => handleExportChapterPack()}
              exportingChapterPack={exportingChapterPack}
              onOpenGraderModal={() => setGraderOpen(true)}
              onOpenVivaMode={() => setVivaOpen(true)}
              onOpenProxyModal={() => setProxyOpen(true)}
              onToggleHodMatrix={(includeHodMatrix) =>
                setPaper((prev) => ({ ...prev, includeHodMatrix }))
              }
              onToggleShowPyqOnStudent={(showPyqTagsOnStudent) =>
                setPaper((prev) => ({ ...prev, showPyqTagsOnStudent }))
              }
              onOpenOmrModal={() => setOmrOpen(true)}
              onOpenRemedialModal={() => setRemedialOpen(true)}
              onOpenHodAuditModal={() => setHodAuditOpen(true)}
              onOpenCheatSheetModal={() => setCheatSheetOpen(true)}
              onTransformQuestion={async (id, action) => {
                const target = activePaper.questions.find((q) => q.id === id);
                if (!target) return;
                const { usedOfflineFallback, ...questionPatch } = await transformSingleQuestion({
                  question: target,
                  action,
                  classLevel: activePaper.header.classLevel,
                  subject: activePaper.header.subject,
                  aiSettings,
                });
                handleUpdateQuestion(id, questionPatch);
                showToast(
                  usedOfflineFallback
                    ? 'Updated question (Offline CBSE Bank).'
                    : `Updated question (${action})!`,
                  usedOfflineFallback ? 'neutral' : 'success'
                );
              }}
              onChangePaperStylePreset={(paperStylePreset) =>
                setPaper((prev) => ({ ...prev, paperStylePreset }))
              }
              onChangeSchoolMotto={(schoolMotto) =>
                setPaper((prev) => ({ ...prev, schoolMotto }))
              }
            />
          </main>
        )}
      </section>

      {/* Sticky Bottom Tab Bar for Mobile & Tablet (< 1024px) */}
      <nav
        aria-label="Primary mobile workspace tabs"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#13284c]/90 backdrop-blur-xl border-t border-[#8fd5f1]/16 pb-[env(safe-area-inset-bottom)] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_-12px_32px_rgba(0,0,0,0.65)]"
      >
        <div className="grid grid-cols-3 gap-1 px-2 py-1.5 max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'exam')}
            aria-current={workspaceMode === 'exam' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
              workspaceMode === 'exam'
                ? 'accent-badge border shadow-xs'
                : 'text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08]'
            }`}
          >
            <span className="text-base leading-none" aria-hidden="true">📝</span>
            <span>Exam</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'lesson')}
            aria-current={workspaceMode === 'lesson' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
              workspaceMode === 'lesson'
                ? 'accent-badge border shadow-xs'
                : 'text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08]'
            }`}
          >
            <span className="text-base leading-none" aria-hidden="true">📅</span>
            <span>Planner</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'daily_update')}
            aria-current={workspaceMode === 'daily_update' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
              workspaceMode === 'daily_update'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 shadow-xs'
                : 'text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08]'
            }`}
          >
            <span className="text-base leading-none" aria-hidden="true">📊</span>
            <span>Daily Update</span>
          </button>
        </div>
      </nav>

      {/* Quiet Warm Archival Footer */}
      <footer className="no-print relative z-10 border-t border-[#8fd5f1]/16 bg-[#0b1d3a] py-8 px-5 sm:px-8 lg:px-12 mt-auto">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="hw-display font-black text-sm tracking-wide text-zinc-100">PrashnPatra</span>
            <button
              type="button"
              onClick={() => setPrivacyModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>🔒 100% Private &amp; Local</span>
            </button>
            <button
              type="button"
              onClick={() => setPatchNotesOpen(true)}
              className="no-print inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/[0.06] border border-[#8fd5f1]/20 text-slate-200 hover:border-[#2fe0d0]/60 hover:text-[#a5beff] transition-colors cursor-pointer"
            >
              <span>{APP_VERSION} • What&apos;s New</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 hw-mono text-[11px]">
            <span>BYOK Gemini 2.5 Flash</span>
            <span aria-hidden="true">·</span>
            <span>English, हिंदी &amp; मराठी</span>
            <span aria-hidden="true">·</span>
            <span>IndexedDB Local Persistence</span>
          </div>
        </div>
      </footer>

      {/* Settings Drawer/Modal (BYOK AI + School Logo/Watermark + Spotify + Supabase Cloud Sync + Backup) */}
      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        focusKeyInput={focusKeyInput}
        onClose={() => {
          setSettingsOpen(false);
          setFocusKeyInput(false);
        }}
        aiSettings={aiSettings}
        onSaveAiSettings={handleSaveAiSettings}
        hasServerGeminiKey={hasServerGeminiKey}
        supabaseConfig={supabaseConfig}
        onSaveSupabaseConfig={handleSaveSupabaseConfig}
        onSyncNow={handleSyncNow}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        savedPaperCount={savedPapers.length}
        savedQuestionCount={savedQuestions.length}
        confidentialMode={confidentialMode}
        onToggleConfidentialMode={handleToggleConfidentialMode}
        schoolBranding={schoolBranding}
        onUpdateSchoolBranding={setSchoolBranding}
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

      {/* V3 Classroom Tools */}
      <AnswerSheetGraderModal
        open={graderOpen}
        onClose={() => setGraderOpen(false)}
        paper={activePaper}
        aiSettings={aiSettings}
        onShowToast={showToast}
      />
      <SmartboardVivaOverlay
        open={vivaOpen}
        onClose={() => setVivaOpen(false)}
        paper={activePaper}
      />
      <ProxyWorksheetModal
        open={proxyOpen}
        onClose={() => setProxyOpen(false)}
        defaultClassLevel={activePaper.header.classLevel}
        defaultSubject={activePaper.header.subject}
        schoolName={activePaper.header.schoolName}
        aiSettings={aiSettings}
        onShowToast={showToast}
      />

      {/* Practical School & Teacher Tools */}
      <OmrSheetModal
        open={omrOpen}
        onClose={() => setOmrOpen(false)}
        paper={activePaper}
      />
      <RemedialBoosterModal
        open={remedialOpen}
        onClose={() => setRemedialOpen(false)}
        paper={activePaper}
        aiSettings={aiSettings}
        onShowToast={showToast}
      />
      <SeatingPlanModal
        open={seatingOpen}
        onClose={() => setSeatingOpen(false)}
        defaultSchoolName={activePaper.header.schoolName}
      />
      <HodAuditModal
        open={hodAuditOpen}
        onClose={() => setHodAuditOpen(false)}
        paper={activePaper}
      />
      <RevisionCheatSheetModal
        open={cheatSheetOpen}
        onClose={() => setCheatSheetOpen(false)}
        paper={activePaper}
        aiSettings={aiSettings}
        onShowToast={showToast}
      />
      <PatchNotesModal
        open={patchNotesOpen}
        onClose={() => setPatchNotesOpen(false)}
      />

      {/* Floating Math, Science & Commerce Symbol Insertion Pill (hidden on print) */}
      <FloatingSymbolToolbar />

      {/* Collapsible Floating Bottom-Left Zero-Setup Spotify Focus Player (hidden on print) */}
      <FloatingSpotifyPlayer onShowToast={showToast} />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-5 right-4 lg:right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-semibold shadow-xl border animate-modal-in ${
            toast.tone === 'success'
              ? 'bg-[#059669] text-white border-emerald-400/35'
              : toast.tone === 'error'
                ? 'bg-[#BE123C] text-white border-rose-800/40'
                : 'bg-[#13284c]/90 text-zinc-100 border-[#B8893A]/45'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
