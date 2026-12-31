import React, { useEffect, useMemo, useRef, useState } from 'react';
import academicVisual from '../assets/images/halden_academic_visual_1798646788383.jpg';

export type HaldenTargetMode = 'exam' | 'lesson' | 'daily_update';

interface HaldenBowlHeroProps {
  onLaunchStudio: (mode?: HaldenTargetMode) => void;
  onOpenArchive?: () => void;
  onOpenQuickGuide?: () => void;
  studioAnchorId?: string;
}

/* Tight Halden bowl-glow scroll keyframes: q = scrollY / innerHeight */
const KEY_Q = [0, 0.03, 0.08, 0.18, 0.35, 0.55, 0.75, 0.95, 1.15, 1.45];
const KEY_TIP = [0.56, 0.6, 0.68, 0.84, 1.08, 1.38, 1.72, 2.02, 2.26, 2.45];
const KEY_HALF = [0.64, 0.68, 0.76, 0.92, 1.18, 1.52, 1.92, 2.28, 2.55, 2.85];
const KEY_SOFT = [0.34, 0.36, 0.39, 0.44, 0.56, 0.68, 0.78, 0.86, 0.91, 0.95];
const RND = 0.25;

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerpKeyframes(keys: number[], vals: number[], q: number) {
  if (q <= keys[0]) return vals[0];
  const last = keys.length - 1;
  if (q >= keys[last]) return vals[last];
  for (let i = 0; i < last; i++) {
    if (q >= keys[i] && q <= keys[i + 1]) {
      const u = smoothstep(keys[i], keys[i + 1], q);
      return vals[i] + (vals[i + 1] - vals[i]) * u;
    }
  }
  return vals[last];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgbCss(c: [number, number, number], alpha = 1) {
  return alpha >= 0.999 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
}

interface CharToken {
  ch: string;
  globalIdx: number;
  accent?: boolean;
}

interface WordToken {
  chars: CharToken[];
}

function tokenizeLine(text: string, startIdx: number, accentWord?: string): { words: WordToken[]; nextIdx: number } {
  const rawWords = text.split(' ');
  let idx = startIdx;
  const words: WordToken[] = rawWords.map((w) => {
    const clean = w.replace(/[,.!?;:]/g, '');
    const isAccent = Boolean(accentWord && clean === accentWord);
    const chars: CharToken[] = Array.from(w).map((ch, cIdx) => {
      const isPunctAfterAccent = isAccent && cIdx >= accentWord!.length;
      const token: CharToken = {
        ch,
        globalIdx: idx++,
        accent: isAccent && !isPunctAfterAccent,
      };
      return token;
    });
    return { chars };
  });
  return { words, nextIdx: idx };
}

const STATEMENT_LINES = [
  'PrashnPatra is an AI teammate',
  'that drafts board papers, plans multi-page lessons,',
  'scans daily updates, prints OMR sheets and does anything',
  'in between to save your staffroom hours',
];

const HERO_LINE_1 = 'Meet PrashnPatra, your AI teammate';
const HERO_LINE_2 = 'for Indian teachers';

const SPLIT_LINE_1 = 'AI teammate that operates';
const SPLIT_LINE_2 = 'like teachers work';

export const HaldenBowlHero: React.FC<HaldenBowlHeroProps> = ({
  onLaunchStudio,
  onOpenArchive,
  onOpenQuickGuide,
  studioAnchorId = 'studio-top',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroWrapRef = useRef<HTMLDivElement | null>(null);
  const statementWrapRef = useRef<HTMLDivElement | null>(null);
  const splitRef = useRef<HTMLElement | null>(null);

  const statementCharRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const splitCharRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const statementTextRef = useRef<HTMLParagraphElement | null>(null);
  const splitImgRef = useRef<HTMLImageElement | null>(null);

  const [navHidden, setNavHidden] = useState(false);
  const [canvasVisible, setCanvasVisible] = useState(true);
  const [navCtaStage, setNavCtaStage] = useState<'hidden' | 'circle' | 'pill'>('hidden');
  const [splitRowRevealed, setSplitRowRevealed] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const heroTokens = useMemo(() => {
    const l1 = tokenizeLine(HERO_LINE_1, 0, 'PrashnPatra');
    const l2 = tokenizeLine(HERO_LINE_2, l1.nextIdx);
    return { l1: l1.words, l2: l2.words, total: l2.nextIdx };
  }, []);

  const statementTokens = useMemo(() => {
    let idx = 0;
    const lines = STATEMENT_LINES.map((line) => {
      const res = tokenizeLine(line, idx);
      idx = res.nextIdx;
      return res.words;
    });
    return { lines, total: idx };
  }, []);

  const splitTokens = useMemo(() => {
    const l1 = tokenizeLine(SPLIT_LINE_1, 0);
    const l2 = tokenizeLine(SPLIT_LINE_2, l1.nextIdx);
    return { l1: l1.words, l2: l2.words, total: l2.nextIdx };
  }, []);

  const scrollToAnchor = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToHowItWorks = () => {
    if (statementWrapRef.current) {
      const top = statementWrapRef.current.offsetTop + Math.round(window.innerHeight * 0.55);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  // Allow clicking the Studio wordmark to glide smoothly back to the hero
  useEffect(() => {
    const onReplay = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    window.addEventListener('prashnapatra:scroll-intro', onReplay);
    return () => window.removeEventListener('prashnapatra:scroll-intro', onReplay);
  }, []);

  // Main 96x60 Bowl-Glow pixel-shader canvas + scroll-driven letter reveals
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const W = 96;
    const H = 60;
    const imgData = ctx.createImageData(W, H);
    const data = imgData.data;

    const WHITE: [number, number, number] = [255, 255, 255];
    const BLUE: [number, number, number] = [63, 124, 255];
    const NAVY: [number, number, number] = [11, 29, 58];
    const SLATE: [number, number, number] = [92, 111, 146];
    const CYAN_HI: [number, number, number] = [143, 230, 244];

    const BOWL_CORE: [number, number, number] = [143, 213, 241]; // #8fd5f1
    const BOWL_RIM: [number, number, number] = [210, 218, 255];  // #d2daff

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const startTime = performance.now();
    let rafId = 0;

    let lastNavHidden = false;
    let lastCanvasVis = true;
    let lastCtaStage: 'hidden' | 'circle' | 'pill' = 'hidden';
    let lastSplitRow = false;

    const renderFrame = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const vh = Math.max(window.innerHeight || 800, 1);
      const scrollY = window.scrollY || 0;
      const q = scrollY / vh;

      // Initial bloom down from top edge (0.25s delay, 1.05s smoothstep)
      const bloom = prefersReduced ? 1 : smoothstep(0.25, 1.3, elapsedSec);
      const breath = prefersReduced ? 0 : Math.sin(now * 0.00033);

      // Interpolate keyframes for the hanging sky-cyan bowl
      const tip = (lerpKeyframes(KEY_Q, KEY_TIP, q) + breath * 0.018) * (0.08 + 0.92 * bloom);
      const half = (lerpKeyframes(KEY_Q, KEY_HALF, q) + breath * 0.025) * (0.35 + 0.65 * bloom);
      const soft = lerpKeyframes(KEY_Q, KEY_SOFT, q);

      // Render 96x60 pixel field (browser bilinear upscaling makes it silky)
      if (lastCanvasVis) {
        const aspect = (window.innerWidth || 1440) / vh;
        const safeTip = Math.max(tip, 0.01);
        const safeHalf = Math.max(half, 0.01);

        let p = 0;
        for (let py = 0; py < H; py++) {
          const y = (py + 0.5) / H;
          const yRatio = clamp(y / safeTip, 0, 1);
          const arch = Math.pow(1 - yRatio, 0.72);
          const inflatedHalf = safeHalf * (arch + RND * (1 - yRatio) * Math.sin(yRatio * Math.PI));

          for (let px = 0; px < W; px++) {
            const x = ((px + 0.5) / W - 0.5) * 2 * Math.max(0.75, Math.min(aspect / 1.45, 1.25));
            const ax = Math.abs(x);

            // Signed distance from bowl silhouette
            let fill = 0;
            if (y <= safeTip + soft) {
              const dEdge = inflatedHalf - ax;
              const edgeAlpha = smoothstep(-soft * 0.78, soft * 0.72, dEdge);
              const tipAlpha = smoothstep(safeTip + soft * 0.58, safeTip - soft * 0.78, y);
              fill = edgeAlpha * tipAlpha * (0.28 + 0.72 * bloom);
            }

            // Slight vertical glow enrichment during Scene 2 flood
            const floodBoost = smoothstep(0.65, 1.55, q);
            fill = clamp(fill * (1 + floodBoost * 0.25) + floodBoost * 0.14 * (1 - y * 0.45), 0, 1);

            // Core -> Rim -> White gradient blend
            const rimBand = smoothstep(0.18, 0.86, fill);
            const colFromRim = mixRgb(WHITE, BOWL_RIM, smoothstep(0.02, 0.48, fill));
            const finalCol = mixRgb(colFromRim, BOWL_CORE, rimBand * 0.92);

            data[p++] = finalCol[0];
            data[p++] = finalCol[1];
            data[p++] = finalCol[2];
            data[p++] = 255;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      // Scene 2: Pinned Statement scroll progress — finishes right as Navy Split slides up
      const p1 = clamp((q - 0.35) / 0.85, 0, 1);
      if (statementWrapRef.current) {
        if (statementTextRef.current) {
          const riseY = prefersReduced ? 0 : (1 - smoothstep(0, 0.28, p1)) * 42;
          statementTextRef.current.style.transform = `translate3d(0, ${riseY.toFixed(1)}px, 0)`;
        }

        const total = statementTokens.total;
        for (let i = 0; i < total; i++) {
          const span = statementCharRefs.current[i];
          if (!span) continue;
          const charStart = (i / Math.max(total - 1, 1)) * 0.78;
          const t = prefersReduced ? 1 : clamp((p1 - charStart) / 0.16, 0, 1);

          if (t <= 0.001) {
            span.style.opacity = '0.08';
            span.style.filter = 'blur(7px)';
            span.style.color = '#ffffff';
          } else if (t < 0.5) {
            const u = t / 0.5;
            span.style.opacity = (0.08 + u * 0.82).toFixed(3);
            span.style.filter = `blur(${((1 - u) * 7).toFixed(2)}px)`;
            span.style.color = rgbCss(mixRgb(WHITE, BLUE, u));
          } else {
            const u = (t - 0.5) / 0.5;
            span.style.opacity = (0.9 + u * 0.1).toFixed(3);
            span.style.filter = 'blur(0px)';
            span.style.color = rgbCss(mixRgb(BLUE, NAVY, u));
          }
        }
      }

      // Morphing navcta pill triggers at 40% statement reveal
      const nextCta: 'hidden' | 'circle' | 'pill' =
        p1 >= 0.44 ? 'pill' : p1 >= 0.36 ? 'circle' : 'hidden';
      if (nextCta !== lastCtaStage) {
        lastCtaStage = nextCta;
        setNavCtaStage(nextCta);
      }

      // Scene 3: Deep Navy Split Panel progress & reveal
      let p2 = 0;
      if (splitRef.current) {
        const rect = splitRef.current.getBoundingClientRect();
        p2 = clamp((vh - rect.top) / (vh * 0.95), 0, 1.15);
        const total = splitTokens.total;

        for (let i = 0; i < total; i++) {
          const span = splitCharRefs.current[i];
          if (!span) continue;
          const charStart = 0.08 + (i / Math.max(total - 1, 1)) * 0.62;
          const t = prefersReduced ? 1 : clamp((p2 - charStart) / 0.18, 0, 1);

          if (t < 0.5) {
            span.style.color = rgbCss(mixRgb(SLATE, CYAN_HI, t / 0.5));
          } else {
            span.style.color = rgbCss(mixRgb(CYAN_HI, WHITE, (t - 0.5) / 0.5));
          }
        }

        // Smooth scale zoom 1.08 -> 1.0 on architectural visual
        if (splitImgRef.current) {
          const zoom = prefersReduced ? 1 : 1.08 - 0.08 * clamp(p2, 0, 1);
          splitImgRef.current.style.transform = `scale(${zoom.toFixed(4)})`;
        }

        const nextSplitRow = prefersReduced || p2 > 0.92;
        if (nextSplitRow !== lastSplitRow) {
          lastSplitRow = nextSplitRow;
          setSplitRowRevealed(nextSplitRow);
        }
      }

      // Hide floating white Halden navbar early so two top navbars never stack
      const studioEl = document.getElementById(studioAnchorId);
      const studioTop = studioEl ? studioEl.getBoundingClientRect().top : 9999;
      const splitTop = splitRef.current ? splitRef.current.getBoundingClientRect().top : 9999;
      const nextNavHidden = studioTop <= 220 || splitTop <= 140;
      if (nextNavHidden !== lastNavHidden) {
        lastNavHidden = nextNavHidden;
        setNavHidden(nextNavHidden);
      }

      const nextCanvasVis = splitTop > -vh * 0.1 && studioTop > 80;
      if (nextCanvasVis !== lastCanvasVis) {
        lastCanvasVis = nextCanvasVis;
        setCanvasVisible(nextCanvasVis);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [statementTokens.total, splitTokens.total, studioAnchorId]);

  const chevronSvg = (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M4.5 2.5 8 6l-3.5 3.5"
        stroke="#0b1d3a"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const capabilities: Array<{
    id: string;
    label: React.ReactNode;
    icon: React.ReactNode;
    action: () => void;
  }> = [
    {
      id: 'cbse',
      label: (
        <span className="text-[11px] font-semibold tracking-[0.09em] uppercase leading-tight">
          CBSE NCERT
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 6.5h7.5a3 3 0 0 1 3 3V22a2.5 2.5 0 0 0-2.5-2.5H5V6.5Z" strokeLinejoin="round" />
          <path d="M23 6.5h-4.5a3 3 0 0 0-3 3V22a2.5 2.5 0 0 1 2.5-2.5H23V6.5Z" strokeLinejoin="round" />
        </svg>
      ),
      action: () => onLaunchStudio('exam'),
    },
    {
      id: 'commerce',
      label: (
        <span className="font-editorial italic text-[14.5px] leading-tight tracking-normal">
          Class 11–12 Commerce
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="5" y="6" width="18" height="16" rx="2" />
          <path d="M5 11h18M12 11v11M17.5 15h2.5M17.5 18.5h2.5" strokeLinecap="round" />
        </svg>
      ),
      action: () => onLaunchStudio('exam'),
    },
    {
      id: 'daily',
      label: (
        <span className="text-[10.5px] font-semibold tracking-[0.11em] uppercase leading-tight">
          DAILY UPDATE
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="5" y="5" width="18" height="18" rx="2.5" />
          <path d="M5 10.5h18M5 15.5h18M10.5 10.5V23" strokeLinecap="round" />
        </svg>
      ),
      action: () => onLaunchStudio('daily_update'),
    },
    {
      id: 'lesson',
      label: (
        <span className="text-[10.5px] font-semibold tracking-[0.11em] uppercase leading-tight">
          LESSON PLANNER
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="8" cy="8" r="2.5" />
          <circle cx="20" cy="8" r="2.5" />
          <circle cx="14" cy="20" r="2.5" />
          <path d="M10.5 8h7M9.2 10.2 12.8 17.8M18.8 10.2 15.2 17.8" strokeLinecap="round" />
        </svg>
      ),
      action: () => onLaunchStudio('lesson'),
    },
    {
      id: 'omr',
      label: (
        <span className="inline-block px-2 py-0.5 border border-[#0b1d3a]/35 text-[10px] font-semibold tracking-[0.1em] uppercase leading-tight">
          OMR &amp; SETS
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="9.5" cy="9.5" r="2.2" fill="currentColor" />
          <circle cx="18.5" cy="9.5" r="2.2" />
          <circle cx="9.5" cy="18.5" r="2.2" />
          <circle cx="18.5" cy="18.5" r="2.2" fill="currentColor" />
        </svg>
      ),
      action: () => onLaunchStudio('exam'),
    },
    {
      id: 'hod',
      label: (
        <span className="text-[10.5px] font-semibold tracking-[0.11em] uppercase leading-tight">
          HOD MATRIX
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 19.5V11M11 19.5V7M17 19.5v-5.5M23 19.5v-10M4 22.5h20" strokeLinecap="round" />
        </svg>
      ),
      action: () => onLaunchStudio('exam'),
    },
    {
      id: 'langs',
      label: (
        <span className="text-[12px] font-medium tracking-tight leading-tight">
          hindi <span className="opacity-45">•</span>{' '}
          <span className="halden-deva text-[12.5px]">मराठी</span>
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 8h10M10 5.5v2.5M7 8c1 4 4.5 7.5 8 9M13.5 8c-1.2 4-4 7-7.5 9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 22l3.5-8 3.5 8M17.2 19.2h4.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      action: () => onLaunchStudio('exam'),
    },
    {
      id: 'print',
      label: (
        <span className="text-[10.5px] font-semibold tracking-[0.11em] uppercase leading-tight">
          A4 PRINT
        </span>
      ),
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 10V5.5h12V10M8 19H5.5v-7.5A1.5 1.5 0 0 1 7 10h14a1.5 1.5 0 0 1 1.5 1.5V19H20" strokeLinejoin="round" />
          <rect x="8" y="16" width="12" height="7" rx="1" />
        </svg>
      ),
      action: () => onLaunchStudio('exam'),
    },
  ];

  return (
    <div ref={heroWrapRef} className="halden-root no-print bg-white">
      {/* Low-Res 96x60 Bilinear-Upscaled Bowl-Glow Canvas */}
      <canvas
        ref={canvasRef}
        id="bg"
        width={96}
        height={60}
        aria-hidden="true"
        className="halden-bg-canvas no-print"
        style={{ opacity: canvasVisible ? 1 : 0 }}
      />

      {/* Floating White Pill Navbar */}
      <header
        aria-label="PrashnPatra landing navigation"
        className={`halden-nav no-print ${navHidden ? 'is-hidden' : ''}`}
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap"
          style={{ color: '#0b1d3a', textDecoration: 'none' }}
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="10.5" fill="#5b7cf0" />
            <circle cx="12" cy="12" r="4.2" fill="#ffffff" fillOpacity="0.92" />
          </svg>
          <span
            style={{
              fontSize: '17px',
              fontWeight: 500,
              letterSpacing: '-0.02em',
              color: '#0b1d3a',
            }}
          >
            PrashnPatra
            <span className="mx-1.5 opacity-35 font-normal">•</span>
            <span className="halden-deva text-[15.5px]">प्रश्नपत्र</span>
          </span>
        </a>

        <nav className="halden-nav-links" aria-label="Landing sections">
          <button
            type="button"
            className="halden-nav-link"
            onClick={() => onLaunchStudio('exam')}
          >
            Exam Studio
          </button>
          <button
            type="button"
            className="halden-nav-link"
            onClick={() => onLaunchStudio('lesson')}
          >
            Lesson Planner
          </button>
          <button
            type="button"
            className="halden-nav-link"
            onClick={() => onLaunchStudio('daily_update')}
          >
            Daily Update
          </button>
          <button
            type="button"
            className="halden-nav-link"
            onClick={() => (onOpenArchive ? onOpenArchive() : onLaunchStudio('exam'))}
          >
            Class 1–12 Vault
          </button>
          <button
            type="button"
            className="halden-nav-link"
            onClick={scrollToHowItWorks}
          >
            How it Works
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            className="halden-nav-link hidden sm:inline-block"
            onClick={() => (onOpenQuickGuide ? onOpenQuickGuide() : scrollToAnchor(studioAnchorId))}
          >
            Quick Guide
          </button>

          <div className="hd-navcta-wrap">
            <button
              type="button"
              onClick={() => onLaunchStudio('exam')}
              aria-label="Open Studio"
              className={`hd-navcta ${
                navCtaStage === 'pill'
                  ? 'is-pill'
                  : navCtaStage === 'circle'
                    ? 'is-circle'
                    : ''
              }`}
            >
              <span className="hd-navcta-label">Open Studio</span>
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  background: '#2fe0d0',
                  boxShadow: '0 0 10px rgba(47,224,208,0.8)',
                }}
              />
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================ */}
      {/* SCENE 1: Daylight Hero (100vh, min-height: 640px)                */}
      {/* ================================================================ */}
      <section id="top" className="halden-hero-stage">
        <div
          className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pt-[118px] sm:pt-[134px] flex-1 flex flex-col"
        >
          {/* Letter-by-letter blur-to-sharp headline */}
          <h1 className="halden-hero-h1">
            {heroTokens.l1.map((word, wIdx) => (
              <React.Fragment key={`h1l1-${wIdx}`}>
                <span className="halden-word">
                  {word.chars.map((tk) => (
                    <span
                      key={`hc-${tk.globalIdx}`}
                      className={`halden-hero-char ${tk.accent ? 'is-accent' : ''}`}
                      style={{
                        animationDelay: `${(0.18 + tk.globalIdx * 0.022).toFixed(3)}s`,
                      }}
                    >
                      {tk.ch}
                    </span>
                  ))}
                </span>
                {wIdx < heroTokens.l1.length - 1 ? ' ' : ''}
              </React.Fragment>
            ))}
            <br />
            {heroTokens.l2.map((word, wIdx) => (
              <React.Fragment key={`h1l2-${wIdx}`}>
                <span className="halden-word">
                  {word.chars.map((tk) => (
                    <span
                      key={`hc-${tk.globalIdx}`}
                      className="halden-hero-char"
                      style={{
                        animationDelay: `${(0.18 + tk.globalIdx * 0.022).toFixed(3)}s`,
                      }}
                    >
                      {tk.ch}
                    </span>
                  ))}
                </span>
                {wIdx < heroTokens.l2.length - 1 ? ' ' : ''}
              </React.Fragment>
            ))}
          </h1>

          {/* Trust Line (desktop pinned at 58vh, flows cleanly on <= 820px) */}
          <p
            className="halden-fade-up halden-hero-trust"
            style={{
              position: 'absolute',
              top: '58vh',
              left: 'clamp(24px, 4vw, 56px)',
              maxWidth: 'min(380px, 42vw)',
              fontSize: '15.5px',
              lineHeight: 1.52,
              fontWeight: 400,
              color: 'rgba(11, 29, 58, 0.72)',
              animationDelay: '1.15s',
            }}
          >
            Teachers across CBSE, ICSE &amp; State Boards trust PrashnPatra
          </p>

          {/* Primary Hero CTA (desktop bottom: 7.5vh, flows cleanly on <= 820px) */}
          <div
            className="halden-fade-up halden-hero-cta z-20"
            style={{
              position: 'absolute',
              bottom: '7.5vh',
              left: 'clamp(24px, 4vw, 56px)',
              animationDelay: '1.3s',
            }}
          >
            <button
              type="button"
              className="hd-btn lg"
              onClick={() => onLaunchStudio('exam')}
            >
              <span>Open Studio</span>
              <span className="hd-dot-slot" aria-hidden="true">
                <span className="hd-dot">{chevronSvg}</span>
              </span>
            </button>
          </div>
        </div>

        {/* 4x2 School & Board Capability Grid */}
        <div
          className="halden-cap-grid z-10"
          role="region"
          aria-label="PrashnPatra school and board capabilities"
        >
          {capabilities.map((cap) => (
            <button
              key={cap.id}
              type="button"
              onClick={cap.action}
              className="halden-cap-cell"
            >
              <span className="opacity-80">{cap.icon}</span>
              <span>{cap.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ================================================================ */}
      {/* SCENE 2: Pinned Scroll-Reveal Statement (306vh, margin -31vh)    */}
      {/* ================================================================ */}
      <section
        ref={statementWrapRef}
        className="halden-statement-wrap"
        aria-label="What PrashnPatra does"
      >
        <div className="halden-statement-pin">
          <p ref={statementTextRef} className="halden-statement-text">
            {statementTokens.lines.map((words, lIdx) => (
              <React.Fragment key={`sl-${lIdx}`}>
                {words.map((word, wIdx) => (
                  <React.Fragment key={`sl-${lIdx}-w-${wIdx}`}>
                    <span className="halden-word">
                      {word.chars.map((tk) => (
                        <span
                          key={`sc-${tk.globalIdx}`}
                          ref={(el) => {
                            statementCharRefs.current[tk.globalIdx] = el;
                          }}
                          style={{
                            display: 'inline-block',
                            opacity: 0.08,
                            filter: 'blur(7px)',
                            color: '#ffffff',
                          }}
                        >
                          {tk.ch}
                        </span>
                      ))}
                    </span>
                    {wIdx < words.length - 1 ? ' ' : ''}
                  </React.Fragment>
                ))}
                {lIdx < statementTokens.lines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </p>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SCENE 3: Deep Navy Split Panel (#0e1f3d) into Studio Below       */}
      {/* ================================================================ */}
      <section
        ref={splitRef}
        className="halden-split"
        aria-label="Built for Indian classrooms"
      >
        <div className="halden-split-left">
          <div className="halden-split-guide" aria-hidden="true" />

          <h2 className="halden-split-h2">
            {splitTokens.l1.map((word, wIdx) => (
              <React.Fragment key={`sp1-${wIdx}`}>
                <span className="halden-word">
                  {word.chars.map((tk) => (
                    <span
                      key={`spc-${tk.globalIdx}`}
                      ref={(el) => {
                        splitCharRefs.current[tk.globalIdx] = el;
                      }}
                      style={{ color: '#5c6f92', display: 'inline-block' }}
                    >
                      {tk.ch}
                    </span>
                  ))}
                </span>
                {wIdx < splitTokens.l1.length - 1 ? ' ' : ''}
              </React.Fragment>
            ))}
            <br />
            {splitTokens.l2.map((word, wIdx) => (
              <React.Fragment key={`sp2-${wIdx}`}>
                <span className="halden-word">
                  {word.chars.map((tk) => (
                    <span
                      key={`spc-${tk.globalIdx}`}
                      ref={(el) => {
                        splitCharRefs.current[tk.globalIdx] = el;
                      }}
                      style={{ color: '#5c6f92', display: 'inline-block' }}
                    >
                      {tk.ch}
                    </span>
                  ))}
                </span>
                {wIdx < splitTokens.l2.length - 1 ? ' ' : ''}
              </React.Fragment>
            ))}
          </h2>

          {/* Ruled Row fading up once p2 > 0.92 */}
          <div
            className="pt-8 border-t border-white/15 flex flex-col gap-5 max-w-[620px]"
            style={{
              opacity: splitRowRevealed ? 1 : 0,
              transform: splitRowRevealed ? 'translate3d(0,0,0)' : 'translate3d(0,22px,0)',
              transition: 'opacity 520ms cubic-bezier(0.16,1,0.3,1), transform 560ms cubic-bezier(0.16,1,0.3,1)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-10">
              <h3 className="text-[14px] font-medium tracking-[-0.01em] text-white whitespace-nowrap shrink-0 pt-1">
                Built for Indian Classrooms
              </h3>
              <p className="text-[15px] sm:text-[16px] leading-[1.6] text-[#c7d5ec]">
                Format faster. Grade smarter. Stop typing registers by hand. PrashnPatra
                handles CBSE Class 1–12 blueprints, Accountancy tables, Daily Update photo
                scans, and A4 print layouts—so you stay focused on teaching.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                className="hd-btn on-dark"
                onClick={() => onLaunchStudio('exam')}
              >
                <span>Enter Workspace</span>
                <span className="hd-dot-slot" aria-hidden="true">
                  <span className="hd-dot">{chevronSvg}</span>
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="halden-split-right">
          {!imgFailed ? (
            <img
              ref={splitImgRef}
              src={academicVisual}
              alt="Floating CBSE A4 Exam Paper, Daily Update schedule grid, and Visual Lesson Plan in architectural perspective"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center will-change-transform"
              style={{ transform: 'scale(1.08)' }}
            />
          ) : (
            <div
              className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
              style={{
                background:
                  'radial-gradient(circle at 30% 25%, rgba(91,124,240,0.32), transparent 55%), radial-gradient(circle at 75% 75%, rgba(47,224,208,0.22), transparent 50%), #0a162c',
              }}
            >
              <svg viewBox="0 0 120 90" className="w-40 h-28 mb-4 opacity-90" fill="none">
                <rect x="18" y="14" width="52" height="62" rx="3" fill="#ffffff" fillOpacity="0.92" />
                <rect x="44" y="24" width="56" height="44" rx="3" fill="#8fd5f1" fillOpacity="0.88" />
                <path d="M28 28h32M28 36h26M28 44h30" stroke="#0b1d3a" strokeWidth="2" strokeOpacity="0.35" strokeLinecap="round" />
              </svg>
              <p className="text-sm font-medium text-[#d2daff]">
                CBSE Papers · Daily Update · Lesson Plans
              </p>
            </div>
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(14,31,61,0.32) 0%, transparent 24%), linear-gradient(180deg, transparent 78%, rgba(11,29,58,0.55) 100%)',
            }}
          />
        </div>
      </section>
    </div>
  );
};
