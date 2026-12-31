import React, { useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  FileUp,
  Globe,
  KeyRound,
  Lock,
  Mic,
  MicOff,
  Minus,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALL_BOARDS,
  getBoardBlueprintPresets,
  getCurriculumForSelection,
  getSubjectsForGradeAndStream,
  inferStreamForSubject,
  STREAM_OPTIONS,
} from '../data/boards';
import { PAPER_STRINGS } from '../data/localization';
import {
  createStableId,
  extractedResultToSourceItem,
  extractReferenceFile,
  mergeReferenceSources,
} from '../utils/fileExtractor';
import { validateReferenceFile } from '../utils/fileGuardrails';
import { getGeminiPoolStatus } from '../utils/geminiDirect';
import { parseVoicePaperCommand, type ParsedVoiceCommand } from '../utils/v3Tools';
import { fetchReferenceFromUrl } from '../utils/webReferenceFetcher';
import type {
  AISettings,
  BoardType,
  ExamPaperState,
  ExamQuestion,
  PaperLanguage,
  QuestionKind,
  ReferenceSourceItem,
  SecondaryLanguage,
  SectionId,
  StreamKey,
  SubjectKey,
} from '../types/exam';
import type { SavedPaperRecord, SavedQuestionRecord } from '../types/database';
import { LibraryPanel } from './LibraryPanel';
import { ReferenceSourceChips } from './ReferenceSourceChips';
import { SpringPillTabs } from './SpringPillTabs';
import { calculateBloomsBreakdown } from '../utils/bloomsTaxonomy';
import { calculateTotalMarks } from '../utils/paperGenerator';
import {
  compressLogoImage,
  DEFAULT_SCHOOL_BRANDING,
  type SchoolBranding,
} from '../utils/schoolBranding';

export type StudioTab = 'builder' | 'papers' | 'questions';
export type BuilderMode = 'ai' | 'manual';

interface TeacherStudioProps {
  studioTab: StudioTab;
  onStudioTabChange: (tab: StudioTab) => void;
  paper: ExamPaperState;
  onLanguageChange: (lang: PaperLanguage) => void;
  onSecondaryLanguageChange: (lang: SecondaryLanguage) => void;
  onHeaderChange: (patch: Partial<ExamPaperState['header']>) => void;
  onChapterFocusChange: (chapter: string) => void;
  onSelectedChaptersChange: (chapters: string[]) => void;
  onTogglePyqMode: (enabled: boolean) => void;
  onOpenArchiveHub: () => void;
  onApplyPreset: (presetId: string) => void;
  onUpdateSectionBlueprint: (
    sec: SectionId,
    patch: Partial<ExamPaperState['blueprint'][SectionId]>
  ) => void;
  referenceText: string;
  onReferenceTextChange: (text: string) => void;
  referenceSources: ReferenceSourceItem[];
  onAddReferenceSources: (items: ReferenceSourceItem[]) => void;
  onRemoveReferenceSource: (id: string) => void;
  onClearReferenceSources: () => void;
  onAddManualQuestion: (q: Omit<ExamQuestion, 'id'>) => void;
  onGenerateWithAI: (params: {
    chapterName: string;
    instructions: string;
    referenceText?: string;
    attachments: Array<{ name: string; mimeType: string; base64: string }>;
  }) => Promise<void>;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
  aiGenerating: boolean;
  aiError: string | null;
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  usingOfflineBank?: boolean;
  onOpenSettings: (tab?: 'ai' | 'branding' | 'cloud') => void;
  onRequireGeminiKey: () => void;
  onToggleWritingLines?: (enabled: boolean) => void;
  onToggleGlossaryBox?: (enabled: boolean) => void;
  onVoicePaperCommand?: (cmd: ParsedVoiceCommand) => Promise<void>;
  onOpenProxyModal?: () => void;
  savedPapers: SavedPaperRecord[];
  savedQuestions: SavedQuestionRecord[];
  activePaperId: string;
  onSaveCurrentPaper: () => void;
  onCreateNewPaper: () => void;
  onLoadPaper: (record: SavedPaperRecord) => void;
  onDuplicatePaper: (record: SavedPaperRecord) => void;
  onDeletePaper: (id: string) => void;
  onInsertSavedQuestion: (record: SavedQuestionRecord) => void;
  onDeleteSavedQuestion: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  confidentialMode: boolean;
  onToggleConfidentialMode: (enabled: boolean) => void;
  onOpenPrivacyModal: () => void;
  mobilePane?: 'setup' | 'preview';
  onMobileSwitchToPreview?: () => void;
  schoolBranding?: SchoolBranding;
  onUpdateSchoolBranding?: (next: SchoolBranding) => void;
}

