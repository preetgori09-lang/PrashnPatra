import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDownRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

export type ShowcasePresetId =
  | 'accountancy'
  | 'lesson_plan'
  | 'multilingual'
  | 'marking_scheme';

interface CardsCascadeSectionProps {
  onSelectPreset: (preset: ShowcasePresetId) => void;
}

interface CascadeCardMeta {
  id: ShowcasePresetId;
  indexLabel: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
}

const CASCADE_CARDS: CascadeCardMeta[] = [
  {
    id: 'accountancy',
    indexLabel: '01',
    title: 'CBSE Class 12 Accountancy (80 Marks)',
    subtitle: 'Journal & Balance Sheet Format',
    ctaLabel: 'Open 80M CBSE Accountancy',
  },
  {
    id: 'lesson_plan',
    indexLabel: '02',
    title: 'Visual Multi-Page Lesson Plan',
    subtitle: 'SVG Concept Mind Map & Period Timeline',
    ctaLabel: 'Open Visual Lesson Planner',
  },
  {
    id: 'multilingual',
    indexLabel: '03',
    title: 'Multilingual Exam Paper',
    subtitle: 'हिंदी & मराठी Devanagari Print Sheet',
    ctaLabel: 'Open Bilingual Devanagari Paper',
  },
  {
    id: 'marking_scheme',
    indexLabel: '04',
    title: "Teacher's Marking Scheme",
    subtitle: 'Step-by-Step Answer Key & HOD Sign-Off',
    ctaLabel: 'View Teacher Marking Scheme',
  },
];

// Deterministic resting offsets when cards fan out on scroll
const DESKTOP_FAN_TARGETS = [
  { x: -340, y: 24, rotation: -10, scale: 0.94 },
  { x: -115, y: -12, rotation: -3.5, scale: 0.98 },
  { x: 115, y: -8, rotation: 3.5, scale: 0.98 },
  { x: 340, y: 28, rotation: 10, scale: 0.94 },
];

