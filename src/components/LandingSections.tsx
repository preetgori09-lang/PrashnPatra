import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowDown,
  BookOpen,
  Database,
  FileText,
  Languages,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { PaperLanguage } from '../types/exam';
import { SpringPillTabs } from './SpringPillTabs';

interface HeroSectionProps {
  onJumpToStudio: () => void;
  onJumpToLibrary: () => void;
  onSelectLanguageAndOpen: (lang: PaperLanguage) => void;
  onSelectAccountancyPreset: () => void;
  onJumpToLessonPlanner: () => void;
  savedPaperCount: number;
  savedQuestionCount: number;
}

type HeroPreviewKey = 'en' | 'hi' | 'mr' | 'cbse12';

const MINI_PREVIEWS: Record<
  HeroPreviewKey,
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
    tablePreview?: { headers: string[]; row: string[] };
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
  cbse12: {
    board: 'CBSE NCERT Pattern · 2026–27',
    school: 'Vidya Mandir Senior Secondary',
    exam: 'Pre-Board Examination · Class 12',
    meta: 'Accountancy (055) · 3 Hours · 80 Marks',
    section: 'Section A (1M) & Section D (6M Journal)',
    q1: 'Assertion (A): Sacrificing ratio is calculated on admission of a partner. Reason (R): Incoming partner compensates old partners for goodwill.',
    opts: ['(a) Both A & R true, R explains A', '(b) Both true, R not explanation', '(c) A true, R false', '(d) A false, R true'],
    q2: 'Pass Journal Entry for ₹24,000 goodwill brought in cash by new partner:',
    tablePreview: {
      headers: ['Particulars', 'Dr. (₹)', 'Cr. (₹)'],
      row: ['Cash A/c …Dr. / To Premium for Goodwill', '24,000', '24,000'],
    },
    ans: 'Marking Scheme: 1M Narration + 2M Ratio + 3M Ledger Posting',
  },
};

