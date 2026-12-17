import React, { useState } from 'react';
import {
  ArrowDownRight,
  Database,
  FileText,
  Languages,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { PaperLanguage } from '../types/exam';

interface HeroSectionProps {
  onJumpToStudio: () => void;
  onJumpToLibrary: () => void;
  onSelectLanguageAndOpen: (lang: PaperLanguage) => void;
  savedPaperCount: number;
  savedQuestionCount: number;
}

const MINI_PREVIEWS: Record<
  'en' | 'hi' | 'mr',
  {
    board: string;
    school: string;
    exam: string;
    meta: string;
    section: string;
    q1: string;
    opts: string[];
    q2: string;
    ans: string;
  }
> = {
  en: {
    board: 'CBSE · 2026–27',
    school: 'Vidya Mandir Public School',
    exam: 'Mid-Term Examination · Class 7',
    meta: 'Science · 1½ Hours · 40 Marks',
    section: 'Section A — Objective Questions',
    q1: 'Which green pigment in leaves traps sunlight for photosynthesis?',
    opts: ['(a) Haemoglobin', '(b) Chlorophyll', '(c) Melanin', '(d) Insulin'],
    q2: 'State two functions of stomata in a green leaf.',
    ans: 'Ans: (b) Chlorophyll · Gas exchange & transpiration',
  },
  hi: {
    board: 'CBSE · 2026–27',
    school: 'विद्या मंदिर पब्लिक स्कूल',
    exam: 'प्रथम सत्र परीक्षा · कक्षा 7',
    meta: 'विज्ञान · 1½ घंटे · 40 अंक',
    section: 'खंड अ — वस्तुनिष्ठ प्रश्न',
    q1: 'पत्तियों में पाया जाने वाला कौन-सा हरा वर्णक प्रकाश-संश्लेषण में सहायक है?',
    opts: ['(अ) हीमोग्लोबिन', '(ब) क्लोरोफिल', '(क) मेलानिन', '(ड) इंसुलिन'],
    q2: 'रंध्र (स्टोमेटा) के दो प्रमुख कार्य लिखिए।',
    ans: 'उत्तर: (ब) क्लोरोफिल · गैसों का आदान-प्रदान एवं वाष्पोत्सर्जन',
  },
  mr: {
    board: 'Maharashtra Board · 2026–27',
    school: 'विद्या मंदिर पब्लिक स्कूल',
    exam: 'प्रथम सत्र परीक्षा · इयत्ता 7',
    meta: 'विज्ञान · 1½ तास · 40 गुण',
    section: 'विभाग अ — वस्तुनिष्ठ प्रश्न',
    q1: 'पानांमध्ये आढळणारे कोणते हिरवे रंगद्रव्य प्रकाशसंश्लेषण करते?',
    opts: ['(अ) हिमोग्लोबिन', '(ब) हरितद्रव्य', '(क) मेलॅनिन', '(ड) इन्सुलिन'],
    q2: 'पर्णरंध्रांची दोन प्रमुख कार्ये लिहा.',
    ans: 'उत्तर: (ब) हरितद्रव्य · वायूंची देवाणघेवाण व बाष्पोत्सर्जन',
  },
};

function handleBentoMouseMove(e: React.MouseEvent<HTMLDivElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  e.currentTarget.style.setProperty('--mouse-x', `${x}%`);
  e.currentTarget.style.setProperty('--mouse-y', `${y}%`);
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onJumpToStudio,
  onJumpToLibrary,
  onSelectLanguageAndOpen,
  savedPaperCount,
  savedQuestionCount,
}) => {
  const [previewLang, setPreviewLang] = useState<'en' | 'hi' | 'mr'>('en');
  const active = MINI_PREVIEWS[previewLang];

  return (
    <section
      id="overview"
      className="no-print relative overflow-hidden pt-24 pb-[120px] px-5 sm:px-8 lg:px-12 border-b border-white/[0.08]"
    >
      {/* Subtle architectural amber ambience behind hero right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[640px] h-[640px] rounded-full opacity-[0.07]"
        style={{ background: 'radial-gradient(circle, #EAB308 0%, transparent 68%)' }}
      />

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* 60% Asymmetric Value Proposition */}
        <div className="lg:col-span-7 space-y-8">
          <p className="text-xs font-medium tracking-wider text-[#A1A1AA] uppercase">
            CBSE · ICSE · Maharashtra State Board
          </p>

          <h1 className="hero-h1 font-bold text-[#F4F4F5]">
            Exam papers, typeset in seconds.
          </h1>

          <p className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-2xl">
            Built for Indian school teachers who need print-ready question papers and marking schemes without waiting on API keys. Paste chapter notes in English, Hindi, or Marathi—or shuffle from the curated bank—and export crisp A4 PDFs with zero broken page breaks.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onJumpToStudio}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#EAB308] text-[#0A0A0B] font-semibold text-sm hover:bg-yellow-400 transition-all duration-300 ease-out hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              Open Exam Studio
              <ArrowDownRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onJumpToLibrary}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/[0.14] text-[#F4F4F5] font-medium text-sm hover:border-white/30 hover:bg-white/[0.04] transition-all duration-300 ease-out cursor-pointer whitespace-nowrap"
            >
              Browse Saved Library
            </button>
          </div>

          <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A1A1AA] tabular-nums">
            <span>Zero API key required</span>
            <span aria-hidden="true">·</span>
            <span>English, हिंदी, मराठी &amp; Bilingual</span>
            <span aria-hidden="true">·</span>
            <span>{savedPaperCount} saved papers</span>
            <span aria-hidden="true">·</span>
            <span>{savedQuestionCount} questions in your bank</span>
          </div>
        </div>

        {/* 40% Interactive Live Mini Exam Paper Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#141416] border border-white/[0.08] p-4 sm:p-5 transition-all duration-300 ease-out hover:border-white/15">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A0A0B] border border-white/[0.08]">
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'hi', label: 'हिंदी' },
                    { id: 'mr', label: 'मराठी' },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setPreviewLang(l.id)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all duration-300 ease-out cursor-pointer whitespace-nowrap ${
                      previewLang === l.id
                        ? 'bg-[#EAB308] text-[#0A0A0B]'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onSelectLanguageAndOpen(previewLang)}
                className="text-xs font-medium text-[#EAB308] hover:underline whitespace-nowrap cursor-pointer"
              >
                Use in Studio →
              </button>
            </div>

            {/* Crisp miniature white A4 sheet */}
            <div className="bg-white text-[#1E293B] rounded-lg p-5 sm:p-6 shadow-2xl paper-serif transition-all duration-300 ease-out">
              <div className="border-[1.25px] border-[#1E293B] p-0.5 mb-4">
                <div className="border-[0.75px] border-[#1E293B] px-3 py-2.5 text-center">
                  <div className="text-[10px] font-sans text-slate-500 tracking-wide">
                    {active.board}
                  </div>
                  <div
                    className={`text-base font-bold text-[#1E293B] mt-0.5 ${
                      previewLang !== 'en' ? 'devanagari-text' : ''
                    }`}
                  >
                    {active.school}
                  </div>
                  <div className="text-xs font-semibold text-slate-700 mt-0.5">
                    {active.exam}
                  </div>
                  <div className="text-[11px] font-sans text-slate-600 mt-1.5 pt-1.5 border-t border-slate-300 tabular-nums">
                    {active.meta}
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs leading-relaxed">
                <div className="font-sans font-bold text-[#1E293B] border-b border-slate-300 pb-1">
                  {active.section}
                </div>
                <div className={previewLang !== 'en' ? 'devanagari-text' : ''}>
                  <p className="font-medium text-[#1E293B]">
                    <span className="font-sans font-bold mr-1.5">1.</span>
                    {active.q1}
                  </p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-1.5 pl-4 text-[11px] text-slate-700">
                    {active.opts.map((o) => (
                      <span key={o}>{o}</span>
                    ))}
                  </div>
                </div>
                <div
                  className={`pt-2 border-t border-dashed border-slate-200 ${
                    previewLang !== 'en' ? 'devanagari-text' : ''
                  }`}
                >
                  <p className="font-medium text-[#1E293B]">
                    <span className="font-sans font-bold mr-1.5">2.</span>
                    {active.q2}
                  </p>
                </div>
                <div className="mt-2 px-3 py-2 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-sans text-emerald-900">
                  {active.ans}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

