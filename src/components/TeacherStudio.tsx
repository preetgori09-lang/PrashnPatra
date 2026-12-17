import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  FileUp,
  Globe,
  KeyRound,
  Paperclip,
  Plus,
  RefreshCw,
  Settings,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_PRESETS,
  PAPER_STRINGS,
  SUBJECT_LIST,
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
  onOpenSettings: (tab?: 'ai' | 'cloud') => void;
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

const BOARDS: BoardType[] = ['CBSE', 'ICSE', 'Maharashtra State Board', 'Custom'];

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

  return (
    <aside className="no-print w-full lg:w-[38%] lg:min-w-[370px] lg:max-w-[520px] bg-[#141416] border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col lg:min-h-[820px]">
      {/* Studio Primary Tabs */}
      <div className="px-4 pt-3.5 pb-3 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#141416]">
        <div className="flex items-center gap-1 p-1 bg-[#0A0A0B] border border-white/[0.08] rounded-lg min-w-0">
          <button
            type="button"
            onClick={() => onStudioTabChange('builder')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
              studioTab === 'builder'
                ? 'bg-[#EAB308] text-[#0A0A0B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            Builder
          </button>
          <button
            type="button"
            onClick={() => onStudioTabChange('papers')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-300 ease-out whitespace-nowrap tabular-nums cursor-pointer ${
              studioTab === 'papers'
                ? 'bg-[#EAB308] text-[#0A0A0B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            Saved ({savedPapers.length})
          </button>
          <button
            type="button"
            onClick={() => onStudioTabChange('questions')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-300 ease-out whitespace-nowrap tabular-nums cursor-pointer ${
              studioTab === 'questions'
                ? 'bg-[#EAB308] text-[#0A0A0B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            My Bank ({savedQuestions.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenSettings('cloud')}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.06] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="AI & Cloud Sync Settings"
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>

      {/* Scrollable Studio Body */}
      <div className="flex-1 overflow-y-auto studio-scroll px-5 py-5 space-y-6">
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
            {/* Mode Switcher */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0A0A0B] border border-white/[0.08] rounded-lg">
                <button
                  type="button"
                  onClick={() => onEngineModeChange('instant')}
                  className={`py-2 px-3 rounded-md text-xs font-medium transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
                    engineMode === 'instant'
                      ? 'bg-[#EAB308] text-[#0A0A0B]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                  }`}
                >
                  Instant Mode · No Key
                </button>
                <button
                  type="button"
                  onClick={() => onEngineModeChange('ai')}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
                    engineMode === 'ai'
                      ? 'bg-[#EAB308] text-[#0A0A0B]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Mode · Optional
                </button>
              </div>

              {/* Paper Language Toggle */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#F4F4F5]">
                    Paper Language
                  </span>
                  {paper.language === 'bilingual' && (
                    <div className="flex items-center gap-1 text-[11px]">
                      <span className="text-[#A1A1AA]">with:</span>
                      <button
                        type="button"
                        onClick={() => onSecondaryLanguageChange('hi')}
                        className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                          paper.secondaryLanguage === 'hi'
                            ? 'bg-[#EAB308]/20 text-[#EAB308]'
                            : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                        }`}
                      >
                        हिंदी
                      </button>
                      <button
                        type="button"
                        onClick={() => onSecondaryLanguageChange('mr')}
                        className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                          paper.secondaryLanguage === 'mr'
                            ? 'bg-[#EAB308]/20 text-[#EAB308]'
                            : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                        }`}
                      >
                        मराठी
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#0A0A0B] border border-white/[0.08] rounded-lg">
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
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
                        paper.language === lang.id
                          ? 'bg-[#EAB308] text-[#0A0A0B]'
                          : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08]" />

            {/* Generation Controls */}
            {engineMode === 'instant' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4 border-b border-white/[0.08] text-xs font-medium">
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
                      className={`pb-2 border-b-2 transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
                        instantTab === t.id
                          ? 'border-[#EAB308] text-[#EAB308]'
                          : 'border-transparent text-[#A1A1AA] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {instantTab === 'bank' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                          Subject
                        </label>
                        <select
                          value={paper.header.subject}
                          onChange={(e) =>
                            onHeaderChange({
                              subject: e.target.value as SubjectKey,
                              customSubjectLabel: '',
                            })
                          }
                          className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                        >
                          {SUBJECT_LIST.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label} ({s.native})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                          Class
                        </label>
                        <select
                          value={paper.header.classLevel}
                          onChange={(e) =>
                            onHeaderChange({ classLevel: Number(e.target.value) })
                          }
                          className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
                            <option key={lvl} value={lvl}>
                              Class {lvl}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <p className="text-xs text-[#A1A1AA] leading-relaxed">
                      Curated questions for CBSE, ICSE &amp; Maharashtra State Board across English, Hindi, and Marathi—ready with zero API keys.
                    </p>

                    <button
                      type="button"
                      onClick={onShuffleFromBank}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-300 ease-out cursor-pointer"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Generate Fresh Paper ({plannedMarks}M)
                    </button>
                  </div>
                )}

                {instantTab === 'notes' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#F4F4F5]">
                        Reference Notes / Textbook Text
                      </label>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-[#71717A]">Samples:</span>
                        {(['en', 'hi', 'mr'] as const).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => {
                              onReferenceTextChange(SAMPLE_NOTES[sc].text);
                              onChapterFocusChange(SAMPLE_NOTES[sc].title);
                              setRefSourceLabel(null);
                            }}
                            className="text-[#EAB308] hover:underline font-medium cursor-pointer"
                          >
                            {sc === 'en' ? 'EN' : sc === 'hi' ? 'हिंदी' : 'मराठी'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Multi-format Upload (.pdf, .docx, .txt, images) & eBook Link Fetch */}
                    <div className="space-y-2 p-2.5 rounded-lg bg-[#0A0A0B] border border-white/[0.08]">
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#F4F4F5] bg-[#141416] border border-white/[0.12] rounded-md hover:border-[#EAB308] transition-colors cursor-pointer">
                          <FileUp className="w-3.5 h-3.5 text-[#EAB308]" />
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
                        <span className="text-[10px] text-[#71717A]">
                          .pdf, .docx, .txt, .jpg, .png
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Globe className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="url"
                            value={refUrl}
                            onChange={(e) => setRefUrl(e.target.value)}
                            placeholder="Import from eBook / Reference Link"
                            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#141416] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-md focus:outline-none focus:border-[#EAB308]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={fetchingUrl || !refUrl.trim()}
                          onClick={handleFetchReferenceUrl}
                          className="px-2.5 py-1.5 text-xs font-medium text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-md disabled:opacity-40 cursor-pointer whitespace-nowrap"
                        >
                          {fetchingUrl ? 'Fetching…' : 'Fetch'}
                        </button>
                      </div>

                      {refSourceLabel && (
                        <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                          <span className="truncate">Loaded: {refSourceLabel}</span>
                          <button
                            type="button"
                            onClick={() => setRefSourceLabel(null)}
                            className="text-[#71717A] hover:text-[#F4F4F5] cursor-pointer"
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
                      className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                    />

                    <textarea
                      rows={5}
                      value={referenceText}
                      onChange={(e) => onReferenceTextChange(e.target.value)}
                      placeholder="Paste any paragraph in English, Hindi (with । danda), or Marathi—or upload a file / fetch an eBook link above..."
                      className="w-full px-3 py-2 text-xs leading-relaxed bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308] resize-y"
                    />

                    <p className="text-[11px] text-[#A1A1AA]">
                      Synthesizes MCQs, Fill Blanks, True/False, Short &amp; Long questions, and an auto-matched Answer Key locally.
                    </p>

                    <button
                      type="button"
                      disabled={!referenceText.trim()}
                      onClick={() => onGenerateFromNotes(referenceText)}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-300 ease-out disabled:opacity-40 cursor-pointer"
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
                        <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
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
                          className="w-full px-2 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                        >
                          <option value="A">Section A</option>
                          <option value="B">Section B</option>
                          <option value="C">Section C</option>
                          <option value="D">Section D</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                          Type
                        </label>
                        <select
                          value={mKind}
                          onChange={(e) => setMKind(e.target.value as QuestionKind)}
                          className="w-full px-2 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                        >
                          <option value="mcq">MCQ</option>
                          <option value="assertion_reason">Assertion–Reason</option>
                          <option value="fill_blank">Fill Blank</option>
                          <option value="true_false">True/False</option>
                          <option value="short">Short Ans</option>
                          <option value="long">Long Ans</option>
                          <option value="case_study">Case Study</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                          Marks
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={mMarks}
                          onChange={(e) => setMMarks(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full px-2 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={mText}
                      onChange={(e) => setMText(e.target.value)}
                      placeholder="Type or paste your question here…"
                      className="w-full px-3 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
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
                            className="px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-md focus:outline-none focus:border-[#EAB308]"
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
                        className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                      />
                    )}

                    <input
                      type="text"
                      value={mAnswer}
                      onChange={(e) => setMAnswer(e.target.value)}
                      placeholder="Answer key text (for Teacher Copy)"
                      className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                    />

                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-300 ease-out cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Section {mSection}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#A1A1AA]">
                    {aiSettings.apiKey.trim()
                      ? `${aiSettings.provider === 'gemini' ? 'Gemini' : 'OpenAI-Compatible'} · ${aiSettings.model || 'default'}`
                      : hasServerGeminiKey
                        ? 'Gemini AI Ready'
                        : 'Optional API key needed'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSettings('ai')}
                    className="inline-flex items-center gap-1 text-[#EAB308] hover:underline font-medium whitespace-nowrap cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" />
                    AI Settings
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                      Subject
                    </label>
                    <select
                      value={paper.header.subject}
                      onChange={(e) =>
                        onHeaderChange({
                          subject: e.target.value as SubjectKey,
                          customSubjectLabel: '',
                        })
                      }
                      className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                    >
                      {SUBJECT_LIST.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label} ({s.native})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                      Class
                    </label>
                    <select
                      value={paper.header.classLevel}
                      onChange={(e) =>
                        onHeaderChange({ classLevel: Number(e.target.value) })
                      }
                      className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
                        <option key={lvl} value={lvl}>
                          Class {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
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
                    className="w-full px-3 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                    Focus / Difficulty Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={aiInstructions}
                    onChange={(e) => setAiInstructions(e.target.value)}
                    placeholder="e.g., Include Assertion-Reason, Journal entries & Case-Based questions…"
                    className="w-full px-3 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                  />
                </div>

                {/* Upload Reference File (.pdf/.docx/.txt/image) + eBook Link Fetch for AI Mode */}
                <div className="space-y-2 p-2.5 rounded-lg bg-[#0A0A0B] border border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#F4F4F5] bg-[#141416] border border-white/[0.12] rounded-md hover:border-[#EAB308] cursor-pointer">
                      <Paperclip className="w-3.5 h-3.5 text-[#EAB308]" />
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
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] truncate max-w-[150px]">
                        <span className="truncate">{aiAttachment.name}</span>
                        <button
                          type="button"
                          onClick={() => setAiAttachment(null)}
                          className="text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                          aria-label="Remove attachment"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                      <Globe className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="url"
                        value={refUrl}
                        onChange={(e) => setRefUrl(e.target.value)}
                        placeholder="Import from eBook / Reference Link"
                        className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#141416] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-md focus:outline-none focus:border-[#EAB308]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={fetchingUrl || !refUrl.trim()}
                      onClick={handleFetchReferenceUrl}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-md disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      {fetchingUrl ? 'Fetching…' : 'Fetch'}
                    </button>
                  </div>

                  {referenceText.trim().length > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-[#A1A1AA]">
                      <span className="truncate">
                        Reference buffer: {referenceText.trim().length.toLocaleString()} chars
                        {refSourceLabel ? ` (${refSourceLabel})` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onReferenceTextChange('');
                          setRefSourceLabel(null);
                        }}
                        className="text-[#71717A] hover:text-red-400 cursor-pointer ml-2"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {!hasConfiguredKey && (
                  <p className="text-[11px] text-amber-300 bg-[#EAB308]/10 border border-[#EAB308]/30 rounded-lg px-3 py-2">
                    Add a free Google AI Studio key in AI Settings to use AI Mode, or switch to Instant Mode anytime.
                  </p>
                )}

                {aiError && (
                  <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                    {aiError}
                  </p>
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
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-300 ease-out disabled:opacity-40 cursor-pointer"
                >
                  {aiGenerating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {aiGenerating ? 'Generating Paper…' : `Generate with AI (${plannedMarks}M)`}
                </button>
              </div>
            )}

            <div className="border-t border-white/[0.08]" />

            {/* Blueprint */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setBlueprintOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                  {blueprintOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  )}
                  Section &amp; Marks Blueprint
                </span>
                <span className="text-xs text-[#A1A1AA] tabular-nums">
                  {totalMarks} Marks live
                </span>
              </button>

              {blueprintOpen && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    {BLUEPRINT_PRESETS.map((preset) => {
                      const active = totalMarks === preset.marks && plannedMarks === preset.marks;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onApplyPreset(preset.id)}
                          className={`px-2.5 py-1.5 text-xs rounded-lg border transition-all duration-300 ease-out text-left tabular-nums cursor-pointer ${
                            active
                              ? 'border-[#EAB308] bg-[#EAB308]/10 text-[#EAB308] font-medium'
                              : 'border-white/[0.08] bg-[#0A0A0B] text-[#F4F4F5] hover:border-white/20'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg overflow-hidden bg-[#0A0A0B]">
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
                        <div key={sec} className="px-3 py-2 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#F4F4F5] cursor-pointer min-w-0">
                              <input
                                type="checkbox"
                                checked={bp.enabled}
                                onChange={(e) =>
                                  onUpdateSectionBlueprint(sec, { enabled: e.target.checked })
                                }
                                className="rounded border-white/20 accent-[#EAB308]"
                              />
                              <span className="truncate">{label}</span>
                            </label>
                            <div className="flex items-center gap-1.5 text-xs tabular-nums shrink-0">
                              <input
                                type="number"
                                min={0}
                                max={25}
                                disabled={!bp.enabled}
                                value={bp.count}
                                onChange={(e) =>
                                  onUpdateSectionBlueprint(sec, {
                                    count: Math.max(0, Math.min(25, Number(e.target.value) || 0)),
                                  })
                                }
                                className="w-12 px-1.5 py-1 text-center bg-[#141416] text-[#F4F4F5] border border-white/[0.1] rounded disabled:opacity-40"
                                aria-label={`Section ${sec} question count`}
                              />
                              <span className="text-[#71717A]">×</span>
                              <input
                                type="number"
                                min={1}
                                max={20}
                                disabled={!bp.enabled}
                                value={bp.marksPerQuestion}
                                onChange={(e) =>
                                  onUpdateSectionBlueprint(sec, {
                                    marksPerQuestion: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                                  })
                                }
                                className="w-12 px-1.5 py-1 text-center bg-[#141416] text-[#F4F4F5] border border-white/[0.1] rounded disabled:opacity-40"
                                aria-label={`Section ${sec} marks per question`}
                              />
                              <span className="text-[#A1A1AA] w-7 text-right">
                                {bp.enabled ? bp.count * bp.marksPerQuestion : 0}M
                              </span>
                            </div>
                          </div>
                          {sec === 'D' && bp.enabled && (
                            <label className="inline-flex items-center gap-1.5 pl-6 text-[11px] text-[#A1A1AA] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(bp.includeOrChoice)}
                                onChange={(e) =>
                                  onUpdateSectionBlueprint('D', {
                                    includeOrChoice: e.target.checked,
                                  })
                                }
                                className="rounded border-white/20 accent-[#EAB308]"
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

            <div className="border-t border-white/[0.08]" />

            {/* School & Exam Header */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setHeaderOpen((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                  {headerOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  )}
                  School &amp; Exam Header
                </span>
                <span className="text-[11px] text-[#A1A1AA] truncate max-w-[160px]">
                  {paper.header.board} · Class {paper.header.classLevel}
                </span>
              </button>

              {headerOpen && (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                      School Name
                    </label>
                    <input
                      type="text"
                      value={paper.header.schoolName}
                      onChange={(e) => onHeaderChange({ schoolName: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                      Subtitle / Address (Optional)
                    </label>
                    <input
                      type="text"
                      value={paper.header.schoolSubtitle}
                      onChange={(e) => onHeaderChange({ schoolSubtitle: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                        Board
                      </label>
                      <select
                        value={paper.header.board}
                        onChange={(e) => onHeaderChange({ board: e.target.value as BoardType })}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                      >
                        {BOARDS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                        Time Allowed
                      </label>
                      <input
                        type="text"
                        value={paper.header.timeAllowed}
                        onChange={(e) => onHeaderChange({ timeAllowed: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                      />
                    </div>
                  </div>
                  {paper.header.board === 'Custom' && (
                    <input
                      type="text"
                      value={paper.header.customBoardName}
                      onChange={(e) => onHeaderChange({ customBoardName: e.target.value })}
                      placeholder="Custom board name"
                      className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                    />
                  )}
                  <div>
                    <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                      Exam Title
                    </label>
                    <input
                      type="text"
                      value={paper.header.examTitle}
                      onChange={(e) => onHeaderChange({ examTitle: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                    />
                    <div className="flex flex-wrap gap-x-2.5 gap-y-1 mt-1 text-[11px]">
                      {Object.values(primaryStrings.examTitlePresets).map((presetTitle) => (
                        <button
                          key={presetTitle}
                          type="button"
                          onClick={() => onHeaderChange({ examTitle: presetTitle })}
                          className="text-[#EAB308] hover:underline cursor-pointer"
                        >
                          {presetTitle}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                        Session
                      </label>
                      <input
                        type="text"
                        value={paper.header.academicSession}
                        onChange={(e) => onHeaderChange({ academicSession: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                        Date
                      </label>
                      <input
                        type="text"
                        value={paper.header.dateLabel}
                        onChange={(e) => onHeaderChange({ dateLabel: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pt-1 text-xs text-[#A1A1AA]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paper.header.showStudentInfoStrip}
                        onChange={(e) =>
                          onHeaderChange({ showStudentInfoStrip: e.target.checked })
                        }
                        className="rounded border-white/20 accent-[#EAB308]"
                      />
                      Student info strip
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paper.header.showInnerBorder}
                        onChange={(e) => onHeaderChange({ showInnerBorder: e.target.checked })}
                        className="rounded border-white/20 accent-[#EAB308]"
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
