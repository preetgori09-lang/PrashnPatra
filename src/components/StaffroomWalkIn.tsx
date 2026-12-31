import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { WorkspaceMode } from '../types/exam';

const FEATURE_CARDS: Array<{
  id: string;
  index: string;
  title: string;
  subtitle: string;
  meta: string;
  image: string;
  mode: WorkspaceMode;
  parallaxRate: number;
}> = [
  {
    id: 'exam-gen',
    index: '01',
    title: 'Exam Paper Generator',
    subtitle: 'Board-aligned Section A–D blueprints with live inline editing and A4 print margins.',
    meta: 'CBSE · ICSE · State Boards',
    image: '/src/assets/images/feature_exam_paper_1797771972920.jpg',
    mode: 'exam',
    parallaxRate: -18,
  },
  {
    id: 'lesson-plan',
    index: '02',
    title: 'Visual Lesson Planner',
    subtitle: 'Multi-page period timelines, SVG mind maps, blackboard boxes, and HOD sign-off.',
    meta: 'Export to PDF & Worksheet',
    image: '/src/assets/images/feature_lesson_planner_1797771977664.jpg',
    mode: 'lesson',
    parallaxRate: 14,
  },
  {
    id: 'daily-update',
    index: '03',
    title: 'Daily Update Scanner',
    subtitle: 'Photograph handwritten register pages to fill Lectures 1–8 and export formatted sheets.',
    meta: 'Excel · CSV · Google Sheets',
    image: '/src/assets/images/feature_daily_update_1797771974292.jpg',
    mode: 'daily_update',
    parallaxRate: -14,
  },
  {
    id: 'cbse-vault',
    index: '04',
    title: 'Class 1–12 CBSE Vault',
    subtitle: 'Structured chapters, Commerce & Science streams, PYQ patterns, and multi-file import.',
    meta: 'English · हिंदी · मराठी',
    image: '/src/assets/images/feature_cbse_vault_1797771977530.jpg',
    mode: 'exam',
    parallaxRate: 18,
  },
];

interface ReceiptSpec {
  id: string;
  deskLabel: string;
  modelCode: string;
  lcdLabel: string;
  targetMinutes: number;
  targetUnit: string;
  receiptNo: string;
  rows: Array<{ label: string; minutes: number }>;
  totalLabel: string;
  totalMinutes: number;
  footerNote: string;
  printDelay: number;
}

const RECEIPT_SPECS: ReceiptSpec[] = [
  {
    id: 'exam-desk',
    deskLabel: 'Exam Desk',
    modelCode: 'PP-01',
    lcdLabel: 'PAPER + KEY',
    targetMinutes: 135,
    targetUnit: 'MIN',
    receiptNo: 'LEDGER #104',
    rows: [
      { label: 'Exam Formatting', minutes: 90 },
      { label: 'Answer Key & Rubric', minutes: 45 },
    ],
    totalLabel: 'Subtotal Saved',
    totalMinutes: 135,
    footerNote: 'Margins, sections & marks auto-balanced.',
    printDelay: 0.0,
  },
  {
    id: 'daily-desk',
    deskLabel: 'Routine Desk',
    modelCode: 'PP-02',
    lcdLabel: 'PLANS + LOG',
    targetMinutes: 85,
    targetUnit: 'MIN',
    receiptNo: 'LEDGER #105',
    rows: [
      { label: 'Lesson Planning', minutes: 60 },
      { label: 'Daily Update Scan', minutes: 25 },
    ],
    totalLabel: 'Subtotal Saved',
    totalMinutes: 85,
    footerNote: 'Timetable-linked & multi-page photo ready.',
    printDelay: 0.14,
  },
  {
    id: 'weekly-total',
    deskLabel: 'Weekly Total',
    modelCode: 'PP-03',
    lcdLabel: 'WEEKLY SAVED',
    targetMinutes: 220,
    targetUnit: 'MIN/WK',
    receiptNo: 'SUMMARY #106',
    rows: [
      { label: 'Exam Formatting', minutes: 90 },
      { label: 'Lesson Planning', minutes: 60 },
      { label: 'Daily Update Scan', minutes: 25 },
      { label: 'Answer Key', minutes: 45 },
    ],
    totalLabel: 'Total Saved',
    totalMinutes: 220,
    footerNote: '3 hrs 40 mins returned to your week.',
    printDelay: 0.24,
  },
];

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