const HERO_HEADLINE_WORDS = [
  'PrashnPatra',
  '—',
  'Board-Ready',
  'Exam',
  'Papers',
  '&',
  'Visual',
  'Lesson',
  'Plans',
  'in',
  '30',
  'Seconds',
];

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
  onSelectAccountancyPreset,
  onJumpToLessonPlanner,
  savedPaperCount,
  savedQuestionCount,
}) => {
  const [previewLang, setPreviewLang] = useState<HeroPreviewKey>('en');
  const heroRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subCopyRef = useRef<HTMLDivElement>(null);
  const active = MINI_PREVIEWS[previewLang];

  useEffect(() => {
    const headline = headlineRef.current;
    if (!headline) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const words = headline.querySelectorAll('.kinetic-word');
      gsap.fromTo(
        words,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      if (subCopyRef.current) {
        gsap.fromTo(
          subCopyRef.current,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            delay: 0.25,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const handleUseInStudio = () => {
    if (previewLang === 'cbse12') {
      onSelectAccountancyPreset();
    } else {
      onSelectLanguageAndOpen(previewLang);
    }
  };

  return (
    <section
      id="overview"
      ref={heroRef}
      className="no-print relative overflow-hidden pt-20 pb-24 px-5 sm:px-8 lg:px-12 border-b border-[#8fd5f1]/16"
    >
      <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* 60% Asymmetric Value Proposition with Kinetic Typography */}
        <div className="lg:col-span-7 space-y-7">
          {/* BYOK Gemini 2.5 Flash & Local Storage Indicator */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#13284c]/90 backdrop-blur-xl border border-white/[0.1] text-xs font-semibold text-slate-200">
              <Sparkles className="w-3.5 h-3.5 accent-text" />
              BYOK Gemini 2.5 Flash · 100% Local IndexedDB
            </span>
            <span className="font-mono text-[11px] font-medium text-slate-400 tracking-wide">
              CBSE Classes 1–12 · ICSE · State Boards
            </span>
          </div>

          {/* Kinetic Display Headline */}
          <h1 ref={headlineRef} className="hero-h1 font-normal text-slate-50">
            {HERO_HEADLINE_WORDS.map((word, idx) => (
              <React.Fragment key={`${word}-${idx}`}>
                <span
                  className={`kinetic-word inline-block ${
                    word === 'PrashnPatra'
                      ? 'italic accent-text'
                      : word === '30' || word === 'Seconds'
                        ? 'text-white'
                        : ''
                  }`}
                >
                  {word}
                </span>
                {idx < HERO_HEADLINE_WORDS.length - 1 && ' '}
              </React.Fragment>
            ))}
          </h1>

          <div ref={subCopyRef} className="space-y-7">
            <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-2xl">
              Craft authentic CBSE, ICSE, and State Board question papers, upload multiple PDFs, DOCX, images, or NCERT eBook links, and generate multi-page visual lesson plans — powered by your own free Google Gemini 2.5 Flash API key with 100% browser-local storage.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onJumpToStudio}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl accent-btn-primary font-semibold text-sm hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <span>Launch Exam &amp; Lesson Studio</span>
                <ArrowDown className="w-4 h-4" />
              </button>

              <button
                type="button"
                data-spotlight=""
                onClick={onJumpToLessonPlanner}
                className="spotlight-card inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-slate-100 font-medium text-sm transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 accent-text relative z-10" />
                <span className="relative z-10">Visual Lesson Planner</span>
              </button>

              <button
                type="button"
                onClick={onJumpToLibrary}
                className="text-sm font-medium text-slate-400 hover:text-white underline-offset-4 hover:underline transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap px-2 py-2"
              >
                Saved Library (<span className="font-mono">{savedPaperCount}</span>)
              </button>
            </div>

            <div className="pt-4 border-t border-[#8fd5f1]/16 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 tabular-nums">
              <span>English, हिंदी, मराठी &amp; Bilingual</span>
              <span aria-hidden="true">·</span>
              <span>PDF, DOCX, Image &amp; eBook URL Import</span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono text-slate-300">{savedPaperCount}</span> saved papers
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono text-slate-300">{savedQuestionCount}</span> questions in bank
              </span>
            </div>
          </div>
        </div>

        {/* 40% Interactive Live Mini Exam Paper Preview */}
        <div className="lg:col-span-5">
          <div
            data-spotlight=""
            className="spotlight-card rounded-2xl p-4 sm:p-5 transition-all duration-300 ease-out"
          >
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4">
              <SpringPillTabs<HeroPreviewKey>
                ariaLabel="Hero preview language"
                value={previewLang}
                onChange={setPreviewLang}
                className="rounded-xl"
                tabClassName="px-2.5 py-1 text-xs rounded-lg"
                items={[
                  { id: 'en', label: 'EN' },
                  { id: 'hi', label: 'हिंदी' },
                  { id: 'mr', label: 'मराठी' },
                  { id: 'cbse12', label: 'XII Acc' },
                ]}
              />
              <button
                type="button"
                onClick={handleUseInStudio}
                className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 hover:underline whitespace-nowrap cursor-pointer transition-colors"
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
                      previewLang === 'hi' || previewLang === 'mr' ? 'devanagari-text' : ''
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
                <div className={previewLang === 'hi' || previewLang === 'mr' ? 'devanagari-text' : ''}>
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
                    previewLang === 'hi' || previewLang === 'mr' ? 'devanagari-text' : ''
                  }`}
                >
                  <p className="font-medium text-[#1E293B]">
                    <span className="font-sans font-bold mr-1.5">2.</span>
                    {active.q2}
                  </p>
                  {active.tablePreview && (
                    <table className="w-full border-collapse text-[10px] font-sans mt-2 tabular-nums">
                      <thead>
                        <tr className="bg-slate-100">
                          {active.tablePreview.headers.map((h) => (
                            <th key={h} className="border border-slate-400 px-2 py-1 text-left">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          {active.tablePreview.row.map((c, i) => (
                            <td key={i} className="border border-slate-300 px-2 py-1">
                              {c}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  )}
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
  onJumpToLessonPlanner: () => void;
  onOpenSettings: (tab: 'ai' | 'cloud') => void;
}

export const BentoFeatures: React.FC<BentoFeaturesProps> = ({
  onJumpToStudio,
  onJumpToLessonPlanner,
  onOpenSettings,
}) => {
  return (
    <section
      id="capabilities"
      className="no-print relative z-10 py-20 px-5 sm:px-8 lg:px-12 border-b border-[#8fd5f1]/16"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-14 space-y-3">
          <p className="font-mono text-xs font-medium tracking-wider accent-text uppercase">
            Built for Classroom Speed
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight text-slate-50 leading-[1.06]">
            Everything a department needs on exam week.
          </h2>
          <p className="text-base text-slate-400 leading-relaxed">
            Engineered around Indian school timetables from Class 1 through Class 12 Commerce &amp; Science — powered by your own free Gemini 2.5 Flash key with zero subscriptions.
          </p>
        </div>

        {/* 3-Column Bento Grid with varying spans */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Card 1 — Wide (col-span-2) */}
          <div
            data-spotlight=""
            onMouseMove={handleBentoMouseMove}
            className="bento-card spotlight-card rounded-2xl p-8 lg:col-span-2 flex flex-col justify-between min-h-[250px]"
          >
            <div className="relative z-10">
              <FileText className="w-5 h-5 text-indigo-400 mb-5" />
              <h3 className="font-display text-2xl font-bold text-slate-100 mb-3">
                CBSE Classes 1–12 + Accountancy &amp; Economics Tables
              </h3>
              <p className="text-sm sm:text-[15px] text-slate-400 leading-relaxed max-w-xl">
                Includes full 80-mark CBSE Class 11–12 Accountancy &amp; Economics banks with Assertion–Reason, Case-Based questions, 6M internal OR choices, and bordered Journal Entries, T-Accounts, Balance Sheets, and Economics schedules.
              </p>
            </div>
            <div className="relative z-10 pt-6 mt-6 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-slate-400">
                Upload .pdf, .docx, .txt, images or fetch eBook links
              </span>
              <button
                type="button"
                onClick={onJumpToStudio}
                className="text-indigo-300 hover:text-indigo-200 font-semibold hover:underline cursor-pointer"
              >
                Launch Exam Studio →
              </button>
            </div>
          </div>

          {/* Card 2 — Narrow (col-span-1) */}
          <div
            data-spotlight=""
            onMouseMove={handleBentoMouseMove}
            className="bento-card spotlight-card rounded-2xl p-8 flex flex-col justify-between min-h-[250px]"
          >
            <div className="relative z-10">
              <Languages className="w-5 h-5 text-indigo-400 mb-5" />
              <h3 className="font-display text-xl font-bold text-slate-100 mb-3">
                English, हिंदी, मराठी &amp; Bilingual
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Authentic Noto Serif Devanagari rendering for headers, general instructions, section names, options (अ, ब, क, ड), and internal choices (अथवा / किंवा).
              </p>
            </div>
            <div className="relative z-10 pt-6 mt-6 border-t border-[#8fd5f1]/16 text-xs text-slate-400">
              Switch languages live in 1 click
            </div>
          </div>

          {/* Card 3 — Narrow (col-span-1) */}
          <div
            data-spotlight=""
            onMouseMove={handleBentoMouseMove}
            className="bento-card spotlight-card rounded-2xl p-8 flex flex-col justify-between min-h-[250px]"
          >
            <div className="relative z-10">
              <BookOpen className="w-5 h-5 text-indigo-400 mb-5" />
              <h3 className="font-display text-xl font-bold text-slate-100 mb-3">
                Visual Multi-Page Lesson Planner
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generate period-by-period timelines, SVG concept mind maps, T-Account/formula blackboard boxes, and HOD sign-off sheets—plus convert any lesson straight into a worksheet.
              </p>
            </div>
            <div className="relative z-10 pt-6 mt-6 border-t border-[#8fd5f1]/16 text-xs">
              <button
                type="button"
                onClick={onJumpToLessonPlanner}
                className="text-indigo-300 hover:text-indigo-200 font-semibold hover:underline cursor-pointer"
              >
                Open Lesson Planner →
              </button>
            </div>
          </div>

          {/* Card 4 — Wide (col-span-2) */}
          <div
            data-spotlight=""
            onMouseMove={handleBentoMouseMove}
            className="bento-card spotlight-card rounded-2xl p-8 lg:col-span-2 flex flex-col justify-between min-h-[250px]"
          >
            <div className="relative z-10">
              <Database className="w-5 h-5 text-indigo-400 mb-5" />
              <h3 className="font-display text-2xl font-bold text-slate-100 mb-3">
                Persistent IndexedDB Library &amp; Optional Cloud Sync
              </h3>
              <p className="text-sm sm:text-[15px] text-slate-400 leading-relaxed max-w-xl">
                Every paper and edited question automatically saves into your browser database with search, class/subject filters, duplication, and 1-click question reuse. Export or restore as a portable <span className="font-mono text-slate-200">.json</span> backup—or connect free Supabase sync across phone and school PC.
              </p>
            </div>
            <div className="relative z-10 pt-6 mt-6 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-slate-400">
                IndexedDB Local-First · JSON Backup · Supabase PostgREST
              </span>
              <button
                type="button"
                onClick={() => onOpenSettings('cloud')}
                className="text-indigo-300 hover:text-indigo-200 font-semibold hover:underline cursor-pointer"
              >
                Configure Backup &amp; Sync →
              </button>
            </div>
          </div>

          {/* Card 5 — Wide (col-span-2) */}
          <div
            data-spotlight=""
            onMouseMove={handleBentoMouseMove}
            className="bento-card spotlight-card rounded-2xl p-8 lg:col-span-2 flex flex-col justify-between min-h-[220px]"
          >
            <div className="relative z-10">
              <Sparkles className="w-5 h-5 text-indigo-400 mb-5" />
              <h3 className="font-display text-2xl font-bold text-slate-100 mb-3">
                Bring Your Own Free Gemini 2.5 Flash Key
              </h3>
              <p className="text-sm sm:text-[15px] text-slate-400 leading-relaxed max-w-xl">
                Connect a free Google AI Studio key — or OpenRouter, Groq, or any custom endpoint — to turn multiple chapters, textbook photos, PDFs, DOCX files, or eBook links into board-aligned papers and lesson plans.
              </p>
            </div>
            <div className="relative z-10 pt-6 mt-6 border-t border-[#8fd5f1]/16 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Gemini 2.5 Flash · Multi-File, Vision &amp; eBook URLs
              </span>
              <button
                type="button"
                onClick={() => onOpenSettings('ai')}
                className="text-indigo-300 hover:text-indigo-200 font-semibold hover:underline cursor-pointer"
              >
                Open AI Settings →
              </button>
            </div>
          </div>

          {/* Card 6 — Narrow */}
          <div
            data-spotlight=""
            onMouseMove={handleBentoMouseMove}
            className="bento-card spotlight-card rounded-2xl p-8 flex flex-col justify-between min-h-[220px]"
          >
            <div className="relative z-10">
              <Printer className="w-5 h-5 text-indigo-400 mb-5" />
              <h3 className="font-display text-xl font-bold text-slate-100 mb-3">
                Break-Safe A4 PDF &amp; Inline Edit
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Click directly on any question, table, or rubric on the live sheet to edit. Section headings stay pinned and marking schemes never split awkwardly on print.
              </p>
            </div>
            <div className="relative z-10 pt-6 mt-6 border-t border-[#8fd5f1]/16 flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Single Copy · Combined Paper + Key</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