export const TeacherStudio: React.FC<TeacherStudioProps> = ({
  studioTab,
  onStudioTabChange,
  paper,
  onLanguageChange,
  onSecondaryLanguageChange,
  onHeaderChange,
  onChapterFocusChange,
  onSelectedChaptersChange,
  onTogglePyqMode,
  onOpenArchiveHub,
  onApplyPreset,
  onUpdateSectionBlueprint,
  referenceText,
  onReferenceTextChange,
  referenceSources,
  onAddReferenceSources,
  onRemoveReferenceSource,
  onClearReferenceSources,
  onAddManualQuestion,
  onGenerateWithAI,
  onShowToast,
  aiGenerating,
  aiError,
  aiSettings,
  hasServerGeminiKey,
  usingOfflineBank = false,
  onOpenSettings,
  onRequireGeminiKey,
  onToggleWritingLines,
  onToggleGlossaryBox,
  onVoicePaperCommand,
  onOpenProxyModal,
  savedPapers,
  savedQuestions,
  activePaperId,
  onSaveCurrentPaper,
  onCreateNewPaper,
  onLoadPaper,
  onDuplicatePaper,
  onDeletePaper,
  onInsertSavedQuestion,
  onDeleteSavedQuestion,
  onExportBackup,
  onImportBackup,
  confidentialMode,
  onToggleConfidentialMode,
  onOpenPrivacyModal,
  mobilePane = 'setup',
  onMobileSwitchToPreview,
  schoolBranding = DEFAULT_SCHOOL_BRANDING,
  onUpdateSchoolBranding,
}) => {
  const [builderMode, setBuilderMode] = useState<BuilderMode>('ai');
  const [headerOpen, setHeaderOpen] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(true);
  const [mobileOpenAccordion, setMobileOpenAccordion] = useState<'class' | 'refs' | 'blueprint' | null>('class');
  const [extractingRef, setExtractingRef] = useState(false);
  const [refUrl, setRefUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  const [mSection, setMSection] = useState<SectionId>('A');
  const [mKind, setMKind] = useState<QuestionKind>('mcq');
  const [mMarks, setMMarks] = useState<number>(1);
  const [mText, setMText] = useState('');
  const [mOptions, setMOptions] = useState(['', '', '', '']);
  const [mOrText, setMOrText] = useState('');
  const [mAnswer, setMAnswer] = useState('');

  const [aiChapter, setAiChapter] = useState(paper.chapterFocus || 'Acids, Bases and Salts');
  const [aiInstructions, setAiInstructions] = useState('');
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN' | 'mr-IN'>('en-IN');
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceParsing, setVoiceParsing] = useState(false);
  const voiceRecRef = React.useRef<{ stop: () => void; abort: () => void } | null>(null);

  React.useEffect(() => {
    return () => {
      try {
        voiceRecRef.current?.abort();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const handleVoiceToPaper = () => {
    if (voiceListening) {
      voiceRecRef.current?.stop();
      setVoiceListening(false);
      return;
    }
    const SpeechRec =
      (window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          start: () => void;
          stop: () => void;
          abort: () => void;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          start: () => void;
          stop: () => void;
          abort: () => void;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
        };
      }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          start: () => void;
          stop: () => void;
          abort: () => void;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
        };
      }).webkitSpeechRecognition;

    if (!SpeechRec) {
      onShowToast('Voice recognition is not supported in this browser. Try Chrome or Edge.', 'error');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    voiceRecRef.current = rec;
    setVoiceListening(true);
    onShowToast(`Listening (${voiceLang === 'hi-IN' ? 'हिंदी' : voiceLang === 'mr-IN' ? 'मराठी' : 'English'})… speak your test command.`, 'neutral');

    rec.onresult = async (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || '';
      setVoiceListening(false);
      if (!transcript) return;
      setVoiceParsing(true);
      onShowToast(`Heard: "${transcript}"`, 'neutral');
      try {
        const parsed = await parseVoicePaperCommand(transcript, aiSettings);
        if (parsed.chapterName) {
          setAiChapter(parsed.chapterName);
          onChapterFocusChange(parsed.chapterName);
        }
        if (parsed.instructions) setAiInstructions(parsed.instructions);
        if (onVoicePaperCommand) {
          await onVoicePaperCommand(parsed);
        } else {
          await onGenerateWithAI({
            chapterName: parsed.chapterName || aiChapter.trim() || paper.chapterFocus || 'General Chapter',
            instructions: parsed.instructions || transcript,
            referenceText: referenceText || undefined,
            attachments: [],
          });
        }
      } finally {
        setVoiceParsing(false);
      }
    };
    rec.onerror = () => {
      setVoiceListening(false);
      onShowToast('Could not hear voice command clearly. Please try again.', 'error');
    };
    rec.onend = () => {
      setVoiceListening(false);
    };
    try {
      rec.start();
    } catch {
      setVoiceListening(false);
    }
  };

  // Single source of truth: derived strictly from actual section questions
  const totalMarks = calculateTotalMarks(paper.questions);
  const blooms = calculateBloomsBreakdown(paper.questions);
  const plannedMarks = (['A', 'B', 'C', 'D'] as SectionId[]).reduce((sum, s) => {
    const bp = paper.blueprint[s];
    return sum + (bp.enabled ? bp.count * bp.marksPerQuestion : 0);
  }, 0);

  const poolStatus = getGeminiPoolStatus(aiSettings);
  const hasConfiguredKey = poolStatus.activeKeys > 0 || hasServerGeminiKey;
  const showOfflinePill = usingOfflineBank || !hasConfiguredKey;
  const primaryStrings = PAPER_STRINGS[paper.language === 'bilingual' ? 'en' : paper.language];

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mText.trim()) return;
    const isMcq = mKind === 'mcq';
    const cleanOpts = isMcq
      ? mOptions.map((o, i) => o.trim() || `Option ${i + 1}`)
      : undefined;

    onAddManualQuestion({
      section: mSection,
      kind: mKind,
      marks: Number(mMarks) || 1,
      text: mText.trim(),
      options: cleanOpts,
      orText: mOrText.trim() || undefined,
      answer:
        mAnswer.trim() ||
        (isMcq && cleanOpts ? `(a) ${cleanOpts[0]}` : 'Write expected answer.'),
      sourceTag: 'manual',
      subject: paper.header.subject,
    });
    setMText('');
    setMOptions(['', '', '', '']);
    setMOrText('');
    setMAnswer('');
  };

  const handleReferenceFilesUpload = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setExtractingRef(true);
    const added: ReferenceSourceItem[] = [];
    const errors: string[] = [];

    try {
      for (const file of files) {
        try {
          validateReferenceFile(file);
          const res = await extractReferenceFile(file);
          added.push(extractedResultToSourceItem(res));
        } catch (err) {
          errors.push(
            err instanceof Error ? err.message : `Failed to read "${file.name}".`
          );
        }
      }

      if (added.length > 0) {
        onAddReferenceSources(added);
        const totalNewWords = added.reduce((s, item) => s + (item.wordCount || 0), 0);
        onShowToast(
          `Added ${added.length} file${added.length > 1 ? 's' : ''}${
            totalNewWords > 0 ? ` (${totalNewWords.toLocaleString()} words)` : ''
          }`,
          'success'
        );
      }

      if (errors.length > 0) {
        onShowToast(errors[0], 'error');
      }
    } finally {
      setExtractingRef(false);
    }
  };

  const handleFetchReferenceUrl = async () => {
    if (!refUrl.trim()) return;
    setFetchingUrl(true);
    try {
      const res = await fetchReferenceFromUrl(refUrl);
      const item: ReferenceSourceItem = {
        id: createStableId('url'),
        kind: 'url',
        name: res.label,
        wordCount: res.wordCount,
        extractedText: res.text,
        sourceUrl: res.sourceUrl,
      };
      onAddReferenceSources([item]);
      setRefUrl('');
      onShowToast(
        `Added link ${res.label} (${res.wordCount.toLocaleString()} words)`,
        'success'
      );
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'Could not fetch text from that link.',
        'error'
      );
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleGenerateClick = async () => {
    const { combinedText, attachments } = mergeReferenceSources(
      referenceSources,
      referenceText,
      24000
    );
    onMobileSwitchToPreview?.();
    await onGenerateWithAI({
      chapterName: aiChapter.trim() || paper.chapterFocus || 'General Chapter',
      instructions: aiInstructions.trim(),
      referenceText: combinedText || undefined,
      attachments,
    });
  };

  const activeStream: StreamKey =
    paper.header.stream || inferStreamForSubject(paper.header.subject);
  const availableSubjects = getSubjectsForGradeAndStream(
    paper.header.classLevel,
    paper.header.classLevel >= 11 ? activeStream : undefined
  );
  const curriculum = getCurriculumForSelection(
    paper.header.board,
    paper.header.classLevel,
    paper.header.subject
  );
  const boardPresets = getBoardBlueprintPresets(paper.header.board, paper.header.classLevel);
  const selectedChapters = paper.selectedChapters || [];

  const handleClassChange = (nextClass: number) => {
    const nextStream =
      nextClass >= 11
        ? paper.header.stream || inferStreamForSubject(paper.header.subject)
        : undefined;
    const validSubjects = getSubjectsForGradeAndStream(nextClass, nextStream);
    const keepCurrent = validSubjects.some((s) => s.key === paper.header.subject);
    const nextSubject = keepCurrent
      ? paper.header.subject
      : validSubjects[0]?.key || paper.header.subject;
    onHeaderChange({
      classLevel: nextClass,
      stream: nextStream,
      subject: nextSubject,
      customSubjectLabel: keepCurrent ? paper.header.customSubjectLabel : '',
    });
    onSelectedChaptersChange([]);
  };

  const handleStreamChange = (nextStream: StreamKey) => {
    const validSubjects = getSubjectsForGradeAndStream(paper.header.classLevel, nextStream);
    const keepCurrent = validSubjects.some((s) => s.key === paper.header.subject);
    onHeaderChange({
      stream: nextStream,
      subject: keepCurrent ? paper.header.subject : validSubjects[0]?.key || paper.header.subject,
      customSubjectLabel: '',
    });
    onSelectedChaptersChange([]);
  };

  const handleSubjectChange = (nextSubject: SubjectKey) => {
    onHeaderChange({
      subject: nextSubject,
      customSubjectLabel: '',
    });
    onSelectedChaptersChange([]);
  };

  const toggleChapter = (title: string) => {
    const exists = selectedChapters.includes(title);
    const next = exists
      ? selectedChapters.filter((c) => c !== title)
      : [...selectedChapters, title];
    onSelectedChaptersChange(next);
    if (next.length > 0) {
      const joined = next.slice(0, 2).join(', ') + (next.length > 2 ? ` +${next.length - 2}` : '');
      onChapterFocusChange(joined);
      setAiChapter(joined);
    }
  };

  const inputBaseClass =
    'w-full px-3 py-2 text-xs bg-[#13284c]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl accent-focus transition-all duration-200';
  const selectBaseClass =
    'w-full px-2.5 py-2 text-xs font-medium bg-[#13284c]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl accent-focus transition-all duration-200 cursor-pointer [color-scheme:dark]';

  const renderAcademicSelectorBlock = () => (
    <div className="space-y-3">
      {/* Board & Class */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Education Board
          </label>
          <select
            value={paper.header.board}
            onChange={(e) => {
              onHeaderChange({ board: e.target.value as BoardType });
              onSelectedChaptersChange([]);
            }}
            className={selectBaseClass}
          >
            {ALL_BOARDS.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#0e1f3d]/90 text-zinc-100">
                {b.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Class / Standard
          </label>
          <select
            value={paper.header.classLevel}
            onChange={(e) => handleClassChange(Number(e.target.value))}
            className={selectBaseClass}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
              <option key={lvl} value={lvl} className="bg-[#0e1f3d]/90 text-zinc-100">
                Class {lvl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stream Selector for Class 11–12 */}
      {paper.header.classLevel >= 11 && (
        <div>
          <span className="block text-[11px] font-semibold text-slate-300 mb-1">
            Class {paper.header.classLevel} Stream
          </span>
          <SpringPillTabs<StreamKey>
            ariaLabel="Class stream selector"
            value={activeStream}
            onChange={handleStreamChange}
            fullWidth
            className="rounded-xl"
            tabClassName="py-1.5 text-[11px] rounded-lg"
            items={STREAM_OPTIONS.map((st) => ({
              id: st.id,
              label: st.label,
            }))}
          />
        </div>
      )}

      {/* Subject */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
          Subject
        </label>
        <select
          value={paper.header.subject}
          onChange={(e) => handleSubjectChange(e.target.value as SubjectKey)}
          className={selectBaseClass}
        >
          {availableSubjects.map((s) => (
            <option key={s.key} value={s.key} className="bg-[#0e1f3d]/90 text-zinc-100">
              {s.label} ({s.native})
            </option>
          ))}
        </select>
      </div>

      {/* Prescribed Textbook Callout + Interactive Chapter Chips */}
      <div className="p-3 rounded-xl bg-[#13284c]/90 border border-[#8fd5f1]/16 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider accent-text">
              Prescribed Textbook(s)
            </div>
            <div className="text-[11px] text-slate-200 font-medium leading-snug mt-0.5">
              {curriculum.textbooks.join(' · ')}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenArchiveHub}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-semibold accent-badge border rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 active:scale-[0.98]"
            title="Open NCERT, CBSE, MSBSHSE & CISCE official books and past papers"
          >
            <Globe className="w-3 h-3" />
            Books &amp; PYQ Hub
          </button>
        </div>

        {/* Multi-Select Interactive Chapter Chips */}
        {curriculum.chapters.length > 0 && (
          <div className="pt-2 border-t border-[#8fd5f1]/16 space-y-2">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-slate-300 font-mono">
                Chapters ({selectedChapters.length}/{curriculum.chapters.length})
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const allTitles = curriculum.chapters.map((c) => c.title);
                    onSelectedChaptersChange(allTitles);
                    const joined = allTitles.slice(0, 2).join(', ');
                    onChapterFocusChange(joined);
                    setAiChapter(joined);
                  }}
                  className="accent-text hover:underline font-semibold cursor-pointer"
                >
                  Select All
                </button>
                {selectedChapters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectedChaptersChange([])}
                    className="text-slate-300 hover:text-zinc-100 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-36 overflow-y-auto studio-scroll flex flex-wrap gap-1.5 pr-1">
              {curriculum.chapters.map((ch) => {
                const checked = selectedChapters.includes(ch.title);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.title)}
                    aria-pressed={checked}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] text-left border transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${
                      checked
                        ? 'accent-badge font-semibold shadow-2xs'
                        : 'bg-white/[0.06] text-slate-200 border-[#8fd5f1]/16 hover:border-[#B8893A]/55 hover:text-zinc-100'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 transition-colors ${
                        checked ? 'accent-pill' : 'bg-[#13284c]/90 text-transparent'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5" />
                    </span>
                    <span className="leading-snug">
                      <span className="font-mono text-[10px] opacity-75">{ch.number}</span>{' '}
                      {ch.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Past 10-Year PYQ & Specimen Style Tactile Switch */}
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(paper.pyqMode)}
        onClick={() => onTogglePyqMode(!paper.pyqMode)}
        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 active:scale-[0.99] cursor-pointer ${
          paper.pyqMode
            ? 'accent-badge'
            : 'bg-white/[0.06] border-[#8fd5f1]/16 hover:border-[#8fd5f1]/20'
        }`}
      >
        <div className="min-w-0">
          <div className="text-xs font-semibold text-zinc-100">
            🎯 Past 10-Year PYQ &amp; Specimen Style
          </div>
          <div className="text-[10.5px] text-slate-300 mt-0.5">
            Prioritizes board-frequency items with [PYQ] Answer Key tags
          </div>
        </div>
        <span
          aria-hidden="true"
          className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
            paper.pyqMode ? 'accent-pill' : 'bg-[#13284c]/90'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-[#13284c]/90 shadow-xs transition-transform duration-200 ${
              paper.pyqMode ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </span>
      </button>

      {/* Junior Classes (1–5) Printable Writing Lines & Answer Boxes Toggle */}
      {onToggleWritingLines && (
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(paper.includeWritingLines)}
          onClick={() => onToggleWritingLines(!paper.includeWritingLines)}
          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 active:scale-[0.99] cursor-pointer ${
            paper.includeWritingLines
              ? 'bg-sky-500/15 border-sky-400/35 text-sky-100'
              : 'bg-white/[0.06] border-[#8fd5f1]/16 hover:border-[#8fd5f1]/20'
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5 flex-wrap">
              <span>✍️ Include Writing Lines &amp; Answer Boxes</span>
              {paper.header.classLevel <= 5 && !paper.includeWritingLines && (
                <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  Suggested
                </span>
              )}
            </div>
            <div className="text-[10.5px] text-slate-300 mt-0.5">
              Dotted lines (2–4), match boxes &amp; drawing frames on A4 student sheet
            </div>
          </div>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
              paper.includeWritingLines ? 'bg-sky-400' : 'bg-[#13284c]/90'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-[#13284c] shadow-xs transition-transform duration-200 ${
                paper.includeWritingLines ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      )}

      {onToggleGlossaryBox && (
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(paper.includeGlossaryBox)}
          onClick={() => onToggleGlossaryBox(!paper.includeGlossaryBox)}
          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all duration-200 active:scale-[0.99] cursor-pointer ${
            paper.includeGlossaryBox
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
              : 'bg-white/[0.06] border-[#8fd5f1]/16 hover:border-[#8fd5f1]/20'
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-100">
              📖 Bilingual Glossary Box (EN → हिंदी / मराठी)
            </div>
            <div className="text-[10.5px] text-slate-300 mt-0.5">
              Appends a Key Vocabulary / पारिभाषिक शब्द box on the worksheet
            </div>
          </div>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
              paper.includeGlossaryBox ? 'bg-emerald-400' : 'bg-[#13284c]/90'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-[#13284c] shadow-xs transition-transform duration-200 ${
                paper.includeGlossaryBox ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      )}

      {onOpenProxyModal && (
        <button
          type="button"
          onClick={onOpenProxyModal}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/10 hover:bg-rose-500/18 border border-rose-400/30 transition-all cursor-pointer"
        >
          <span>🚨 Proxy Period Mode (5-Min Emergency Worksheet)</span>
        </button>
      )}
    </div>
  );

  return (
    <aside
      className={`no-print w-full lg:w-[38%] lg:min-w-[375px] lg:max-w-[520px] bg-[#13284c]/90 border-b lg:border-b-0 lg:border-r border-[#8fd5f1]/16 flex-col lg:min-h-[840px] ${
        mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
      }`}
    >
      {/* Studio Primary Tabs */}
      <div className="px-4 pt-3.5 pb-3 border-b border-[#8fd5f1]/16 flex items-center justify-between gap-2 bg-[#0b1d3a] backdrop-blur-xl">
        <SpringPillTabs<StudioTab>
          ariaLabel="Studio panel section"
          value={studioTab}
          onChange={onStudioTabChange}
          className="rounded-full min-w-0"
          tabClassName="px-3 py-1.5 text-xs rounded-full"
          items={[
            { id: 'builder', label: 'Builder' },
            {
              id: 'papers',
              label: <span className="font-mono tabular-nums">Saved ({savedPapers.length})</span>,
            },
            {
              id: 'questions',
              label: <span className="font-mono tabular-nums">Bank ({savedQuestions.length})</span>,
            },
          ]}
        />

        <button
          type="button"
          onClick={() => onOpenSettings('ai')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-zinc-100 hover:bg-white/[0.08] border border-transparent hover:border-[#8fd5f1]/16 rounded-lg transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          title="Gemini API Key & Local Backup Settings"
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>

      {/* Confidential Exam Mode (Zero-Save) Toggle Strip */}
      <div className="px-4 py-2.5 border-b border-[#8fd5f1]/16 bg-[#13284c]/70 backdrop-blur-xl">
        <button
          type="button"
          role="switch"
          aria-checked={confidentialMode}
          onClick={() => onToggleConfidentialMode(!confidentialMode)}
          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-all duration-200 active:scale-[0.99] cursor-pointer ${
            confidentialMode
              ? 'bg-amber-500/15 border-amber-500/45 shadow-sm shadow-amber-500/15'
              : 'bg-white/[0.06] border-[#8fd5f1]/16 hover:border-[#8fd5f1]/20'
          }`}
          title="Disable localStorage/IndexedDB auto-saving and auto-wipe active paper on tab close"
        >
          <div className="flex items-center gap-2 min-w-0">
            {confidentialMode ? (
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
            ) : (
              <Shield className="w-4 h-4 text-slate-300 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[11.5px] font-semibold text-zinc-100 truncate">
                🛡️ Confidential Exam Mode (Zero-Save)
              </div>
              <div className="text-[10px] text-slate-300 truncate">
                {confidentialMode
                  ? 'Active — zero draft saving · wipes on tab close'
                  : 'For shared school PCs · leaves zero trace after print'}
              </div>
            </div>
          </div>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
              confidentialMode ? 'bg-amber-500' : 'bg-[#13284c]/90'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-[#13284c]/90 shadow-xs transition-transform duration-200 ${
                confidentialMode ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Scrollable Studio Body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-4">
        {studioTab === 'papers' ? (
          <LibraryPanel
            mode="papers"
            savedPapers={savedPapers}
            savedQuestions={savedQuestions}
            activePaperId={activePaperId}
            onSaveCurrentPaper={onSaveCurrentPaper}
            onCreateNewPaper={onCreateNewPaper}
            onLoadPaper={onLoadPaper}
            onDuplicatePaper={onDuplicatePaper}
            onDeletePaper={onDeletePaper}
            onInsertSavedQuestion={onInsertSavedQuestion}
            onDeleteSavedQuestion={onDeleteSavedQuestion}
            onExportBackup={onExportBackup}
            onImportBackup={onImportBackup}
          />
        ) : studioTab === 'questions' ? (
          <LibraryPanel
            mode="questions"
            savedPapers={savedPapers}
            savedQuestions={savedQuestions}
            activePaperId={activePaperId}
            onSaveCurrentPaper={onSaveCurrentPaper}
            onCreateNewPaper={onCreateNewPaper}
            onLoadPaper={onLoadPaper}
            onDuplicatePaper={onDuplicatePaper}
            onDeletePaper={onDeletePaper}
            onInsertSavedQuestion={onInsertSavedQuestion}
            onDeleteSavedQuestion={onDeleteSavedQuestion}
            onExportBackup={onExportBackup}
            onImportBackup={onImportBackup}
          />
        ) : (
          <>
            {/* Floating Card 1: Pure BYOK Gemini Mode Switcher & Paper Language */}
            <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3.5">
              <SpringPillTabs<BuilderMode>
                ariaLabel="Exam builder mode"
                value={builderMode}
                onChange={setBuilderMode}
                fullWidth
                className="rounded-full"
                tabClassName="py-2 px-3 text-xs rounded-full"
                items={[
                  {
                    id: 'ai',
                    label: (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Gemini AI Generator</span>
                      </>
                    ),
                  },
                  {
                    id: 'manual',
                    label: (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Manual Question</span>
                      </>
                    ),
                  },
                ]}
              />

              {/* Paper Language Toggle */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Paper Language
                  </span>
                  {paper.language === 'bilingual' && (
                    <div className="flex items-center gap-1 text-[11px]">
                      <span className="text-slate-500">with:</span>
                      <button
                        type="button"
                        onClick={() => onSecondaryLanguageChange('hi')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                          paper.secondaryLanguage === 'hi'
                            ? 'accent-badge border'
                            : 'text-slate-300 hover:text-zinc-100'
                        }`}
                      >
                        हिंदी
                      </button>
                      <button
                        type="button"
                        onClick={() => onSecondaryLanguageChange('mr')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                          paper.secondaryLanguage === 'mr'
                            ? 'accent-badge border'
                            : 'text-slate-300 hover:text-zinc-100'
                        }`}
                      >
                        मराठी
                      </button>
                    </div>
                  )}
                </div>
                <SpringPillTabs<PaperLanguage>
                  ariaLabel="Paper language"
                  value={paper.language}
                  onChange={onLanguageChange}
                  fullWidth
                  className="rounded-xl"
                  tabClassName="py-1.5 px-2 text-xs rounded-lg"
                  items={[
                    { id: 'en', label: 'English' },
                    { id: 'hi', label: 'हिंदी' },
                    { id: 'mr', label: 'मराठी' },
                    { id: 'bilingual', label: 'Bilingual' },
                  ]}
                />
              </div>
            </div>

            {/* Floating Card 2: Gemini AI Generator (Multi-File + Multi-Link) OR Manual Add */}
            <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-4">
              {builderMode === 'manual' ? (
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Section
                      </label>
                      <select
                        value={mSection}
                        onChange={(e) => {
                          const sec = e.target.value as SectionId;
                          setMSection(sec);
                          setMMarks(paper.blueprint[sec].marksPerQuestion);
                          setMKind(sec === 'A' ? 'mcq' : sec === 'D' ? 'long' : 'short');
                        }}
                        className={selectBaseClass}
                      >
                        <option value="A" className="bg-[#0e1f3d]/90 text-zinc-100">Section A</option>
                        <option value="B" className="bg-[#0e1f3d]/90 text-zinc-100">Section B</option>
                        <option value="C" className="bg-[#0e1f3d]/90 text-zinc-100">Section C</option>
                        <option value="D" className="bg-[#0e1f3d]/90 text-zinc-100">Section D</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Type
                      </label>
                      <select
                        value={mKind}
                        onChange={(e) => setMKind(e.target.value as QuestionKind)}
                        className={selectBaseClass}
                      >
                        <option value="mcq" className="bg-[#0e1f3d]/90 text-zinc-100">MCQ</option>
                        <option value="assertion_reason" className="bg-[#0e1f3d]/90 text-zinc-100">Assertion–Reason</option>
                        <option value="fill_blank" className="bg-[#0e1f3d]/90 text-zinc-100">Fill Blank</option>
                        <option value="true_false" className="bg-[#0e1f3d]/90 text-zinc-100">True/False</option>
                        <option value="short" className="bg-[#0e1f3d]/90 text-zinc-100">Short Ans</option>
                        <option value="long" className="bg-[#0e1f3d]/90 text-zinc-100">Long Ans</option>
                        <option value="case_study" className="bg-[#0e1f3d]/90 text-zinc-100">Case Study</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Marks
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={mMarks}
                        onChange={(e) => setMMarks(Math.max(1, Number(e.target.value) || 1))}
                        className={`${inputBaseClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={mText}
                    onChange={(e) => setMText(e.target.value)}
                    placeholder="Type or paste your question here…"
                    className={inputBaseClass}
                    required
                  />

                  {mKind === 'mcq' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {mOptions.map((opt, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const next = [...mOptions];
                            next[idx] = e.target.value;
                            setMOptions(next);
                          }}
                          placeholder={`Option (${primaryStrings.optionLabels[idx]})`}
                          className="px-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-lg accent-focus"
                        />
                      ))}
                    </div>
                  )}

                  {mSection === 'D' && (
                    <input
                      type="text"
                      value={mOrText}
                      onChange={(e) => setMOrText(e.target.value)}
                      placeholder={`Optional internal choice (${primaryStrings.orWord})…`}
                      className={inputBaseClass}
                    />
                  )}

                  <input
                    type="text"
                    value={mAnswer}
                    onChange={(e) => setMAnswer(e.target.value)}
                    placeholder="Answer key text (for Teacher Copy)"
                    className={inputBaseClass}
                  />

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold accent-btn-primary rounded-xl active:scale-[0.98] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to Section {mSection}
                  </button>
                </form>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-mono text-[11px] truncate">
                      {showOfflinePill
                        ? 'Using Built-In Offline CBSE Bank'
                        : `${aiSettings.provider === 'gemini' ? 'Gemini Auto-Pool' : 'OpenAI-Compatible'} · ${aiSettings.model || 'gemini-2.5-flash'}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSettings('ai')}
                      className="inline-flex items-center gap-1 text-slate-300 hover:text-zinc-100 hover:underline font-medium whitespace-nowrap cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      Personal Key
                    </button>
                  </div>

                  {/* Accordion 1 (Mobile): Class, Subject & Chapters — open by default */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileOpenAccordion((prev) => (prev === 'class' ? null : 'class'))
                      }
                      className="lg:hidden w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                        {mobileOpenAccordion === 'class' ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                        )}
                        1. Class, Subject &amp; Chapters
                      </span>
                      <span className="text-[10.5px] font-mono text-slate-300 truncate max-w-[115px]">
                        Class {paper.header.classLevel} · {paper.header.board}
                      </span>
                    </button>

                    <div
                      className={`space-y-3.5 ${
                        mobileOpenAccordion === 'class' ? 'block' : 'hidden lg:block'
                      }`}
                    >
                      {renderAcademicSelectorBlock()}

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Chapter Name / Topic
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={aiChapter}
                            onChange={(e) => {
                              setAiChapter(e.target.value);
                              onChapterFocusChange(e.target.value);
                            }}
                            placeholder="e.g., Partnership Accounting, National Income…"
                            className={`${inputBaseClass} flex-1 min-w-0`}
                          />
                          <select
                            value={voiceLang}
                            onChange={(e) => setVoiceLang(e.target.value as 'en-IN' | 'hi-IN' | 'mr-IN')}
                            aria-label="Voice command language"
                            className="px-1.5 py-2 text-[10.5px] font-semibold bg-[#0e1f3d]/90 text-zinc-200 border border-[#8fd5f1]/16 rounded-lg [color-scheme:dark] shrink-0"
                          >
                            <option value="en-IN" className="bg-[#0e1f3d]">EN</option>
                            <option value="hi-IN" className="bg-[#0e1f3d]">हिं</option>
                            <option value="mr-IN" className="bg-[#0e1f3d]">मरा</option>
                          </select>
                          <button
                            type="button"
                            disabled={voiceParsing}
                            onClick={handleVoiceToPaper}
                            title="🎙️ Speak to Create (Bolke Paper Banao — EN / HI / MR)"
                            aria-label="Speak to Create exam paper"
                            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                              voiceListening
                                ? 'bg-rose-500/25 border-rose-400/60 text-rose-200 animate-pulse'
                                : 'bg-white/[0.07] border-[#8fd5f1]/20 text-zinc-100 hover:bg-white/[0.14]'
                            }`}
                          >
                            {voiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-amber-300" />}
                            <span className="hidden sm:inline">
                              {voiceParsing ? 'Parsing…' : voiceListening ? 'Stop' : 'Speak'}
                            </span>
                          </button>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-1">
                          🎙️ Bolke Paper Banao — e.g. &ldquo;Class 12 Economics National Income se 20 marks ka test banao&rdquo;
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                          Focus / Difficulty Notes (Optional)
                        </label>
                        <textarea
                          rows={2}
                          value={aiInstructions}
                          onChange={(e) => setAiInstructions(e.target.value)}
                          placeholder="e.g., Include Assertion-Reason, Journal entries & Case-Based questions…"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Accordion 2 (Mobile): Reference Files / Link / Photo — collapsed by default */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileOpenAccordion((prev) => (prev === 'refs' ? null : 'refs'))
                      }
                      className="lg:hidden w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 text-left cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                        {mobileOpenAccordion === 'refs' ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                        )}
                        2. Reference Files / Link / Photo
                      </span>
                      <span className="text-[10.5px] font-mono text-slate-300">
                        {referenceSources.length > 0
                          ? `${referenceSources.length} attached`
                          : 'Optional'}
                      </span>
                    </button>

                    {/* Multi-File Upload (.pdf/.docx/.txt/.md/images) + Multi-Link Fetch */}
                    <div
                      className={`space-y-2.5 p-3 rounded-xl bg-[#13284c]/90 border border-[#8fd5f1]/16 ${
                        mobileOpenAccordion === 'refs' ? 'block' : 'hidden lg:block'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg hover:border-[#B8893A]/55 hover:bg-white/[0.10] shadow-2xs transition-all duration-200 active:scale-[0.98] cursor-pointer">
                          <FileUp className="w-3.5 h-3.5 accent-text" />
                          {extractingRef ? 'Reading files…' : 'Upload Files (Multi)'}
                          <input
                            type="file"
                            multiple
                            accept=".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files.length > 0) {
                                handleReferenceFilesUpload(e.target.files);
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <span className="text-[10px] font-mono text-slate-300">
                          .pdf · .docx · .txt · .md · img
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-slate-300 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            inputMode="url"
                            value={refUrl}
                            onChange={(e) => setRefUrl(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && refUrl.trim()) {
                                e.preventDefault();
                                handleFetchReferenceUrl();
                              }
                            }}
                            placeholder="Paste eBook / NCERT / Web Link (auto https://)"
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-lg accent-focus"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={fetchingUrl || !refUrl.trim()}
                          onClick={handleFetchReferenceUrl}
                          className="px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-lg disabled:opacity-40 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                        >
                          {fetchingUrl ? 'Fetching…' : 'Add Link'}
                        </button>
                      </div>

                      {(extractingRef || fetchingUrl) && (
                        <div className="space-y-1.5 pt-1" aria-label="Reading reference material">
                          <div className="h-2.5 w-4/5 rounded skeleton-shimmer" />
                          <div className="h-2.5 w-2/3 rounded skeleton-shimmer" />
                        </div>
                      )}

                      <ReferenceSourceChips
                        items={referenceSources}
                        onRemove={onRemoveReferenceSource}
                        onClearAll={onClearReferenceSources}
                      />

                      <textarea
                        rows={2}
                        value={referenceText}
                        onChange={(e) => onReferenceTextChange(e.target.value)}
                        placeholder="Optional extra chapter notes pasted here (merged with uploaded files & links)…"
                        className="w-full px-2.5 py-1.5 text-[11.5px] bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-lg accent-focus resize-y"
                      />
                    </div>
                  </div>

                  {showOfflinePill && (
                    <button
                      type="button"
                      onClick={() => onOpenSettings('ai')}
                      className="w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-sky-200 bg-sky-500/10 hover:bg-sky-500/15 border border-sky-400/25 rounded-full px-3 py-1.5 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-sky-300 shrink-0" />
                      Using Built-In Offline CBSE Bank
                    </button>
                  )}

                  {aiError && (
                    <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/35 rounded-xl px-3 py-2">
                      {aiError}
                    </p>
                  )}

                  {aiGenerating && (
                    <div className="p-3 rounded-xl bg-[#13284c]/90 border border-[#8fd5f1]/16 space-y-2">
                      <div className="h-2.5 w-3/4 rounded skeleton-shimmer" />
                      <div className="h-2.5 w-5/6 rounded skeleton-shimmer" />
                      <div className="h-2.5 w-1/2 rounded skeleton-shimmer" />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={aiGenerating}
                    onClick={handleGenerateClick}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold accent-btn-primary rounded-xl active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                  >
                    {aiGenerating ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{aiGenerating ? 'Generating Paper…' : 'Generate with Gemini AI'}</span>
                    {!aiGenerating && (
                      <span className="font-mono text-[11px] bg-white/20 px-1.5 py-0.5 rounded tabular-nums">
                        {plannedMarks}M target
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Floating Card 3: Section & Marks Blueprint (Accordion 3 on Mobile — collapsed by default) */}
            <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3">
              {/* Desktop Header */}
              <button
                type="button"
                onClick={() => setBlueprintOpen((v) => !v)}
                className="hidden lg:flex w-full items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                  {blueprintOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  )}
                  Section &amp; Marks Blueprint
                </span>
                <span
                  title="Pure derived sum of all actual question marks on the A4 sheet"
                  className="text-[11px] font-mono font-semibold accent-badge border px-2 py-0.5 rounded-md tabular-nums"
                >
                  {totalMarks}M total
                </span>
              </button>

              {/* Mobile Accordion 3 Header */}
              <button
                type="button"
                onClick={() =>
                  setMobileOpenAccordion((prev) => (prev === 'blueprint' ? null : 'blueprint'))
                }
                className="lg:hidden flex w-full items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                  {mobileOpenAccordion === 'blueprint' ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  )}
                  3. Marks &amp; Blueprint
                </span>
                <span
                  title="Pure derived sum of all actual question marks on the A4 sheet"
                  className="text-[11px] font-mono font-semibold accent-badge border px-2 py-0.5 rounded-md tabular-nums"
                >
                  {totalMarks}M total
                </span>
              </button>

              <div
                className={`space-y-3 pt-1 ${
                  mobileOpenAccordion === 'blueprint' ? 'block' : 'hidden'
                } ${blueprintOpen ? 'lg:block' : 'lg:hidden'}`}
              >
                  <div className="grid grid-cols-2 gap-1.5">
                    {boardPresets.map((preset) => {
                      const active = totalMarks === preset.marks;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onApplyPreset(preset.id)}
                          className={`px-2.5 py-1.5 text-xs rounded-xl border transition-all duration-200 ease-out active:scale-[0.98] text-left tabular-nums cursor-pointer ${
                            active
                              ? 'accent-badge font-semibold'
                              : 'border-[#8fd5f1]/16 bg-white/[0.06] text-slate-200 hover:border-[#8fd5f1]/20 hover:text-zinc-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-white/[0.08] border border-[#8fd5f1]/16 rounded-xl overflow-hidden bg-[#13284c]/90">
                    {(['A', 'B', 'C', 'D'] as SectionId[]).map((sec) => {
                      const bp = paper.blueprint[sec];
                      const secQuestions = paper.questions.filter((q) => q.section === sec);
                      const actualSecMarks = secQuestions.reduce(
                        (s, q) => s + Number(q.marks || 0),
                        0
                      );
                      const label =
                        sec === 'A'
                          ? 'Sec A · Objective'
                          : sec === 'B'
                            ? 'Sec B · Very Short'
                            : sec === 'C'
                              ? 'Sec C · Short'
                              : 'Sec D · Long';
                      return (
                        <div key={sec} className="px-3 py-2.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={bp.enabled}
                              onClick={() => onUpdateSectionBlueprint(sec, { enabled: !bp.enabled })}
                              className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-100 cursor-pointer min-w-0"
                            >
                              <span
                                aria-hidden="true"
                                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
                                  bp.enabled ? 'bg-emerald-500' : 'bg-[#13284c]/90'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3 w-3 rounded-full bg-[#13284c]/90 shadow-2xs transition-transform duration-200 ${
                                    bp.enabled ? 'translate-x-3' : 'translate-x-0'
                                  }`}
                                />
                              </span>
                              <span className={`truncate ${!bp.enabled ? 'text-slate-500 line-through' : ''}`}>
                                {label}
                              </span>
                            </button>

                            <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums shrink-0">
                              {/* Count Stepper */}
                              <div className="inline-flex items-center bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 rounded-lg overflow-hidden">
                                <button
                                  type="button"
                                  disabled={!bp.enabled || bp.count <= 0}
                                  onClick={() =>
                                    onUpdateSectionBlueprint(sec, {
                                      count: Math.max(0, bp.count - 1),
                                    })
                                  }
                                  className="px-1.5 py-1 text-slate-300 hover:text-zinc-100 hover:bg-white/[0.10] disabled:opacity-30 cursor-pointer"
                                  aria-label={`Decrease Section ${sec} question count`}
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="w-6 text-center text-[11px] font-semibold text-zinc-100">
                                  {bp.count}
                                </span>
                                <button
                                  type="button"
                                  disabled={!bp.enabled || bp.count >= 25}
                                  onClick={() =>
                                    onUpdateSectionBlueprint(sec, {
                                      count: Math.min(25, bp.count + 1),
                                    })
                                  }
                                  className="px-1.5 py-1 text-slate-300 hover:text-zinc-100 hover:bg-white/[0.10] disabled:opacity-30 cursor-pointer"
                                  aria-label={`Increase Section ${sec} question count`}
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>

                              <span className="text-slate-500 text-[10px]">×</span>

                              {/* Default Marks Stepper (only affects newly added/AI questions) */}
                              <div
                                className="inline-flex items-center bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 rounded-lg overflow-hidden"
                                title="Default marks for newly generated questions in this section (existing question marks stay unchanged)"
                              >
                                <button
                                  type="button"
                                  disabled={!bp.enabled || bp.marksPerQuestion <= 1}
                                  onClick={() =>
                                    onUpdateSectionBlueprint(sec, {
                                      marksPerQuestion: Math.max(1, bp.marksPerQuestion - 1),
                                    })
                                  }
                                  className="px-1.5 py-1 text-slate-300 hover:text-zinc-100 hover:bg-white/[0.10] disabled:opacity-30 cursor-pointer"
                                  aria-label={`Decrease Section ${sec} default marks per question`}
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="w-5 text-center text-[11px] font-semibold text-zinc-100">
                                  {bp.marksPerQuestion}
                                </span>
                                <button
                                  type="button"
                                  disabled={!bp.enabled || bp.marksPerQuestion >= 20}
                                  onClick={() =>
                                    onUpdateSectionBlueprint(sec, {
                                      marksPerQuestion: Math.min(20, bp.marksPerQuestion + 1),
                                    })
                                  }
                                  className="px-1.5 py-1 text-slate-300 hover:text-zinc-100 hover:bg-white/[0.10] disabled:opacity-30 cursor-pointer"
                                  aria-label={`Increase Section ${sec} default marks per question`}
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>

                              <span
                                className="text-slate-200 font-semibold w-8 text-right text-[11px]"
                                title={`Actual sum of marks in Section ${sec}`}
                              >
                                {actualSecMarks}M
                              </span>
                            </div>
                          </div>

                          {bp.enabled && (
                            <input
                              type="range"
                              min={1}
                              max={20}
                              value={bp.count}
                              onChange={(e) =>
                                onUpdateSectionBlueprint(sec, {
                                  count: Number(e.target.value),
                                })
                              }
                              aria-label={`Section ${sec} question count slider`}
                              className="w-full h-1 bg-[#0e1f3d]/90 rounded-lg appearance-none cursor-pointer"
                            />
                          )}

                          {sec === 'D' && bp.enabled && (
                            <label className="inline-flex items-center gap-2 pl-1 text-[11px] text-slate-200 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(bp.includeOrChoice)}
                                onChange={(e) =>
                                  onUpdateSectionBlueprint('D', {
                                    includeOrChoice: e.target.checked,
                                  })
                                }
                                className="rounded border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl"
                              />
                              Include internal “{primaryStrings.orWord}” choice
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10.5px] text-slate-500 leading-relaxed">
                    Maximum Marks is always calculated directly from the question mark badges on the A4 sheet. Edit any question&apos;s <span className="font-mono text-slate-300">[marks]</span> badge directly on the preview.
                  </p>
                </div>
            </div>

            {/* Live Bloom's Taxonomy & Difficulty Balance Meter */}
            <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-100">
                  Bloom&apos;s Taxonomy &amp; Balance
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    blooms.isBalancedCbse
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                      : 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                  }`}
                >
                  {blooms.isBalancedCbse ? 'Balanced CBSE Mix' : 'Review Difficulty'}
                </span>
              </div>

              <div
                className="w-full h-3 rounded-full overflow-hidden flex bg-[#13284c]/90 border border-[#8fd5f1]/16"
                role="img"
                aria-label={`Foundation ${blooms.foundationPct}%, Application ${blooms.applicationPct}%, HOTS ${blooms.hotsPct}%`}
              >
                {blooms.foundationPct > 0 && (
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${blooms.foundationPct}%` }}
                    title={`Foundation / Remembering: ${blooms.foundationPct}%`}
                  />
                )}
                {blooms.applicationPct > 0 && (
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${blooms.applicationPct}%` }}
                    title={`Application / Understanding: ${blooms.applicationPct}%`}
                  />
                )}
                {blooms.hotsPct > 0 && (
                  <div
                    className="h-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${blooms.hotsPct}%` }}
                    title={`HOTS / Analyzing: ${blooms.hotsPct}%`}
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10.5px] tabular-nums">
                <div className="px-2 py-1.5 rounded-lg bg-[#13284c]/90 border border-[#8fd5f1]/16">
                  <div className="flex items-center gap-1 text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="truncate">Foundation</span>
                  </div>
                  <div className="font-mono font-bold text-zinc-100 mt-0.5">
                    {blooms.foundationPct}% <span className="text-[9.5px] font-normal text-slate-300">({blooms.foundationMarks}M)</span>
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-[#13284c]/90 border border-[#8fd5f1]/16">
                  <div className="flex items-center gap-1 text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    <span className="truncate">Application</span>
                  </div>
                  <div className="font-mono font-bold text-zinc-100 mt-0.5">
                    {blooms.applicationPct}% <span className="text-[9.5px] font-normal text-slate-300">({blooms.applicationMarks}M)</span>
                  </div>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-[#13284c]/90 border border-[#8fd5f1]/16">
                  <div className="flex items-center gap-1 text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                    <span className="truncate">HOTS</span>
                  </div>
                  <div className="font-mono font-bold text-zinc-100 mt-0.5">
                    {blooms.hotsPct}% <span className="text-[9.5px] font-normal text-slate-300">({blooms.hotsMarks}M)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Card 4: School & Exam Header */}
            <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3">
              <button
                type="button"
                onClick={() => setHeaderOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                  {headerOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                  )}
                  School &amp; Exam Header
                </span>
                <span className="text-[11px] font-mono text-slate-300 truncate max-w-[160px]">
                  {paper.header.board} · Class {paper.header.classLevel}
                </span>
              </button>

              {headerOpen && (
                <div className="space-y-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      School Name
                    </label>
                    <input
                      type="text"
                      value={paper.header.schoolName}
                      onChange={(e) => onHeaderChange({ schoolName: e.target.value })}
                      className={inputBaseClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Subtitle / Address (Optional)
                    </label>
                    <input
                      type="text"
                      value={paper.header.schoolSubtitle}
                      onChange={(e) => onHeaderChange({ schoolSubtitle: e.target.value })}
                      className={inputBaseClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Board
                      </label>
                      <select
                        value={paper.header.board}
                        onChange={(e) => onHeaderChange({ board: e.target.value as BoardType })}
                        className={selectBaseClass}
                      >
                        {ALL_BOARDS.map((b) => (
                          <option key={b.id} value={b.id} className="bg-[#0e1f3d]/90 text-zinc-100">
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Time Allowed
                      </label>
                      <input
                        type="text"
                        value={paper.header.timeAllowed}
                        onChange={(e) => onHeaderChange({ timeAllowed: e.target.value })}
                        className={`${inputBaseClass} font-mono`}
                      />
                    </div>
                  </div>
                  {paper.header.board === 'Custom' && (
                    <input
                      type="text"
                      value={paper.header.customBoardName}
                      onChange={(e) => onHeaderChange({ customBoardName: e.target.value })}
                      placeholder="Custom board name"
                      className={inputBaseClass}
                    />
                  )}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Exam Title
                    </label>
                    <input
                      type="text"
                      value={paper.header.examTitle}
                      onChange={(e) => onHeaderChange({ examTitle: e.target.value })}
                      className={inputBaseClass}
                    />
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1 mt-1.5 text-[11px]">
                      {Object.values(primaryStrings.examTitlePresets).map((presetTitle) => (
                        <button
                          key={presetTitle}
                          type="button"
                          onClick={() => onHeaderChange({ examTitle: presetTitle })}
                          className="accent-text hover:underline font-medium cursor-pointer"
                        >
                          {presetTitle}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Session
                      </label>
                      <input
                        type="text"
                        value={paper.header.academicSession}
                        onChange={(e) => onHeaderChange({ academicSession: e.target.value })}
                        className={`${inputBaseClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                        Date
                      </label>
                      <input
                        type="text"
                        value={paper.header.dateLabel}
                        onChange={(e) => onHeaderChange({ dateLabel: e.target.value })}
                        className={`${inputBaseClass} font-mono`}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pt-1 text-xs text-slate-200">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paper.header.showStudentInfoStrip}
                        onChange={(e) =>
                          onHeaderChange({ showStudentInfoStrip: e.target.checked })
                        }
                        className="rounded border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl"
                      />
                      Student info strip
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paper.header.showInnerBorder}
                        onChange={(e) => onHeaderChange({ showInnerBorder: e.target.checked })}
                        className="rounded border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl"
                      />
                      Classic double border
                    </label>
                  </div>

                  {/* School Logo & Print Diagonal Watermark */}
                  <div className="pt-2.5 mt-1 border-t border-[#8fd5f1]/16 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-lg border border-dashed border-[#8fd5f1]/20 bg-[#13284c]/90 flex items-center justify-center overflow-hidden shrink-0">
                          {schoolBranding.logoDataUrl ? (
                            <img
                              src={schoolBranding.logoDataUrl}
                              alt="School logo"
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <Building2 className="w-4 h-4 text-[#8A919E]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-zinc-100 truncate">
                            School Logo
                          </div>
                          <div className="text-[10px] text-slate-300 truncate">
                            Printed above School Name
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[10.5px] font-semibold bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg hover:bg-white/[0.10] cursor-pointer">
                          <Upload className="w-3 h-3 accent-text" />
                          {schoolBranding.logoDataUrl ? 'Change' : 'Upload Logo'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file || !onUpdateSchoolBranding) return;
                              try {
                                const dataUrl = await compressLogoImage(file);
                                onUpdateSchoolBranding({ ...schoolBranding, logoDataUrl: dataUrl });
                                onShowToast('School logo saved locally', 'success');
                              } catch (err) {
                                onShowToast(
                                  err instanceof Error ? err.message : 'Failed to load logo.',
                                  'error'
                                );
                              }
                            }}
                          />
                        </label>
                        {schoolBranding.logoDataUrl && onUpdateSchoolBranding && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateSchoolBranding({ ...schoolBranding, logoDataUrl: '' });
                              onShowToast('Removed school logo');
                            }}
                            aria-label="Remove school logo"
                            className="p-1.5 text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-lg hover:bg-rose-500/15 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="inline-flex items-center justify-between w-full text-xs text-slate-200 cursor-pointer">
                        <span className="font-medium">Print Diagonal Watermark</span>
                        <input
                          type="checkbox"
                          checked={schoolBranding.watermarkEnabled}
                          onChange={(e) =>
                            onUpdateSchoolBranding?.({
                              ...schoolBranding,
                              watermarkEnabled: e.target.checked,
                            })
                          }
                          className="rounded border-[#8fd5f1]/20 bg-[#13284c]/90 backdrop-blur-xl"
                        />
                      </label>
                      {schoolBranding.watermarkEnabled && (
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
                          className={`${inputBaseClass} font-mono text-[11px]`}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Sidebar Footer: Reassuring 100% Private & Local Badge */}
      <div className="px-4 py-2.5 border-t border-[#8fd5f1]/16 bg-[#13284c]/90 backdrop-blur-xl flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onOpenPrivacyModal}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
          title="Read our Teacher Privacy & Data Guarantee"
        >
          <Lock className="w-3 h-3" />
          <span>🔒 100% Private &amp; Local</span>
        </button>
        <span className="text-[10.5px] font-mono text-slate-500 tabular-nums">
          {confidentialMode ? 'Zero-Save ON' : 'IndexedDB'}
        </span>
      </div>
    </aside>
  );
};