interface StaffroomWalkInProps {
  onLaunchStudio: (mode?: WorkspaceMode) => void;
  studioAnchorId?: string;
}

export const StaffroomWalkIn: React.FC<StaffroomWalkInProps> = ({
  onLaunchStudio,
  studioAnchorId = 'studio',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const boneRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const receiptSectionRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Imperative DOM refs for 60fps scroll choreography without re-rendering React tree on every frame
  const wordmarkRef = useRef<HTMLButtonElement>(null);
  const introTitleRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const payoffRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cardImgRefs = useRef<Array<HTMLImageElement | null>>([]);
  const receiptPaperRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lcdValueRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const [menuOpen, setMenuOpen] = useState(false);
  const [navMode, setNavMode] = useState<'dark' | 'light' | 'hidden'>('dark');

  const navModeRef = useRef<'dark' | 'light' | 'hidden'>('dark');
  const smoothProgressRef = useRef(0);
  const currentVideoTimeRef = useRef(0);
  const primedRef = useRef(false);

  const handleVideoLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video || primedRef.current) return;
    primedRef.current = true;
    video
      .play()
      .then(() => {
        video.pause();
      })
      .catch(() => {
        // Ignore autoplay rejection; browser still renders first decoded frame on seek
      });
  };

  // Smooth scroll navigation helper using Lenis when available
  const scrollToTarget = (selectorOrTop: string | number) => {
    setMenuOpen(false);
    const lenis = lenisRef.current;
    if (typeof selectorOrTop === 'number') {
      if (lenis) {
        lenis.scrollTo(selectorOrTop, { duration: 1.15 });
      } else {
        window.scrollTo({ top: selectorOrTop, behavior: 'smooth' });
      }
      return;
    }

    const el = document.querySelector(selectorOrTop) as HTMLElement | null;
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, { duration: 1.15, offset: selectorOrTop === `#${studioAnchorId}` ? 0 : -12 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Listen for "↑ Staffroom Intro" replay event dispatched from studio header
  useEffect(() => {
    const onReplayIntro = () => scrollToTarget(0);
    window.addEventListener('prashnapatra:scroll-intro', onReplayIntro);
    return () => window.removeEventListener('prashnapatra:scroll-intro', onReplayIntro);
  }, []);

  // Close wipe menu on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Pause/resume Lenis while full-screen wipe menu is open
  useEffect(() => {
    if (menuOpen) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [menuOpen]);

  // Single requestAnimationFrame loop driving Lenis, video scrubbing, parallax & receipt printing
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lenis = prefersReduced
      ? null
      : new Lenis({
          lerp: 0.1,
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.4,
        });
    lenisRef.current = lenis;

    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (lenis) lenis.raf(now);

      const vh = window.innerHeight || 900;
      const isMobile = window.innerWidth <= 767;
      const walkPx = 1.35 * vh;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      // Raw walk progress 0 -> 1 across WALK = 1.35 * 100vh
      const rawWalk = clamp01(scrollY / Math.max(1, walkPx));
      const damp = prefersReduced ? 1 : 1 - Math.exp(-9 * dt);
      smoothProgressRef.current += (rawWalk - smoothProgressRef.current) * damp;
      const p = smoothProgressRef.current;

      // 1. Wordmark fades in across scroll walk progress 0.14 -> 0.24
      if (wordmarkRef.current) {
        const wmAlpha = clamp01((rawWalk - 0.14) / 0.1);
        wordmarkRef.current.style.opacity = wmAlpha.toFixed(3);
        wordmarkRef.current.style.transform = `translate3d(0, ${(1 - wmAlpha) * 6}px, 0)`;
      }

      // 2. Quiet intro title & scroll cue fade out cleanly over first 6–12% of scroll
      if (introTitleRef.current) {
        const titleAlpha = 1 - clamp01(rawWalk / 0.12);
        introTitleRef.current.style.opacity = titleAlpha.toFixed(3);
        introTitleRef.current.style.transform = `translate3d(0, ${(1 - titleAlpha) * -14}px, 0)`;
      }
      if (scrollCueRef.current) {
        const cueAlpha = 1 - clamp01(rawWalk / 0.06);
        scrollCueRef.current.style.opacity = cueAlpha.toFixed(3);
        scrollCueRef.current.style.transform = `translate3d(-50%, ${(1 - cueAlpha) * 14}px, 0)`;
        scrollCueRef.current.style.pointerEvents = cueAlpha > 0.05 ? 'auto' : 'none';
      }

      // 3. Payoff overlay rises smoothly near end of walk (fully ready at >= 0.98)
      if (payoffRef.current) {
        const payoffAlpha = easeOutCubic((rawWalk - 0.86) / 0.12);
        payoffRef.current.style.opacity = payoffAlpha.toFixed(3);
        payoffRef.current.style.transform = `translate3d(0, ${(1 - payoffAlpha) * 28}px, 0)`;
        payoffRef.current.style.pointerEvents = payoffAlpha > 0.5 ? 'auto' : 'none';
      }

      // 4. Scrub HTML5 video.currentTime smoothly & shift mobile portrait framing 50% -> 38%
      const video = videoRef.current;
      if (video) {
        video.style.objectPosition = isMobile
          ? `${(50 - 12 * p).toFixed(2)}% 50%`
          : '50% 50%';

        if (
          video.readyState >= 2 &&
          !video.seeking &&
          Number.isFinite(video.duration) &&
          video.duration > 0
        ) {
          const targetTime = p * Math.max(0, video.duration - 0.04);
          const timeDelta = targetTime - currentVideoTimeRef.current;
          currentVideoTimeRef.current += timeDelta * (prefersReduced ? 1 : 1 - Math.exp(-10 * dt));
          if (Math.abs(video.currentTime - currentVideoTimeRef.current) > 0.016) {
            try {
              video.currentTime = currentVideoTimeRef.current;
            } catch {
              // Ignore seek errors while media stream resets
            }
          }
        }
      }

      // 5. Adaptive nav state: light once bone sheet <= 40px from top, hidden once #studio <= 60px from top
      const boneRect = boneRef.current?.getBoundingClientRect();
      const studioEl = document.getElementById(studioAnchorId);
      const studioRect = studioEl?.getBoundingClientRect();

      let nextNavMode: 'dark' | 'light' | 'hidden' = 'dark';
      if (studioRect && studioRect.top <= 64) {
        nextNavMode = 'hidden';
      } else if (boneRect && boneRect.top <= 40) {
        nextNavMode = 'light';
      }

      if (nextNavMode !== navModeRef.current) {
        navModeRef.current = nextNavMode;
        setNavMode(nextNavMode);
      }

      // 6. Feature Cards scroll rise + subtle internal image parallax
      const featEl = featuresRef.current;
      if (featEl) {
        const rect = featEl.getBoundingClientRect();
        const progress = clamp01((vh - rect.top) / (vh + rect.height * 0.45));
        FEATURE_CARDS.forEach((card, idx) => {
          const cardNode = cardRefs.current[idx];
          const imgNode = cardImgRefs.current[idx];
          if (cardNode) {
            const staggered = easeOutCubic((progress - idx * 0.06) / 0.48);
            const yOffset = prefersReduced ? 0 : (1 - staggered) * 42;
            cardNode.style.opacity = prefersReduced ? '1' : (0.15 + staggered * 0.85).toFixed(3);
            cardNode.style.transform = `translate3d(0, ${yOffset.toFixed(2)}px, 0)`;
          }
          if (imgNode && !prefersReduced) {
            const shift = (progress - 0.5) * card.parallaxRate * 2;
            imgNode.style.transform = `scale(1.12) translate3d(0, ${shift.toFixed(2)}px, 0)`;
          }
        });
      }

      // 7. Pinned "Time Saved" receipt calculators — count up LCD & print receipts downward on scroll
      const rcEl = receiptSectionRef.current;
      if (rcEl) {
        const rect = rcEl.getBoundingClientRect();
        const scrollable = Math.max(1, rect.height - vh * 0.85);
        const rcProgress = prefersReduced
          ? 1
          : clamp01((vh * 0.2 - rect.top) / scrollable);

        RECEIPT_SPECS.forEach((spec, idx) => {
          const localP = easeOutCubic((rcProgress - spec.printDelay) / (1 - spec.printDelay));
          const paperEl = receiptPaperRefs.current[idx];
          const lcdEl = lcdValueRefs.current[idx];

          if (paperEl) {
            // Slide receipt cleanly downward out of the calculator printer slot using transform + clip-path
            const revealPct = 100 - localP * 100;
            const translateY = (1 - localP) * -28;
            paperEl.style.clipPath = `inset(0 0 ${revealPct.toFixed(2)}% 0)`;
            paperEl.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
          }
          if (lcdEl) {
            const mins = Math.round(spec.targetMinutes * localP);
            lcdEl.textContent = String(mins).padStart(3, '0');
          }
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [studioAnchorId]);

  const isLightNav = navMode === 'light' && !menuOpen;
  const isNavHidden = navMode === 'hidden' && !menuOpen;

  return (
    <div id="staffroom-intro" className="no-print relative w-full bg-[#0F141E]">
      {/* Fixed Top Navigation (Single clean bar, adaptive dark -> frosted bone-paper light -> hidden in studio) */}
      <header
        ref={navRef}
        className={`hw-nav fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-6 ${
          isNavHidden ? 'opacity-0 -translate-y-full pointer-events-none' : 'opacity-100 translate-y-0'
        } ${
          isLightNav
            ? 'bg-[#F1EEE8]/90 backdrop-blur-md text-[#141821] border-b border-[#141821]/10'
            : 'bg-transparent text-[#F1EEE8] border-b border-transparent'
        }`}
      >
        {/* Left: 3-bar hamburger (32x22u) morphing into X + LAUNCH STUDIO */}
        <div className="flex items-center shrink-0" style={{ gap: 'calc(18 * var(--u))' }}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="relative flex flex-col justify-between cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D2A65A]"
            style={{
              width: 'calc(32 * var(--u))',
              height: 'calc(22 * var(--u))',
              minWidth: '28px',
              minHeight: '20px',
            }}
          >
            <span
              className="block w-full origin-center transition-all duration-300 ease-out"
              style={{
                height: '2px',
                backgroundColor: isLightNav ? '#141821' : '#F1EEE8',
                transform: menuOpen
                  ? 'translateY(calc(10 * var(--u))) rotate(45deg)'
                  : 'translateY(0) rotate(0)',
              }}
            />
            <span
              className="block w-full transition-opacity duration-200"
              style={{
                height: '2px',
                backgroundColor: isLightNav ? '#141821' : '#F1EEE8',
                opacity: menuOpen ? 0 : 1,
              }}
            />
            <span
              className="block w-full origin-center transition-all duration-300 ease-out"
              style={{
                height: '2px',
                backgroundColor: isLightNav ? '#141821' : '#F1EEE8',
                transform: menuOpen
                  ? 'translateY(calc(-10 * var(--u))) rotate(-45deg)'
                  : 'translateY(0) rotate(0)',
              }}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onLaunchStudio('exam');
            }}
            className="hw-display font-bold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-75 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D2A65A]"
            style={{
              fontSize: 'max(12px, calc(16 * var(--u)))',
              letterSpacing: '0.06em',
            }}
          >
            Launch Studio
          </button>
        </div>

        {/* Right: Wordmark fading in smoothly across scroll walk progress 0.14 -> 0.24 */}
        <button
          ref={wordmarkRef}
          type="button"
          onClick={() => scrollToTarget(0)}
          className="hw-display font-extrabold whitespace-nowrap shrink-0 cursor-pointer opacity-0 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D2A65A]"
          style={{
            fontSize: 'max(13px, calc(19 * var(--u)))',
            color: isLightNav ? '#141821' : '#D2A65A',
            letterSpacing: '0.04em',
          }}
        >
          PrashnPatra <span aria-hidden="true" className="mx-1 opacity-60">•</span>{' '}
          <span className="hw-deva font-bold normal-case tracking-normal">प्रश्नपत्र</span>
        </button>
      </header>

      {/* Full-Screen Wipe Menu Overlay */}
      <div
        className={`hw-wipe-menu fixed inset-0 z-40 bg-[#0F141E] text-[#F1EEE8] flex flex-col justify-between ${
          menuOpen ? 'hw-open' : ''
        }`}
        aria-hidden={!menuOpen}
        role="dialog"
        aria-label="Full screen navigation"
      >
        <div
          className="flex-1 flex flex-col justify-center px-6 sm:px-14"
          style={{ paddingTop: 'calc(110 * var(--u))', gap: 'calc(14 * var(--u))' }}
        >
          {[
            { label: 'Story', target: '#staffroom-story', idx: 0 },
            { label: 'Features', target: '#staffroom-features', idx: 1 },
            { label: 'Time Saved', target: '#time-saved', idx: 2 },
            { label: 'Open Studio', target: `#${studioAnchorId}`, idx: 3 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.label === 'Open Studio') {
                  setMenuOpen(false);
                  onLaunchStudio('exam');
                } else {
                  scrollToTarget(item.target);
                }
              }}
              className="hw-wipe-link hw-display font-black text-left leading-[0.95] hover:text-[#D2A65A] cursor-pointer w-fit focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D2A65A]"
              style={{
                fontSize: 'clamp(2.4rem, calc(76 * var(--u)), 5.8rem)',
                transitionDelay: menuOpen ? `${120 + item.idx * 75}ms` : '0ms',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="px-6 sm:px-14 pb-8 pt-6 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-4 hw-sans text-xs text-[#F1EEE8]/65">
          <span>PrashnPatra · School Exam &amp; Lesson Studio</span>
          <span className="hw-mono">CBSE · ICSE · State Boards · Classes 1–12</span>
        </div>
      </div>

      {/* 1. Pinned Scroll-Scrubbed /staffroom-walk.mp4 Hero Track (WALK 1.35 + HOLD 0.45 + 1.0 overlap = 280vh) */}
      <div
        ref={trackRef}
        className="relative w-full"
        style={{ height: '280vh' }}
      >
        <div className="sticky top-0 w-full h-[100dvh] overflow-hidden bg-[#0F141E]">
          {/* Direct HTML5 Scroll-Scrubbed Video (scaled 1.09 to cleanly crop bottom-right preview watermark) */}
          <video
            ref={videoRef}
            muted
            playsInline
            preload="auto"
            onLoadedMetadata={handleVideoLoadedMetadata}
            className="w-full h-full object-cover scale-[1.09] origin-center will-change-transform"
            style={{ objectPosition: '50% 50%' }}
          >
            <source src="/assets/aistudio/staffroom-walk_51dd524e.mp4" type="video/mp4" />
          </video>

          {/* Subtle bottom vignette to cleanly blend lower edge & frame staffroom table */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-full pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(15, 20, 30, 0.65) 0%, transparent 18%)',
            }}
          />

          {/* Top gentle scrim so white nav stays legible across bright doorway highlights */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-32 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(10, 12, 18, 0.62) 0%, rgba(10, 12, 18, 0) 100%)',
            }}
          />

          {/* Quiet centered intro title visible at start of walk, gently fading away as user steps forward */}
          <div
            ref={introTitleRef}
            aria-hidden="true"
            className="absolute inset-x-0 bottom-[16vh] px-6 text-center pointer-events-none select-none will-change-transform"
          >
            <p
              className="hw-serif italic text-[#F1EEE8]/95 drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]"
              style={{ fontSize: 'clamp(1.6rem, calc(34 * var(--u)), 2.5rem)' }}
            >
              PrashnPatra Staffroom
            </p>
          </div>

          {/* Scroll Cue (bottom center 34u, fades out over first 6% of scroll) */}
          <div
            ref={scrollCueRef}
            className="absolute left-1/2 z-20 flex flex-col items-center gap-2 text-[#F1EEE8] cursor-pointer"
            style={{
              bottom: 'max(22px, calc(34 * var(--u)))',
              transform: 'translate3d(-50%, 0, 0)',
            }}
            onClick={() => scrollToTarget(window.innerHeight * 1.35)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                scrollToTarget(window.innerHeight * 1.35);
              }
            }}
          >
            <span
              className="hw-mono uppercase tracking-[0.22em] text-[#F1EEE8]/90 whitespace-nowrap"
              style={{ fontSize: 'max(10px, calc(12 * var(--u)))' }}
            >
              Scroll to step inside
            </span>
            <ChevronDown className="hw-chevron-pulse w-5 h-5 text-[#D2A65A]" />
          </div>

          {/* Payoff Overlay at the staffroom table (progress >= 0.98 fully revealed) */}
          <div
            ref={payoffRef}
            className="absolute inset-x-0 bottom-0 z-20 opacity-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to top, rgba(10, 12, 18, 0.88) 0%, rgba(10, 12, 18, 0.78) 46%, rgba(10, 12, 18, 0.25) 78%, transparent 100%)',
              padding: 'calc(110 * var(--u)) calc(46 * var(--u)) calc(52 * var(--u))',
            }}
          >
            <div className="max-w-5xl mx-auto text-center space-y-6">
              <h1
                className="hw-serif italic font-normal text-[#F1EEE8] leading-[1.06] text-balance"
                style={{
                  fontSize: 'clamp(2.25rem, calc(52 * var(--u)), 4.2rem)',
                }}
              >
                Your staffroom break is ready.
              </h1>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onLaunchStudio('exam')}
                  className="hw-display font-bold px-6 py-3.5 text-[#0F141E] bg-[#B8893A] hover:bg-[#D2A65A] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F1EEE8]"
                  style={{ fontSize: 'max(12px, calc(13 * var(--u)))', letterSpacing: '0.08em' }}
                >
                  Open Studio
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget('#time-saved')}
                  className="hw-display font-bold px-6 py-3.5 text-[#F1EEE8] border border-[#F1EEE8]/45 hover:border-[#D2A65A] hover:text-[#D2A65A] bg-[#0F141E]/35 backdrop-blur-sm transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                  style={{ fontSize: 'max(12px, calc(13 * var(--u)))', letterSpacing: '0.08em' }}
                >
                  See Time Saved
                </button>
                <button
                  type="button"
                  onClick={() => scrollToTarget('#staffroom-story')}
                  className="hw-display font-bold px-6 py-3.5 text-[#F1EEE8] border border-[#F1EEE8]/45 hover:border-[#D2A65A] hover:text-[#D2A65A] bg-[#0F141E]/35 backdrop-blur-sm transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                  style={{ fontSize: 'max(12px, calc(13 * var(--u)))', letterSpacing: '0.08em' }}
                >
                  Our Story
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Bone-Paper Sheet (#F1EEE8) Sliding Up Over Pinned Hero (margin-top: -100vh) */}
      <div
        ref={boneRef}
        className="hw-bone-grain relative z-20 text-[#141821] shadow-[0_-24px_60px_rgba(10,12,18,0.42)]"
        style={{ marginTop: '-100vh' }}
      >
        {/* Top subtle brass hairline */}
        <div aria-hidden="true" className="w-full h-[3px] bg-gradient-to-r from-[#B8893A]/20 via-[#B8893A] to-[#B8893A]/20" />

        {/* Our Story — Two-Column Split */}
        <section
          id="staffroom-story"
          className="max-w-[1380px] mx-auto px-5 sm:px-10 lg:px-14"
          style={{
            paddingTop: 'clamp(72px, calc(118 * var(--u)), 140px)',
            paddingBottom: 'clamp(64px, calc(96 * var(--u)), 118px)',
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
            <div className="lg:col-span-7 space-y-5">
              <p
                className="hw-serif italic text-[#8A6321]"
                style={{ fontSize: 'clamp(1.35rem, calc(26 * var(--u)), 2rem)' }}
              >
                Built for teachers
              </p>
              <h2
                className="hw-display font-black text-[#141821] leading-[0.88]"
                style={{
                  fontSize: 'clamp(2.85rem, calc(86 * var(--u)), 6.2rem)',
                }}
              >
                Hours Saved,
                <br />
                Set in
                <br />
                Ink.
              </h2>
            </div>

            <div className="lg:col-span-5 space-y-6 lg:pb-2">
              <p
                className="hw-sans text-[#2E3440] leading-[1.68] max-w-[46ch]"
                style={{ fontSize: 'clamp(0.95rem, calc(16 * var(--u)), 1.08rem)' }}
              >
                Every Friday evening shouldn&apos;t vanish into formatting Word margins, hunting past-year questions, or re-typing handwritten class registers. PrashnPatra puts an entire printing press, lesson binder, and register desk inside one quiet browser tab—private to your computer, ready for English, हिंदी, and मराठी.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onLaunchStudio('exam')}
                  className="hw-display font-bold inline-flex items-center gap-2.5 px-6 py-4 bg-[#141821] hover:bg-[#232A38] text-[#F1EEE8] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                  style={{ fontSize: 'max(12px, calc(13 * var(--u)))', letterSpacing: '0.08em' }}
                >
                  <span>Launch PrashnPatra</span>
                  <ArrowRight className="w-4 h-4 text-[#D2A65A]" />
                </button>
                <span className="hw-mono text-[11px] text-[#5B6270]">
                  Zero Subscriptions · 100% Local Vault
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Hairline section divider */}
        <div className="max-w-[1380px] mx-auto px-5 sm:px-10 lg:px-14">
          <div className="h-px bg-[#141821]/15" />
        </div>

        {/* 4 Feature Cards — 4-column desktop / 2x2 mobile with scroll rise & internal parallax */}
        <section
          id="staffroom-features"
          ref={featuresRef}
          className="max-w-[1380px] mx-auto px-5 sm:px-10 lg:px-14"
          style={{
            paddingTop: 'clamp(56px, calc(84 * var(--u)), 108px)',
            paddingBottom: 'clamp(64px, calc(96 * var(--u)), 120px)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="hw-mono text-xs text-[#6B7280] tracking-wider mb-2">
                01–04 · Core Staffroom Desk
              </p>
              <h3
                className="hw-serif italic text-[#141821] leading-tight"
                style={{ fontSize: 'clamp(2rem, calc(42 * var(--u)), 3rem)' }}
              >
                Four instruments on one table.
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onLaunchStudio('exam')}
              className="hw-sans text-xs font-medium text-[#141821] underline underline-offset-4 hover:text-[#8A6321] cursor-pointer whitespace-nowrap w-fit"
            >
              Jump directly to workspace →
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {FEATURE_CARDS.map((card, idx) => (
              <div
                key={card.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={() => onLaunchStudio(card.mode)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLaunchStudio(card.mode);
                  }
                }}
                className="group flex flex-col cursor-pointer will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8893A]"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#1D222B] mb-3.5">
                  <img
                    ref={(el) => {
                      cardImgRefs.current[idx] = el;
                    }}
                    src={card.image}
                    alt={card.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover will-change-transform transition-opacity duration-300 group-hover:opacity-90"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0F141E]/50 via-transparent to-transparent pointer-events-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] hw-mono text-[#6B7280] mb-1">
                  <span>{card.index}.</span>
                  <span className="truncate">{card.meta}</span>
                </div>
                <h4
                  className="hw-display font-extrabold text-[#141821] leading-snug mb-1.5 group-hover:text-[#8A6321] transition-colors"
                  style={{ fontSize: 'clamp(0.85rem, calc(15 * var(--u)), 1.05rem)' }}
                >
                  {card.title}
                </h4>
                <p className="hw-sans text-[12px] sm:text-[13px] text-[#454D5C] leading-relaxed">
                  {card.subtitle}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Hairline section divider */}
        <div className="max-w-[1380px] mx-auto px-5 sm:px-10 lg:px-14">
          <div className="h-px bg-[#141821]/15" />
        </div>

        {/* Pinned "Time Saved Receipt" Calculators */}
        <section
          id="time-saved"
          ref={receiptSectionRef}
          className="relative max-w-[1380px] mx-auto px-5 sm:px-10 lg:px-14 min-h-[155vh]"
          style={{
            paddingTop: 'clamp(56px, calc(84 * var(--u)), 104px)',
            paddingBottom: 'clamp(72px, calc(108 * var(--u)), 132px)',
          }}
        >
          <div className="lg:sticky lg:top-[88px]">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="hw-mono text-xs text-[#6B7280] tracking-wider mb-2">
                  Weekly Time Ledger · Teachers&apos; Audit
                </p>
                <h3
                  className="hw-display font-black text-[#141821] leading-[0.94]"
                  style={{ fontSize: 'clamp(2rem, calc(48 * var(--u)), 3.4rem)' }}
                >
                  220 Minutes Back Every Week.
                </h3>
              </div>
              <p className="hw-sans text-sm text-[#454D5C] max-w-sm leading-relaxed">
                Keep scrolling to print all three weekly time-saved receipts straight from the staffroom desk calculators.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-start">
              {RECEIPT_SPECS.map((spec, idx) => (
                <div key={spec.id} className="flex flex-col items-center">
                  {/* Dark Desk Calculator (#22252c -> #121419) */}
                  <div className="hw-calc-shell relative z-10 w-full rounded-t-2xl rounded-b-xl p-4 sm:p-5 text-[#F1EEE8]">
                    <div className="flex items-center justify-between text-[10px] hw-mono text-[#F1EEE8]/55 mb-2.5">
                      <span>{spec.deskLabel}</span>
                      <span>{spec.modelCode}</span>
                    </div>

                    {/* Green-Grey LCD Display */}
                    <div className="hw-calc-lcd rounded-lg px-3.5 py-3 mb-3.5 flex items-baseline justify-between gap-2">
                      <span className="hw-mono text-[10px] font-medium tracking-wider uppercase opacity-80">
                        {spec.lcdLabel}
                      </span>
                      <div className="flex items-baseline gap-1">
                        <span
                          ref={(el) => {
                            lcdValueRefs.current[idx] = el;
                          }}
                          className="hw-mono font-medium text-2xl sm:text-3xl leading-none tracking-tight"
                        >
                          {String(spec.targetMinutes).padStart(3, '0')}
                        </span>
                        <span className="hw-mono text-[10px] font-medium opacity-80">
                          {spec.targetUnit}
                        </span>
                      </div>
                    </div>

                    {/* Tactile Desk Keycap Strip */}
                    <div className="grid grid-cols-4 gap-1.5 mb-3.5" aria-hidden="true">
                      {['MC', 'M+', '%', '='].map((k) => (
                        <div
                          key={k}
                          className={`hw-calc-key rounded h-6 flex items-center justify-center hw-mono text-[10px] ${
                            k === '=' ? 'text-[#D2A65A]' : 'text-[#F1EEE8]/65'
                          }`}
                        >
                          {k}
                        </div>
                      ))}
                    </div>

                    {/* Printer Output Slot */}
                    <div className="hw-calc-slot w-full h-2.5 rounded-full" />
                  </div>

                  {/* Zig-Zag Paper Receipt printing downward out of the calculator slot */}
                  <div className="w-[88%] -mt-1.5 overflow-hidden">
                    <div
                      ref={(el) => {
                        receiptPaperRefs.current[idx] = el;
                      }}
                      className="will-change-transform"
                    >
                      <div className="hw-receipt-paper px-5 pt-5 pb-4 hw-mono">
                        <div className="flex items-center justify-between text-[10px] text-[#5B6270] pb-2 border-b border-dashed border-[#141821]/25">
                          <span>PRASHNPATRA</span>
                          <span>{spec.receiptNo}</span>
                        </div>

                        <div className="py-3.5 space-y-2.5 text-xs">
                          {spec.rows.map((row) => (
                            <div
                              key={row.label}
                              className="flex items-baseline justify-between gap-2"
                            >
                              <span className="text-[#2E3440]">{row.label}</span>
                              <span className="font-medium text-[#141821] whitespace-nowrap">
                                {row.minutes}m
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 border-t border-dashed border-[#141821]/30 flex items-baseline justify-between gap-2">
                          <span className="text-[11px] uppercase tracking-wider font-medium text-[#454D5C]">
                            {spec.totalLabel}
                          </span>
                          <span
                            className={`font-medium whitespace-nowrap ${
                              spec.id === 'weekly-total'
                                ? 'text-base text-[#8A6321]'
                                : 'text-sm text-[#141821]'
                            }`}
                          >
                            {spec.totalMinutes} {spec.id === 'weekly-total' ? 'MIN/WEEK' : 'MIN'}
                          </span>
                        </div>

                        <p className="mt-3 pt-2.5 border-t border-[#141821]/10 hw-sans text-[11px] text-[#5B6270] leading-snug">
                          {spec.footerNote}
                        </p>
                      </div>
                      <div className="hw-receipt-zigzag" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Seamless warm bone-paper transition directly into the PrashnPatra Workspace */}
        <div className="max-w-[1380px] mx-auto px-5 sm:px-10 lg:px-14 pb-10">
          <div className="border-t border-[#141821]/15 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="hw-mono text-xs text-[#5B6270] tracking-wider uppercase">
              Ready to print · English, हिंदी &amp; मराठी
            </span>
            <button
              type="button"
              onClick={() => onLaunchStudio('exam')}
              className="hw-display font-bold inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#B8893A] hover:bg-[#D2A65A] text-white transition-colors cursor-pointer active:scale-[0.98]"
              style={{ fontSize: 'max(12px, calc(13 * var(--u)))', letterSpacing: '0.08em' }}
            >
              <span>Enter PrashnPatra Workspace</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
