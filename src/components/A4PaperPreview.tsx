import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  Copy,
  FileText,
  GitBranch,
  Loader2,
  Package,
  Printer,
  RefreshCw,
  Share2,
  Shuffle,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getBoardSectionMetadata } from '../data/boards';
import {
  getLocalizedLabel,
  getPrimaryPaperLocale,
  PAPER_STRINGS,
} from '../data/localization';
import { sanitizeDiagramSvg } from '../data/svgDiagrams';
import type {
  AISettings,
  ExamPaperState,
  ExamQuestion,
  PreviewTab,
  QuestionTableData,
  SectionId,
} from '../types/exam';
import { calculateTotalMarks } from '../utils/paperGenerator';
import type { PaperSetCode } from '../utils/paperSets';
import { sanitizePlainText, sanitizeRichHtml } from '../utils/sanitizeHtml';
import { DEFAULT_SCHOOL_BRANDING, type SchoolBranding } from '../utils/schoolBranding';
import {
  buildHodBlueprintMatrix,
  getQuestionAnalyticsTag,
} from '../utils/v3Tools';
import {
  buildBilingualGlossary,
  type QuestionTransformAction,
} from '../utils/practicalTools';
import { DiagramPickerModal } from './DiagramPickerModal';
import { MobileAutoFitSheet } from './MobileAutoFitSheet';
import { PrivacyBlurOverlay } from './PrivacyBlurOverlay';
import { SpringPillTabs } from './SpringPillTabs';

