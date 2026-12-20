import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, BookOpen, FileUp, Printer, Sparkles } from 'lucide-react';
import type { WorkspaceMode } from '../types/exam';

gsap.registerPlugin(ScrollTrigger);

export interface WorkflowActionPayload {
  workspaceMode: WorkspaceMode;
  triggerPrint?: boolean;
}

interface WorkflowStepsSectionProps {
  onLaunchWorkflowStep: (action: WorkflowActionPayload) => void;
}

interface WorkflowStep {
  num: string;
  title: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  action: WorkflowActionPayload;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    num: '01.',
    title: 'Upload Multiple PDFs, DOCX, Photos, or eBook Links',
    summary:
      'Attach several textbook chapters or handwritten register pages at once (.pdf, .docx, .txt, .md, .jpg, .png, .webp) — or paste any public NCERT or eBook URL to fetch clean text incrementally.',
    highlights: [
      'Multi-file PDF, DOCX & image extraction',
      'CORS-safe eBook & NCERT URL fetch',
      'Removable chips with word/page counts',
    ],
    ctaLabel: 'Open Multi-Source Importer',
    action: { workspaceMode: 'exam' },
  },
  {
    num: '02.',
    title: 'Generate with Your Free Gemini 2.5 Flash Key',
    summary:
      'Paste a free Google AI Studio key once (stored strictly in your browser) to merge all attached chapters, photos, and links into authentic exam papers, visual lesson plans, or Daily Update sheets.',
    highlights: [
      'Direct BYOK Gemini 2.5 Flash calls',
      'Board-aligned Section A–D rubrics',
      'Visual Lesson Plan with SVG Mind Map',
    ],
    ctaLabel: 'Launch Visual Lesson Planner',
    action: { workspaceMode: 'lesson' },
  },
  {
    num: '03.',
    title: 'Edit Inline & Export Crisp Multi-Page A4 PDF',
    summary:
      'Click any heading, question, mark badge, journal entry table, or marking scheme step directly on the A4 preview to refine wording. Export break-safe black-and-white A4 PDFs or Word-ready copies.',
    highlights: [
      'Live inline click-to-edit A4 canvas',
      'Break-safe @media print pagination',
      'One-click Multi-Page PDF & Word copy',
    ],
    ctaLabel: 'Open Live A4 Paper Studio',
    action: { workspaceMode: 'exam' },
  },
];

export const WorkflowStepsSection: React.FC<WorkflowStepsSectionProps> = ({
  onLaunchWorkflowStep,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const stepCardsRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const el = stepCardsRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('.workflow-step-trigger'),
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const activeStep = WORKFLOW_STEPS[activeIdx];

  return (
    <section
      ref={sectionRef}
      className="no-print relative z-10 py-20 px-5 sm:px-8 lg:px-12 border-b border-white/[0.08]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="font-mono text-xs font-medium tracking-wider accent-text uppercase">
            Three-Step Classroom Workflow
          </p>
          <h2 className="font-editorial text-4xl sm:text-5xl font-normal tracking-tight text-slate-50 leading-[1.06]">
            From chapter notes to print desk in three moves.
          </h2>
        </div>

        {/* 3-Step Horizontal Process Tabs */}
        <div
          ref={stepCardsRef}
          className="relative grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
          role="tablist"
          aria-label="Workflow numeral steps"
        >
          {WORKFLOW_STEPS.map((step, idx) => {
            const active = activeIdx === idx;
            return (
              <button
                key={step.num}
                type="button"
                role="tab"
                data-spotlight=""
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`workflow-step-trigger spotlight-card relative text-left rounded-2xl p-6 transition-all duration-300 ease-out cursor-pointer overflow-hidden hover:-translate-y-0.5 active:scale-[0.98] ${
                  active
                    ? 'border-indigo-500/60 -translate-y-1 shadow-[0_18px_40px_-20px_rgba(79,70,229,0.45)]'
                    : ''
                }`}
              >
                {/* Shared-style active top rule */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] transition-opacity duration-300 z-10 ${
                    active ? 'bg-[#6366F1] opacity-100' : 'bg-white/10 opacity-0'
                  }`}
                />
                <div className="relative z-10 flex items-center justify-between mb-3">
                  <span
                    className={`font-mono text-xl font-semibold tabular-nums transition-colors ${
                      active ? 'text-indigo-300' : 'text-slate-500'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {active ? 'Selected' : 'Inspect step'}
                  </span>
                </div>
                <h3 className="relative z-10 font-display text-base sm:text-lg font-bold text-slate-100 leading-snug">
                  {step.title}
                </h3>
              </button>
            );
          })}
        </div>

        {/* Active Step Blueprint Detail Strip */}
        <div
          key={activeStep.num}
          data-spotlight=""
          className="spotlight-card rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-all duration-300 ease-out animate-modal-in"
        >
          <div className="relative z-10 space-y-4 max-w-3xl">
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="font-mono font-bold text-indigo-300 tabular-nums">
                Step {activeStep.num}
              </span>
              <span aria-hidden="true">·</span>
              <span>Interactive Studio Blueprint</span>
            </div>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {activeStep.summary}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400 pt-1">
              {activeStep.highlights.map((h, i) => (
                <React.Fragment key={h}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{h}</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onLaunchWorkflowStep(activeStep.action)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl accent-btn-primary text-white font-semibold text-xs sm:text-sm hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              {activeIdx === 0 ? (
                <FileUp className="w-4 h-4" />
              ) : activeIdx === 1 ? (
                <BookOpen className="w-4 h-4" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              <span>{activeStep.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {activeIdx === 1 && (
              <button
                type="button"
                onClick={() => onLaunchWorkflowStep({ workspaceMode: 'exam' })}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-white/[0.12] bg-[#070A11]/50 text-slate-100 text-xs sm:text-sm font-medium hover:border-indigo-400/50 hover:bg-white/[0.04] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 accent-text" />
                <span>Open Exam Studio</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
