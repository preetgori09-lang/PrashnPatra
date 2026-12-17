import React, { useMemo, useState } from 'react';
import {
  CopyPlus,
  Download,
  FolderOpen,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { SUBJECT_LIST } from '../data/localization';
import type { SavedPaperRecord, SavedQuestionRecord } from '../types/database';
import type { PaperLanguage, QuestionKind, SubjectKey } from '../types/exam';

interface LibraryPanelProps {
  mode: 'papers' | 'questions';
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

const LANG_LABELS: Record<PaperLanguage, string> = {
  en: 'English',
  hi: 'हिंदी',
  mr: 'मराठी',
  bilingual: 'Bilingual',
};

const KIND_LABELS: Record<QuestionKind, string> = {
  mcq: 'MCQ',
  assertion_reason: 'Assertion–Reason',
  fill_blank: 'Fill Blank',
  true_false: 'True/False',
  short: 'Short',
  long: 'Long',
  case_study: 'Case Study',
};

export const LibraryPanel: React.FC<LibraryPanelProps> = ({
  mode,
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
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<string>('all');

  const filteredPapers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedPapers.filter((p) => {
      if (classFilter !== 'all' && String(p.classLevel) !== classFilter) return false;
      if (subjectFilter !== 'all' && p.subject !== subjectFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.schoolName} ${p.board} ${p.subject} class ${p.classLevel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [savedPapers, query, classFilter, subjectFilter]);

  const filteredQuestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedQuestions.filter((item) => {
      if (classFilter !== 'all' && String(item.classLevel) !== classFilter) return false;
      if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (q) {
        const hay = `${item.text} ${item.chapter} ${item.answer} ${item.subject}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [savedQuestions, query, classFilter, subjectFilter, kindFilter]);

  const subjectName = (key: SubjectKey) =>
    SUBJECT_LIST.find((s) => s.key === key)?.label || key;

  return (
    <div className="space-y-4">
      {/* Backup & Restore Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="text-xs text-[#A1A1AA] tabular-nums">
          {mode === 'papers'
            ? `${savedPapers.length} saved papers · IndexedDB`
            : `${savedQuestions.length} questions · Local bank`}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.1] rounded-md hover:border-white/25 transition-all duration-300 ease-out whitespace-nowrap cursor-pointer"
            title="Export entire database as .json backup"
          >
            <Download className="w-3 h-3" />
            Export .json
          </button>
          <label
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.1] rounded-md hover:border-white/25 transition-all duration-300 ease-out cursor-pointer whitespace-nowrap"
            title="Import .json backup file"
          >
            <Upload className="w-3 h-3" />
            Import .json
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

      {/* Search & Filters */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === 'papers'
                ? 'Search saved papers by title, school, board…'
                : 'Search questions, chapters, answers…'
            }
            className="w-full pl-8 pr-3 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
          />
        </div>
        <div className={`grid gap-2 ${mode === 'questions' ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
            aria-label="Filter by class"
          >
            <option value="all">All Classes</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
              <option key={lvl} value={String(lvl)}>
                Class {lvl}
              </option>
            ))}
          </select>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
            aria-label="Filter by subject"
          >
            <option value="all">All Subjects</option>
            {SUBJECT_LIST.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          {mode === 'questions' && (
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
              aria-label="Filter by type"
            >
              <option value="all">All Types</option>
              {Object.entries(KIND_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {mode === 'papers' ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={onSaveCurrentPaper}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-300 ease-out cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Current Paper as New Snapshot
          </button>

          {filteredPapers.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#A1A1AA] border border-dashed border-white/[0.12] rounded-lg">
              No saved papers match your filter yet. Changes auto-save as you work.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg bg-[#0A0A0B] overflow-hidden">
              {filteredPapers.map((p) => {
                const isActive = p.id === activePaperId;
                return (
                  <div
                    key={p.id}
                    className={`p-3 transition-all duration-300 ease-out ${
                      isActive ? 'bg-[#EAB308]/[0.08]' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F4F4F5] truncate">
                        {p.title}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA] mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>Class {p.classLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{subjectName(p.subject)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.board}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.totalMarks}M</span>
                        <span aria-hidden="true">·</span>
                        <span>{LANG_LABELS[p.language]}</span>
                      </div>
                      <div className="text-[11px] text-[#71717A] mt-0.5">
                        {p.dateLabel || new Date(p.updatedAt).toLocaleDateString()} · Updated{' '}
                        {new Date(p.updatedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <button
                        type="button"
                        onClick={() => onLoadPaper(p)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-all duration-300 ease-out cursor-pointer ${
                          isActive
                            ? 'bg-[#EAB308] text-[#0A0A0B] border-[#EAB308]'
                            : 'bg-[#141416] text-[#F4F4F5] border-white/[0.1] hover:border-white/25'
                        }`}
                      >
                        <FolderOpen className="w-3 h-3" />
                        {isActive ? 'Open' : 'Load'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicatePaper(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#F4F4F5] bg-[#141416] border border-white/[0.1] rounded-md hover:border-white/25 transition-all duration-300 ease-out cursor-pointer"
                      >
                        <CopyPlus className="w-3 h-3" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePaper(p.id)}
                        className="ml-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-red-400 hover:bg-red-500/10 rounded-md transition-colors cursor-pointer"
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredQuestions.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#A1A1AA] border border-dashed border-white/[0.12] rounded-lg">
              No saved questions match your filters. Every generated or edited question saves here automatically.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg bg-[#0A0A0B] overflow-hidden">
              {filteredQuestions.slice(0, 80).map((q) => (
                <div key={q.id} className="p-3 hover:bg-white/[0.03] transition-colors">
                  <div className="text-[11px] text-[#A1A1AA] tabular-nums flex flex-wrap items-center gap-x-1.5">
                    <span>Class {q.classLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{subjectName(q.subject)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[q.kind]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.marks}M</span>
                    <span aria-hidden="true">·</span>
                    <span>{LANG_LABELS[q.language]}</span>
                  </div>
                  <p className="text-xs text-[#F4F4F5] mt-1 line-clamp-3 leading-relaxed">
                    {q.text}
                  </p>
                  {q.chapter && (
                    <div className="text-[11px] text-[#71717A] mt-1 truncate">
                      Chapter: {q.chapter}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => onInsertSavedQuestion(q)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#EAB308] bg-[#EAB308]/10 border border-[#EAB308]/30 rounded-md hover:bg-[#EAB308]/20 transition-all duration-300 ease-out cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Insert into Section {q.section}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedQuestion(q.id)}
                      className="p-1 text-[#71717A] hover:text-red-400 rounded transition-colors cursor-pointer"
                      aria-label="Delete saved question"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
