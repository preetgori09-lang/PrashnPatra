import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  FileUp,
  Globe,
  KeyRound,
  Minus,
  Paperclip,
  Plus,
  RefreshCw,
  Settings,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALL_BOARDS,
  getBoardBlueprintPresets,
  getCurriculumForSelection,
  getSubjectsForGradeAndStream,
  inferStreamForSubject,
  STREAM_OPTIONS,
} from '../data/boards';
import {
  PAPER_STRINGS,
} from '../data/localization';
import { SAMPLE_NOTES } from '../utils/notesParser';
import { extractReferenceFile } from '../utils/fileExtractor';
import { fetchReferenceFromUrl } from '../utils/webReferenceFetcher';
import type {
  AISettings,
  BoardType,
  EngineMode,
  ExamPaperState,
  ExamQuestion,
  InstantSourceTab,
  PaperLanguage,
  QuestionKind,
  SecondaryLanguage,
  SectionId,
  StreamKey,
  SubjectKey,
} from '../types/exam';
import type { SavedPaperRecord, SavedQuestionRecord } from '../types/database';
import { LibraryPanel } from './LibraryPanel';
import { calculateTotalMarks } from '../utils/paperGenerator';

export type StudioTab = 'builder' | 'papers' | 'questions';

interface TeacherStudioProps {
  studioTab: StudioTab;
  onStudioTabChange: (tab: StudioTab) => void;
  engineMode: EngineMode;
  onEngineModeChange: (mode: EngineMode) => void;
  instantTab: InstantSourceTab;
  onInstantTabChange: (tab: InstantSourceTab) => void;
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
  onShuffleFromBank: () => void;
  referenceText: string;
  onReferenceTextChange: (text: string) => void;
  onGenerateFromNotes: (notesText: string) => void;
  onAddManualQuestion: (q: Omit<ExamQuestion, 'id'>) => void;
  onGenerateWithAI: (params: {
    chapterName: string;
    instructions: string;
    referenceText?: string;
    attachment: { name: string; mimeType: string; base64: string } | null;
  }) => Promise<void>;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
  aiGenerating: boolean;
  aiError: string | null;
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  onOpenSettings: (tab?: 'ai' | 'cloud' | 'spotify') => void;
  savedPapers: SavedPaperRecord[];
  savedQuestions: SavedQuestionRecord[];
  activePaperId: string;
  onSaveCurrentPaper: () => void;
  onLoadPaper: (record: SavedPaperRecord) => void;
  onDuplicatePaper: (record: SavedPaperRecord) => void;
  onDeletePaper: (id: string) => void;
  onInsertSavedQuestion: (record: SavedQuestionRecord) => void;
  onDeleteSavedQuestion: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const TeacherStudio: React.FC<TeacherStudioProps> = ({
  studioTab,
  onStudioTabChange,
  engineMode,
  onEngineModeChange,
  instantTab,
  onInstantTabChange,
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
  onShuffleFromBank,
  referenceText,
  onReferenceTextChange,
  onGenerateFromNotes,
  onAddManualQuestion,
  onGenerateWithAI,
  onShowToast,
  aiGenerating,
  aiError,
  aiSettings,
  hasServerGeminiKey,
  onOpenSettings,
  savedPapers,
  savedQuestions,
  activePaperId,
  onSaveCurrentPaper,
  onLoadPaper,
  onDuplicatePaper,
  onDeletePaper,
  onInsertSavedQuestion,
  onDeleteSavedQuestion,
  onExportBackup,
  onImportBackup,
}) => {
  const [headerOpen, setHeaderOpen] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(true);
  const [extractingRef, setExtractingRef] = useState(false);
  const [refUrl, setRefUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [refSourceLabel, setRefSourceLabel] = useState<string | null>(null);

  const [mSection, setMSection] = useState<SectionId>('A');
  const [mKind, setMKind] = useState<QuestionKind>('mcq');
  const [mMarks, setMMarks] = useState<number>(1);
  const [mText, setMText] = useState('');
  const [mOptions, setMOptions] = useState(['', '', '', '']);
  const [mOrText, setMOrText] = useState('');
  const [mAnswer, setMAnswer] = useState('');

  const [aiChapter, setAiChapter] = useState(paper.chapterFocus || 'Acids, Bases and Salts');
  const [aiInstructions, setAiInstructions] = useState('');
  const [aiAttachment, setAiAttachment] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);

  const totalMarks = calculateTotalMarks(paper.questions);
  const plannedMarks = (['A', 'B', 'C', 'D'] as SectionId[]).reduce((sum, s) => {
    const bp = paper.blueprint[s];
    return sum + (bp.enabled ? bp.count * bp.marksPerQuestion : 0);
  }, 0);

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
      marks: mMarks,
      text: mText.trim(),
      options: cleanOpts,
      orText: mOrText.trim() || undefined,
      answer: mAnswer.trim() || (isMcq && cleanOpts ? `(a) ${cleanOpts[0]}` : 'Write expected answer.'),
      sourceTag: 'manual',
      subject: paper.header.subject,
    });
    setMText('');
    setMOptions(['', '', '', '']);
    setMOrText('');
    setMAnswer('');
  };

  const handleReferenceFileUpload = async (file: File) => {
    setExtractingRef(true);
    try {
      const res = await extractReferenceFile(file);
      if (res.attachment) {
        setAiAttachment(res.attachment);
      }
      if (res.extractedText) {
        onReferenceTextChange(res.extractedText);
        setRefSourceLabel(`${res.fileName}${res.pageCount ? ` (${res.pageCount}p)` : ''}`);
        onShowToast(
          `Extracted text from ${res.fileName}${res.pageCount ? ` (${res.pageCount} pages)` : ''}`,
          'success'
        );
      } else if (res.attachment) {
        setRefSourceLabel(res.fileName);
        onShowToast(
          `Attached ${res.fileName} for AI Vision / Document reading.`,
          'success'
        );
      }
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'Failed to read uploaded reference file.',
        'error'
      );
    } finally {
      setExtractingRef(false);
    }
  };

  const handleFetchReferenceUrl = async () => {
    if (!refUrl.trim()) return;
    setFetchingUrl(true);
    try {
      const res = await fetchReferenceFromUrl(refUrl);
      onReferenceTextChange(res.text);
      setRefSourceLabel(new URL(res.sourceUrl).hostname);
      onShowToast(`Imported chapter text from ${new URL(res.sourceUrl).hostname}`, 'success');
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : 'Could not fetch text from that link.',
        'error'
      );
    } finally {
      setFetchingUrl(false);
    }
  };

  const hasConfiguredKey = Boolean(aiSettings.apiKey.trim()) || hasServerGeminiKey;
  const primaryStrings = PAPER_STRINGS[paper.language === 'bilingual' ? 'en' : paper.language];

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
      nextClass >= 11 ? paper.header.stream || inferStreamForSubject(paper.header.subject) : undefined;
    const validSubjects = getSubjectsForGradeAndStream(nextClass, nextStream);
    const keepCurrent = validSubjects.some((s) => s.key === paper.header.subject);
    const nextSubject = keepCurrent ? paper.header.subject : validSubjects[0]?.key || paper.header.subject;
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
    'w-full px-3 py-2 text-xs bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200';
  const selectBaseClass =
    'w-full px-2.5 py-2 text-xs font-medium bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200 cursor-pointer [color-scheme:dark]';

  const renderAcademicSelectorBlock = () => (
    <div className="space-y-3">
      {/* Board & Class */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
              <option key={b.id} value={b.id} className="bg-slate-950 text-slate-100">
                {b.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
            Class / Standard
          </label>
          <select
            value={paper.header.classLevel}
            onChange={(e) => handleClassChange(Number(e.target.value))}
            className={selectBaseClass}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
              <option key={lvl} value={lvl} className="bg-slate-950 text-slate-100">
                Class {lvl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stream Selector for Class 11–12 */}
      {paper.header.classLevel >= 11 && (
        <div>
          <span className="block text-[11px] font-semibold text-slate-400 mb-1">
            Class {paper.header.classLevel} Stream
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
            {STREAM_OPTIONS.map((st) => {
              const active = activeStream === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStreamChange(st.id)}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subject */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
          Subject
        </label>
        <select
          value={paper.header.subject}
          onChange={(e) => handleSubjectChange(e.target.value as SubjectKey)}
          className={selectBaseClass}
        >
          {availableSubjects.map((s) => (
            <option key={s.key} value={s.key} className="bg-slate-950 text-slate-100">
              {s.label} ({s.native})
            </option>
          ))}
        </select>
      </div>

      {/* Prescribed Textbook Callout + Interactive Chapter Chips */}
      <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
              Prescribed Textbook(s)
            </div>
            <div className="text-[11px] text-slate-200 font-medium leading-snug mt-0.5">
              {curriculum.textbooks.join(' · ')}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenArchiveHub}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-semibold text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 active:scale-[0.98]"
            title="Open NCERT, CBSE, MSBSHSE & CISCE official books and past papers"
          >
            <Globe className="w-3 h-3" />
            Books &amp; PYQ Hub
          </button>
        </div>

        {/* Multi-Select Interactive Chapter Chips */}
        {curriculum.chapters.length > 0 && (
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-slate-400 font-mono">
                Chapters ({selectedChapters.length}/{curriculum.chapters.length})
              </span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const allTitles = curriculum.chapters.map((c) => c.title);
                    onSelectedChaptersChange(allTitles);
                    onChapterFocusChange(allTitles.slice(0, 2).join(', '));
                  }}
                  className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold cursor-pointer"
                >
                  Select All
                </button>
                {selectedChapters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectedChaptersChange([])}
                    className="text-slate-400 hover:text-slate-100 cursor-pointer"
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
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] text-left border transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer ${
                      checked
                        ? 'bg-indigo-500/20 text-indigo-200 border-indigo-500/50 font-semibold shadow-2xs'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-slate-100'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 transition-colors ${
                        checked ? 'bg-[#4F46E5] text-white' : 'bg-slate-800 text-transparent'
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
            ? 'bg-indigo-950/50 border-indigo-500/40'
            : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
        }`}
      >
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-100">
            🎯 Past 10-Year PYQ &amp; Specimen Style
          </div>
          <div className="text-[10.5px] text-slate-400 mt-0.5">
            Prioritizes board-frequency items with [PYQ] Answer Key tags
          </div>
        </div>
        <span
          aria-hidden="true"
          className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
            paper.pyqMode ? 'bg-[#4F46E5]' : 'bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
              paper.pyqMode ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </span>
      </button>
    </div>
  );

  return (
    <aside className="no-print w-full lg:w-[38%] lg:min-w-[375px] lg:max-w-[520px] bg-[#0B1120] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col lg:min-h-[840px]">
      {/* Studio Primary Tabs */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80 backdrop-blur-sm">
        <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-full min-w-0">
          <button
            type="button"
            onClick={() => onStudioTabChange('builder')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap cursor-pointer ${
              studioTab === 'builder'
                ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Builder
          </button>
          <button
            type="button"
            onClick={() => onStudioTabChange('papers')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap font-mono tabular-nums cursor-pointer ${
              studioTab === 'papers'
                ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Saved ({savedPapers.length})
          </button>
          <button
            type="button"
            onClick={() => onStudioTabChange('questions')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap font-mono tabular-nums cursor-pointer ${
              studioTab === 'questions'
                ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Bank ({savedQuestions.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenSettings('cloud')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 border border-transparent hover:border-slate-700 rounded-lg transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          title="AI & Cloud Sync Settings"
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>

      {/* Scrollable Studio Body (Crisp Floating Cards on Warm Canvas) */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-4">
        {studioTab === 'papers' ? (
          <LibraryPanel
            mode="papers"
            savedPapers={savedPapers}
            savedQuestions={savedQuestions}
            activePaperId={activePaperId}
            onSaveCurrentPaper={onSaveCurrentPaper}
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
            {/* Floating Card 1: Engine & Language Mode Switcher */}
            <div className="studio-card rounded-2xl p-4 space-y-3.5">
              {/* Pill-shaped Engine Toggle (Zero-Key Instant Emerald vs AI Power Indigo) */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-full">
                <button
                  type="button"
                  onClick={() => onEngineModeChange('instant')}
                  className={`py-2 px-3 rounded-full text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                    engineMode === 'instant'
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/25'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Zero-Key Instant
                </button>
                <button
                  type="button"
                  onClick={() => onEngineModeChange('ai')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                    engineMode === 'ai'
                      ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Power
                </button>
              </div>

              {/* Paper Language Toggle */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-400">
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
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        हिंदी
                      </button>
                      <button
                        type="button"
                        onClick={() => onSecondaryLanguageChange('mr')}
                        className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer transition-colors ${
                          paper.secondaryLanguage === 'mr'
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        मराठी
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                  {(
                    [
                      { id: 'en', label: 'English' },
                      { id: 'hi', label: 'हिंदी' },
                      { id: 'mr', label: 'मराठी' },
                      { id: 'bilingual', label: 'Bilingual' },
                    ] as const
                  ).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => onLanguageChange(lang.id)}
                      className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-all duration-200 ease-out active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                        paper.language === lang.id
                          ? 'bg-slate-800 text-white shadow-xs border border-slate-700'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating Card 2: Curriculum / Notes / AI Generator */}
            <div className="studio-card rounded-2xl p-4 space-y-4">
              {engineMode === 'instant' ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 border-b border-slate-800 text-xs font-semibold">
                    {(
                      [
                        { id: 'bank', label: 'Question Bank' },
                        { id: 'notes', label: 'Notes Parser' },
                        { id: 'manual', label: 'Add Question' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onInstantTabChange(t.id)}
                        className={`pb-2.5 border-b-2 transition-all duration-200 ease-out whitespace-nowrap cursor-pointer ${
                          instantTab === t.id
                            ? 'border-emerald-500 text-emerald-400'
                            : 'border-transparent text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {instantTab === 'bank' && (
                    <div className="space-y-3.5">
                      {renderAcademicSelectorBlock()}

                      <button
                        type="button"
                        onClick={onShuffleFromBank}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-600/20 transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Generate Fresh Paper</span>
                        <span className="font-mono text-[11px] bg-white/20 px-1.5 py-0.5 rounded">
                          {plannedMarks}M
                        </span>
                      </button>
                    </div>
                  )}

                  {instantTab === 'notes' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-100">
                          Reference Notes / Textbook Text
                        </label>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-slate-500">Samples:</span>
                          {(['en', 'hi', 'mr'] as const).map((sc) => (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => {
                                onReferenceTextChange(SAMPLE_NOTES[sc].text);
                                onChapterFocusChange(SAMPLE_NOTES[sc].title);
                                setRefSourceLabel(null);
                              }}
                              className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold cursor-pointer"
                            >
                              {sc === 'en' ? 'EN' : sc === 'hi' ? 'हिंदी' : 'मराठी'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Multi-format Upload (.pdf, .docx, .txt, images) & eBook Link Fetch */}
                      <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-lg hover:border-indigo-500/50 hover:bg-slate-800/80 shadow-2xs transition-all duration-200 active:scale-[0.98] cursor-pointer">
                            <FileUp className="w-3.5 h-3.5 text-indigo-400" />
                            {extractingRef ? 'Extracting…' : 'Upload Reference File'}
                            <input
                              type="file"
                              accept=".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleReferenceFileUpload(f);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <span className="text-[10px] font-mono text-slate-400">
                            .pdf · .docx · .txt · img
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <div className="relative flex-1 min-w-0">
                            <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="url"
                              value={refUrl}
                              onChange={(e) => setRefUrl(e.target.value)}
                              placeholder="Import from eBook / Reference Link"
                              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={fetchingUrl || !refUrl.trim()}
                            onClick={handleFetchReferenceUrl}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-lg disabled:opacity-40 transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                          >
                            {fetchingUrl ? 'Fetching…' : 'Fetch'}
                          </button>
                        </div>

                        {(extractingRef || fetchingUrl) && (
                          <div className="space-y-1.5 pt-1" aria-label="Extracting reference content">
                            <div className="h-2.5 w-3/4 rounded skeleton-shimmer" />
                            <div className="h-2.5 w-1/2 rounded skeleton-shimmer" />
                          </div>
                        )}

                        {refSourceLabel && (
                          <div className="flex items-center justify-between text-[11px] text-slate-300">
                            <span className="truncate font-medium">Loaded: {refSourceLabel}</span>
                            <button
                              type="button"
                              onClick={() => setRefSourceLabel(null)}
                              className="text-slate-400 hover:text-slate-100 cursor-pointer"
                              aria-label="Clear source label"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      <input
                        type="text"
                        value={paper.chapterFocus || ''}
                        onChange={(e) => onChapterFocusChange(e.target.value)}
                        placeholder="Chapter tag (e.g., Photosynthesis)"
                        className={inputBaseClass}
                      />

                      <textarea
                        rows={5}
                        value={referenceText}
                        onChange={(e) => onReferenceTextChange(e.target.value)}
                        placeholder="Paste any paragraph in English, Hindi (with । danda), or Marathi—or upload a file / fetch an eBook link above..."
                        className={`${inputBaseClass} leading-relaxed resize-y`}
                      />

                      <p className="text-[11px] text-slate-400">
                        Synthesizes MCQs, Fill Blanks, True/False, Short &amp; Long questions, and an auto-matched Answer Key locally.
                      </p>

                      <button
                        type="button"
                        disabled={!referenceText.trim()}
                        onClick={() => onGenerateFromNotes(referenceText)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-600/20 transition-all duration-200 ease-out active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Synthesize Questions from Notes
                      </button>
                    </div>
                  )}

                  {instantTab === 'manual' && (
                    <form onSubmit={handleManualSubmit} className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                            <option value="A" className="bg-slate-950 text-slate-100">Section A</option>
                            <option value="B" className="bg-slate-950 text-slate-100">Section B</option>
                            <option value="C" className="bg-slate-950 text-slate-100">Section C</option>
                            <option value="D" className="bg-slate-950 text-slate-100">Section D</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Type
                          </label>
                          <select
                            value={mKind}
                            onChange={(e) => setMKind(e.target.value as QuestionKind)}
                            className={selectBaseClass}
                          >
                            <option value="mcq" className="bg-slate-950 text-slate-100">MCQ</option>
                            <option value="assertion_reason" className="bg-slate-950 text-slate-100">Assertion–Reason</option>
                            <option value="fill_blank" className="bg-slate-950 text-slate-100">Fill Blank</option>
                            <option value="true_false" className="bg-slate-950 text-slate-100">True/False</option>
                            <option value="short" className="bg-slate-950 text-slate-100">Short Ans</option>
                            <option value="long" className="bg-slate-950 text-slate-100">Long Ans</option>
                            <option value="case_study" className="bg-slate-950 text-slate-100">Case Study</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                            Marks
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={20}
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
                              className="px-2.5 py-1.5 text-xs bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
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
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add to Section {mSection}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 font-mono text-[11px]">
                      {aiSettings.apiKey.trim()
                        ? `${aiSettings.provider === 'gemini' ? 'Gemini' : 'OpenAI-Compatible'} · ${aiSettings.model || 'default'}`
                        : hasServerGeminiKey
                          ? 'Gemini AI Ready'
                          : 'API Key needed for AI Power'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSettings('ai')}
                      className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 hover:underline font-semibold whitespace-nowrap cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      AI Settings
                    </button>
                  </div>

                  {renderAcademicSelectorBlock()}

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Chapter Name / Topic
                    </label>
                    <input
                      type="text"
                      value={aiChapter}
                      onChange={(e) => {
                        setAiChapter(e.target.value);
                        onChapterFocusChange(e.target.value);
                      }}
                      placeholder="e.g., Partnership Accounting, National Income…"
                      className={inputBaseClass}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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

                  {/* Upload Reference File (.pdf/.docx/.txt/image) + eBook Link Fetch for AI Mode */}
                  <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-lg hover:border-indigo-500/50 hover:bg-slate-800/80 shadow-2xs transition-all duration-200 active:scale-[0.98] cursor-pointer">
                        <Paperclip className="w-3.5 h-3.5 text-indigo-400" />
                        {extractingRef ? 'Reading…' : 'Upload Reference File'}
                        <input
                          type="file"
                          accept=".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleReferenceFileUpload(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {aiAttachment && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-300 truncate max-w-[150px]">
                          <span className="truncate">{aiAttachment.name}</span>
                          <button
                            type="button"
                            onClick={() => setAiAttachment(null)}
                            className="text-slate-400 hover:text-red-400 cursor-pointer"
                            aria-label="Remove attachment"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="url"
                          value={refUrl}
                          onChange={(e) => setRefUrl(e.target.value)}
                          placeholder="Import from eBook / Reference Link"
                          className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-950 text-slate-100 placeholder:text-slate-400 border border-slate-800 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={fetchingUrl || !refUrl.trim()}
                        onClick={handleFetchReferenceUrl}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-lg disabled:opacity-40 transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                      >
                        {fetchingUrl ? 'Fetching…' : 'Fetch'}
                      </button>
                    </div>

                    {(extractingRef || fetchingUrl) && (
                      <div className="space-y-1.5 pt-1" aria-label="Reading reference material">
                        <div className="h-2.5 w-4/5 rounded skeleton-shimmer" />
                        <div className="h-2.5 w-2/3 rounded skeleton-shimmer" />
                      </div>
                    )}

                    {referenceText.trim().length > 0 && (
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span className="truncate font-mono">
                          Buffer: {referenceText.trim().length.toLocaleString()} chars
                          {refSourceLabel ? ` (${refSourceLabel})` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onReferenceTextChange('');
                            setRefSourceLabel(null);
                          }}
                          className="text-slate-400 hover:text-red-400 cursor-pointer ml-2"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  {!hasConfiguredKey && (
                    <p className="text-[11px] text-indigo-200 bg-indigo-950/50 border border-indigo-500/30 rounded-xl px-3 py-2">
                      Add a free Google AI Studio key in AI Settings to use AI Power, or switch to Zero-Key Instant anytime.
                    </p>
                  )}

                  {aiError && (
                    <p className="text-xs text-red-200 bg-red-950/50 border border-red-500/30 rounded-xl px-3 py-2">
                      {aiError}
                    </p>
                  )}

                  {aiGenerating && (
                    <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/20 space-y-2">
                      <div className="h-2.5 w-3/4 rounded skeleton-shimmer" />
                      <div className="h-2.5 w-5/6 rounded skeleton-shimmer" />
                      <div className="h-2.5 w-1/2 rounded skeleton-shimmer" />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={aiGenerating || !aiChapter.trim()}
                    onClick={() =>
                      onGenerateWithAI({
                        chapterName: aiChapter.trim(),
                        instructions: aiInstructions.trim(),
                        referenceText: referenceText.trim() || undefined,
                        attachment: aiAttachment,
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/25 transition-all duration-200 ease-out active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                  >
                    {aiGenerating ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{aiGenerating ? 'Generating Paper…' : 'Generate with AI'}</span>
                    {!aiGenerating && (
                      <span className="font-mono text-[11px] bg-white/20 px-1.5 py-0.5 rounded">
                        {plannedMarks}M
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Floating Card 3: Section & Marks Blueprint with Custom Steppers */}
            <div className="studio-card rounded-2xl p-4 space-y-3">
              <button
                type="button"
                onClick={() => setBlueprintOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                  {blueprintOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  Section &amp; Marks Blueprint
                </span>
                <span className="text-[11px] font-mono font-semibold text-indigo-300 bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 rounded-md tabular-nums">
                  {totalMarks}M live
                </span>
              </button>

              {blueprintOpen && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-1.5">
                    {boardPresets.map((preset) => {
                      const active = totalMarks === preset.marks && plannedMarks === preset.marks;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onApplyPreset(preset.id)}
                          className={`px-2.5 py-1.5 text-xs rounded-xl border transition-all duration-200 ease-out active:scale-[0.98] text-left tabular-nums cursor-pointer ${
                            active
                              ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200 font-semibold'
                              : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden bg-slate-950/80">
                    {(['A', 'B', 'C', 'D'] as SectionId[]).map((sec) => {
                      const bp = paper.blueprint[sec];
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
                              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-100 cursor-pointer min-w-0"
                            >
                              <span
                                aria-hidden="true"
                                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
                                  bp.enabled ? 'bg-emerald-500' : 'bg-slate-700'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3 w-3 rounded-full bg-white shadow-2xs transition-transform duration-200 ${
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
                              <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                                <button
                                  type="button"
                                  disabled={!bp.enabled || bp.count <= 0}
                                  onClick={() =>
                                    onUpdateSectionBlueprint(sec, {
                                      count: Math.max(0, bp.count - 1),
                                    })
                                  }
                                  className="px-1.5 py-1 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                  aria-label={`Decrease Section ${sec} question count`}
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="w-6 text-center text-[11px] font-semibold text-slate-100">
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
                                  className="px-1.5 py-1 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                  aria-label={`Increase Section ${sec} question count`}
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>

                              <span className="text-slate-500 text-[10px]">×</span>

                              {/* Marks Stepper */}
                              <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                                <button
                                  type="button"
                                  disabled={!bp.enabled || bp.marksPerQuestion <= 1}
                                  onClick={() =>
                                    onUpdateSectionBlueprint(sec, {
                                      marksPerQuestion: Math.max(1, bp.marksPerQuestion - 1),
                                    })
                                  }
                                  className="px-1.5 py-1 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                  aria-label={`Decrease Section ${sec} marks per question`}
                                >
                                  <Minus className="w-2.5 h-2.5" />
                                </button>
                                <span className="w-5 text-center text-[11px] font-semibold text-slate-100">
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
                                  className="px-1.5 py-1 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                  aria-label={`Increase Section ${sec} marks per question`}
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                </button>
                              </div>

                              <span className="text-slate-300 font-semibold w-8 text-right text-[11px]">
                                {bp.enabled ? bp.count * bp.marksPerQuestion : 0}M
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
                              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                            />
                          )}

                          {sec === 'D' && bp.enabled && (
                            <label className="inline-flex items-center gap-2 pl-1 text-[11px] text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(bp.includeOrChoice)}
                                onChange={(e) =>
                                  onUpdateSectionBlueprint('D', {
                                    includeOrChoice: e.target.checked,
                                  })
                                }
                                className="rounded border-slate-700 bg-slate-900 accent-indigo-500"
                              />
                              Include internal “{primaryStrings.orWord}” choice
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Floating Card 4: School & Exam Header */}
            <div className="studio-card rounded-2xl p-4 space-y-3">
              <button
                type="button"
                onClick={() => setHeaderOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                  {headerOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  School &amp; Exam Header
                </span>
                <span className="text-[11px] font-mono text-slate-400 truncate max-w-[160px]">
                  {paper.header.board} · Class {paper.header.classLevel}
                </span>
              </button>

              {headerOpen && (
                <div className="space-y-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Board
                      </label>
                      <select
                        value={paper.header.board}
                        onChange={(e) => onHeaderChange({ board: e.target.value as BoardType })}
                        className={selectBaseClass}
                      >
                        {ALL_BOARDS.map((b) => (
                          <option key={b.id} value={b.id} className="bg-slate-950 text-slate-100">
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                          className="text-indigo-400 hover:text-indigo-300 hover:underline font-medium cursor-pointer"
                        >
                          {presetTitle}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
                  <div className="flex items-center gap-4 pt-1 text-xs text-slate-300">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paper.header.showStudentInfoStrip}
                        onChange={(e) =>
                          onHeaderChange({ showStudentInfoStrip: e.target.checked })
                        }
                        className="rounded border-slate-700 bg-slate-900 accent-indigo-500"
                      />
                      Student info strip
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paper.header.showInnerBorder}
                        onChange={(e) => onHeaderChange({ showInnerBorder: e.target.checked })}
                        className="rounded border-slate-700 bg-slate-900 accent-indigo-500"
                      />
                      Classic double border
                    </label>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
