import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  GitBranch,
  Printer,
  RefreshCw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getLocalizedLabel,
  getPrimaryPaperLocale,
  PAPER_STRINGS,
} from '../data/localization';
import type {
  ExamPaperState,
  ExamQuestion,
  PreviewTab,
  QuestionTableData,
  SectionId,
} from '../types/exam';
import { calculateTotalMarks } from '../utils/paperGenerator';

const QuestionTable: React.FC<{ table: QuestionTableData; compact?: boolean }> = ({
  table,
  compact = false,
}) => (
  <div className="exam-table-row my-2.5 overflow-x-auto">
    {table.caption && (
      <div className="text-[11.5px] font-bold paper-sans text-center text-[#1E293B] mb-1">
        {table.caption}
      </div>
    )}
    <table className="w-full border-collapse border border-slate-700 text-[11.5px] paper-sans tabular-nums">
      <thead>
        <tr className="bg-slate-100">
          {table.headers.map((header, idx) => (
            <th
              key={idx}
              className={`border border-slate-700 font-semibold text-left text-[#1E293B] ${
                compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
              } ${/(₹|amount|debit|credit|cr\.|dr\.|value|mc|tc|tfc|tvc|cr)/i.test(header) ? 'text-right' : ''}`}
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, rIdx) => (
          <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
            {row.map((cell, cIdx) => {
              const header = table.headers[cIdx] || '';
              const isNumericCol =
                /(₹|amount|debit|credit|value|mc|tc|tfc|tvc)/i.test(header) ||
                /^[\d,().−-]+$/.test(cell.trim());
              return (
                <td
                  key={cIdx}
                  className={`border border-slate-700 align-top whitespace-pre-line text-[#1E293B] ${
                    compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
                  } ${isNumericCol ? 'text-right' : 'text-left'}`}
                >
                  {cell}
                </td>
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
  onPrintSingle: () => void;
  onPrintCombined: () => void;
  printCombinedMode: boolean;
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
  return (
    <Tag
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onBlur={(e) => {
        const next = (e.currentTarget.textContent || '').trim();
        if (next !== value.trim()) {
          onSave(next || placeholder);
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
    >
      {value}
    </Tag>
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
  onPrintSingle,
  onPrintCombined,
  printCombinedMode,
}) => {
  const [zoom, setZoom] = useState(100);
  const [copied, setCopied] = useState(false);

  const { language, secondaryLanguage, header, questions } = paper;
  const primaryLocale = getPrimaryPaperLocale(language);
  const primaryStrings = PAPER_STRINGS[primaryLocale];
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

    return (
      <article
        key={sheetKey}
        className={`a4-sheet paper-serif ${isDevanagari ? 'devanagari-text' : ''} ${extraClass}`}
      >
        <div className="a4-content-pad p-8 sm:p-10 md:p-[14mm]">
          {/* Header Block */}
          <header
            className={`exam-header-block ${
              header.showInnerBorder ? 'a4-inner-border mb-4' : 'border-b-2 border-[#1E293B] pb-3 mb-4'
            }`}
          >
            <div className={header.showInnerBorder ? 'a4-inner-border-rule px-4 py-3.5' : ''}>
              <div className="text-center">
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
                {questions.length} Questions · {totalMarks} {primaryStrings.marksUnit}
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
                              className="p-1 text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 rounded"
                              title="Shuffle / swap this question"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isFirstGlobal}
                            onClick={() => onMoveQuestion(q.id, 'up')}
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isLastGlobal}
                            onClick={() => onMoveQuestion(q.id, 'down')}
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded disabled:opacity-30"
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
                              className={`p-1 rounded ${
                                q.orText
                                  ? 'text-[#2563EB] bg-blue-50'
                                  : 'text-slate-500 hover:text-[#2563EB] hover:bg-blue-50'
                              }`}
                              title="Toggle internal OR choice"
                            >
                              <GitBranch className="w-3 h-3" />
                            </button>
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
                                    value={q.orAnswer || 'Write expected answer for OR option.'}
                                    onSave={(next) => onUpdateQuestion(q.id, { orAnswer: next })}
                                    className="flex-1 min-w-0"
                                  />
                                </div>
                              )}

                              {q.markingScheme && q.markingScheme.length > 0 && (
                                <div className="exam-marking-scheme mt-1.5 pt-1.5 border-t border-emerald-200/80 text-[11.5px] paper-sans text-emerald-900">
                                  <span className="font-semibold">
                                    {primaryStrings.markingSchemeLabel}:
                                  </span>{' '}
                                  {q.markingScheme.join(' · ')}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Right-aligned Marks */}
                        <span className="text-[12px] font-semibold paper-sans tabular-nums text-slate-700 shrink-0 pl-2">
                          [
                          <EditableInline
                            value={String(q.marks)}
                            onSave={(val) => {
                              const parsed = parseInt(val, 10);
                              if (!Number.isNaN(parsed) && parsed > 0 && parsed <= 50) {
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
                            {getLocalizedLabel(
                              language,
                              secondaryLanguage,
                              (s) => s.sectionTitles[group.id]
                            )}
                          </h3>
                          <span className="text-[12px] font-semibold paper-sans tabular-nums text-[#1E293B] whitespace-nowrap shrink-0">
                            {uniformMarks
                              ? `${group.items.length} × ${firstQ.marks} = ${secTotal} ${primaryStrings.marksUnit}`
                              : `${secTotal} ${primaryStrings.marksUnit}`}
                          </span>
                        </div>
                        <p className="text-[11.5px] italic text-slate-600 mt-0.5">
                          {primaryStrings.sectionSubtitles[group.id]}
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

          {/* End of Paper Footer */}
          <footer className="exam-end-banner mt-8 pt-4 border-t border-slate-300 text-center text-[12px] font-semibold paper-sans text-slate-600 tracking-wide">
            {primaryStrings.bestOfLuck}
          </footer>
        </div>
      </article>
    );
  };

  return (
    <section className="print-preview-pane flex-1 min-w-0 bg-[#0A0A0B] flex flex-col">
      {/* Quiet Dark Preview Action Bar */}
      <div className="no-print px-4 sm:px-6 py-3 bg-[#141416]/90 backdrop-blur-md border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 sticky top-[65px] z-20">
        <div className="flex items-center gap-1 p-1 bg-[#0A0A0B] border border-white/[0.08] rounded-lg">
          <button
            type="button"
            onClick={() => onPreviewTabChange('paper')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
              previewTab === 'paper'
                ? 'bg-[#EAB308] text-[#0A0A0B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            Question Paper
          </button>
          <button
            type="button"
            onClick={() => onPreviewTabChange('answerKey')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-300 ease-out whitespace-nowrap cursor-pointer ${
              previewTab === 'answerKey'
                ? 'bg-[#EAB308] text-[#0A0A0B]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
          >
            Answer Key &amp; Scheme
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="hidden sm:inline-flex items-center gap-0.5 text-xs text-[#A1A1AA] mr-1 tabular-nums">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(75, z - 10))}
              className="p-1.5 rounded hover:bg-white/[0.08] hover:text-[#F4F4F5] transition-colors cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center text-[11px] font-medium">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(120, z + 10))}
              className="p-1.5 rounded hover:bg-white/[0.08] hover:text-[#F4F4F5] transition-colors cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.12] rounded-lg hover:border-white/30 transition-all duration-300 ease-out whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Copied!' : 'Copy Formatted'}
          </button>

          <button
            type="button"
            onClick={onPrintCombined}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.12] rounded-lg hover:border-white/30 transition-all duration-300 ease-out whitespace-nowrap cursor-pointer"
            title="Print Question Paper followed by Answer Key on a new page"
          >
            <Printer className="w-3.5 h-3.5" />
            Paper + Key PDF
          </button>

          <button
            type="button"
            onClick={onPrintSingle}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-300 ease-out whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Live A4 Desk Viewport */}
      <div className="flex-1 overflow-auto studio-scroll px-4 sm:px-8 py-8 flex flex-col items-center">
        <div className="no-print text-[11px] text-[#A1A1AA] mb-4 self-center tabular-nums">
          Click any heading, question, option, or answer directly on the sheet to edit · {questions.length} questions · {totalMarks} marks
        </div>

        <div
          className="print-zoom-wrapper origin-top transition-transform duration-150 max-w-full"
          style={zoom !== 100 ? { transform: `scale(${zoom / 100})` } : undefined}
        >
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
    </section>
  );
};
