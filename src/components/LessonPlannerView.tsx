import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRightCircle,
  BookOpen,
  Download,
  FileUp,
  Globe,
  KeyRound,
  Loader2,
  Package,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  ALL_BOARDS,
  getCurriculumForSelection,
  getSubjectsForGradeAndStream,
  inferStreamForSubject,
} from '../data/boards';
import { SUBJECT_LIST } from '../data/localization';
import { sanitizeDiagramSvg } from '../data/svgDiagrams';
import {
  deleteSavedLessonPlan,
  getAllSavedLessonPlans,
  upsertSavedLessonPlan,
} from '../db/indexedDb';
import type {
  AISettings,
  BoardType,
  ReferenceSourceItem,
  SubjectKey,
} from '../types/exam';
import type {
  ConceptBranch,
  LessonPeriod,
  LessonPlanState,
  LessonVisualBox,
} from '../types/lessonPlan';
import {
  createStableId,
  extractedResultToSourceItem,
  extractReferenceFile,
  mergeReferenceSources,
} from '../utils/fileExtractor';
import { validateReferenceFile } from '../utils/fileGuardrails';
import {
  callGeminiDirect,
  getGeminiPoolStatus,
  isMissingGeminiKeyError,
} from '../utils/geminiDirect';
import { createStarterLessonPlan } from '../utils/lessonPlanGenerator';
import { DEFAULT_SCHOOL_BRANDING, type SchoolBranding } from '../utils/schoolBranding';
import { fetchReferenceFromUrl } from '../utils/webReferenceFetcher';
import { DiagramPickerModal } from './DiagramPickerModal';
import { MobileAutoFitSheet } from './MobileAutoFitSheet';
import { PrivacyBlurOverlay } from './PrivacyBlurOverlay';
import { ReferenceSourceChips } from './ReferenceSourceChips';

const ACTIVE_LESSON_ID_KEY = 'prashnapatra_active_lesson_id_v1';
const ACTIVE_LESSON_SNAPSHOT_KEY = 'prashnapatra_active_lesson_snapshot_v1';

interface LessonPlannerViewProps {
  initialSchoolName: string;
  initialBoard: BoardType;
  initialClassLevel: number;
  initialSubject: SubjectKey;
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  onOpenSettings: (tab?: 'ai' | 'branding' | 'cloud') => void;
  onRequireGeminiKey: () => void;
  onGenerateExamFromLesson: (plan: LessonPlanState) => void;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
  privacyBlur?: boolean;
  onTogglePrivacyBlur?: () => void;
  mobilePane?: 'setup' | 'preview';
  onMobileSwitchToPreview?: () => void;
  schoolBranding?: SchoolBranding;
  onExportChapterPack?: (plan: LessonPlanState) => void;
  exportingChapterPack?: boolean;
}