interface BentoFeaturesProps {
  onJumpToStudio: () => void;
  onOpenSettings: (tab: 'ai' | 'cloud') => void;
}

export const BentoFeatures: React.FC<BentoFeaturesProps> = ({
  onJumpToStudio,
  onOpenSettings,
}) => {
  return (
    <section
      id="capabilities"
      className="no-print py-[120px] px-5 sm:px-8 lg:px-12 border-b border-white/[0.08]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-14 space-y-3">
          <p className="text-xs font-medium tracking-wider text-[#EAB308] uppercase">
            Built for Classroom Speed
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F4F4F5]">
            Everything a department needs on exam week.
          </h2>
          <p className="text-base text-[#A1A1AA] leading-relaxed">
            Designed around how teachers actually prepare question papers across CBSE, ICSE, and Maharashtra State Board timetables.
          </p>
        </div>

        {/* 3-Column Bento Grid with varying spans */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Card 1 — Wide (col-span-2) */}
          <div
            onMouseMove={handleBentoMouseMove}
            className="bento-card rounded-2xl p-8 lg:col-span-2 flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <FileText className="w-5 h-5 text-[#EAB308] mb-5" />
              <h3 className="font-display text-2xl font-bold text-[#F4F4F5] mb-3">
                Instant Zero-Key Dual Engine
              </h3>
              <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed max-w-xl">
                Paste any chapter paragraph in English, Hindi (with Devanagari danda <span className="text-[#F4F4F5]">।</span>), or Marathi and synthesize MCQs, Fill-in-the-Blanks, True/False, Short and Long Answer questions with an auto-matched Answer Key locally—zero latency, zero API key required.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-[#A1A1AA]">
                Notes Parser · Curated Class 5–10 Bank · Manual Builder
              </span>
              <button
                type="button"
                onClick={onJumpToStudio}
                className="text-[#EAB308] font-medium hover:underline cursor-pointer"
              >
                Launch Instant Mode →
              </button>
            </div>
          </div>

          {/* Card 2 — Narrow (col-span-1) */}
          <div
            onMouseMove={handleBentoMouseMove}
            className="bento-card rounded-2xl p-8 flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <Languages className="w-5 h-5 text-[#EAB308] mb-5" />
              <h3 className="font-display text-xl font-bold text-[#F4F4F5] mb-3">
                English, हिंदी, मराठी &amp; Bilingual
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Authentic Noto Serif Devanagari rendering for headers, general instructions, section names, options (अ, ब, क, ड), and internal choices (अथवा / किंवा).
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-white/[0.08] text-xs text-[#A1A1AA]">
              Switch languages live in 1 click
            </div>
          </div>

          {/* Card 3 — Narrow (col-span-1) */}
          <div
            onMouseMove={handleBentoMouseMove}
            className="bento-card rounded-2xl p-8 flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <Printer className="w-5 h-5 text-[#EAB308] mb-5" />
              <h3 className="font-display text-xl font-bold text-[#F4F4F5] mb-3">
                Break-Safe A4 PDF Export
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Section headings stay pinned to their first question, while options, OR blocks, and marking schemes never split awkwardly across pages.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-white/[0.08] text-xs text-[#A1A1AA]">
              Single Copy · Combined Paper + Key PDF
            </div>
          </div>

          {/* Card 4 — Wide (col-span-2) */}
          <div
            onMouseMove={handleBentoMouseMove}
            className="bento-card rounded-2xl p-8 lg:col-span-2 flex flex-col justify-between min-h-[260px]"
          >
            <div>
              <Database className="w-5 h-5 text-[#EAB308] mb-5" />
              <h3 className="font-display text-2xl font-bold text-[#F4F4F5] mb-3">
                Persistent IndexedDB Library &amp; Optional Cloud Sync
              </h3>
              <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed max-w-xl">
                Every paper and edited question automatically saves into your browser database with search, class/subject filters, duplication, and 1-click question reuse. Export or restore the entire bank as a portable <span className="text-[#F4F4F5]">.json</span> backup—or connect your free Supabase project to sync across phone, home laptop, and school PC.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-[#A1A1AA]">
                IndexedDB Local-First · JSON Backup · Supabase PostgREST
              </span>
              <button
                type="button"
                onClick={() => onOpenSettings('cloud')}
                className="text-[#EAB308] font-medium hover:underline cursor-pointer"
              >
                Configure Backup &amp; Sync →
              </button>
            </div>
          </div>

          {/* Card 5 — Wide-ish 2/3 or balanced 3/3 */}
          <div
            onMouseMove={handleBentoMouseMove}
            className="bento-card rounded-2xl p-8 lg:col-span-2 flex flex-col justify-between min-h-[220px]"
          >
            <div>
              <Sparkles className="w-5 h-5 text-[#EAB308] mb-5" />
              <h3 className="font-display text-2xl font-bold text-[#F4F4F5] mb-3">
                Optional AI Generation (Gemini or OpenAI-Compatible)
              </h3>
              <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed max-w-xl">
                Bring a free Google AI Studio key—or point to OpenRouter, Groq, or any custom endpoint—to turn a chapter title, textbook photo, or PDF into a board-aligned paper with step-by-step marking rubrics in any supported script.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-white/[0.08] flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">
                Default Gemini 2.5 Flash · Image &amp; PDF input
              </span>
              <button
                type="button"
                onClick={() => onOpenSettings('ai')}
                className="text-[#EAB308] font-medium hover:underline cursor-pointer"
              >
                Open AI Settings →
              </button>
            </div>
          </div>

          {/* Card 6 — Narrow */}
          <div
            onMouseMove={handleBentoMouseMove}
            className="bento-card rounded-2xl p-8 flex flex-col justify-between min-h-[220px]"
          >
            <div>
              <ShieldCheck className="w-5 h-5 text-[#EAB308] mb-5" />
              <h3 className="font-display text-xl font-bold text-[#F4F4F5] mb-3">
                Inline Editing &amp; Blueprint Control
              </h3>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Click directly on any heading, question, option, or answer on the live A4 sheet. Apply 15M, 20M, 40M, or 80M presets and swap single questions without losing edits.
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-white/[0.08] text-xs text-[#A1A1AA]">
              Auto-calculated maximum marks
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
