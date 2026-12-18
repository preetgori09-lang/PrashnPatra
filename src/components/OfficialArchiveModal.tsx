import React, { useState } from 'react';
import { BookOpen, ExternalLink, FileCheck2, Globe, Layers, X } from 'lucide-react';
import {
  getCurriculumForSelection,
  OFFICIAL_ARCHIVE_LINKS,
  type OfficialArchiveLink,
} from '../data/boards';
import { PAPER_STRINGS } from '../data/localization';
import type { BoardType, SubjectKey } from '../types/exam';

interface OfficialArchiveModalProps {
  open: boolean;
  onClose: () => void;
  activeBoard: BoardType;
  activeClassLevel: number;
  activeSubject: SubjectKey;
}

type ArchiveFilter = 'all' | OfficialArchiveLink['category'];

export const OfficialArchiveModal: React.FC<OfficialArchiveModalProps> = ({
  open,
  onClose,
  activeBoard,
  activeClassLevel,
  activeSubject,
}) => {
  const [filter, setFilter] = useState<ArchiveFilter>('all');

  if (!open) return null;

  const curriculum = getCurriculumForSelection(activeBoard, activeClassLevel, activeSubject);
  const subjectName = PAPER_STRINGS.en.subjectNames[activeSubject] || activeSubject;

  const filteredLinks =
    filter === 'all'
      ? OFFICIAL_ARCHIVE_LINKS
      : OFFICIAL_ARCHIVE_LINKS.filter((item) => item.category === filter);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="official-archive-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0F172A] text-slate-100 rounded-2xl shadow-[0_25px_60px_rgba(2,6,23,0.85)] border border-slate-800 overflow-hidden flex flex-col max-h-[88vh] animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="official-archive-modal-title"
                className="font-display text-base font-bold text-slate-100 truncate"
              >
                Official Board Books &amp; Past Papers Hub
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Verified government &amp; board repositories for NCERT textbooks, PYQs, and marking schemes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
            aria-label="Close Official Hub"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-6 space-y-5">
          {/* Active Selection Prescribed Textbook Summary */}
          <div className="rounded-2xl bg-indigo-950/45 border border-indigo-500/30 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <BookOpen className="w-3.5 h-3.5" />
                Active Selection · {activeBoard} · Class {activeClassLevel} · {subjectName}
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                {curriculum.chapters.length} syllabus units indexed
              </span>
            </div>
            <div className="text-xs text-slate-200 leading-relaxed">
              <span className="text-slate-400">Prescribed Textbook(s): </span>
              <span className="font-semibold text-white">{curriculum.textbooks.join(' · ')}</span>
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Official Portals' },
                { id: 'textbooks', label: 'Textbooks' },
                { id: 'sample_papers', label: 'Sample & Past Papers' },
                { id: 'question_bank', label: 'Question Banks' },
                { id: 'portal', label: 'DIKSHA Portal' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                  filter === f.id
                    ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:text-white hover:border-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Official Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredLinks.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="group rounded-2xl bg-slate-950/80 border border-slate-800 hover:bg-slate-900 hover:border-indigo-500/50 hover:shadow-lg p-4 flex flex-col justify-between gap-3 transition-all duration-200"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {item.category === 'textbooks' ? (
                        <BookOpen className="w-3 h-3" />
                      ) : item.category === 'sample_papers' ? (
                        <FileCheck2 className="w-3 h-3" />
                      ) : (
                        <Layers className="w-3 h-3" />
                      )}
                      {item.boardTag}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 transition-colors shrink-0" />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>

                <div className="text-[11px] font-mono font-medium text-emerald-400 truncate">
                  {item.url.replace(/^https?:\/\//, '')}
                </div>
              </a>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Tip: Download any chapter PDF from NCERT / Balbharati / CISCE, or paste a chapter URL inside the Builder&apos;s Notes Parser or AI Mode to generate a question paper directly from it.
          </p>
        </div>
      </div>
    </div>
  );
};