const ConceptMindMapSvg: React.FC<{
  chapterTitle: string;
  branches: ConceptBranch[];
}> = ({ chapterTitle, branches }) => {
  const safeBranches = branches.slice(0, 4);
  // 4-quadrant SVG layout (720 x 230 viewBox) with crisp hex colors for reliable html2canvas/jsPDF export
  const positions = [
    { x: 18, y: 16, lineX1: 270, lineY1: 105, lineX2: 205, lineY2: 56 },
    { x: 500, y: 16, lineX1: 450, lineY1: 105, lineX2: 500, lineY2: 56 },
    { x: 18, y: 142, lineX1: 270, lineY1: 125, lineX2: 205, lineY2: 174 },
    { x: 500, y: 142, lineX1: 450, lineY1: 125, lineX2: 500, lineY2: 174 },
  ];

  const centerText =
    chapterTitle.length > 34 ? `${chapterTitle.slice(0, 32).trim()}…` : chapterTitle;

  return (
    <div
      className="lesson-mindmap-box my-3 rounded-lg p-2"
      style={{
        border: '1px solid #cbd5e1',
        backgroundColor: '#f8fafc',
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
      }}
    >
      <div
        className="text-[10px] font-bold uppercase tracking-wider mb-1 px-1"
        style={{ color: '#475569' }}
      >
        Concept Flow &amp; Mind Map
      </div>
      <svg
        viewBox="0 0 720 226"
        className="w-full h-auto block"
        role="img"
        aria-label={`Concept mind map for ${chapterTitle}`}
      >
        {/* Connectors */}
        {safeBranches.map((_, idx) => {
          const pos = positions[idx];
          if (!pos) return null;
          return (
            <line
              key={`line-${idx}`}
              x1={pos.lineX1}
              y1={pos.lineY1}
              x2={pos.lineX2}
              y2={pos.lineY2}
              stroke="#64748b"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
          );
        })}

        {/* Central Chapter Node */}
        <rect
          x="262"
          y="84"
          width="196"
          height="58"
          rx="10"
          fill="#1e293b"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <text
          x="360"
          y="108"
          textAnchor="middle"
          fill="#eab308"
          fontSize="9.5"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
        >
          CHAPTER FOCUS
        </text>
        <text
          x="360"
          y="125"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="11"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
        >
          {centerText}
        </text>

        {/* Branch Nodes */}
        {safeBranches.map((branch, idx) => {
          const pos = positions[idx];
          if (!pos) return null;
          const bTitle =
            branch.title.length > 26 ? `${branch.title.slice(0, 24)}…` : branch.title;
          const s1 = (branch.subNodes[0] || '').slice(0, 30);
          const s2 = (branch.subNodes[1] || '').slice(0, 30);
          return (
            <g key={`branch-${idx}`}>
              <rect
                x={pos.x}
                y={pos.y}
                width="202"
                height="68"
                rx="8"
                fill="#ffffff"
                stroke="#94a3b8"
                strokeWidth="1.2"
              />
              <rect
                x={pos.x}
                y={pos.y}
                width="202"
                height="21"
                rx="7"
                fill="#e2e8f0"
              />
              <text
                x={pos.x + 10}
                y={pos.y + 14}
                fill="#0f172a"
                fontSize="10"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                {idx + 1}. {bTitle}
              </text>
              <text
                x={pos.x + 10}
                y={pos.y + 37}
                fill="#334155"
                fontSize="9.5"
                fontFamily="Inter, sans-serif"
              >
                • {s1 || 'Key concepts'}
              </text>
              {s2 && (
                <text
                  x={pos.x + 10}
                  y={pos.y + 53}
                  fill="#475569"
                  fontSize="9.5"
                  fontFamily="Inter, sans-serif"
                >
                  • {s2}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const VisualBoxCard: React.FC<{ box: LessonVisualBox }> = ({ box }) => {
  if (box.kind === 't_account') {
    const maxLen = Math.max(box.leftRows?.length || 0, box.rightRows?.length || 0);
    return (
      <div
        className="lesson-visual-box my-2.5 rounded overflow-hidden"
        style={{
          border: '1px solid #334155',
          backgroundColor: '#ffffff',
          breakInside: 'avoid',
          pageBreakInside: 'avoid',
        }}
      >
        <div
          className="px-3 py-1 text-[11px] font-bold flex items-center justify-between"
          style={{ backgroundColor: '#1e293b', color: '#ffffff' }}
        >
          <span>{box.title}</span>
          <span style={{ color: '#eab308' }}>T-Account Format</span>
        </div>
        <table className="w-full border-collapse text-[11px] tabular-nums">
          <thead>
            <tr style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}>
              <th
                className="px-2.5 py-1 text-left font-semibold"
                style={{ borderBottom: '1px solid #334155', borderRight: '1.5px solid #0f172a', width: '50%' }}
              >
                {box.leftLabel || 'Dr.'}
              </th>
              <th
                className="px-2.5 py-1 text-left font-semibold"
                style={{ borderBottom: '1px solid #334155', width: '50%' }}
              >
                {box.rightLabel || 'Cr.'}
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: maxLen }).map((_, idx) => (
              <tr key={idx}>
                <td
                  className="px-2.5 py-1 font-mono text-[10.5px]"
                  style={{
                    borderBottom: idx < maxLen - 1 ? '1px solid #e2e8f0' : 'none',
                    borderRight: '1.5px solid #0f172a',
                    color: '#1e293b',
                  }}
                >
                  {box.leftRows?.[idx] || ''}
                </td>
                <td
                  className="px-2.5 py-1 font-mono text-[10.5px]"
                  style={{
                    borderBottom: idx < maxLen - 1 ? '1px solid #e2e8f0' : 'none',
                    color: '#1e293b',
                  }}
                >
                  {box.rightRows?.[idx] || ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (box.kind === 'schedule' && box.tableHeaders && box.tableRows) {
    return (
      <div
        className="lesson-visual-box my-2.5 rounded overflow-hidden"
        style={{
          border: '1px solid #334155',
          backgroundColor: '#ffffff',
          breakInside: 'avoid',
          pageBreakInside: 'avoid',
        }}
      >
        <div
          className="px-3 py-1 text-[11px] font-bold"
          style={{ backgroundColor: '#1e293b', color: '#ffffff' }}
        >
          {box.title}
        </div>
        <table className="w-full border-collapse text-[11px] tabular-nums">
          <thead>
            <tr style={{ backgroundColor: '#f1f5f9', color: '#0f172a' }}>
              {box.tableHeaders.map((h, idx) => (
                <th
                  key={idx}
                  className="px-2 py-1 text-left font-semibold"
                  style={{ border: '1px solid #cbd5e1' }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {box.tableRows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className="px-2 py-1 whitespace-pre-line align-top"
                    style={{ border: '1px solid #e2e8f0', color: '#1e293b' }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const isFormula = box.kind === 'formula';
  return (
    <div
      className="my-2.5 rounded px-3.5 py-2.5"
      style={{
        backgroundColor: isFormula ? '#f8fafc' : '#1e293b',
        color: isFormula ? '#0f172a' : '#f8fafc',
        border: isFormula ? '1.25px solid #475569' : '1.5px solid #0f172a',
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
      }}
    >
      <div
        className="text-[11px] font-bold uppercase tracking-wider mb-1.5"
        style={{ color: isFormula ? '#0f172a' : '#eab308' }}
      >
        {box.title}
      </div>
      <div className="space-y-1 text-[11.5px] leading-relaxed">
        {(box.lines || []).map((line, idx) => (
          <div key={idx}>{line}</div>
        ))}
      </div>
    </div>
  );
};

const PeriodCard: React.FC<{
  period: LessonPeriod;
  onOpenDiagramPicker: (periodNumber: number) => void;
  onRemoveDiagram: (periodNumber: number) => void;
  onToggleComplete: (periodNumber: number) => void;
}> = ({ period, onOpenDiagramPicker, onRemoveDiagram, onToggleComplete }) => (
  <div
    className="lesson-period-card rounded-lg p-3.5 mb-3.5"
    style={{
      border: period.completed ? '1.5px solid #059669' : '1px solid #cbd5e1',
      backgroundColor: '#ffffff',
      breakInside: 'avoid',
      pageBreakInside: 'avoid',
    }}
  >
    <div
      className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5"
      style={{ borderBottom: '1px solid #e2e8f0' }}
    >
      <div className="flex items-center gap-2">
        <span
          className="px-2 py-0.5 rounded text-[10.5px] font-bold tabular-nums"
          style={{
            backgroundColor: period.completed ? '#059669' : '#1e293b',
            color: '#ffffff',
          }}
        >
          Period {period.periodNumber}
        </span>
        <h4 className="text-[13px] font-bold" style={{ color: '#0f172a' }}>
          {period.title}
        </h4>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-medium tabular-nums" style={{ color: '#475569' }}>
          {period.durationMinutes} min · {period.method}
        </span>
        <label className="no-print inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border border-emerald-500/40 bg-emerald-50 text-emerald-900 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(period.completed)}
            onChange={() => onToggleComplete(period.periodNumber)}
            className="w-3 h-3 accent-emerald-600"
          />
          {period.completed ? 'Completed' : 'Pending'}
        </label>
        <button
          type="button"
          onClick={() => onOpenDiagramPicker(period.periodNumber)}
          title="Insert Diagram / Graph into this period"
          className="no-print px-2 py-0.5 rounded text-[10px] font-semibold border border-white/[0.10] bg-white/[0.06] text-slate-200 hover:bg-amber-500/15 hover:border-amber-400 cursor-pointer"
        >
          📐 Diagram
        </button>
      </div>
    </div>

    {/* Visual Box (Blackboard / Formula / T-Account / Schedule) */}
    <VisualBoxCard box={period.visualBox} />

    {/* Optional Printable SVG Diagram / Graph */}
    {period.diagramSvg && (
      <div
        className="relative my-2.5 p-2 rounded inline-block max-w-full"
        style={{ border: '1px solid #cbd5e1', backgroundColor: '#ffffff' }}
      >
        <button
          type="button"
          onClick={() => onRemoveDiagram(period.periodNumber)}
          title="Remove diagram"
          className="no-print absolute top-1 right-1 p-1 rounded bg-white/[0.06] border border-white/[0.10] text-rose-600 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
        <div
          className="max-w-[340px] [&>svg]:w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: sanitizeDiagramSvg(period.diagramSvg) }}
        />
        {period.diagramCaption && (
          <div className="text-[10.5px] font-medium text-center mt-1" style={{ color: '#475569' }}>
            {period.diagramCaption}
          </div>
        )}
      </div>
    )}

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11.5px] mt-2">
      <div>
        <div className="font-bold mb-1" style={{ color: '#0f172a' }}>
          Learning Objectives &amp; Teacher Actions
        </div>
        <ul className="list-disc list-inside space-y-0.5" style={{ color: '#334155' }}>
          {period.objectives.map((o, i) => (
            <li key={`obj-${i}`}>{o}</li>
          ))}
          {period.teacherActivities.map((t, i) => (
            <li key={`ta-${i}`}>{t}</li>
          ))}
        </ul>
      </div>
      <div>
        <div className="font-bold mb-1" style={{ color: '#0f172a' }}>
          Student Activity, Check &amp; Homework
        </div>
        <ul className="list-disc list-inside space-y-0.5" style={{ color: '#334155' }}>
          {period.studentActivities.map((s, i) => (
            <li key={`sa-${i}`}>{s}</li>
          ))}
        </ul>
        <div
          className="mt-1.5 pt-1.5 text-[11px]"
          style={{ borderTop: '1px dashed #cbd5e1', color: '#334155' }}
        >
          <strong>Check:</strong> {period.assessmentCheck}
        </div>
        <div className="mt-0.5 text-[11px]" style={{ color: '#334155' }}>
          <strong>Homework:</strong> {period.homework}
        </div>
      </div>
    </div>
  </div>
);

export const LessonPlannerView: React.FC<LessonPlannerViewProps> = ({
  initialSchoolName,
  initialBoard,
  initialClassLevel,
  initialSubject,
  aiSettings,
  hasServerGeminiKey,
  onOpenSettings,
  onRequireGeminiKey,
  onGenerateExamFromLesson,
  onShowToast,
  privacyBlur = false,
  onTogglePrivacyBlur,
  mobilePane = 'setup',
  onMobileSwitchToPreview,
  schoolBranding = DEFAULT_SCHOOL_BRANDING,
  onExportChapterPack,
  exportingChapterPack = false,
}) => {
  const [schoolName, setSchoolName] = useState(initialSchoolName);
  const [board, setBoard] = useState<BoardType>(initialBoard);
  const [classLevel, setClassLevel] = useState<number>(initialClassLevel);
  const [subject, setSubject] = useState<SubjectKey>(initialSubject);
  const [chapterTitle, setChapterTitle] = useState(
    initialSubject === 'accountancy'
      ? 'Accounting for Partnership Firms & Reconstitution'
      : initialSubject === 'economics'
        ? 'National Income & Related Aggregates'
        : 'Nutrition in Plants & Photosynthesis'
  );
  const [periodCount, setPeriodCount] = useState<number>(4);
  const [periodDuration, setPeriodDuration] = useState<number>(40);
  const [teacherName, setTeacherName] = useState('Ms. Ananya Sharma');
  const [referenceNotes, setReferenceNotes] = useState('');
  const [referenceSources, setReferenceSources] = useState<ReferenceSourceItem[]>([]);
  const [refUrl, setRefUrl] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [extractingFile, setExtractingFile] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [diagramTargetPeriod, setDiagramTargetPeriod] = useState<number | null>(null);
  const [savedPlans, setSavedPlans] = useState<LessonPlanState[]>([]);
  const [lessonDbHydrated, setLessonDbHydrated] = useState(false);
  const [usingOfflineBank, setUsingOfflineBank] = useState<boolean>(
    () => getGeminiPoolStatus(aiSettings).usingOfflineFallback
  );

  const [plan, setPlan] = useState<LessonPlanState>(() =>
    createStarterLessonPlan({
      schoolName: initialSchoolName,
      board: initialBoard,
      classLevel: initialClassLevel,
      subject: initialSubject,
      chapterTitle:
        initialSubject === 'accountancy'
          ? 'Accounting for Partnership Firms & Reconstitution'
          : initialSubject === 'economics'
            ? 'National Income & Related Aggregates'
            : 'Nutrition in Plants & Photosynthesis',
      periodCount: 4,
      duration: 40,
      teacherName: 'Ms. Ananya Sharma',
      referenceNotes: '',
    })
  );

  const pageRefs = useRef<Array<HTMLElement | null>>([]);
  const lastSavedJsonRef = useRef<string>('');
  const autoSaveTimerRef = useRef<number | null>(null);

  const syncFormFromPlan = (p: LessonPlanState) => {
    setSchoolName(p.schoolName);
    setBoard(p.board);
    setClassLevel(p.classLevel);
    setSubject(p.subject);
    setChapterTitle(p.chapterTitle);
    setPeriodCount(p.periods.length || 4);
    setPeriodDuration(p.periodDuration || 40);
    setTeacherName(p.teacherName || 'Subject Teacher');
    setReferenceNotes(p.referenceNotes || '');
  };

  // Hydrate saved lesson plans from IndexedDB once on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await getAllSavedLessonPlans();
        if (!active) return;
        setSavedPlans(list);
        const storedId = localStorage.getItem(ACTIVE_LESSON_ID_KEY);
        const match = storedId ? list.find((lp) => lp.id === storedId) : list[0];
        if (match && match.id) {
          lastSavedJsonRef.current = JSON.stringify(match);
          setPlan(match);
          syncFormFromPlan(match);
        }
      } catch {
        // Safe in-memory fallback if IndexedDB is blocked
      } finally {
        if (active) setLessonDbHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist lightweight snapshot of the active plan so Exam Studio's Chapter Pack PDF uses it
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_LESSON_SNAPSHOT_KEY, JSON.stringify(plan));
    } catch {
      // Ignore quota errors
    }
  }, [plan]);

  // Safe debounced auto-save for the exact active plan ID (never overwrites other saved plans)
  useEffect(() => {
    if (!lessonDbHydrated || !plan.id) return;
    const serialized = JSON.stringify(plan);
    if (serialized === lastSavedJsonRef.current) return;

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    const snapshotPlan = plan;
    const snapshotSerialized = serialized;
    autoSaveTimerRef.current = window.setTimeout(async () => {
      try {
        await upsertSavedLessonPlan(snapshotPlan);
        lastSavedJsonRef.current = snapshotSerialized;
        localStorage.setItem(ACTIVE_LESSON_ID_KEY, snapshotPlan.id);
        const updated = await getAllSavedLessonPlans();
        setSavedPlans(updated);
      } catch {
        // Silent quota fallback
      }
    }, 800);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [plan, lessonDbHydrated]);

  const handleSaveCurrentPlan = async () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    try {
      const toSave: LessonPlanState = {
        ...plan,
        schoolName,
        board,
        classLevel,
        subject,
        chapterTitle: chapterTitle.trim() || plan.chapterTitle,
        teacherName,
        periodDuration,
        referenceNotes,
        updatedAt: new Date().toISOString(),
      };
      const saved = await upsertSavedLessonPlan(toSave);
      lastSavedJsonRef.current = JSON.stringify(saved);
      localStorage.setItem(ACTIVE_LESSON_ID_KEY, saved.id);
      setPlan(saved);
      const list = await getAllSavedLessonPlans();
      setSavedPlans(list);
      onShowToast('Saved!', 'success');
    } catch {
      onShowToast('Could not save lesson plan to browser storage.', 'error');
    }
  };

  const handleCreateNewPlan = () => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const fresh = createStarterLessonPlan({
      schoolName,
      board,
      classLevel,
      subject,
      chapterTitle: chapterTitle.trim() || 'New Chapter Lesson Plan',
      periodCount,
      duration: periodDuration,
      teacherName,
      referenceNotes: '',
    });
    lastSavedJsonRef.current = '';
    setReferenceSources([]);
    setReferenceNotes('');
    setPlan(fresh);
    localStorage.setItem(ACTIVE_LESSON_ID_KEY, fresh.id);
    onShowToast('Created new lesson plan draft', 'success');
  };

  const handleLoadPlan = (selected: LessonPlanState) => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    lastSavedJsonRef.current = JSON.stringify(selected);
    setPlan(selected);
    syncFormFromPlan(selected);
    localStorage.setItem(ACTIVE_LESSON_ID_KEY, selected.id);
    onShowToast(`Loaded "${selected.chapterTitle}"`, 'success');
  };

  const handleDeletePlan = async (id: string) => {
    try {
      await deleteSavedLessonPlan(id);
      const list = await getAllSavedLessonPlans();
      setSavedPlans(list);
      if (id === plan.id && list.length > 0) {
        handleLoadPlan(list[0]);
      } else if (id === plan.id) {
        handleCreateNewPlan();
      }
      onShowToast('Deleted saved lesson plan');
    } catch {
      onShowToast('Could not delete lesson plan.', 'error');
    }
  };

  // Chunk periods across clean A4 pages:
  // Page 1: Header + Horizontal Timeline + SVG Mind Map + Period 1
  // Subsequent pages: 2 periods per page, with HOD signature on final page
  const pages: { pageIndex: number; periods: LessonPeriod[]; isFirst: boolean; isLast: boolean }[] =
    [];
  const firstPagePeriods = plan.periods.slice(0, 1);
  const remaining = plan.periods.slice(1);

  if (remaining.length === 0) {
    pages.push({ pageIndex: 0, periods: firstPagePeriods, isFirst: true, isLast: true });
  } else {
    pages.push({ pageIndex: 0, periods: firstPagePeriods, isFirst: true, isLast: false });
    for (let i = 0; i < remaining.length; i += 2) {
      const slice = remaining.slice(i, i + 2);
      const isLast = i + 2 >= remaining.length;
      pages.push({
        pageIndex: pages.length,
        periods: slice,
        isFirst: false,
        isLast,
      });
    }
  }

  const applyOfflineLessonPlan = (combinedText: string) => {
    const nextPlan = createStarterLessonPlan({
      id: plan.id || createStableId('lesson'),
      schoolName: schoolName.trim() || plan.schoolName,
      board,
      classLevel,
      subject,
      chapterTitle: chapterTitle.trim(),
      periodCount,
      duration: periodDuration,
      teacherName: teacherName.trim() || plan.teacherName,
      referenceNotes: combinedText || referenceNotes,
    });
    setPlan(nextPlan);
    setUsingOfflineBank(true);
    onShowToast(
      `Using Built-In Offline CBSE Bank — created ${nextPlan.periods.length}-period Visual Lesson Plan`,
      'neutral'
    );
  };

  const handleGenerateAi = async () => {
    if (!chapterTitle.trim()) {
      onShowToast('Please enter a Chapter / Unit Title first.', 'error');
      return;
    }

    const { combinedText, attachments } = mergeReferenceSources(
      referenceSources,
      referenceNotes,
      22000
    );

    const poolStatus = getGeminiPoolStatus(aiSettings);
    if (poolStatus.activeKeys === 0) {
      onMobileSwitchToPreview?.();
      applyOfflineLessonPlan(combinedText);
      return;
    }

    setGeneratingAi(true);
    onMobileSwitchToPreview?.();
    try {
      const subjectLabel = SUBJECT_LIST.find((s) => s.key === subject)?.label || subject;

      const systemInstruction = `You are a senior Indian school curriculum designer. Return ONLY valid JSON with keys: "learningObjectives" (array of 3 strings), "teachingAids" (array of 3 strings), "differentiationNote" (string), "keyConcepts" (array of exactly 4 objects { "title": string, "subNodes": [string, string] }), and "periods" (array of ${periodCount} objects { "periodNumber": number, "title": string, "durationMinutes": number, "method": string, "objectives": [string], "teacherActivities": [string], "studentActivities": [string], "visualBox": { "kind": "blackboard"|"formula"|"t_account"|"schedule", "title": string, "lines": [string], "leftLabel": string, "rightLabel": string, "leftRows": [string], "rightRows": [string], "tableHeaders": [string], "tableRows": [[string]] }, "assessmentCheck": string, "homework": string }). For Accountancy use t_account or schedule visualBox; for Economics use formula or schedule visualBox.`;

      const prompt = `Build a ${periodCount}-period (${periodDuration} min each) Visual Lesson Plan for:
Board: ${board}
Class: ${classLevel}
Subject: ${subjectLabel}
Chapter: ${chapterTitle.trim()}
${attachments.length > 0 ? `Use ALL ${attachments.length} attached textbook page(s)/document(s) as primary reference material.` : ''}
${combinedText ? `\nReference Material:\n"""\n${combinedText}\n"""` : ''}`;

      const data = await callGeminiDirect<
        { lessonPlan?: Partial<LessonPlanState> } & Partial<LessonPlanState>
      >(prompt, null, {
        systemInstruction,
        attachments,
        aiSettings,
      });

      const lp = data.lessonPlan || data || {};
      if (!Array.isArray(lp.periods) || lp.periods.length === 0) {
        throw new Error('Empty period plan returned.');
      }

      const nextPlan: LessonPlanState = {
        ...plan,
        id: plan.id || createStableId('lesson'),
        updatedAt: new Date().toISOString(),
        schoolName: schoolName.trim() || plan.schoolName,
        board,
        classLevel,
        subject,
        chapterTitle: chapterTitle.trim(),
        teacherName: teacherName.trim() || plan.teacherName,
        periodDuration,
        referenceNotes: combinedText || referenceNotes,
        learningObjectives:
          Array.isArray(lp.learningObjectives) && lp.learningObjectives.length > 0
            ? lp.learningObjectives.map(String)
            : plan.learningObjectives,
        teachingAids:
          Array.isArray(lp.teachingAids) && lp.teachingAids.length > 0
            ? lp.teachingAids.map(String)
            : plan.teachingAids,
        differentiationNote: lp.differentiationNote
          ? String(lp.differentiationNote)
          : plan.differentiationNote,
        keyConcepts:
          Array.isArray(lp.keyConcepts) && lp.keyConcepts.length > 0
            ? lp.keyConcepts
            : plan.keyConcepts,
        periods: lp.periods,
      };

      setPlan(nextPlan);
      setUsingOfflineBank(false);
      onShowToast(`Generated ${nextPlan.periods.length}-period Visual Lesson Plan`, 'success');
    } catch (err) {
      if (isMissingGeminiKeyError(err) || err) {
        applyOfflineLessonPlan(combinedText);
      }
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleFilesUpload = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setExtractingFile(true);
    const added: ReferenceSourceItem[] = [];
    const errors: string[] = [];

    try {
      for (const file of files) {
        try {
          validateReferenceFile(file);
          const res = await extractReferenceFile(file);
          added.push(extractedResultToSourceItem(res));
        } catch (err) {
          errors.push(err instanceof Error ? err.message : `Failed to read "${file.name}".`);
        }
      }

      if (added.length > 0) {
        setReferenceSources((prev) => [...prev, ...added]);
        const newWords = added.reduce((s, item) => s + (item.wordCount || 0), 0);
        onShowToast(
          `Added ${added.length} file${added.length > 1 ? 's' : ''}${
            newWords > 0 ? ` (${newWords.toLocaleString()} words)` : ''
          }`,
          'success'
        );
      }

      if (errors.length > 0) {
        onShowToast(errors[0], 'error');
      }
    } finally {
      setExtractingFile(false);
    }
  };

  const handleFetchUrl = async () => {
    if (!refUrl.trim()) return;
    setFetchingUrl(true);
    try {
      const result = await fetchReferenceFromUrl(refUrl);
      const item: ReferenceSourceItem = {
        id: createStableId('url'),
        kind: 'url',
        name: result.label,
        wordCount: result.wordCount,
        extractedText: result.text,
        sourceUrl: result.sourceUrl,
      };
      setReferenceSources((prev) => [...prev, item]);
      setRefUrl('');
      onShowToast(`Added link ${result.label} (${result.wordCount.toLocaleString()} words)`, 'success');
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to fetch link.', 'error');
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleDownloadMultiPagePdf = async () => {
    const activeNodes = pageRefs.current.filter((el): el is HTMLElement => Boolean(el));
    if (activeNodes.length === 0) return;

    setExportingPdf(true);
    try {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      for (let i = 0; i < activeNodes.length; i++) {
        const node = activeNodes[i];
        const canvas = await html2canvas(node, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const ratio = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
        const drawW = canvas.width * ratio;
        const drawH = canvas.height * ratio;

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', (pageWidth - drawW) / 2, 0, drawW, drawH);
      }

      const safeTitle = plan.chapterTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      pdf.save(`lesson-plan-${safeTitle || 'chapter'}.pdf`);
      onShowToast(`Downloaded ${activeNodes.length}-page A4 PDF`, 'success');
    } catch (err) {
      onShowToast(
        err instanceof Error
          ? `PDF export error: ${err.message}. Try Print A4 → Save as PDF.`
          : 'PDF export failed. Try Print A4 → Save as PDF.',
        'error'
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const subjectDisplay = SUBJECT_LIST.find((s) => s.key === plan.subject)?.label || plan.subject;
  const poolStatus = getGeminiPoolStatus(aiSettings);
  const hasConfiguredKey = poolStatus.activeKeys > 0 || hasServerGeminiKey;
  const showOfflinePill = usingOfflineBank || !hasConfiguredKey;

  return (
    <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-[#8fd5f1]/16 shadow-[0_18px_48px_-20px_rgba(20,24,33,0.18)] flex flex-col lg:flex-row bg-[#13284c]/90 backdrop-blur-xl backdrop-blur-xl">
      {/* Left Control Studio (38%) */}
      <aside
        className={`no-print w-full lg:w-[38%] lg:min-w-[370px] lg:max-w-[520px] bg-[#13284c]/90 border-b lg:border-b-0 lg:border-r border-[#8fd5f1]/16 flex-col ${
          mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="px-5 py-4 bg-[#0b1d3a] backdrop-blur-xl border-b border-[#8fd5f1]/16 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-[#B8893A]/12 border border-[#B8893A]/35 flex items-center justify-center shrink-0">
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-light)]" />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold text-zinc-100 leading-tight">
                  Lesson Plan Studio
                </h3>
                <p className="text-[10.5px] text-slate-300">Visual mind map &amp; pacing sheets</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveCurrentPlan}
                title="Save this lesson plan locally in IndexedDB"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold accent-btn-primary rounded-lg cursor-pointer active:scale-[0.98]"
              >
                <Save className="w-3 h-3" />
                Save
              </button>
              <button
                type="button"
                onClick={handleCreateNewPlan}
                title="Create a new lesson plan draft with a fresh ID"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 bg-white/[0.06] border border-[#8fd5f1]/20 hover:bg-white/[0.12] rounded-lg cursor-pointer active:scale-[0.98]"
              >
                <Plus className="w-3 h-3" />
                New
              </button>
            </div>
          </div>

          {/* Slim Syllabus & Period Completion Tracker */}
          {plan.periods.length > 0 && (() => {
            const done = plan.periods.filter((p) => Boolean(p.completed)).length;
            const total = plan.periods.length;
            const pct = Math.round((done / total) * 100);
            return (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10.5px] font-semibold">
                  <span className="text-slate-300">Syllabus Progress</span>
                  <span className="font-mono text-emerald-300 tabular-nums">
                    {done} of {total} Periods Done ({pct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })()}
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto studio-scroll">
          {/* Card 1: Chapter & Curriculum */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                Chapter / Unit Title
              </label>
              <input
                type="text"
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="e.g., Accounting for Partnership, Money & Banking"
                className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-zinc-500 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 transition-all"
              />
              {(() => {
                const curr = getCurriculumForSelection(board, classLevel, subject);
                return (
                  <div className="mt-2 space-y-1.5">
                    <div className="text-[10.5px] text-slate-300 truncate">
                      Prescribed Book:{' '}
                      <span className="font-medium text-slate-200">{curr.textbooks[0]}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {curr.chapters.slice(0, 3).map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setChapterTitle(ch.title)}
                          className={`px-2.5 py-1 text-[10.5px] rounded-full border transition-all duration-200 cursor-pointer truncate max-w-[210px] active:scale-[0.98] ${
                            chapterTitle === ch.title
                              ? 'bg-[#B8893A] text-white border-[#B8893A] font-medium shadow-sm shadow-[#B8893A]/25'
                              : 'bg-white/[0.06] border-[#8fd5f1]/16 text-slate-200 hover:border-[#B8893A]/55 hover:text-[var(--accent-light)]'
                          }`}
                          title={ch.title}
                        >
                          {ch.number}: {ch.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Subject
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value as SubjectKey)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 [color-scheme:dark]"
                >
                  {getSubjectsForGradeAndStream(
                    classLevel,
                    classLevel >= 11 ? inferStreamForSubject(subject) : undefined
                  ).map((s) => (
                    <option key={s.key} value={s.key} className="bg-[#0e1f3d]/90 text-zinc-100">
                      {s.label}
                    </option>
                  ))}
                  {!getSubjectsForGradeAndStream(
                    classLevel,
                    classLevel >= 11 ? inferStreamForSubject(subject) : undefined
                  ).some((s) => s.key === subject) && (
                    <option value={subject} className="bg-[#0e1f3d]/90 text-zinc-100">
                      {SUBJECT_LIST.find((s) => s.key === subject)?.label || subject}
                    </option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Class
                </label>
                <select
                  value={classLevel}
                  onChange={(e) => {
                    const nextLvl = Number(e.target.value);
                    setClassLevel(nextLvl);
                    const valid = getSubjectsForGradeAndStream(
                      nextLvl,
                      nextLvl >= 11 ? inferStreamForSubject(subject) : undefined
                    );
                    if (!valid.some((s) => s.key === subject) && valid[0]) {
                      setSubject(valid[0].key);
                    }
                  }}
                  className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 [color-scheme:dark]"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((lvl) => (
                    <option key={lvl} value={lvl} className="bg-[#0e1f3d]/90 text-zinc-100">
                      Class {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Board
                </label>
                <select
                  value={board}
                  onChange={(e) => setBoard(e.target.value as BoardType)}
                  className="w-full px-2 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 [color-scheme:dark]"
                >
                  {ALL_BOARDS.map((b) => (
                    <option key={b.id} value={b.id} className="bg-[#0e1f3d]/90 text-zinc-100">
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Periods
                </label>
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={periodCount}
                  onChange={(e) => setPeriodCount(Math.max(2, Math.min(6, Number(e.target.value) || 4)))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl tabular-nums focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Min / Period
                </label>
                <input
                  type="number"
                  min={25}
                  max={90}
                  value={periodDuration}
                  onChange={(e) =>
                    setPeriodDuration(Math.max(25, Math.min(90, Number(e.target.value) || 40)))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl tabular-nums focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  School Name
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Teacher Name
                </label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Multi-Format File Upload + Multi-Link eBook Import */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-100">
                Reference Notes / Chapters (Multi)
              </span>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold accent-badge border rounded-lg hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap shrink-0">
                <FileUp className="w-3 h-3" />
                {extractingFile ? 'Reading…' : 'Upload Files'}
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFilesUpload(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Globe className="w-3.5 h-3.5 text-slate-300 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="url"
                  value={refUrl}
                  onChange={(e) => setRefUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && refUrl.trim()) {
                      e.preventDefault();
                      handleFetchUrl();
                    }
                  }}
                  placeholder="Paste eBook / Web Link (auto https://)"
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl accent-focus"
                />
              </div>
              <button
                type="button"
                disabled={fetchingUrl || !refUrl.trim()}
                onClick={handleFetchUrl}
                className="px-3 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                {fetchingUrl ? 'Fetching…' : 'Add Link'}
              </button>
            </div>

            {(extractingFile || fetchingUrl || generatingAi) && (
              <div className="space-y-1.5 py-1">
                <div className="h-2 w-full rounded-full skeleton-shimmer" />
                <div className="h-2 w-3/4 rounded-full skeleton-shimmer" />
              </div>
            )}

            <ReferenceSourceChips
              items={referenceSources}
              onRemove={(id) =>
                setReferenceSources((prev) => prev.filter((item) => item.id !== id))
              }
              onClearAll={() => setReferenceSources([])}
              compact
            />

            <textarea
              rows={3}
              value={referenceNotes}
              onChange={(e) => setReferenceNotes(e.target.value)}
              placeholder="Optional: Paste extra notes (merged with uploaded files & links above)…"
              className="w-full px-3 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder:text-slate-300 border border-[#8fd5f1]/16 rounded-xl accent-focus"
            />
          </div>

          {/* Card 3: Actions */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-2.5">
            {showOfflinePill && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-400/25 text-[11px] text-sky-200">
                <span className="inline-flex items-center gap-1.5 font-medium truncate">
                  <Sparkles className="w-3 h-3 text-sky-300 shrink-0" />
                  Using Built-In Offline CBSE Bank
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSettings('ai')}
                  className="inline-flex items-center gap-1 text-slate-200 hover:text-white underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <KeyRound className="w-3 h-3" />
                  Personal Key
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={generatingAi}
              onClick={handleGenerateAi}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-40 cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <Sparkles className={`w-3.5 h-3.5 ${generatingAi ? 'animate-spin' : ''}`} />
              {generatingAi
                ? 'Generating with Gemini AI…'
                : 'Generate Lesson Plan with Gemini AI'}
            </button>

            <button
              type="button"
              onClick={() => onGenerateExamFromLesson(plan)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:border-[#B8893A]/55 hover:text-zinc-100 rounded-xl transition-all duration-200 ease-out cursor-pointer hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <ArrowRightCircle className="w-4 h-4 accent-text" />
              Generate Exam / Worksheet from This Lesson
            </button>
          </div>

          {/* Saved Lesson Plans (Local IndexedDB) */}
          {savedPlans.length > 0 && (
            <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-200">
                  Saved Lesson Plans ({savedPlans.length})
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSettings('ai')}
                  className="text-slate-300 hover:text-slate-200 cursor-pointer"
                >
                  Key Settings
                </button>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto studio-scroll pr-1">
                {savedPlans.map((lp) => {
                  const isActive = lp.id === plan.id;
                  return (
                    <div
                      key={lp.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs transition-colors ${
                        isActive
                          ? 'accent-badge font-semibold'
                          : 'bg-[#13284c]/90 border-[#8fd5f1]/16 text-slate-200 hover:border-[#8fd5f1]/20'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadPlan(lp)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="truncate">{lp.chapterTitle}</div>
                        <div className="text-[10px] font-mono opacity-75">
                          Class {lp.classLevel} · {lp.periods.length}P
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(lp.id)}
                        className="p-1 text-slate-300 hover:text-rose-300 rounded cursor-pointer shrink-0"
                        title="Delete saved lesson plan"
                        aria-label={`Delete ${lp.chapterTitle}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Right Multi-Page A4 Visual + Text Preview (62%) */}
      <section
        className={`print-preview-pane relative flex-1 min-w-0 desk-dot-grid flex-col ${
          mobilePane === 'setup' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <PrivacyBlurOverlay
          active={privacyBlur}
          onResume={() => onTogglePrivacyBlur?.()}
        />
        {/* Paginated A4 Sheets with Floating Glass Action Dock */}
        <div
          className={`flex-1 overflow-auto studio-scroll px-3 sm:px-6 lg:px-8 pt-4 pb-10 flex flex-col items-center gap-8 transition-all duration-200 ${
            privacyBlur ? 'blur-xl select-none pointer-events-none' : ''
          }`}
        >
          <div className="no-print sticky top-3 z-20 w-full max-w-[920px] -mb-2">
            <div
              data-spotlight=""
              className="spotlight-card shadow-[0_10px_28px_-8px_rgba(20,24,33,0.16)] rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="relative z-10 flex items-center gap-2 text-xs text-slate-200">
                <span className="font-semibold text-zinc-100">
                  {plan.periods.length}-Period Visual Lesson Plan
                </span>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-[#13284c]/90 border border-[#8fd5f1]/16 text-[var(--accent-light)] tabular-nums">
                  {pages.length} A4 Pages
                </span>
              </div>

              <div className="relative z-10 flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onGenerateExamFromLesson(plan)}
                  title="Convert this lesson plan into an Exam Question Paper"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-[#B8893A]/55 transition-all duration-200 ease-out cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <ArrowRightCircle className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                  Create Exam
                </button>

                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={handleDownloadMultiPagePdf}
                  title="Download Multi-Page A4 PDF"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all duration-200 ease-out disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Download className="w-3.5 h-3.5" />
                  {exportingPdf ? 'Building PDF…' : 'Download PDF'}
                </button>

                {onExportChapterPack && (
                  <button
                    type="button"
                    disabled={exportingChapterPack}
                    onClick={() => onExportChapterPack(plan)}
                    title="Bundle Cover + Lesson Plan + Question Paper + Answer Key into one PDF"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/30 hover:bg-amber-500/15 rounded-xl transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {exportingChapterPack ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Package className="w-3.5 h-3.5" />
                    )}
                    {exportingChapterPack ? 'Bundling…' : 'Chapter Pack PDF'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print A4 Sheets"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print A4
                </button>
              </div>
            </div>
          </div>

          {pages.map((page) => (
            <MobileAutoFitSheet
              key={page.pageIndex}
              naturalWidth={794}
              minScale={0.38}
              horizontalPadding={12}
            >
              <div className="a4-crop-frame max-w-full">
                <span
                  aria-hidden="true"
                  className="no-print a4-crop-mark -top-2.5 -left-2.5 border-t-2 border-l-2 rounded-tl-[2px]"
                />
              <span
                aria-hidden="true"
                className="no-print a4-crop-mark -top-2.5 -right-2.5 border-t-2 border-r-2 rounded-tr-[2px]"
              />
              <span
                aria-hidden="true"
                className="no-print a4-crop-mark -bottom-2.5 -left-2.5 border-b-2 border-l-2 rounded-bl-[2px]"
              />
              <span
                aria-hidden="true"
                className="no-print a4-crop-mark -bottom-2.5 -right-2.5 border-b-2 border-r-2 rounded-br-[2px]"
              />
              <article
                ref={(el) => {
                  pageRefs.current[page.pageIndex] = el;
                }}
                className={`a4-sheet sheet-scale-in relative ${page.pageIndex > 0 ? 'print-page-break-before' : ''}`}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#1e293b',
                  padding: '13mm 14mm',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  fontFamily: 'Inter, Noto Sans Devanagari, sans-serif',
                }}
              >
                {/* Subtle Print Diagonal Watermark */}
                {schoolBranding.watermarkEnabled && schoolBranding.watermarkText.trim() && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
                  >
                    <span
                      className="text-4xl font-extrabold tracking-[0.16em] uppercase whitespace-nowrap"
                      style={{ color: '#0f172a', opacity: 0.06, transform: 'rotate(-32deg)' }}
                    >
                      {schoolBranding.watermarkText}
                    </span>
                  </div>
                )}

              <div className="relative z-10">
                {page.isFirst ? (
                  <>
                    {/* Lesson Plan Official Header */}
                    <header
                      className="pb-3 mb-3.5"
                      style={{
                        borderBottom: '2px solid #0f172a',
                        breakInside: 'avoid',
                        pageBreakInside: 'avoid',
                      }}
                    >
                      {schoolBranding.logoDataUrl && (
                        <div className="flex justify-center mb-2">
                          <img
                            src={schoolBranding.logoDataUrl}
                            alt="School logo"
                            style={{ maxHeight: '52px', maxWidth: '130px', objectFit: 'contain' }}
                          />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div
                            className="text-[10.5px] font-semibold uppercase tracking-wider"
                            style={{ color: '#475569' }}
                          >
                            {plan.board} · Session {plan.academicSession}
                          </div>
                          <h1
                            className="text-xl font-bold mt-0.5"
                            style={{ color: '#0f172a', fontFamily: 'Source Serif 4, Georgia, serif' }}
                          >
                            {plan.schoolName}
                          </h1>
                          <div className="text-sm font-semibold mt-0.5" style={{ color: '#1e293b' }}>
                            Lesson Plan: {plan.chapterTitle}
                          </div>
                        </div>
                        <div
                          className="text-right text-[11px] tabular-nums px-3 py-1.5 rounded"
                          style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', color: '#1e293b' }}
                        >
                          <div>
                            <strong>Class {plan.classLevel}</strong> · {subjectDisplay}
                          </div>
                          <div>
                            {plan.periods.length} Periods × {plan.periodDuration} min
                          </div>
                          <div>Teacher: {plan.teacherName}</div>
                        </div>
                      </div>
                    </header>

                    {/* Horizontal Period-by-Period Pacing Timeline */}
                    <div
                      className="mb-3.5 p-2.5 rounded-lg"
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        breakInside: 'avoid',
                        pageBreakInside: 'avoid',
                      }}
                    >
                      <div
                        className="text-[10px] font-bold uppercase tracking-wider mb-2"
                        style={{ color: '#475569' }}
                      >
                        Horizontal Period-by-Period Pacing Timeline
                      </div>
                      <div
                        className="grid gap-2"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(plan.periods.length, 6)}, minmax(0, 1fr))`,
                        }}
                      >
                        {plan.periods.map((p) => (
                          <div
                            key={p.periodNumber}
                            className="p-2 rounded"
                            style={{
                              backgroundColor: '#ffffff',
                              border: '1px solid #94a3b8',
                            }}
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
                              <span style={{ color: '#0f172a' }}>P{p.periodNumber}</span>
                              <span style={{ color: '#64748b' }}>{p.durationMinutes}m</span>
                            </div>
                            <div
                              className="text-[10.5px] font-semibold mt-0.5 leading-snug"
                              style={{ color: '#1e293b' }}
                            >
                              {p.title.length > 36 ? `${p.title.slice(0, 34)}…` : p.title}
                            </div>
                            <div className="text-[9.5px] mt-1" style={{ color: '#64748b' }}>
                              {p.method}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Auto-Generated SVG Concept Flow / Mind Map */}
                    <ConceptMindMapSvg
                      chapterTitle={plan.chapterTitle}
                      branches={plan.keyConcepts}
                    />

                    {/* Chapter Objectives & Teaching Aids */}
                    <div
                      className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3.5 text-[11.5px]"
                      style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                    >
                      <div
                        className="sm:col-span-2 p-2.5 rounded"
                        style={{ border: '1px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      >
                        <div className="font-bold mb-1" style={{ color: '#0f172a' }}>
                          Chapter Learning Outcomes
                        </div>
                        <ul className="list-disc list-inside space-y-0.5" style={{ color: '#334155' }}>
                          {plan.learningObjectives.map((obj, idx) => (
                            <li key={idx}>{obj}</li>
                          ))}
                        </ul>
                      </div>
                      <div
                        className="p-2.5 rounded"
                        style={{ border: '1px solid #cbd5e1', backgroundColor: '#ffffff' }}
                      >
                        <div className="font-bold mb-1" style={{ color: '#0f172a' }}>
                          Teaching Aids
                        </div>
                        <ul className="list-disc list-inside space-y-0.5" style={{ color: '#334155' }}>
                          {plan.teachingAids.map((aid, idx) => (
                            <li key={idx}>{aid}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </>
                ) : (
                  <div
                    className="pb-2 mb-4 flex items-center justify-between text-[11px]"
                    style={{ borderBottom: '1px solid #cbd5e1', color: '#475569' }}
                  >
                    <span className="font-semibold" style={{ color: '#0f172a' }}>
                      {plan.schoolName} — {plan.chapterTitle}
                    </span>
                    <span className="tabular-nums">
                      Class {plan.classLevel} · {subjectDisplay}
                    </span>
                  </div>
                )}

                {/* Period Cards on This Page */}
                <div>
                  {page.periods.map((period) => (
                    <PeriodCard
                      key={period.periodNumber}
                      period={period}
                      onOpenDiagramPicker={(pNum) => setDiagramTargetPeriod(pNum)}
                      onRemoveDiagram={(pNum) =>
                        setPlan((prev) => ({
                          ...prev,
                          periods: prev.periods.map((item) =>
                            item.periodNumber === pNum
                              ? { ...item, diagramSvg: undefined, diagramCaption: undefined }
                              : item
                          ),
                        }))
                      }
                      onToggleComplete={(pNum) =>
                        setPlan((prev) => ({
                          ...prev,
                          periods: prev.periods.map((item) =>
                            item.periodNumber === pNum
                              ? { ...item, completed: !item.completed }
                              : item
                          ),
                        }))
                      }
                    />
                  ))}
                </div>

                {/* Differentiation & HOD Signature Block on Final Page */}
                {page.isLast && (
                  <div
                    className="mt-4 pt-3"
                    style={{
                      borderTop: '1px solid #cbd5e1',
                      breakInside: 'avoid',
                      pageBreakInside: 'avoid',
                    }}
                  >
                    <div
                      className="p-2.5 rounded text-[11.5px] mb-5"
                      style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', color: '#334155' }}
                    >
                      <strong style={{ color: '#0f172a' }}>Differentiation &amp; Remedial Note:</strong>{' '}
                      {plan.differentiationNote}
                    </div>

                    <div className="grid grid-cols-3 gap-6 pt-4 text-[11px] text-center" style={{ color: '#334155' }}>
                      <div>
                        <div className="h-8" style={{ borderBottom: '1px solid #94a3b8' }} />
                        <div className="mt-1 font-semibold" style={{ color: '#0f172a' }}>
                          {plan.teacherName}
                        </div>
                        <div>Subject Teacher</div>
                      </div>
                      <div>
                        <div className="h-8" style={{ borderBottom: '1px solid #94a3b8' }} />
                        <div className="mt-1 font-semibold" style={{ color: '#0f172a' }}>
                          {plan.hodName}
                        </div>
                        <div>HOD / Academic Coordinator</div>
                      </div>
                      <div>
                        <div className="h-8" style={{ borderBottom: '1px solid #94a3b8' }} />
                        <div className="mt-1 font-semibold" style={{ color: '#0f172a' }}>
                          Principal
                        </div>
                        <div>Signature &amp; School Seal</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* A4 Page Footer */}
              <footer
                className="pt-2 mt-4 flex items-center justify-between text-[10px] tabular-nums"
                style={{ borderTop: '1px solid #e2e8f0', color: '#64748b' }}
              >
                <span>{plan.schoolName} · Visual Lesson Plan</span>
                <span>
                  Page {page.pageIndex + 1} of {pages.length}
                </span>
              </footer>
              </article>
              </div>
            </MobileAutoFitSheet>
          ))}
        </div>
      </section>

      <DiagramPickerModal
        open={diagramTargetPeriod !== null}
        onClose={() => setDiagramTargetPeriod(null)}
        onInsertDiagram={(svg, caption) => {
          if (diagramTargetPeriod === null) return;
          setPlan((prev) => ({
            ...prev,
            periods: prev.periods.map((p) =>
              p.periodNumber === diagramTargetPeriod
                ? { ...p, diagramSvg: svg, diagramCaption: caption }
                : p
            ),
          }));
          onShowToast('Inserted diagram into Period ' + diagramTargetPeriod, 'success');
        }}
        aiSettings={aiSettings}
        onRequireGeminiKey={onRequireGeminiKey}
        onShowToast={onShowToast}
      />
    </main>
  );
};
