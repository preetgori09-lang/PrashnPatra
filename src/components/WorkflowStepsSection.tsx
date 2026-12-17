import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, BookOpen, FileUp, Printer, Sparkles } from 'lucide-react';
import type { EngineMode, InstantSourceTab, WorkspaceMode } from '../types/exam';

gsap.registerPlugin(ScrollTrigger);

export interface WorkflowActionPayload {
  workspaceMode: WorkspaceMode;
  engineMode?: EngineMode;
  instantTab?: InstantSourceTab;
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
    title: 'Paste Notes, Upload PDF/DOCX, or Drop an eBook Link',
    summary:
      'Feed raw chapter notes in English, Hindi (with । danda), or Marathi, upload .pdf, .docx, .txt, or textbook page images directly in your browser, or fetch clean chapter text from any public NCERT or eBook URL.',
    highlights: [
      'Client-side PDF & DOCX extraction',
      'Image attachment for Gemini Vision',
      'One-click eBook & NCERT URL fetch',
    ],
    ctaLabel: 'Open Reference & Notes Importer',
    action: { workspaceMode: 'exam', engineMode: 'instant', instantTab: 'notes' },
  },
  {
    num: '02.',
    title: 'Auto-Generate Paper or Visual Lesson Plan (With or Without AI)',
    summary:
      'Run 100% locally with zero API keys using curated CBSE Class 1–12 banks (including Class 11–12 Accountancy & Economics) and the Instant Notes Parser—or plug in Gemini / OpenAI-compatible keys for custom generation.',
    highlights: [
      'Zero-Key Instant Mode & Curated Bank',
      'Optional Gemini / OpenAI-Compatible AI',
      'Visual Lesson Plan with SVG Mind Map',
    ],
    ctaLabel: 'Launch Visual Lesson Planner',
    action: { workspaceMode: 'lesson' },
  },
  {
    num: '03.',
    title: 'Edit Inline & Export Crisp Multi-Page A4 PDF',
    summary:
      'Click any heading, question, journal entry table, or marking scheme step directly on the A4 preview to refine wording. Export break-safe black-and-white A4 PDFs, Word-ready formatting, or multi-page lesson plans.',
    highlights: [
      'Live inline click-to-edit A4 canvas',
      'Break-safe @media print pagination',
      'One-click Multi-Page PDF & Word copy',
    ],
    ctaLabel: 'Open Live A4 Paper Studio',
    action: { workspaceMode: 'exam', engineMode: 'instant', instantTab: 'bank' },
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
      className="no-print relative py-24 px-5 sm:px-8 lg:px-12 border-b border-white/[0.08] bg-gradient-to-b from-[#0B0F19] via-[#101727] to-[#0B0F19]"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-12 space-y-3">
          <p className="text-xs font-medium tracking-wider text-[#EAB308] uppercase">
            Three-Step Classroom Workflow
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F4F4F5]">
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
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`workflow-step-trigger relative text-left rounded-2xl p-6 border transition-all duration-300 ease-out cursor-pointer overflow-hidden ${
                  active
                    ? 'bg-[#121826] border-[#EAB308]/75 -translate-y-1 shadow-[0_18px_40px_-20px_rgba(234,179,8,0.28)]'
                    : 'bg-[#0B0F19]/80 border-white/[0.08] hover:border-white/20 hover:-translate-y-0.5'
                }`}
              >
                {/* Shared-style active top rule */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] transition-opacity duration-300 ${
                    active ? 'bg-[#EAB308] opacity-100' : 'bg-white/10 opacity-0'
                  }`}
                />
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`font-display text-2xl font-bold tabular-nums transition-colors ${
                      active ? 'text-[#EAB308]' : 'text-[#71717A]'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span className="text-[11px] font-medium text-[#71717A]">
                    {active ? 'Selected' : 'Inspect step'}
                  </span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#F4F4F5] leading-snug">
                  {step.title}
                </h3>
              </button>
            );
          })}
        </div>

        {/* Active Step Blueprint Detail Strip */}
        <div
          key={activeStep.num}
          className="rounded-2xl bg-[#121826] border border-white/[0.08] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-all duration-300 ease-out"
        >
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center gap-3 text-xs text-[#A1A1AA]">
              <span className="font-display font-bold text-[#EAB308] tabular-nums">
                Step {activeStep.num}
              </span>
              <span aria-hidden="true">·</span>
              <span>Interactive Studio Blueprint</span>
            </div>
            <p className="text-sm sm:text-base text-[#F4F4F5]/90 leading-relaxed">
              {activeStep.summary}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A1A1AA] pt-1">
              {activeStep.highlights.map((h, i) => (
                <React.Fragment key={h}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{h}</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onLaunchWorkflowStep(activeStep.action)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EAB308] text-[#0A0A0B] font-semibold text-xs sm:text-sm hover:bg-yellow-400 transition-all duration-200 cursor-pointer whitespace-nowrap"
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
                onClick={() =>
                  onLaunchWorkflowStep({ workspaceMode: 'exam', engineMode: 'ai' })
                }
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-white/[0.14] text-[#F4F4F5] text-xs sm:text-sm font-medium hover:border-white/30 hover:bg-white/[0.04] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#EAB308]" />
                <span>Try Optional AI Mode</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
