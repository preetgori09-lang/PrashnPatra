import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, CalendarDays, Database, FileText, Menu, Printer, Settings, UserCheck, X } from 'lucide-react';
import { A4PaperPreview } from './components/A4PaperPreview';
import { CardsCascadeSection, type ShowcasePresetId } from './components/CardsCascadeSection';
import { DailyUpdateView } from './components/DailyUpdateView';
import { FloatingSpotifyPlayer } from './components/FloatingSpotifyPlayer';
import { BentoFeatures, HeroSection } from './components/LandingSections';
import { LessonPlannerView } from './components/LessonPlannerView';
import { OfficialArchiveModal } from './components/OfficialArchiveModal';
import { SettingsModal, type SettingsModalTab } from './components/SettingsModal';
import { TeacherStudio, type StudioTab } from './components/TeacherStudio';
import { WorkflowStepsSection, type WorkflowActionPayload } from './components/WorkflowStepsSection';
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
  upsertSavedQuestion,
} from './db/indexedDb';
import {
  pushSinglePaperToSupabase,
  pushSingleQuestionToSupabase,
  syncWithSupabase,
} from './db/supabaseSync';
import type {
  AISettings,
  EngineMode,
  ExamPaperState,
  ExamQuestion,
  InstantSourceTab,
  PaperLanguage,
  PreviewTab,
  QuestionTableData,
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
  QUESTION_LIST_SCHEMA,
} from './utils/geminiDirect';
import { lessonPlanToNotesText } from './utils/lessonPlanGenerator';
import { parseNotesToQuestions, SAMPLE_NOTES } from './utils/notesParser';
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
    return localStorage.getItem(ACTIVE_PAPER_ID_KEY) || 'paper-initial-sample';
  });
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('exam');
  const [referenceText, setReferenceText] = useState<string>(SAMPLE_NOTES.en.text);
  const [studioTab, setStudioTab] = useState<StudioTab>('builder');
  const [engineMode, setEngineMode] = useState<EngineMode>('instant');
  const [instantTab, setInstantTab] = useState<InstantSourceTab>('bank');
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
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [savedPapers, setSavedPapers] = useState<SavedPaperRecord[]>([]);
  const [savedQuestions, setSavedQuestions] = useState<SavedQuestionRecord[]>([]);
  const [dbHydrated, setDbHydrated] = useState(false);

  const [toast, setToast] = useState<{ msg: string; tone?: 'neutral' | 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (msg: string, tone: 'neutral' | 'success' | 'error' = 'neutral') => {
      setToast({ msg, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
    },
    []
  );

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
            setPaper(match.paper);
            setActivePaperId(match.id);
          }
          setSavedQuestions(questions);
        } else {
          // Seed initial sample paper & questions into IndexedDB on first launch
          const initial = createInitialSamplePaper();
          const initialRecord = examPaperToSavedRecord('paper-initial-sample', initial);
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

  // Persist active paper & ID safely to localStorage + debounced IndexedDB auto-save
  useEffect(() => {
    if (!dbHydrated) return;
    localStorage.setItem(ACTIVE_PAPER_ID_KEY, activePaperId);

    const timer = window.setTimeout(async () => {
      try {
        const record = examPaperToSavedRecord(activePaperId, paper);
        await upsertSavedPaper(record);
        const allPapers = await getAllSavedPapers();
        setSavedPapers(allPapers);

        if (supabaseConfig.enabled && supabaseConfig.autoSync && supabaseConfig.url && supabaseConfig.anonKey) {
          pushSinglePaperToSupabase(supabaseConfig, record).catch(() => {});
        }
      } catch {
        // Silent fallback if browser quota is reached
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [paper, activePaperId, dbHydrated, supabaseConfig]);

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

  // Auto-save newly generated or edited questions into My Question Bank
  const persistQuestionsToBank = useCallback(
    async (qs: ExamQuestion[], stateSnapshot: ExamPaperState) => {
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
    [supabaseConfig]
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
    setPaper((prev) => {
      const nextBlueprint: ExamPaperState['blueprint'] = {
        A: { id: 'A', ...preset.sections.A },
        B: { id: 'B', ...preset.sections.B },
        C: { id: 'C', ...preset.sections.C },
        D: { id: 'D', ...preset.sections.D },
      };
      const strings = PAPER_STRINGS[prev.language === 'bilingual' ? 'en' : prev.language];
      const questions = generatePaperFromBank({
        subject: prev.header.subject,
        classLevel: prev.header.classLevel,
        language: prev.language,
        secondaryLanguage: prev.secondaryLanguage,
        blueprint: nextBlueprint,
        shuffle: true,
        selectedChapters: prev.selectedChapters,
        pyqMode: Boolean(prev.pyqMode),
      });
      const nextState: ExamPaperState = {
        ...prev,
        header: {
          ...prev.header,
          timeAllowed: preset.time,
          examTitle: strings.examTitlePresets[preset.examTitleKey],
        },
        blueprint: nextBlueprint,
        questions,
      };
      persistQuestionsToBank(questions, nextState);
      return nextState;
    });
    showToast(`Applied ${preset.label} blueprint`, 'success');
  };

  const handleUpdateSectionBlueprint = (
    sec: SectionId,
    patch: Partial<ExamPaperState['blueprint'][SectionId]>
  ) => {
    setPaper((prev) => {
      const updatedSec = { ...prev.blueprint[sec], ...patch };
      const nextBlueprint = { ...prev.blueprint, [sec]: updatedSec };

      // Live auto-sync questions and Maximum Marks header sum whenever count, marks, or enabled changes
      let nextQuestions = prev.questions.map((q) =>
        q.section === sec ? { ...q, marks: updatedSec.marksPerQuestion } : q
      );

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

  const handleShuffleFromBank = () => {
    const nextQuestions = generatePaperFromBank({
      subject: paper.header.subject,
      classLevel: paper.header.classLevel,
      language: paper.language,
      secondaryLanguage: paper.secondaryLanguage,
      blueprint: paper.blueprint,
      shuffle: true,
      selectedChapters: paper.selectedChapters,
      pyqMode: Boolean(paper.pyqMode),
    });
    const nextState: ExamPaperState = { ...paper, questions: nextQuestions };
    setPaper(nextState);
    persistQuestionsToBank(nextQuestions, nextState);
    showToast(`Generated ${nextQuestions.length} fresh questions from bank`, 'success');
  };

  const handleGenerateFromNotes = (notesText: string) => {
    const { questions, sentenceCount, termCount } = parseNotesToQuestions({
      notesText,
      paperLanguage: paper.language,
      blueprint: paper.blueprint,
    });
    if (questions.length === 0) {
      showToast('Paste at least one complete sentence (22+ characters) to parse.', 'error');
      return;
    }
    const nextState: ExamPaperState = { ...paper, questions };
    setPaper(nextState);
    persistQuestionsToBank(questions, nextState);
    showToast(
      `Synthesized ${questions.length} questions from ${sentenceCount} sentences (${termCount} key terms)`,
      'success'
    );
  };

  const handleAddManualQuestion = (q: Omit<ExamQuestion, 'id'>) => {
    const created: ExamQuestion = {
      ...q,
      id: `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    const nextState: ExamPaperState = {
      ...paper,
      questions: [...paper.questions, created],
    };
    setPaper(nextState);
    persistQuestionsToBank([created], nextState);
    showToast(`Added question to Section ${created.section} & saved to My Bank`, 'success');
  };

  const handleUpdateQuestion = (id: string, patch: Partial<ExamQuestion>) => {
    setPaper((prev) => {
      const nextQuestions = prev.questions.map((q) => (q.id === id ? { ...q, ...patch } : q));
      const updatedQ = nextQuestions.find((q) => q.id === id);
      const nextState = { ...prev, questions: nextQuestions };
      if (updatedQ && (patch.text || patch.answer || patch.options || patch.orText)) {
        persistQuestionsToBank([updatedQ], nextState);
      }
      return nextState;
    });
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

  // AI Power Mode Generation
  const handleGenerateWithAI = async ({
    chapterName,
    instructions,
    referenceText: refNotes,
    attachment,
  }: {
    chapterName: string;
    instructions: string;
    referenceText?: string;
    attachment: { name: string; mimeType: string; base64: string } | null;
  }) => {
    setAiError(null);
    setAiGenerating(true);
    try {
      const langDesc =
        paper.language === 'hi'
          ? 'Hindi (Devanagari script, use (अ)/(ब)/(क)/(ड) answer markers)'
          : paper.language === 'mr'
            ? 'Marathi (Devanagari script, use (अ)/(ब)/(क)/(ड) answer markers)'
            : paper.language === 'bilingual'
              ? `Bilingual English (in text/options/answer) AND ${paper.secondaryLanguage === 'hi' ? 'Hindi' : 'Marathi'} translation (in textSecondary/optionsSecondary/answerSecondary)`
              : 'English';

      const blueprintSummary = (['A', 'B', 'C', 'D'] as SectionId[])
        .filter((s) => paper.blueprint[s].enabled && paper.blueprint[s].count > 0)
        .map((s) => {
          const bp = paper.blueprint[s];
          const orNote = s === 'D' && bp.includeOrChoice ? ' (include internal choice in orText & orAnswer)' : '';
          return `Section ${s}: exactly ${bp.count} questions × ${bp.marksPerQuestion} marks each${orNote}`;
        })
        .join('\n');

      const isCommerceSenior =
        paper.header.subject === 'accountancy' || paper.header.subject === 'economics';

      const commerceGuidance = isCommerceSenior
        ? `\nCBSE Class 11–12 ${paper.header.subject.toUpperCase()} Guidance:
- Follow the CBSE (NCERT) board pattern: include Assertion–Reason questions (use kind: "assertion_reason" with 4 options "(a) Both Assertion (A) and Reason (R) are true and R is the correct explanation of A", etc.) alongside MCQs in Section A, 3-mark short/numerical questions in Section B, 4-mark Case-Based / source-based questions (kind: "case_study") in Section C, and 6-mark long / comprehensive numericals with internal OR choice in Section D.
- Whenever a question or answer involves Accountancy Journal Entries, Ledger T-Accounts, Balance Sheets, Trial Balances, or Economics schedules / comparison tables, populate structured "tableData" (for question data) and/or "answerTableData" (for the solution table) as { caption, headers, rows }.`
        : '';

      const trimmedRef = refNotes?.trim() ? refNotes.trim().slice(0, 14000) : '';

      const systemInstruction = `You are a senior Indian school teacher and CBSE/ICSE/Maharashtra State Board paper setter. Return ONLY valid JSON with a top-level "questions" array. Every question must match the exact requested language, class level, board style, and section marks blueprint. Provide accurate answers and concise step-by-step markingScheme arrays for teachers.`;

      const selectedChapterList = paper.selectedChapters?.length
        ? paper.selectedChapters.join('; ')
        : '';

      const prompt = `Create a complete school exam paper:
Board: ${paper.header.board === 'Custom' ? paper.header.customBoardName || 'Indian School Board' : paper.header.board}
Class: ${paper.header.classLevel}
Subject: ${paper.header.subject}
Chapter / Topic: ${chapterName}
${selectedChapterList ? `Checked Syllabus Chapters: ${selectedChapterList}` : ''}
${paper.pyqMode ? 'PYQ Focus: Weight questions toward high-frequency past 10-year board exam & official specimen patterns, and tag items with ["PYQ Pattern"] or ["Competency Based"].' : ''}
Language: ${langDesc}
${instructions ? `Additional Teacher Notes: ${instructions}` : ''}
${attachment ? `Use the attached textbook page/document (${attachment.name}) as primary source material.` : ''}
${trimmedRef ? `\nReference Chapter / eBook Material:\n"""\n${trimmedRef}\n"""\nBase questions directly on this material while matching the blueprint.` : ''}
${commerceGuidance}

Blueprint:
${blueprintSummary}

For Section A use a mix of mcq (with 4 options array), assertion_reason, fill_blank, and true_false. For Section D provide detailed long/case_study questions with markingScheme steps.`;

      const data = await callGeminiDirect<{ questions?: Partial<ExamQuestion>[] }>(
        prompt,
        attachment ? attachment.base64 : null,
        {
          systemInstruction,
          mimeType: attachment?.mimeType,
          responseSchema: QUESTION_LIST_SCHEMA,
          aiSettings,
        }
      );

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('The AI returned no questions. Try refining the chapter name or model.');
      }

      const formatted: ExamQuestion[] = data.questions.map((raw, idx) => {
        const sec: SectionId =
          raw.section === 'A' || raw.section === 'B' || raw.section === 'C' || raw.section === 'D'
            ? raw.section
            : 'A';
        return {
          id: `ai-${Date.now()}-${idx}`,
          section: sec,
          kind: raw.kind || (sec === 'A' ? 'mcq' : sec === 'D' ? 'long' : 'short'),
          marks: Number(raw.marks) || paper.blueprint[sec].marksPerQuestion,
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
              : paper.pyqMode
              ? ['PYQ Pattern']
              : undefined,
          sourceTag: 'ai',
          subject: paper.header.subject,
        };
      });

      const nextState: ExamPaperState = {
        ...paper,
        chapterFocus: chapterName,
        questions: formatted,
      };
      setPaper(nextState);
      persistQuestionsToBank(formatted, nextState);
      showToast(`Generated ${formatted.length} AI questions & saved to My Bank`, 'success');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate questions with AI.');
    } finally {
      setAiGenerating(false);
    }
  };

  // Bridge Lesson Planner -> Exam Paper Generator
  const handleGenerateExamFromLesson = (plan: LessonPlanState) => {
    const lessonNotes = lessonPlanToNotesText(plan);
    setReferenceText(lessonNotes);

    const parsed = parseNotesToQuestions({
      notesText: lessonNotes,
      paperLanguage: paper.language,
      blueprint: paper.blueprint,
    });

    const nextQuestions =
      parsed.questions.length >= 3
        ? parsed.questions
        : generatePaperFromBank({
            subject: plan.subject,
            classLevel: plan.classLevel,
            language: paper.language,
            secondaryLanguage: paper.secondaryLanguage,
            blueprint: paper.blueprint,
            shuffle: true,
          });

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
      questions: nextQuestions,
    };

    setPaper(nextState);
    persistQuestionsToBank(nextQuestions, nextState);
    setWorkspaceMode('exam');
    setStudioTab('builder');
    setEngineMode('instant');
    setInstantTab('notes');
    showToast(
      `Loaded "${plan.chapterTitle}" & generated ${nextQuestions.length} worksheet questions`,
      'success'
    );
  };

  // Saved Papers Library actions
  const handleSaveCurrentPaperSnapshot = async () => {
    const newId = `paper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const record = examPaperToSavedRecord(newId, paper);
    await upsertSavedPaper(record);
    const list = await getAllSavedPapers();
    setSavedPapers(list);
    setActivePaperId(newId);
    showToast('Saved new snapshot to Saved Papers', 'success');
  };

  const handleLoadPaper = (record: SavedPaperRecord) => {
    setPaper(JSON.parse(JSON.stringify(record.paper)) as ExamPaperState);
    setActivePaperId(record.id);
    setStudioTab('builder');
    showToast(`Loaded "${record.title}"`, 'success');
  };

  const handleDuplicatePaper = async (record: SavedPaperRecord) => {
    const copy = await duplicateSavedPaper(record);
    const list = await getAllSavedPapers();
    setSavedPapers(list);
    showToast(`Duplicated "${copy.title}"`, 'success');
  };

  const handleDeletePaper = async (id: string) => {
    await deleteSavedPaper(id);
    const list = await getAllSavedPapers();
    setSavedPapers(list);
    if (id === activePaperId && list.length > 0) {
      setActivePaperId(list[0].id);
      setPaper(list[0].paper);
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
    } catch {
      showToast('Invalid backup .json file. Please choose a valid PrashnaPatra export.', 'error');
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
      const el = document.getElementById('studio');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const handleLaunchShowcasePreset = (presetId: ShowcasePresetId) => {
    if (presetId === 'lesson_plan') {
      scrollToStudio('builder', 'lesson');
      showToast('Opened Visual Multi-Page Lesson Planner', 'success');
      return;
    }

    if (presetId === 'accountancy') {
      const preset = BLUEPRINT_PRESETS.find((p) => p.id === 'cbse_11_12_80');
      if (preset) {
        const nextBlueprint: ExamPaperState['blueprint'] = {
          A: { id: 'A', ...preset.sections.A },
          B: { id: 'B', ...preset.sections.B },
          C: { id: 'C', ...preset.sections.C },
          D: { id: 'D', ...preset.sections.D },
        };
        const questions = generatePaperFromBank({
          subject: 'accountancy',
          classLevel: 12,
          language: 'en',
          secondaryLanguage: paper.secondaryLanguage,
          blueprint: nextBlueprint,
          shuffle: true,
        });
        const nextState: ExamPaperState = {
          ...paper,
          language: 'en',
          chapterFocus: 'Partnership, Goodwill & Financial Statements',
          header: {
            ...paper.header,
            board: 'CBSE',
            classLevel: 12,
            subject: 'accountancy',
            timeAllowed: preset.time,
            examTitle: PAPER_STRINGS.en.examTitlePresets[preset.examTitleKey],
          },
          blueprint: nextBlueprint,
          questions,
        };
        setPaper(nextState);
        persistQuestionsToBank(questions, nextState);
      }
      setEngineMode('instant');
      setInstantTab('bank');
      setPreviewTab('paper');
      scrollToStudio('builder', 'exam');
      showToast('Loaded CBSE Class 12 Accountancy (80 Marks) preset', 'success');
      return;
    }

    if (presetId === 'multilingual') {
      setPaper((prev) => ({
        ...prev,
        language: 'bilingual',
        questions: relocalizePaperQuestions(
          prev.questions,
          'bilingual',
          prev.secondaryLanguage,
          prev.blueprint
        ),
      }));
      setEngineMode('instant');
      setPreviewTab('paper');
      scrollToStudio('builder', 'exam');
      showToast('Switched paper to Bilingual Devanagari + English', 'success');
      return;
    }

    if (presetId === 'marking_scheme') {
      setPreviewTab('answerKey');
      scrollToStudio('builder', 'exam');
      showToast("Opened Teacher's Marking Scheme & Answer Key", 'success');
    }
  };

  const handleLaunchWorkflowStep = (action: WorkflowActionPayload) => {
    if (action.engineMode) setEngineMode(action.engineMode);
    if (action.instantTab) setInstantTab(action.instantTab);
    scrollToStudio('builder', action.workspaceMode);
  };

  return (
    <div className="print-root min-h-screen flex flex-col bg-[#090D16] text-slate-100">
      {/* Sticky Frosted-Glass Command Bar */}
      <header className="no-print sticky top-0 z-40 h-[64px] px-4 sm:px-6 lg:px-10 bg-[#090D16]/85 backdrop-blur-xl border-b border-slate-800/90 shadow-[0_4px_24px_rgba(2,6,23,0.5)]">
        <div className="max-w-[1600px] mx-auto h-full flex items-center justify-between gap-4">
          {/* Zone 1: Custom Geometric PrashnPatra Monogram + Wordmark */}
          <a
            href="#overview"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/35 text-indigo-300 flex items-center justify-center shadow-sm group-hover:bg-[#4F46E5] group-hover:text-white transition-colors duration-200"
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

          {/* Zone 2: Pill-Segmented Workspace Tabs */}
          <nav
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-slate-900/90 border border-slate-800"
            role="tablist"
            aria-label="Primary workspace navigation"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspaceMode === 'exam'}
              onClick={() => scrollToStudio('builder', 'exam')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                workspaceMode === 'exam'
                  ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <span aria-hidden="true">📝</span>
              Exam Studio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceMode === 'lesson'}
              onClick={() => scrollToStudio('builder', 'lesson')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                workspaceMode === 'lesson'
                  ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <span aria-hidden="true">📅</span>
              Visual Lesson Planner
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceMode === 'daily_update'}
              onClick={() => scrollToStudio('builder', 'daily_update')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
                workspaceMode === 'daily_update'
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/25'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <span aria-hidden="true">📊</span>
              Daily Update
            </button>
          </nav>

          {/* Zone 3: Teacher Profile Pill + Question Bank & Settings Icons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToStudio('questions', 'exam')}
              title={`Question Bank (${savedQuestions.length} saved)`}
              aria-label="Open Question Bank"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-300 hover:text-indigo-300 hover:bg-slate-800 border border-slate-800 bg-slate-900/90 transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              <Database className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              title="Settings, AI Keys & Cloud Sync"
              aria-label="Open Settings"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800 bg-slate-900/90 transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollToStudio('papers', 'exam')}
              className="hidden lg:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 shadow-xs transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              title="Saved Papers & Teacher Desk"
            >
              <span className="w-6 h-6 rounded-full bg-[#4F46E5] text-white text-[11px] font-bold flex items-center justify-center">
                <UserCheck className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-semibold text-slate-100">
                Teacher Desk
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-xl text-slate-100 border border-slate-800 bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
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
          className="no-print md:hidden fixed inset-x-0 top-[64px] z-30 bg-[#0F172A]/95 backdrop-blur-xl border-b border-slate-800 px-5 py-4 space-y-2 shadow-2xl animate-modal-in"
          role="dialog"
          aria-label="Mobile navigation"
        >
          <button
            type="button"
            onClick={() => scrollToStudio('builder', 'exam')}
            className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              workspaceMode === 'exam'
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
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
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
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
          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => scrollToStudio('questions', 'exam')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-slate-200 bg-slate-800/90 border border-slate-700 rounded-xl"
            >
              <Database className="w-3.5 h-3.5 text-indigo-400" />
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
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/25"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      )}

      {/* All Landing Motion Sections strictly excluded from @media print */}
      <div className="no-print">
        {/* 1. Cinematic Hero with Ambient Light Veils & Kinetic Typography */}
        <HeroSection
          onJumpToStudio={() => scrollToStudio('builder')}
          onJumpToLibrary={() => scrollToStudio('papers')}
          onSelectLanguageAndOpen={(lang) => {
            handleLanguageChange(lang);
            scrollToStudio('builder');
          }}
          onSelectAccountancyPreset={() => handleLaunchShowcasePreset('accountancy')}
          onJumpToLessonPlanner={() => scrollToStudio('builder', 'lesson')}
          engineMode={engineMode}
          onToggleEngineMode={(mode) => {
            setEngineMode(mode);
            scrollToStudio('builder', 'exam');
          }}
          savedPaperCount={savedPapers.length}
          savedQuestionCount={savedQuestions.length}
        />

        {/* 2. Scroll-Driven 3D A4 Paper Cards Cascade */}
        <CardsCascadeSection onSelectPreset={handleLaunchShowcasePreset} />

        {/* 3. Interactive Numeral Steps & Blueprint Tabs Workflow Strip */}
        <WorkflowStepsSection onLaunchWorkflowStep={handleLaunchWorkflowStep} />

        {/* 4. 3-Column Bento Grid Capabilities */}
        <BentoFeatures
          onJumpToStudio={() => scrollToStudio('builder')}
          onJumpToLessonPlanner={() => scrollToStudio('builder', 'lesson')}
          onOpenSettings={(tab) => {
            setSettingsTab(tab);
            setSettingsOpen(true);
          }}
        />

        {/* Seamless Midnight-Blue Editorial Transition Veil */}
        <div
          aria-hidden="true"
          className="h-20 bg-gradient-to-b from-[#0B0F19] to-[#090D16]"
        />
      </div>

      {/* Interactive Split-Screen Studio on Midnight Navy Canvas (#090D16) */}
      <section
        id="studio"
        className="print-workspace pt-8 pb-16 px-4 sm:px-6 lg:px-8 bg-[#090D16] text-slate-100"
      >
        <div className="no-print max-w-[1600px] mx-auto mb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-400">
              <span>Editorial Workspace</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono text-[11px] text-slate-400">
                {workspaceMode === 'exam'
                  ? `Class ${paper.header.classLevel} · ${paper.header.board}`
                  : workspaceMode === 'lesson'
                    ? 'Multi-Page A4 Lesson Architecture'
                    : 'Class VII ROSE (2026–27) · Sheet Export'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
                {workspaceMode === 'exam'
                  ? 'Exam Studio'
                  : workspaceMode === 'lesson'
                    ? 'Visual Lesson Planner'
                    : 'Daily Class Update'}
              </h2>
              <div
                className="inline-flex flex-wrap items-center p-1 bg-slate-900/90 border border-slate-800 rounded-full shadow-xs"
                role="tablist"
                aria-label="Workspace mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspaceMode === 'exam'}
                  onClick={() => setWorkspaceMode('exam')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                    workspaceMode === 'exam'
                      ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Exam Studio
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspaceMode === 'lesson'}
                  onClick={() => setWorkspaceMode('lesson')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                    workspaceMode === 'lesson'
                      ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Lesson Planner
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={workspaceMode === 'daily_update'}
                  onClick={() => setWorkspaceMode('daily_update')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                    workspaceMode === 'daily_update'
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/25'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  Daily Update
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => {
                setSettingsTab('ai');
                setSettingsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white hover:border-indigo-500/40 shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              AI Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setSettingsTab('cloud');
                setSettingsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white hover:border-indigo-500/40 shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer"
            >
              Backup &amp; Cloud Sync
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
            onShowToast={showToast}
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
            onGenerateExamFromLesson={handleGenerateExamFromLesson}
            onShowToast={showToast}
          />
        ) : (
          <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-slate-800 shadow-[0_20px_50px_rgba(2,6,23,0.65)] flex flex-col lg:flex-row bg-[#0F172A]">
            <TeacherStudio
              studioTab={studioTab}
              onStudioTabChange={setStudioTab}
              engineMode={engineMode}
              onEngineModeChange={setEngineMode}
              instantTab={instantTab}
              onInstantTabChange={setInstantTab}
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
              onShuffleFromBank={handleShuffleFromBank}
              referenceText={referenceText}
              onReferenceTextChange={setReferenceText}
              onGenerateFromNotes={handleGenerateFromNotes}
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
              savedPapers={savedPapers}
              savedQuestions={savedQuestions}
              activePaperId={activePaperId}
              onSaveCurrentPaper={handleSaveCurrentPaperSnapshot}
              onLoadPaper={handleLoadPaper}
              onDuplicatePaper={handleDuplicatePaper}
              onDeletePaper={handleDeletePaper}
              onInsertSavedQuestion={handleInsertSavedQuestion}
              onDeleteSavedQuestion={handleDeleteSavedQuestion}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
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
              onSaveToBank={handleSaveCurrentPaperSnapshot}
              onPrintSingle={handlePrintSingle}
              onPrintCombined={handlePrintCombined}
              printCombinedMode={printCombinedMode}
              isGenerating={aiGenerating}
            />
          </main>
        )}
      </section>

      {/* Quiet Midnight Editorial Footer */}
      <footer className="no-print border-t border-slate-800 bg-[#090D16] py-8 px-5 sm:px-8 lg:px-12 mt-auto">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="font-display font-bold text-sm text-slate-100">
            PrashnPatra
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>Zero-Key Instant Engine</span>
            <span aria-hidden="true">·</span>
            <span>English, हिंदी &amp; मराठी</span>
            <span aria-hidden="true">·</span>
            <span>IndexedDB Local Persistence</span>
          </div>
        </div>
      </footer>

      {/* Settings Drawer/Modal (Optional AI + Spotify + Supabase Cloud Sync + Backup) */}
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
