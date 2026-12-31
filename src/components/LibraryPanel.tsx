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
  onCreateNewPaper?: () => void;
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
  onCreateNewPaper,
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
      <div data-spotlight="" className="studio-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-300 font-mono tabular-nums">
          {mode === 'papers'
            ? `${savedPapers.length} saved papers · IndexedDB`
            : `${savedQuestions.length} questions · Local bank`}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg hover:bg-white/[0.12] hover:text-zinc-100 transition-all duration-200 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            title="Export entire database as .json backup"
          >
            <Download className="w-3 h-3" />
            Export .json
          </button>
          <label
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg hover:bg-white/[0.12] hover:text-zinc-100 transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap"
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
      <div data-spotlight="" className="studio-card rounded-2xl p-3.5 space-y-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === 'papers'
                ? 'Search saved papers by title, school, board…'
                : 'Search questions, chapters, answers…'
            }
            className="w-full pl-8 pr-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 transition-all duration-200"
          />
        </div>
        <div className={`grid gap-2 ${mode === 'questions' ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 transition-all duration-200 [color-scheme:dark]"
            aria-label="Filter by class"
          >
            <option value="all" className="bg-[#0e1f3d]/90 text-zinc-100">All Classes</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
              <option key={lvl} value={String(lvl)} className="bg-[#0e1f3d]/90 text-zinc-100">
                Class {lvl}
              </option>
            ))}
          </select>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 transition-all duration-200 [color-scheme:dark]"
            aria-label="Filter by subject"
          >
            <option value="all" className="bg-[#0e1f3d]/90 text-zinc-100">All Subjects</option>
            {SUBJECT_LIST.map((s) => (
              <option key={s.key} value={s.key} className="bg-[#0e1f3d]/90 text-zinc-100">
                {s.label}
              </option>
            ))}
          </select>
          {mode === 'questions' && (
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 transition-all duration-200 [color-scheme:dark]"
              aria-label="Filter by type"
            >
              <option value="all" className="bg-[#0e1f3d]/90 text-zinc-100">All Types</option>
              {Object.entries(KIND_LABELS).map(([k, lbl]) => (
                <option key={k} value={k} className="bg-[#0e1f3d]/90 text-zinc-100">
                  {lbl}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {mode === 'papers' ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSaveCurrentPaper}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold accent-btn-primary rounded-xl active:scale-[0.98] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Paper
            </button>
            {onCreateNewPaper && (
              <button
                type="button"
                onClick={onCreateNewPaper}
                title="Create a brand new exam paper with a fresh ID"
                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 hover:bg-white/[0.12] rounded-xl active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                New Paper
              </button>
            )}
          </div>

          {filteredPapers.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-300 border border-dashed border-[#8fd5f1]/16 bg-[#0b1d3a] rounded-2xl">
              No saved papers match your filter yet. Changes auto-save as you work.
            </div>
          ) : (
            <div data-spotlight="" className="studio-card divide-y divide-white/[0.06] rounded-2xl overflow-hidden">
              {filteredPapers.map((p) => {
                const isActive = p.id === activePaperId;
                return (
                  <div
                    key={p.id}
                    className={`p-3.5 transition-all duration-200 ease-out ${
                      isActive ? 'bg-[#13284c]/90' : 'hover:bg-white/[0.10]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-100 truncate">
                        {p.title}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span>Class {p.classLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{subjectName(p.subject)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{p.board}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[var(--accent-light)]">{p.totalMarks}M</span>
                        <span aria-hidden="true">·</span>
                        <span>{LANG_LABELS[p.language]}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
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
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer ${
                          isActive
                            ? 'bg-[#B8893A] text-white border-[#B8893A] shadow-sm shadow-[#B8893A]/20'
                            : 'bg-white/[0.06] text-slate-200 border-[#8fd5f1]/20 hover:border-[#8fd5f1]/20 hover:text-zinc-100'
                        }`}
                      >
                        <FolderOpen className="w-3 h-3" />
                        {isActive ? 'Open' : 'Load'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicatePaper(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-200 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg hover:bg-white/[0.12] hover:text-zinc-100 transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer"
                      >
                        <CopyPlus className="w-3 h-3" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePaper(p.id)}
                        className="ml-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-red-500/15 rounded-lg transition-colors cursor-pointer"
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
            <div className="py-10 text-center text-xs text-slate-300 border border-dashed border-[#8fd5f1]/16 bg-[#0b1d3a] rounded-2xl">
              No saved questions match your filters. Every generated or edited question saves here automatically.
            </div>
          ) : (
            <div data-spotlight="" className="studio-card divide-y divide-white/[0.06] rounded-2xl overflow-hidden">
              {filteredQuestions.slice(0, 80).map((q) => (
                <div key={q.id} className="p-3.5 hover:bg-white/[0.10]/50 transition-colors">
                  <div className="text-[11px] text-slate-300 tabular-nums flex flex-wrap items-center gap-x-1.5">
                    <span>Class {q.classLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{subjectName(q.subject)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[q.kind]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[var(--accent-light)]">{q.marks}M</span>
                    <span aria-hidden="true">·</span>
                    <span>{LANG_LABELS[q.language]}</span>
                  </div>
                  <p className="text-xs text-zinc-100 mt-1 line-clamp-3 leading-relaxed">
                    {q.text}
                  </p>
                  {q.chapter && (
                    <div className="text-[11px] text-slate-500 mt-1 truncate">
                      Chapter: {q.chapter}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 mt-2.5">
                    <button
                      type="button"
                      onClick={() => onInsertSavedQuestion(q)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-light)] bg-[#B8893A]/12 border border-[#B8893A]/35 rounded-lg hover:bg-[#D2A65A]/25 transition-all duration-200 ease-out active:scale-[0.98] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Insert into Section {q.section}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedQuestion(q.id)}
                      className="p-1 text-slate-500 hover:text-rose-300 rounded-lg transition-colors cursor-pointer"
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