const QuestionTable: React.FC<{ table: QuestionTableData; compact?: boolean }> = ({
  table,
  compact = false,
}) => (
  <div className="exam-table-row my-2.5 overflow-x-auto">
    {table.caption && (
      <div
        className="text-[11.5px] font-bold paper-sans text-center text-[#1E293B] mb-1"
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(table.caption) }}
      />
    )}
    <table className="w-full border-collapse border border-[#8fd5f1]/20 text-[11.5px] paper-sans tabular-nums">
      <thead>
        <tr className="bg-white/[0.06]">
          {table.headers.map((header, idx) => (
            <th
              key={idx}
              className={`border border-[#8fd5f1]/20 font-semibold text-left text-[#1E293B] ${
                compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
              } ${/(₹|amount|debit|credit|cr\.|dr\.|value|mc|tc|tfc|tvc|cr)/i.test(header) ? 'text-right' : ''}`}
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(header) }}
            />
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, rIdx) => (
          <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-white/[0.06]' : 'bg-[#13284c]/90'}>
            {row.map((cell, cIdx) => {
              const header = table.headers[cIdx] || '';
              const isNumericCol =
                /(₹|amount|debit|credit|value|mc|tc|tfc|tvc)/i.test(header) ||
                /^[\d,().−-]+$/.test(cell.trim());
              return (
                <td
                  key={cIdx}
                  className={`border border-[#8fd5f1]/20 align-top whitespace-pre-line text-[#1E293B] ${
                    compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
                  } ${isNumericCol ? 'text-right' : 'text-left'}`}
                  dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(cell) }}
                />
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

interface A4PaperPreviewProps {
  paper: ExamPaperState;
  previewTab: PreviewTab;
  onPreviewTabChange: (tab: PreviewTab) => void;
  onHeaderChange: (patch: Partial<ExamPaperState['header']>) => void;
  onUpdateQuestion: (id: string, patch: Partial<ExamQuestion>) => void;
  onRegenerateQuestion: (id: string) => void;
  onMoveQuestion: (id: string, direction: 'up' | 'down') => void;
  onDeleteQuestion: (id: string) => void;
  onCopyFormatted: () => Promise<void>;
  onDownloadDoc?: () => void;
  onSaveToBank?: () => void;
  onPrintSingle: () => void;
  onPrintCombined: () => void;
  printCombinedMode: boolean;
  isGenerating?: boolean;
  privacyBlur?: boolean;
  onTogglePrivacyBlur?: () => void;
  mobilePane?: 'setup' | 'preview';
  schoolBranding?: SchoolBranding;
  aiSettings?: AISettings;
  onRequireGeminiKey?: () => void;
  onShowToast?: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
  generatedSetsActive?: boolean;
  activeSetCode?: PaperSetCode;
  onGenerateSets?: () => void;
  onSelectSet?: (set: PaperSetCode) => void;
  onClearSets?: () => void;
  onShareQuizLink?: () => void;
  onExportChapterPack?: () => void;
  exportingChapterPack?: boolean;
  onOpenGraderModal?: () => void;
  onOpenVivaMode?: () => void;
  onOpenProxyModal?: () => void;
  onToggleHodMatrix?: (enabled: boolean) => void;
  onToggleShowPyqOnStudent?: (enabled: boolean) => void;
  onOpenOmrModal?: () => void;
  onOpenRemedialModal?: () => void;
  onOpenHodAuditModal?: () => void;
  onOpenCheatSheetModal?: () => void;
  onTransformQuestion?: (id: string, action: QuestionTransformAction) => Promise<void>;
  onChangePaperStylePreset?: (preset: 'classic_serif' | 'modern_sans' | 'official_double') => void;
  onChangeSchoolMotto?: (motto: string) => void;
}

interface EditableInlineProps {
  value: string;
  onSave: (next: string) => void;
  className?: string;
  as?: 'span' | 'div' | 'h1' | 'h2' | 'p';
  placeholder?: string;
}

const EditableInline: React.FC<EditableInlineProps> = ({
  value,
  onSave,
  className = '',
  as = 'span',
  placeholder = 'Click to edit',
}) => {
  const Tag = as;
  const sanitizedMarkup = React.useMemo(() => sanitizeRichHtml(value), [value]);
  return (
    <Tag
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onBlur={(e) => {
        const cleanText = sanitizePlainText(e.currentTarget.textContent || '');
        const cleanPrev = sanitizePlainText(value);
        if (cleanText !== cleanPrev) {
          onSave(cleanText || placeholder);
        }
      }}
      onKeyDown={(e) => {
        if (as !== 'div' && as !== 'p' && e.key === 'Enter') {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
      }}
      className={`exam-inline-editable ${className}`}
      title="Click to edit directly"
      dangerouslySetInnerHTML={{ __html: sanitizedMarkup }}
    />
  );
};

export const A4PaperPreview: React.FC<A4PaperPreviewProps> = ({
  paper,
  previewTab,
  onPreviewTabChange,
  onHeaderChange,
  onUpdateQuestion,
  onRegenerateQuestion,
  onMoveQuestion,
  onDeleteQuestion,
  onCopyFormatted,
  onDownloadDoc,
  onSaveToBank,
  onPrintSingle,
  onPrintCombined,
  printCombinedMode,
  isGenerating = false,
  privacyBlur = false,
  onTogglePrivacyBlur,
  mobilePane = 'setup',
  schoolBranding = DEFAULT_SCHOOL_BRANDING,
  aiSettings,
  onRequireGeminiKey,
  onShowToast,
  generatedSetsActive = false,
  activeSetCode = 'A',
  onGenerateSets,
  onSelectSet,
  onClearSets,
  onShareQuizLink,
  onExportChapterPack,
  exportingChapterPack = false,
  onOpenGraderModal,
  onOpenVivaMode,
  onOpenProxyModal,
  onToggleHodMatrix,
  onToggleShowPyqOnStudent,
  onOpenOmrModal,
  onOpenRemedialModal,
  onOpenHodAuditModal,
  onOpenCheatSheetModal,
  onTransformQuestion,
  onChangePaperStylePreset,
  onChangeSchoolMotto,
}) => {
  const [zoom, setZoom] = useState(100);
  const [copied, setCopied] = useState(false);
  const [diagramTargetQId, setDiagramTargetQId] = useState<string | null>(null);
  const [transformingQId, setTransformingQId] = useState<string | null>(null);

  const { language, secondaryLanguage, header, questions } = paper;
  const primaryLocale = getPrimaryPaperLocale(language);
  const primaryStrings = PAPER_STRINGS[primaryLocale];
  const boardSectionMeta = getBoardSectionMetadata(header.board, header.classLevel);
  const isDevanagari = language === 'hi' || language === 'mr';
  const totalMarks = calculateTotalMarks(questions);

  const boardLabel =
    header.board === 'Custom'
      ? header.customBoardName.trim() || 'School Board'
      : header.board;

  const subjectDisplay =
    header.customSubjectLabel.trim() ||
    getLocalizedLabel(language, secondaryLanguage, (s) => s.subjectNames[header.subject]);

  const sectionsOrder: SectionId[] = ['A', 'B', 'C', 'D'];
  const groupedSections = sectionsOrder
    .map((secId) => ({
      id: secId,
      items: questions.filter((q) => q.section === secId),
    }))
    .filter((g) => g.items.length > 0);

  const sectionCounts: Record<SectionId, { count: number; marks: number }> = {
    A: { count: 0, marks: 0 },
    B: { count: 0, marks: 0 },
    C: { count: 0, marks: 0 },
    D: { count: 0, marks: 0 },
  };
  for (const g of groupedSections) {
    sectionCounts[g.id] = {
      count: g.items.length,
      marks: g.items[0]?.marks || paper.blueprint[g.id].marksPerQuestion,
    };
  }
  const hasOrChoice = questions.some((q) => Boolean(q.orText && q.orText.trim()));
  const instructionLines = primaryStrings.buildGeneralInstructions(
    questions.length,
    groupedSections.map((g) => g.id),
    hasOrChoice,
    sectionCounts
  );

  const handleCopy = async () => {
    await onCopyFormatted();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Pre-compute running question numbers so each sheet keeps exact numbering
  const renderSheet = (isAnswerCopy: boolean, sheetKey: string, extraClass = '') => {
    let runningNumber = 0;

    const stylePreset = paper.paperStylePreset || 'classic_serif';
    const fontClass = stylePreset === 'modern_sans' ? 'paper-sans' : 'paper-serif';
    const borderFrameClass =
      stylePreset === 'official_double'
        ? 'border-[3px] border-double border-[#1E293B] p-1'
        : '';

    return (
      <article
        key={sheetKey}
        className={`a4-sheet sheet-scale-in ${fontClass} relative ${isDevanagari ? 'devanagari-text' : ''} ${extraClass}`}
      >
        {/* Subtle Print Diagonal Watermark Overlay (opacity: 0.06) */}
        {schoolBranding.watermarkEnabled && schoolBranding.watermarkText.trim() && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
          >
            <span
              className="text-4xl sm:text-5xl font-extrabold tracking-[0.16em] uppercase whitespace-nowrap text-[#0F172A]"
              style={{ opacity: 0.06, transform: 'rotate(-32deg)' }}
            >
              {schoolBranding.watermarkText}
            </span>
          </div>
        )}

        <div className={`a4-content-pad relative z-10 p-8 sm:p-10 md:p-[14mm] ${borderFrameClass}`}>
          {/* Header Block */}
          <header
            className={`exam-header-block relative ${
              header.showInnerBorder || stylePreset === 'official_double'
                ? 'a4-inner-border mb-4'
                : 'border-b-2 border-[#1E293B] pb-3 mb-4'
            }`}
          >
            <div className={`relative ${header.showInnerBorder || stylePreset === 'official_double' ? 'a4-inner-border-rule px-4 py-3.5' : ''}`}>
              {/* Top-right SET A / SET B / SET C badge */}
              {generatedSetsActive && (
                <div className="absolute right-2 top-2 border-2 border-[#1E293B] bg-white px-2.5 py-0.5 text-[11px] font-extrabold tracking-[0.12em] paper-sans text-[#1E293B]">
                  SET {activeSetCode}
                </div>
              )}

              <div className="text-center">
                {/* Official School Logo */}
                {schoolBranding.logoDataUrl && (
                  <div className="mb-2 flex justify-center">
                    <img
                      src={schoolBranding.logoDataUrl}
                      alt="School logo"
                      className="max-h-14 max-w-[140px] object-contain"
                    />
                  </div>
                )}
                <div className="text-[11px] font-sans tracking-wide text-slate-500 mb-1">
                  {boardLabel} · {header.academicSession}
                  {isAnswerCopy ? (
                    <span className="text-[#059669] font-semibold">
                      {' '}· {primaryStrings.teacherCopyLabel}
                    </span>
                  ) : null}
                </div>
                <EditableInline
                  as="h1"
                  value={header.schoolName}
                  onSave={(next) => onHeaderChange({ schoolName: next })}
                  className="text-xl sm:text-[22px] font-bold tracking-tight text-[#1E293B] inline-block px-1"
                />
                {header.schoolSubtitle && (
                  <div>
                    <EditableInline
                      as="p"
                      value={header.schoolSubtitle}
                      onSave={(next) => onHeaderChange({ schoolSubtitle: next })}
                      className="text-xs text-slate-600 inline-block px-1 mt-0.5"
                    />
                  </div>
                )}
                {paper.schoolMotto && paper.schoolMotto.trim() && (
                  <div className="text-[11px] italic font-medium text-slate-500 mt-0.5">
                    &ldquo;{paper.schoolMotto.trim()}&rdquo;
                  </div>
                )}
                <div className="mt-1.5">
                  <EditableInline
                    as="h2"
                    value={header.examTitle}
                    onSave={(next) => onHeaderChange({ examTitle: next })}
                    className="text-base font-semibold text-[#1E293B] inline-block px-1"
                  />
                </div>
              </div>

              {/* Meta Row */}
              <div className="mt-3 pt-2.5 border-t border-slate-300 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1.5 text-[12.5px] paper-sans tabular-nums">
                <div>
                  <span className="font-semibold text-slate-700">
                    {getLocalizedLabel(language, secondaryLanguage, (s) => s.classLabel)}:
                  </span>{' '}
                  <span>{getLocalizedLabel(language, secondaryLanguage, (s) => s.formatClass(header.classLevel))}</span>
                </div>
                <div className="sm:text-center">
                  <span className="font-semibold text-slate-700">
                    {getLocalizedLabel(language, secondaryLanguage, (s) => s.subjectLabel)}:
                  </span>{' '}
                  <span>{subjectDisplay}</span>
                </div>
                <div className="sm:text-center">
                  <span className="font-semibold text-slate-700">
                    {getLocalizedLabel(language, secondaryLanguage, (s) => s.timeLabel)}:
                  </span>{' '}
                  <EditableInline
                    value={header.timeAllowed}
                    onSave={(next) => onHeaderChange({ timeAllowed: next })}
                  />
                </div>
                <div className="sm:text-right font-semibold text-[#1E293B]">
                  {getLocalizedLabel(language, secondaryLanguage, (s) => s.maxMarksLabel)}:{' '}
                  <span>{totalMarks}</span>
                </div>
              </div>
            </div>
          </header>

          {/* Answer Copy Banner */}
          {isAnswerCopy && (
            <div className="exam-answer-sheet-banner exam-instructions-block mb-4 px-3.5 py-2 border border-emerald-300 bg-emerald-50/70 rounded text-xs paper-sans text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {primaryStrings.teacherCopyLabel}
              </span>
              <span className="tabular-nums text-emerald-800">
                {questions.length}{' '}
                {language === 'hi' || language === 'mr' ? 'प्रश्न' : 'Questions'} · {totalMarks}{' '}
                {primaryStrings.marksUnit}
              </span>
            </div>
          )}

          {/* Student Details Strip (Question Paper only) */}
          {!isAnswerCopy && header.showStudentInfoStrip && (
            <div className="exam-student-strip grid grid-cols-2 sm:grid-cols-12 gap-x-4 gap-y-2 text-[12px] paper-sans text-slate-700 mb-4 pb-2.5 border-b border-dashed border-slate-300">
              <div className="sm:col-span-5 flex items-baseline gap-1.5">
                <span className="font-medium whitespace-nowrap">
                  {primaryStrings.nameLabel}:
                </span>
                <span className="flex-1 border-b border-slate-400 h-3.5" />
              </div>
              <div className="sm:col-span-3 flex items-baseline gap-1.5">
                <span className="font-medium whitespace-nowrap">
                  {primaryStrings.rollNoLabel}:
                </span>
                <span className="flex-1 border-b border-slate-400 h-3.5" />
              </div>
              <div className="sm:col-span-2 flex items-baseline gap-1.5">
                <span className="font-medium whitespace-nowrap">
                  {primaryStrings.divisionLabel}:
                </span>
                <span className="flex-1 border-b border-slate-400 h-3.5" />
              </div>
              <div className="sm:col-span-2 flex items-baseline gap-1.5">
                <span className="font-medium whitespace-nowrap">
                  {primaryStrings.dateLabel}:
                </span>
                <span className="flex-1 border-b border-slate-400 text-[11px] text-center truncate">
                  {header.dateLabel}
                </span>
              </div>
            </div>
          )}

          {/* General Instructions */}
          {!isAnswerCopy && (
            <section className="exam-instructions-block mb-5 pb-3 border-b border-slate-300">
              <h3 className="text-[12.5px] font-bold paper-sans text-[#1E293B] mb-1">
                {getLocalizedLabel(language, secondaryLanguage, (s) => s.instructionsTitle)}:
              </h3>
              <ol className="list-decimal list-inside space-y-0.5 text-[12px] text-slate-700 leading-relaxed">
                {instructionLines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
            </section>
          )}

          {/* Sections & Questions */}
          {groupedSections.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-lg">
              No questions in this paper yet. Use the Teacher Control Studio to generate or add questions.
            </div>
          ) : (
            <div className="space-y-6">
              {groupedSections.map((group) => {
                const secTotal = group.items.reduce((sum, q) => sum + q.marks, 0);
                const firstQ = group.items[0];
                const restQs = group.items.slice(1);
                const uniformMarks = group.items.every((q) => q.marks === firstQ.marks);

                const renderQuestion = (q: ExamQuestion, qIdxInSection: number) => {
                  runningNumber += 1;
                  const num = runningNumber;
                  const isFirstGlobal = num === 1;
                  const isLastGlobal = num === questions.length;

                  return (
                    <div
                      key={q.id}
                      className="exam-question-block group relative pl-1 py-1.5 rounded transition-colors hover:bg-slate-50/70"
                    >
                      {/* Hover Controls (Never Printed) */}
                      {!isAnswerCopy && (
                        <div className="no-print absolute right-1 -top-3 z-10 hidden group-hover:flex items-center gap-0.5 bg-white border border-slate-200 rounded-md shadow-sm px-1 py-0.5">
                          {q.sourceTag === 'bank' && (
                            <button
                              type="button"
                              onClick={() => onRegenerateQuestion(q.id)}
                              className="p-1 text-slate-500 hover:text-[#4F46E5] hover:bg-indigo-50 rounded transition-colors"
                              title="Shuffle / swap this question"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isFirstGlobal}
                            onClick={() => onMoveQuestion(q.id, 'up')}
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30 transition-colors"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isLastGlobal}
                            onClick={() => onMoveQuestion(q.id, 'down')}
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30 transition-colors"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          {q.section === 'D' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuestion(q.id, {
                                  orText: q.orText ? undefined : 'Write an alternate question here…',
                                })
                              }
                              className={`p-1 rounded transition-colors ${
                                q.orText
                                  ? 'text-[#4F46E5] bg-indigo-50'
                                  : 'text-slate-500 hover:text-[#4F46E5] hover:bg-indigo-50'
                              }`}
                              title="Toggle internal OR choice"
                            >
                              <GitBranch className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDiagramTargetQId(q.id)}
                            className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-[#141821] hover:bg-amber-50 rounded transition-colors cursor-pointer"
                            title="Insert Diagram / Graph"
                          >
                            📐
                          </button>
                          {onTransformQuestion && (
                            <>
                              <button
                                type="button"
                                disabled={transformingQId === q.id}
                                onClick={async () => {
                                  setTransformingQId(q.id);
                                  try {
                                    await onTransformQuestion(q.id, 'harder');
                                  } finally {
                                    setTransformingQId(null);
                                  }
                                }}
                                className="px-1 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-orange-700 hover:bg-orange-50 rounded disabled:opacity-40 cursor-pointer"
                                title="Make Harder (HOTS)"
                              >
                                ⬆️
                              </button>
                              <button
                                type="button"
                                disabled={transformingQId === q.id}
                                onClick={async () => {
                                  setTransformingQId(q.id);
                                  try {
                                    await onTransformQuestion(q.id, 'easier');
                                  } finally {
                                    setTransformingQId(null);
                                  }
                                }}
                                className="px-1 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded disabled:opacity-40 cursor-pointer"
                                title="Make Easier"
                              >
                                ⬇️
                              </button>
                              <button
                                type="button"
                                disabled={transformingQId === q.id}
                                onClick={async () => {
                                  setTransformingQId(q.id);
                                  try {
                                    await onTransformQuestion(q.id, 'rephrase');
                                  } finally {
                                    setTransformingQId(null);
                                  }
                                }}
                                className="px-1 py-0.5 text-[10px] font-semibold text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded disabled:opacity-40 cursor-pointer"
                                title="Rephrase Question"
                              >
                                🔄
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteQuestion(q.id)}
                            className="p-1 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Delete question"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      <div className="flex items-start gap-2">
                        <span className="font-bold text-[13.5px] paper-sans tabular-nums text-[#1E293B] shrink-0 min-w-[2.1rem]">
                          {primaryStrings.questionPrefix}{num}.
                        </span>
                        <div className="flex-1 min-w-0 text-[13.5px] leading-[1.6] text-[#1E293B]">
                          <EditableInline
                            as="div"
                            value={q.text}
                            onSave={(next) => onUpdateQuestion(q.id, { text: next })}
                            className="whitespace-pre-wrap"
                          />
                          {language === 'bilingual' && q.textSecondary && (
                            <EditableInline
                              as="div"
                              value={q.textSecondary}
                              onSave={(next) => onUpdateQuestion(q.id, { textSecondary: next })}
                              className="devanagari-text text-[12.5px] text-slate-700 mt-0.5 whitespace-pre-wrap"
                            />
                          )}

                          {/* Printable SVG Diagram / Graph */}
                          {q.diagramSvg && (
                            <div className="relative group/diag my-2.5 inline-block max-w-full p-2 border border-slate-300 rounded bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuestion(q.id, {
                                    diagramSvg: undefined,
                                    diagramCaption: undefined,
                                  })
                                }
                                title="Remove diagram"
                                className="no-print absolute top-1 right-1 p-1 rounded bg-white/90 border border-slate-300 text-rose-600 opacity-0 group-hover/diag:opacity-100 transition-opacity cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                              <div
                                className="max-w-[340px] [&>svg]:w-full [&>svg]:h-auto"
                                dangerouslySetInnerHTML={{
                                  __html: sanitizeDiagramSvg(q.diagramSvg),
                                }}
                              />
                              {q.diagramCaption && (
                                <div className="text-[11px] font-medium paper-sans text-center text-slate-600 mt-1">
                                  {q.diagramCaption}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Structured Bordered Table (Balance Sheet, Trial Balance, Economics Schedule) */}
                          {q.tableData && <QuestionTable table={q.tableData} />}

                          {/* MCQ Options */}
                          {q.options && q.options.length > 0 && (
                            <div className="exam-options-grid grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1.5 text-[13px]">
                              {q.options.map((opt, idx) => (
                                <div key={idx} className="flex items-baseline gap-1.5">
                                  <span className="font-medium text-slate-700 paper-sans shrink-0">
                                    ({primaryStrings.optionLabels[idx] || idx + 1})
                                  </span>
                                  <div className="min-w-0">
                                    <EditableInline
                                      value={opt}
                                      onSave={(next) => {
                                        const nextOpts = [...(q.options || [])];
                                        nextOpts[idx] = next;
                                        onUpdateQuestion(q.id, { options: nextOpts });
                                      }}
                                    />
                                    {language === 'bilingual' && q.optionsSecondary?.[idx] && (
                                      <span className="devanagari-text text-[12px] text-slate-600 ml-1">
                                        / {q.optionsSecondary[idx]}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Internal OR Alternative */}
                          {q.orText && (
                            <div className="exam-or-block mt-2 pt-1.5">
                              <div className="text-center text-[11px] font-bold tracking-wider paper-sans text-slate-600 mb-1">
                                — {getLocalizedLabel(language, secondaryLanguage, (s) => s.orWord)} —
                              </div>
                              <EditableInline
                                as="div"
                                value={q.orText}
                                onSave={(next) => onUpdateQuestion(q.id, { orText: next })}
                                className="whitespace-pre-wrap"
                              />
                              {language === 'bilingual' && q.orTextSecondary && (
                                <EditableInline
                                  as="div"
                                  value={q.orTextSecondary}
                                  onSave={(next) =>
                                    onUpdateQuestion(q.id, { orTextSecondary: next })
                                  }
                                  className="devanagari-text text-[12.5px] text-slate-700 mt-0.5"
                                />
                              )}
                              {q.orTableData && <QuestionTable table={q.orTableData} />}
                            </div>
                          )}

                          {/* Optional PYQ / Trap Badge on Student Paper (Classes 9-12) */}
                          {!isAnswerCopy &&
                            paper.showPyqTagsOnStudent &&
                            (() => {
                              const analytics = getQuestionAnalyticsTag(
                                q,
                                header.classLevel,
                                header.subject
                              );
                              if (!analytics) return null;
                              return (
                                <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold paper-sans rounded border bg-amber-50 border-amber-300 text-amber-900">
                                  <span>{analytics.kind === 'high_yield' ? '🔥' : '⚠️'}</span>
                                  <span>{analytics.badgeLabel}</span>
                                </div>
                              );
                            })()}

                          {/* Junior Classes (1–5) Printable Writing Lines, Match Boxes & Drawing Frame */}
                          {!isAnswerCopy &&
                            paper.includeWritingLines &&
                            (() => {
                              const lower = q.text.toLowerCase();
                              const isDraw = /\b(draw|sketch|colour|color|diagram|picture|label the)\b/.test(lower);
                              const isMatch = /\b(match|column)\b/.test(lower);
                              const lineCount = q.marks <= 2 ? 2 : 4;
                              if (isDraw) {
                                return (
                                  <div className="mt-2.5 border border-dashed border-slate-500 rounded h-24 w-full bg-white flex items-start justify-end p-1.5">
                                    <span className="text-[9.5px] paper-sans text-slate-400">
                                      Drawing Box
                                    </span>
                                  </div>
                                );
                              }
                              if (isMatch) {
                                return (
                                  <div className="mt-2 grid grid-cols-4 gap-2 max-w-[260px]">
                                    {[1, 2, 3, 4].map((box) => (
                                      <div
                                        key={box}
                                        className="border border-slate-400 rounded h-6 text-[10px] paper-sans text-slate-400 flex items-center justify-center"
                                      >
                                        {box}: ( )
                                      </div>
                                    ))}
                                  </div>
                                );
                              }
                              return (
                                <div className="mt-2 space-y-3.5 pr-4">
                                  {Array.from({ length: lineCount }).map((_, idx) => (
                                    <div
                                      key={idx}
                                      className="border-b border-dotted border-slate-400 w-full h-1.5"
                                    />
                                  ))}
                                </div>
                              );
                            })()}

                          {/* Answer Key & Marking Scheme (Teacher Copy) */}
                          {isAnswerCopy && (
                            <div className="exam-answer-card mt-2 px-3 py-2 bg-emerald-50/70 border border-emerald-200 rounded text-[12.5px] text-emerald-950">
                              <div className="flex items-start gap-1.5">
                                <span className="font-bold paper-sans text-[#059669] shrink-0">
                                  {primaryStrings.answerLabel}:
                                </span>
                                <div className="flex-1 min-w-0">
                                  <EditableInline
                                    as="div"
                                    value={q.answer}
                                    onSave={(next) => onUpdateQuestion(q.id, { answer: next })}
                                    className="whitespace-pre-wrap"
                                  />
                                  {language === 'bilingual' && q.answerSecondary && (
                                    <div className="devanagari-text text-[12px] text-emerald-900 mt-0.5">
                                      {q.answerSecondary}
                                    </div>
                                  )}
                                  {q.answerTableData && (
                                    <QuestionTable table={q.answerTableData} compact />
                                  )}
                                </div>
                              </div>

                              {q.orText && (
                                <div className="mt-1.5 pt-1.5 border-t border-emerald-200/80 flex items-start gap-1.5">
                                  <span className="font-bold paper-sans text-[#059669] shrink-0">
                                    ({primaryStrings.orWord}) {primaryStrings.answerLabel}:
                                  </span>
                                  <EditableInline
                                    as="div"
                                    value={
                                      q.orAnswer ||
                                      (language === 'hi'
                                        ? 'अथवा प्रश्न का उत्तर लिखें।'
                                        : language === 'mr'
                                          ? 'किंवा प्रश्नाचे उत्तर लिहा.'
                                          : 'Write expected answer for OR option.')
                                    }
                                    onSave={(next) => onUpdateQuestion(q.id, { orAnswer: next })}
                                    className="flex-1 min-w-0"
                                  />
                                </div>
                              )}

                              {(q.markingScheme?.length || q.tags?.length) ? (
                                <div className="exam-marking-scheme mt-1.5 pt-1.5 border-t border-emerald-200/80 text-[11.5px] paper-sans text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    {q.markingScheme && q.markingScheme.length > 0 && (
                                      <>
                                        <span className="font-semibold">
                                          {primaryStrings.markingSchemeLabel}:
                                        </span>{' '}
                                        {q.markingScheme.join(' · ')}
                                      </>
                                    )}
                                  </div>
                                  {q.tags && q.tags.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1">
                                      {q.tags.map((tag) => (
                                        <span
                                          key={tag}
                                          className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300 rounded"
                                        >
                                          [{tag}]
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : null}

                              {/* PYQ Repeat Probability & Student Trap Badge + Examiner Tip (Classes 9-12) */}
                              {(() => {
                                const analytics = getQuestionAnalyticsTag(
                                  q,
                                  header.classLevel,
                                  header.subject
                                );
                                if (!analytics) return null;
                                return (
                                  <div
                                    className={`mt-1.5 pt-1.5 border-t border-emerald-200/80 text-[11px] paper-sans flex flex-wrap items-center gap-2 ${
                                      analytics.kind === 'high_yield'
                                        ? 'text-orange-900'
                                        : 'text-amber-950'
                                    }`}
                                  >
                                    <span
                                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                        analytics.kind === 'high_yield'
                                          ? 'bg-orange-100 border-orange-300 text-orange-900'
                                          : 'bg-amber-100 border-amber-300 text-amber-900'
                                      }`}
                                    >
                                      <span>{analytics.kind === 'high_yield' ? '🔥' : '⚠️'}</span>
                                      <span>{analytics.badgeLabel}</span>
                                    </span>
                                    <span className="text-[11px] italic text-slate-700">
                                      Examiner Tip: {analytics.examinerTip}
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>

                        {/* Right-aligned Marks */}
                        <span className="text-[12px] font-semibold paper-sans tabular-nums text-slate-700 shrink-0 pl-2">
                          [
                          <EditableInline
                            value={String(q.marks)}
                            onSave={(val) => {
                              const parsed = Number(val.trim());
                              if (Number.isFinite(parsed) && parsed > 0 && parsed <= 100) {
                                onUpdateQuestion(q.id, { marks: parsed });
                              }
                            }}
                          />
                          ]
                        </span>
                      </div>
                    </div>
                  );
                };

                return (
                  <section key={group.id} className="exam-section-block">
                    {/* Keep Section Heading + First Question glued together on PDF page breaks */}
                    <div className="exam-section-lead">
                      <div className="exam-section-heading-group pb-1.5 mb-2 border-b border-[#1E293B]">
                        <div className="flex items-baseline justify-between gap-4">
                          <h3 className="text-[14px] font-bold paper-sans text-[#1E293B]">
                            {language === 'bilingual'
                              ? `${boardSectionMeta.titles[group.id]} / ${PAPER_STRINGS[secondaryLanguage].sectionTitles[group.id]}`
                              : language === 'en'
                                ? boardSectionMeta.titles[group.id]
                                : primaryStrings.sectionTitles[group.id]}
                          </h3>
                          <span className="text-[12px] font-semibold paper-sans tabular-nums text-[#1E293B] whitespace-nowrap shrink-0">
                            {uniformMarks
                              ? `${group.items.length} × ${firstQ.marks} = ${secTotal} ${primaryStrings.marksUnit}`
                              : `${secTotal} ${primaryStrings.marksUnit}`}
                          </span>
                        </div>
                        <p className="text-[11.5px] italic text-slate-600 mt-0.5">
                          {language === 'en' || language === 'bilingual'
                            ? boardSectionMeta.subtitles[group.id]
                            : primaryStrings.sectionSubtitles[group.id]}
                        </p>
                      </div>
                      {renderQuestion(firstQ, 0)}
                    </div>

                    {/* Remaining questions flow naturally across pages without breaking inside any question */}
                    <div className="space-y-1.5 mt-1">
                      {restQs.map((q, idx) => renderQuestion(q, idx + 1))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Automatic CBSE / HOD Exam Blueprint Matrix (Teacher Answer Key Copy) */}
          {isAnswerCopy && paper.includeHodMatrix && questions.length > 0 && (() => {
            const matrix = buildHodBlueprintMatrix(paper);
            return (
              <section className="exam-hod-matrix mt-7 pt-4 border-t-2 border-slate-800">
                <div className="flex items-baseline justify-between mb-2">
                  <h4 className="text-[12.5px] font-bold paper-sans uppercase tracking-wider text-slate-900">
                    📊 Exam Blueprint Weightage Matrix (HOD Audit Copy)
                  </h4>
                  <span className="text-[10.5px] paper-sans text-slate-600">
                    Class {header.classLevel} · {subjectDisplay}
                  </span>
                </div>
                <table className="w-full border-collapse border border-slate-800 text-[11px] paper-sans tabular-nums text-slate-900">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-800 px-2 py-1.5 text-left">Chapter / Unit</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center">1M MCQ / AR</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center">2M / 3M SA</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center">4M Case-Based</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center">5M / 6M LA</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-center">Qs</th>
                      <th className="border border-slate-800 px-2 py-1.5 text-right">Row Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.rows.map((r) => (
                      <tr key={r.chapter}>
                        <td className="border border-slate-700 px-2 py-1 font-medium">{r.chapter}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">{r.mcqAr || '—'}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">{r.sa || '—'}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">{r.caseBased || '—'}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">{r.la || '—'}</td>
                        <td className="border border-slate-700 px-2 py-1 text-center">{r.questionCount}</td>
                        <td className="border border-slate-700 px-2 py-1 text-right font-bold">{r.totalMarks} M</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold">
                      <td className="border border-slate-800 px-2 py-1.5">Column Totals</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">{matrix.totals.mcqAr} M</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">{matrix.totals.sa} M</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">{matrix.totals.caseBased} M</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">{matrix.totals.la} M</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-center">{matrix.totals.questionCount}</td>
                      <td className="border border-slate-800 px-2 py-1.5 text-right">{matrix.totals.grandTotal} M</td>
                    </tr>
                  </tfoot>
                </table>
              </section>
            );
          })()}

          {/* Optional Bilingual Glossary Box (English → हिंदी / मराठी) */}
          {paper.includeGlossaryBox && (() => {
            const entries = buildBilingualGlossary(paper);
            return (
              <section className="exam-glossary-box mt-6 p-3 border border-slate-400 rounded bg-slate-50/70 text-[11px] paper-sans text-slate-800">
                <div className="font-bold text-slate-900 mb-1.5 uppercase tracking-wide text-[10.5px]">
                  Key Vocabulary / पारिभाषिक शब्द (English → हिंदी / मराठी)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                  {entries.map((entry) => (
                    <div key={entry.en} className="truncate">
                      <strong>{entry.en}:</strong>{' '}
                      <span className="devanagari-text">{entry.hi}</span> /{' '}
                      <span className="devanagari-text">{entry.mr}</span>
                    </div>
                  ))}
                </div>
              </section>
            );
          })()}

          {/* End of Paper Footer */}
          <footer className="exam-end-banner mt-8 pt-4 border-t border-slate-300 text-center text-[12px] font-semibold paper-sans text-slate-600 tracking-wide">
            {primaryStrings.bestOfLuck}
          </footer>
        </div>
      </article>
    );
  };

  return (
    <section
      className={`print-preview-pane relative flex-1 min-w-0 desk-dot-grid flex-col ${
        mobilePane === 'setup' ? 'hidden lg:flex' : 'flex'
      }`}
    >
      <PrivacyBlurOverlay
        active={privacyBlur}
        onResume={() => onTogglePrivacyBlur?.()}
      />
      {/* Live Physical A4 Desk Viewport */}
      <div
        className={`flex-1 overflow-auto studio-scroll px-3 sm:px-6 lg:px-8 pt-4 pb-10 flex flex-col items-center transition-all duration-200 ${
          privacyBlur ? 'blur-xl select-none pointer-events-none' : ''
        }`}
      >
        {/* Floating Frosted-Glass Action Dock */}
        <div className="no-print sticky top-3 z-20 w-full max-w-[920px] mb-4">
          <div
            data-spotlight=""
            className="spotlight-card shadow-[0_10px_28px_-8px_rgba(20,24,33,0.16)] rounded-2xl px-2.5 py-2 flex flex-wrap items-center justify-between gap-2"
          >
            {/* Student Copy / Teacher Answer Key Spring Toggle */}
            <SpringPillTabs<PreviewTab>
              ariaLabel="Paper copy mode"
              value={previewTab}
              onChange={onPreviewTabChange}
              className="rounded-xl relative z-10"
              tabClassName="px-3 py-1.5 text-xs rounded-lg"
              items={[
                {
                  id: 'paper',
                  label: 'Student Copy',
                  title: 'Preview Student Question Paper',
                },
                {
                  id: 'answerKey',
                  label: 'Teacher Answer Key',
                  title: 'Preview Teacher Answer Key & Marking Scheme',
                  pillClassName: 'bg-[#059669] shadow-sm shadow-emerald-500/30',
                },
              ]}
            />

            {/* Right Dock Actions */}
            <div className="relative z-10 flex items-center gap-1.5 flex-wrap">
              {/* Zoom Pill */}
              <div className="hidden sm:inline-flex items-center gap-0.5 px-1 py-0.5 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl text-xs text-slate-200 mr-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(75, z - 10))}
                  className="p-1 rounded-lg hover:bg-white/[0.08] hover:text-zinc-100 transition-all duration-200 cursor-pointer active:scale-[0.98]"
                  aria-label="Zoom out"
                  title="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-[11px] font-mono font-medium text-zinc-100 tabular-nums">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(120, z + 10))}
                  className="p-1 rounded-lg hover:bg-white/[0.08] hover:text-zinc-100 transition-all duration-200 cursor-pointer active:scale-[0.98]"
                  aria-label="Zoom in"
                  title="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {onSaveToBank && (
                <button
                  type="button"
                  onClick={onSaveToBank}
                  title="Save this paper cleanly to your local library"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-[#B8893A]/55 transition-all duration-200 ease-out whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                  <span className="hidden md:inline">Save Paper</span>
                </button>
              )}

              {onDownloadDoc && (
                <button
                  type="button"
                  onClick={onDownloadDoc}
                  title="Export formatted Word-compatible .DOC file"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-[#B8893A]/55 transition-all duration-200 ease-out whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                  <span className="hidden sm:inline">Export .DOC</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopy}
                title="Copy formatted HTML & text for Google Docs / Word"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-[#B8893A]/55 transition-all duration-200 ease-out whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-200" />
                )}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={onPrintCombined}
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-emerald-400/35 transition-all duration-200 ease-out whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
                title="Download / Print Question Paper + Answer Key PDF"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-300" />
                Paper + Key PDF
              </button>

              <button
                type="button"
                onClick={onPrintSingle}
                title="Print A4 or Save as PDF"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl whitespace-nowrap shrink-0 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <Printer className="w-3.5 h-3.5" />
                Print A4
              </button>
            </div>

            {/* V2 Secondary Action Strip: Sets A/B/C, Share Student Quiz, Chapter Pack PDF */}
            <div className="relative z-10 w-full pt-2 mt-1 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {generatedSetsActive && onSelectSet ? (
                  <div className="inline-flex items-center gap-1 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl p-0.5">
                    {(['A', 'B', 'C'] as PaperSetCode[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onSelectSet(code)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          activeSetCode === code
                            ? 'accent-pill shadow-xs'
                            : 'text-slate-200 hover:bg-white/[0.10]'
                        }`}
                      >
                        Set {code}
                      </button>
                    ))}
                    {onClearSets && (
                      <button
                        type="button"
                        onClick={onClearSets}
                        title="Return to master paper"
                        aria-label="Clear generated sets"
                        className="p-1 text-slate-300 hover:text-rose-300 rounded-lg cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  onGenerateSets && (
                    <button
                      type="button"
                      onClick={onGenerateSets}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.10] hover:border-[#B8893A]/55 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                      <span>Generate Sets (A / B / C)</span>
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {onShareQuizLink && (
                  <button
                    type="button"
                    onClick={onShareQuizLink}
                    title="Copy zero-backend student online MCQ quiz link for WhatsApp"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] font-semibold text-indigo-300 bg-indigo-500/15 border border-indigo-400/30 rounded-xl hover:bg-indigo-500/15 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Student Quiz</span>
                  </button>
                )}

                {onExportChapterPack && (
                  <button
                    type="button"
                    disabled={exportingChapterPack}
                    onClick={onExportChapterPack}
                    title="Bundle Cover + Lesson Plan + Question Paper + Answer Key into one PDF"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/30 rounded-xl hover:bg-amber-500/15 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {exportingChapterPack ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Package className="w-3.5 h-3.5" />
                    )}
                    <span>{exportingChapterPack ? 'Bundling PDF…' : 'Chapter Pack (PDF)'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* V3 Classroom Action Strip: Grader, Smartboard Viva, Proxy Mode & Answer Key Matrix */}
            <div className="relative z-10 w-full pt-2 mt-1 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {onOpenGraderModal && (
                  <button
                    type="button"
                    onClick={onOpenGraderModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 rounded-xl hover:bg-emerald-500/20 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>📝 Grade Answer Sheet</span>
                  </button>
                )}
                {onOpenVivaMode && (
                  <button
                    type="button"
                    onClick={onOpenVivaMode}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 bg-indigo-500/15 border border-indigo-400/30 rounded-xl hover:bg-indigo-500/20 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>🎤 Viva / Smartboard Mode</span>
                  </button>
                )}
                {onOpenProxyModal && (
                  <button
                    type="button"
                    onClick={onOpenProxyModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/30 rounded-xl hover:bg-rose-500/20 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>🚨 Proxy Period Mode</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {previewTab === 'answerKey' && onToggleHodMatrix && (
                  <button
                    type="button"
                    onClick={() => onToggleHodMatrix(!paper.includeHodMatrix)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                      paper.includeHodMatrix
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-100'
                        : 'bg-white/[0.06] border-[#8fd5f1]/20 text-slate-200 hover:bg-white/[0.12]'
                    }`}
                  >
                    <span>📊 {paper.includeHodMatrix ? 'HOD Matrix ON' : 'Include HOD Blueprint Matrix'}</span>
                  </button>
                )}
                {header.classLevel >= 9 && onToggleShowPyqOnStudent && (
                  <button
                    type="button"
                    onClick={() => onToggleShowPyqOnStudent(!paper.showPyqTagsOnStudent)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                      paper.showPyqTagsOnStudent
                        ? 'bg-orange-500/20 border-orange-400/45 text-orange-100'
                        : 'bg-white/[0.06] border-[#8fd5f1]/20 text-slate-200 hover:bg-white/[0.12]'
                    }`}
                  >
                    <span>🔥 {paper.showPyqTagsOnStudent ? 'PYQ Tags on Sheet' : 'Show PYQ Tags'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Practical School Utilities & Paper Style Strip */}
            <div className="relative z-10 w-full pt-2 mt-1 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {onOpenOmrModal &&
                  questions.some((q) => q.kind === 'mcq' || (q.options && q.options.length > 0)) && (
                    <button
                      type="button"
                      onClick={onOpenOmrModal}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 bg-white/[0.07] border border-white/15 rounded-xl hover:bg-white/[0.14] cursor-pointer whitespace-nowrap"
                    >
                      <span>🔘 Print OMR Sheet</span>
                    </button>
                  )}
                {onOpenRemedialModal && (
                  <button
                    type="button"
                    onClick={onOpenRemedialModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 bg-emerald-500/12 border border-emerald-400/30 rounded-xl hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap"
                  >
                    <span>🌱 Remedial Booster</span>
                  </button>
                )}
                {onOpenHodAuditModal && (
                  <button
                    type="button"
                    onClick={onOpenHodAuditModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-sky-200 bg-sky-500/12 border border-sky-400/30 rounded-xl hover:bg-sky-500/20 cursor-pointer whitespace-nowrap"
                  >
                    <span>🔍 HOD Pre-Check</span>
                  </button>
                )}
                {onOpenCheatSheetModal && (
                  <button
                    type="button"
                    onClick={onOpenCheatSheetModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-amber-200 bg-amber-500/12 border border-amber-400/30 rounded-xl hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
                  >
                    <span>⚡ 1-Page Revision Sheet</span>
                  </button>
                )}
              </div>

              {onChangePaperStylePreset && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={paper.paperStylePreset || 'classic_serif'}
                    onChange={(e) =>
                      onChangePaperStylePreset(
                        e.target.value as 'classic_serif' | 'modern_sans' | 'official_double'
                      )
                    }
                    aria-label="Paper typography and border preset"
                    className="px-2 py-1 text-[10.5px] font-semibold bg-[#0e1f3d]/90 text-zinc-200 border border-[#8fd5f1]/20 rounded-lg [color-scheme:dark]"
                  >
                    <option value="classic_serif" className="bg-[#0e1f3d]">Classic Board Serif</option>
                    <option value="modern_sans" className="bg-[#0e1f3d]">Modern Clean Sans</option>
                    <option value="official_double" className="bg-[#0e1f3d]">Double-Border Frame</option>
                  </select>
                  {onChangeSchoolMotto && (
                    <input
                      type="text"
                      value={paper.schoolMotto || ''}
                      onChange={(e) => onChangeSchoolMotto(e.target.value)}
                      placeholder="School Motto (optional)"
                      className="w-36 px-2 py-1 text-[10.5px] bg-[#0e1f3d]/90 text-zinc-200 placeholder:text-zinc-500 border border-[#8fd5f1]/20 rounded-lg"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Desk Status Strip */}
        <div className="no-print text-[11px] text-slate-300 mb-3.5 self-center flex items-center gap-2 flex-wrap justify-center">
          <span>Click any text directly on the A4 sheet to edit</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-[#13284c]/90 backdrop-blur-xl border border-[#8fd5f1]/16 text-slate-200 tabular-nums">
            {questions.length} Qs · {totalMarks} Marks
          </span>
        </div>

        {/* AI Generation Shimmer Banner */}
        {isGenerating && (
          <div data-spotlight="" className="no-print w-full max-w-[210mm] mb-4 studio-card rounded-xl p-3 space-y-2 animate-modal-in">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--accent-light)]">
              <span>Composing board-aligned paper &amp; marking scheme…</span>
              <span className="font-mono text-[10px]">AI Engine</span>
            </div>
            <div className="h-2 w-full rounded-full skeleton-shimmer" />
            <div className="h-2 w-4/5 rounded-full skeleton-shimmer" />
          </div>
        )}

        {/* Physical A4 Frame with Architectural Corner Crop Marks & Responsive Mobile Auto-Fit */}
        <MobileAutoFitSheet
          naturalWidth={794}
          extraScale={zoom / 100}
          minScale={0.38}
          horizontalPadding={12}
        >
          <div className="a4-crop-frame max-w-full">
            {/* Screen-only Corner Crop Marks */}
            <span
              aria-hidden="true"
              className="no-print a4-crop-mark -top-2.5 -left-2.5 border-t-2 border-l-2 rounded-tl-[2px]"
            />
            <span
              aria-hidden="true"
              className="no-print a4-crop-mark -top-2.5 -right-2.5 border-t-2 border-r-2 rounded-tr-[2px]"
            />
            <span
              aria-hidden="true"
              className="no-print a4-crop-mark -bottom-2.5 -left-2.5 border-b-2 border-l-2 rounded-bl-[2px]"
            />
            <span
              aria-hidden="true"
              className="no-print a4-crop-mark -bottom-2.5 -right-2.5 border-b-2 border-r-2 rounded-br-[2px]"
            />

            <div className="print-zoom-wrapper max-w-full">
              {printCombinedMode ? (
                <>
                  {renderSheet(false, 'student-combined')}
                  {renderSheet(true, 'teacher-combined', 'print-page-break-before mt-8')}
                </>
              ) : (
                renderSheet(previewTab === 'answerKey', previewTab)
              )}
            </div>
          </div>
        </MobileAutoFitSheet>
      </div>

      {/* Printable SVG Diagram & Graph Picker Modal */}
      {aiSettings && (
        <DiagramPickerModal
          open={Boolean(diagramTargetQId)}
          onClose={() => setDiagramTargetQId(null)}
          onInsertDiagram={(svg, caption) => {
            if (!diagramTargetQId) return;
            onUpdateQuestion(diagramTargetQId, { diagramSvg: svg, diagramCaption: caption });
            onShowToast?.('Inserted print-ready SVG diagram', 'success');
          }}
          aiSettings={aiSettings}
          onRequireGeminiKey={onRequireGeminiKey}
          onShowToast={onShowToast}
        />
      )}
    </section>
  );
};
