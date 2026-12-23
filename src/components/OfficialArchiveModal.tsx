import React, { useState } from 'react';
import { BookOpen, ExternalLink, FileCheck2, Globe, Layers, X } from 'lucide-react';
import {
  getCurriculumForSelection,
  OFFICIAL_ARCHIVE_LINKS,
  type OfficialArchiveLink,
} from '../data/boards';
import { PAPER_STRINGS } from '../data/localization';
import type { BoardType, SubjectKey } from '../types/exam';
import { SpringPillTabs } from './SpringPillTabs';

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="official-archive-modal-title"
      onClick={onClose}
    >
      <div
        data-spotlight=""
        className="spotlight-card w-full max-w-2xl text-[#F1F5F9] rounded-2xl shadow-[0_24px_64px_-20px_rgba(20,24,33,0.35)] overflow-hidden flex flex-col max-h-[88vh] animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 px-6 py-4 border-b border-white/[0.08] bg-[#050507] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl accent-badge border flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="official-archive-modal-title"
                className="font-editorial italic text-2xl font-normal text-[#F1F5F9] truncate leading-tight"
              >
                Official Board Books &amp; Past Papers Hub
              </h2>
              <p className="text-xs text-[#94A3B8] truncate">
                Verified government &amp; board repositories for NCERT textbooks, PYQs, and marking schemes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.08] cursor-pointer shrink-0 transition-colors"
            aria-label="Close Official Hub"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto studio-scroll p-6 space-y-5">
          {/* Active Selection Prescribed Textbook Summary */}
          <div className="rounded-2xl bg-[#141926] border border-[#B8893A]/35 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-light)]">
                <BookOpen className="w-3.5 h-3.5" />
                Active Selection · {activeBoard} · Class {activeClassLevel} · {subjectName}
              </span>
              <span className="hw-mono text-[11px] text-[#94A3B8] tabular-nums">
                {curriculum.chapters.length} syllabus units indexed
              </span>
            </div>
            <div className="text-xs text-[#F1F5F9] leading-relaxed">
              <span className="text-[#94A3B8]">Prescribed Textbook(s): </span>
              <span className="font-semibold text-[#F1F5F9]">{curriculum.textbooks.join(' · ')}</span>
            </div>
          </div>

          {/* Category Filters */}
          <SpringPillTabs<ArchiveFilter>
            ariaLabel="Archive category filters"
            value={filter}
            onChange={setFilter}
            className="rounded-xl"
            tabClassName="px-3 py-1.5 text-xs rounded-lg"
            items={[
              { id: 'all', label: 'All Official Portals' },
              { id: 'textbooks', label: 'Textbooks' },
              { id: 'sample_papers', label: 'Sample & Past Papers' },
              { id: 'question_bank', label: 'Question Banks' },
              { id: 'portal', label: 'DIKSHA Portal' },
            ]}
          />

          {/* Official Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredLinks.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="group rounded-2xl bg-[#141926] border border-white/[0.08] hover:border-[#B8893A]/60 hover:shadow-md p-4 flex flex-col justify-between gap-3 transition-all duration-200"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-[#050507] text-[var(--accent-light)] border border-[#B8893A]/30">
                      {item.category === 'textbooks' ? (
                        <BookOpen className="w-3 h-3" />
                      ) : item.category === 'sample_papers' ? (
                        <FileCheck2 className="w-3 h-3" />
                      ) : (
                        <Layers className="w-3 h-3" />
                      )}
                      {item.boardTag}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[var(--accent-light)] transition-colors shrink-0" />
                  </div>
                  <h3 className="text-xs font-semibold text-[#F1F5F9] group-hover:text-[var(--accent-light)] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>

                <div className="text-[11px] hw-mono font-medium text-emerald-300 truncate">
                  {item.url.replace(/^https?:\/\//, '')}
                </div>
              </a>
            ))}
          </div>

          <p className="text-[11px] text-[#94A3B8] leading-relaxed">
            Tip: Download any chapter PDF from NCERT / Balbharati / CISCE, or paste a chapter URL inside the Builder&apos;s Notes Parser or AI Mode to generate a question paper directly from it.
          </p>
        </div>
      </div>
    </div>
  );
};