export const CardsCascadeSection: React.FC<CardsCascadeSectionProps> = ({
  onSelectPreset,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  useEffect(() => {
    const section = sectionRef.current;
    const pinEl = pinRef.current;
    if (!section || !pinEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px)', () => {
        const slots = slotRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
        if (slots.length !== 4) return;

        // Start cleanly stacked near center, then fan out as user scrolls
        slots.forEach((slot, idx) => {
          gsap.set(slot, {
            x: (idx - 1.5) * 18,
            y: Math.abs(idx - 1.5) * 8,
            rotation: (idx - 1.5) * 2,
            scale: 0.92,
            transformOrigin: '50% 80%',
          });
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pinEl,
            start: 'top 80px',
            end: '+=680',
            scrub: 0.75,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        slots.forEach((slot, idx) => {
          const target = DESKTOP_FAN_TARGETS[idx];
          tl.to(
            slot,
            {
              x: target.x,
              y: target.y,
              rotation: target.rotation,
              scale: target.scale,
              ease: 'power2.out',
              duration: 1,
            },
            0
          );
        });
      });

      mm.add('(max-width: 1023px)', () => {
        const slots = slotRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
        gsap.fromTo(
          slots,
          { opacity: 0.85, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const activeIndex = focusedIndex ?? selectedIndex;
  const activeMeta = CASCADE_CARDS[activeIndex] || CASCADE_CARDS[0];

  return (
    <section
      id="showcase"
      ref={sectionRef}
      className="no-print relative bg-[#0B0F19] border-b border-white/[0.08] overflow-hidden"
    >
      {/* Subtle radial light veil behind the fanned A4 cascade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[520px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(79,70,229,0.28) 0%, rgba(5,150,105,0.16) 45%, transparent 72%)',
        }}
      />

      <div ref={pinRef} className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-20 lg:py-24">
        {/* Section Heading & Quick Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium tracking-wider text-[#EAB308] uppercase">
              A4 Print-Ready Formats
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F4F4F5]">
              Four school-ready sheets, typeset in one workspace.
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
              Scroll to fan the A4 sheets, or select any sheet below to inspect and open that exact preset inside the studio.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectPreset(activeMeta.id)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#EAB308] text-[#0A0A0B] font-semibold text-xs sm:text-sm hover:bg-yellow-400 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <span>{activeMeta.ctaLabel}</span>
            <ArrowDownRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Preset Switcher Bar */}
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-10"
          role="tablist"
          aria-label="Showcase A4 sheet presets"
        >
          {CASCADE_CARDS.map((card, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onMouseEnter={() => setFocusedIndex(idx)}
                onMouseLeave={() => setFocusedIndex(null)}
                onClick={() => {
                  setSelectedIndex(idx);
                  onSelectPreset(card.id);
                }}
                className={`text-left px-3.5 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-[#121826] border-[#EAB308]/70 text-[#F4F4F5]'
                    : 'bg-[#0B0F19]/80 border-white/[0.08] text-[#A1A1AA] hover:border-white/20 hover:text-[#F4F4F5]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-medium tabular-nums mb-0.5">
                  <span className={isSelected ? 'text-[#EAB308]' : 'text-[#71717A]'}>
                    {card.indexLabel}.
                  </span>
                  <span className="text-[10px] text-[#71717A]">Click to open</span>
                </div>
                <div className="text-xs font-semibold truncate">{card.title}</div>
              </button>
            );
          })}
        </div>

        {/* 3D Perspective Cards Cascade Stage */}
        <div className="cascade-stage relative lg:h-[430px] grid grid-cols-1 sm:grid-cols-2 lg:block gap-5 items-center justify-center">
          {CASCADE_CARDS.map((card, idx) => {
            const isFront = focusedIndex === idx || (focusedIndex === null && selectedIndex === idx);
            return (
              <div
                key={card.id}
                ref={(el) => {
                  slotRefs.current[idx] = el;
                }}
                onMouseEnter={() => setFocusedIndex(idx)}
                onMouseLeave={() => setFocusedIndex(null)}
                style={{ zIndex: isFront ? 40 : 10 + idx }}
                className="lg:absolute lg:left-1/2 lg:top-4 lg:-translate-x-1/2 lg:w-[290px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIndex(idx);
                    onSelectPreset(card.id);
                  }}
                  className={`group w-full text-left rounded-xl bg-white text-[#1E293B] p-4 shadow-2xl border transition-all duration-300 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#EAB308] ${
                    isFront
                      ? 'border-[#EAB308] -translate-y-3 scale-[1.03] shadow-[0_28px_60px_-15px_rgba(234,179,8,0.22)]'
                      : 'border-slate-300 hover:-translate-y-2'
                  }`}
                >
                  {/* Card Caption Strip */}
                  <div className="flex items-center justify-between text-[10px] font-sans font-semibold text-slate-500 pb-2 mb-2.5 border-b border-slate-200 tabular-nums">
                    <span>
                      {card.indexLabel}. {card.subtitle}
                    </span>
                    <span className="text-amber-700 group-hover:translate-x-0.5 transition-transform">
                      Use →
                    </span>
                  </div>

                  {/* Card 1: CBSE Class 12 Accountancy (80 Marks) */}
                  {card.id === 'accountancy' && (
                    <div className="paper-serif space-y-2.5 text-[10.5px]">
                      <div className="border border-slate-800 px-2.5 py-1.5 text-center">
                        <div className="text-[9px] font-sans uppercase tracking-wider text-slate-500">
                          CBSE Board Pattern · Class 12
                        </div>
                        <div className="font-bold text-xs text-slate-900">
                          Accountancy (Code 055)
                        </div>
                        <div className="text-[9.5px] font-sans text-slate-600 tabular-nums">
                          Time: 3 Hours · Max Marks: 80
                        </div>
                      </div>
                      <p className="leading-snug text-slate-800">
                        <strong>Q14.</strong> Pass necessary Journal Entries for dissolution of partnership firm when unrecorded asset ₹18,000 is realised:
                      </p>
                      <table className="w-full border-collapse text-[9px] font-sans tabular-nums">
                        <thead>
                          <tr className="bg-slate-100 text-slate-800">
                            <th className="border border-slate-400 px-1.5 py-1 text-left">Particulars</th>
                            <th className="border border-slate-400 px-1.5 py-1 text-right">Dr. (₹)</th>
                            <th className="border border-slate-400 px-1.5 py-1 text-right">Cr. (₹)</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-slate-300 px-1.5 py-1">
                              Bank A/c …Dr.
                              <br />
                              <span className="pl-2 text-slate-600">To Realisation A/c</span>
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1 text-right align-top">18,000</td>
                            <td className="border border-slate-300 px-1.5 py-1 text-right align-bottom">18,000</td>
                          </tr>
                          <tr>
                            <td className="border border-slate-300 px-1.5 py-1">
                              Realisation A/c …Dr.
                              <br />
                              <span className="pl-2 text-slate-600">To Partner Capital A/c</span>
                            </td>
                            <td className="border border-slate-300 px-1.5 py-1 text-right align-top">6,000</td>
                            <td className="border border-slate-300 px-1.5 py-1 text-right align-bottom">6,000</td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="pt-1 text-[9.5px] font-sans text-slate-600 flex justify-between">
                        <span>20×1M · 4×3M · 6×4M · 4×6M</span>
                        <span className="font-semibold text-slate-900">OR Choice</span>
                      </div>
                    </div>
                  )}

                  {/* Card 2: Visual Multi-Page Lesson Plan */}
                  {card.id === 'lesson_plan' && (
                    <div className="font-sans space-y-2.5 text-[10px]">
                      <div className="border-b-2 border-slate-900 pb-1.5 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-xs text-slate-900">Visual Lesson Plan</div>
                          <div className="text-[9px] text-slate-600">National Income · 4 Periods</div>
                        </div>
                        <span className="text-[9px] font-semibold text-slate-700 tabular-nums">
                          Page 1 of 2
                        </span>
                      </div>

                      {/* Horizontal Pacing Timeline */}
                      <div className="grid grid-cols-4 gap-1">
                        {['P1 Terms', 'P2 Curves', 'P3 Formula', 'P4 Case'].map((step) => (
                          <div
                            key={step}
                            className="border border-slate-300 rounded px-1 py-1 text-center bg-slate-50 text-[8.5px] font-semibold text-slate-800"
                          >
                            {step}
                          </div>
                        ))}
                      </div>

                      {/* Mini SVG Concept Mind Map */}
                      <div className="border border-slate-200 rounded bg-slate-50 p-1.5">
                        <svg viewBox="0 0 220 88" className="w-full h-auto block" aria-hidden="true">
                          <line x1="110" y1="44" x2="42" y2="18" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
                          <line x1="110" y1="44" x2="178" y2="18" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
                          <line x1="110" y1="44" x2="42" y2="70" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
                          <line x1="110" y1="44" x2="178" y2="70" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
                          <rect x="70" y="30" width="80" height="28" rx="5" fill="#1e293b" />
                          <text x="110" y="47" textAnchor="middle" fill="#eab308" fontSize="8" fontWeight="700">
                            CONCEPT MAP
                          </text>
                          <rect x="8" y="6" width="66" height="20" rx="4" fill="#fff" stroke="#94a3b8" />
                          <text x="41" y="19" textAnchor="middle" fill="#1e293b" fontSize="7">
                            GDP at MP
                          </text>
                          <rect x="146" y="6" width="66" height="20" rx="4" fill="#fff" stroke="#94a3b8" />
                          <text x="179" y="19" textAnchor="middle" fill="#1e293b" fontSize="7">
                            NNP at FC
                          </text>
                          <rect x="8" y="62" width="66" height="20" rx="4" fill="#fff" stroke="#94a3b8" />
                          <text x="41" y="75" textAnchor="middle" fill="#1e293b" fontSize="7">
                            Value Added
                          </text>
                          <rect x="146" y="62" width="66" height="20" rx="4" fill="#fff" stroke="#94a3b8" />
                          <text x="179" y="75" textAnchor="middle" fill="#1e293b" fontSize="7">
                            Multiplier
                          </text>
                        </svg>
                      </div>

                      <div className="bg-slate-900 text-slate-100 rounded px-2.5 py-1.5 text-[9px] font-mono">
                        NNP_FC = NDP_FC + NFIA
                      </div>
                    </div>
                  )}

                  {/* Card 3: Multilingual Exam Paper (Hindi & Marathi) */}
                  {card.id === 'multilingual' && (
                    <div className="devanagari-text space-y-2 text-[10.5px]">
                      <div className="border border-slate-800 px-2.5 py-1.5 text-center">
                        <div className="text-[9px] font-sans text-slate-500">
                          Bilingual · English + हिंदी / मराठी
                        </div>
                        <div className="font-bold text-xs text-slate-900">
                          प्रथम सत्र परीक्षा · कक्षा ७
                        </div>
                        <div className="text-[9.5px] text-slate-600 tabular-nums">
                          विषय: विज्ञान · वेळ: १½ तास · गुण: ४०
                        </div>
                      </div>
                      <div className="font-bold text-slate-900 border-b border-slate-300 pb-0.5 text-[10px]">
                        खंड अ / विभाग अ — वस्तुनिष्ठ प्रश्न
                      </div>
                      <p className="text-slate-800 leading-snug">
                        <strong>प्र. १</strong> प्रकाश-संश्लेषण प्रक्रिया मुख्यतः वनस्पतीच्या कोणत्या भागात होते?
                      </p>
                      <div className="grid grid-cols-2 gap-1 pl-2 text-[9.5px] text-slate-700">
                        <span>(अ) मूळ</span>
                        <span>(ब) पान</span>
                        <span>(क) खोड</span>
                        <span>(ड) फूल</span>
                      </div>
                      <div className="border-t border-dashed border-slate-300 pt-1.5 text-[9.5px] text-slate-700">
                        <strong>अथवा / किंवा:</strong> रंध्र (स्टोमेटा) चे दोन कार्ये स्पष्ट करा.
                      </div>
                    </div>
                  )}

                  {/* Card 4: Teacher's Marking Scheme */}
                  {card.id === 'marking_scheme' && (
                    <div className="font-sans space-y-2 text-[10px]">
                      <div className="bg-emerald-50 border border-emerald-600 rounded px-2.5 py-1.5">
                        <div className="text-[9px] font-bold uppercase tracking-wider text-emerald-800">
                          Confidential · Teacher Copy
                        </div>
                        <div className="font-bold text-xs text-slate-900">
                          Step-by-Step Marking Scheme
                        </div>
                      </div>
                      <div className="border border-slate-200 rounded p-2 space-y-1 text-slate-700">
                        <div className="flex justify-between font-semibold text-slate-900">
                          <span>Q14. Solution &amp; Value Points</span>
                          <span className="tabular-nums">[6 Marks]</span>
                        </div>
                        <div>• Step 1: Sacrificing Ratio (3:2) — 1 Mark</div>
                        <div>• Step 2: Goodwill Adjustment — 2 Marks</div>
                        <div>• Step 3: Partner Capital A/c — 3 Marks</div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-3 text-center text-[8.5px] text-slate-500">
                        <div>
                          <div className="border-b border-slate-400 h-3 mb-0.5" />
                          Teacher
                        </div>
                        <div>
                          <div className="border-b border-slate-400 h-3 mb-0.5" />
                          HOD Sign
                        </div>
                        <div>
                          <div className="border-b border-slate-400 h-3 mb-0.5" />
                          Principal
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-sans font-semibold text-slate-800">
                    <span>{card.title}</span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
