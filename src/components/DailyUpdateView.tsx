import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toBlob, toPng } from 'html-to-image';
import {
  AlertCircle,
  Calendar,
  Camera,
  Copy,
  Download,
  Eraser,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALL_WEEKDAYS,
  DAY_DISPLAY_LABELS,
  DEFAULT_CLASS_NAME,
  DEFAULT_SHEET_TITLE,
  formatDdMmYyyy,
  getWeekdayKeyFromIso,
  loadActiveClassProfileId,
  loadClassTimetableProfiles,
  parseIsoDateLocal,
  saveActiveClassProfileId,
  saveClassTimetableProfiles,
  TEACHING_DAYS,
  toIsoDateInput,
  type ClassTimetableProfile,
} from '../data/dailyTimetable';
import { SpringPillTabs } from './SpringPillTabs';
import type { DailyUpdateRow, WeekdayKey } from '../types/dailyUpdate';
import type { AISettings, ReferenceSourceItem } from '../types/exam';
import { DEFAULT_SCHOOL_BRANDING, type SchoolBranding } from '../utils/schoolBranding';
import {
  prepareHandwrittenImage,
  scanHandwrittenDailyUpdate,
} from '../utils/dailyUpdateScanner';
import {
  copyDailyUpdateForGoogleSheets,
  downloadDailyUpdateCsv,
  downloadDailyUpdateXlsx,
} from '../utils/exportDailyUpdateXlsx';
import {
  createStableId,
  extractedResultToSourceItem,
  extractReferenceFile,
  mergeReferenceSources,
} from '../utils/fileExtractor';
import { validateHandwrittenPhotoFile, validateReferenceFile } from '../utils/fileGuardrails';
import {
  getGeminiPoolStatus,
  isMissingGeminiKeyError,
} from '../utils/geminiDirect';
import { MobileAutoFitSheet } from './MobileAutoFitSheet';
import { PrivacyBlurOverlay } from './PrivacyBlurOverlay';
import { ReferenceSourceChips } from './ReferenceSourceChips';
import { SchoolNoticeMaker } from './SchoolNoticeMaker';
import { TimetableEditorModal } from './TimetableEditorModal';

interface DailyUpdateViewProps {
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  onOpenSettings: (tab?: 'ai' | 'branding' | 'cloud') => void;
  onRequireGeminiKey: () => void;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
  privacyBlur?: boolean;
  onTogglePrivacyBlur?: () => void;
  mobilePane?: 'setup' | 'preview';
  onMobileSwitchToPreview?: () => void;
  schoolBranding?: SchoolBranding;
}

type CellEditsMap = Record<string, string>;
type EditableContentField = 'topic' | 'classwork' | 'practiceWork';

interface DailySourceState {
  source: ReferenceSourceItem;
  dataUrl?: string;
}

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const DailyUpdateView: React.FC<DailyUpdateViewProps> = ({
  aiSettings,
  hasServerGeminiKey,
  onOpenSettings,
  onRequireGeminiKey,
  onShowToast,
  privacyBlur = false,
  onTogglePrivacyBlur,
  mobilePane = 'setup',
  onMobileSwitchToPreview,
  schoolBranding = DEFAULT_SCHOOL_BRANDING,
}) => {
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(() => toIsoDateInput(new Date()));
  const [manualDayOverride, setManualDayOverride] = useState<WeekdayKey | null>(null);
  const [profiles, setProfiles] = useState<ClassTimetableProfile[]>(() =>
    loadClassTimetableProfiles()
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    loadActiveClassProfileId()
  );
  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );
  const timetable = activeProfile.timetable;

  const [classTitle, setClassTitle] = useState<string>(() => activeProfile?.name || DEFAULT_CLASS_NAME);
  const [sheetTitle, setSheetTitle] = useState<string>(DEFAULT_SHEET_TITLE);
  const [roseRockstar, setRoseRockstar] = useState<string>(() => {
    try {
      return localStorage.getItem('prashnapatra_daily_rose_rockstar') || '';
    } catch {
      return '';
    }
  });
  const [showRoseRockstar, setShowRoseRockstar] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('prashnapatra_daily_show_rockstar');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [editorOpen, setEditorOpen] = useState(false);

  // Optional proxy subject & blank C/D/E column edits keyed by `${dayKey}-${lecture}-${field}`
  const [subjectOverrides, setSubjectOverrides] = useState<CellEditsMap>({});
  const [contentEdits, setContentEdits] = useState<
    Record<string, { topic?: string; classwork?: string; practiceWork?: string }>
  >({});
  const [exportingXlsx, setExportingXlsx] = useState(false);
  const dailyTableExportRef = useRef<HTMLDivElement | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [copyingImage, setCopyingImage] = useState(false);

  // Multi-file Handwritten Page & Document Scan state
  const scanInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedSources, setUploadedSources] = useState<DailySourceState[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanSucceeded, setScanSucceeded] = useState(false);
  const [needsKeyBanner, setNeedsKeyBanner] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [thumbnailExpanded, setThumbnailExpanded] = useState(false);

  // Voice dictation (SpeechRecognition) state
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const [listeningCellKey, setListeningCellKey] = useState<string | null>(null);
  const [dailySubTool, setDailySubTool] = useState<'sheet' | 'notice'>('sheet');

  const [usingOfflineBank, setUsingOfflineBank] = useState<boolean>(
    () => getGeminiPoolStatus(aiSettings).usingOfflineFallback
  );
  const poolStatus = getGeminiPoolStatus(aiSettings);
  const hasAiKeyConfigured = poolStatus.activeKeys > 0 || hasServerGeminiKey;
  const showOfflinePill = usingOfflineBank || !hasAiKeyConfigured;
  const activeDayKey: WeekdayKey = manualDayOverride ?? getWeekdayKeyFromIso(selectedIsoDate);
  const isSunday = activeDayKey === 'SUNDAY';
  const dateFormatted = formatDdMmYyyy(selectedIsoDate);
  const dayDisplay = DAY_DISPLAY_LABELS[activeDayKey];

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup error
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const rows: DailyUpdateRow[] = useMemo(() => {
    if (activeDayKey === 'SUNDAY') {
      return Array.from({ length: 8 }, (_, idx) => {
        const lecture = idx + 1;
        const editKey = `${activeDayKey}-${lecture}`;
        const edits = contentEdits[editKey] || {};
        return {
          lecture,
          subject: subjectOverrides[editKey] ?? '—',
          topic: edits.topic ?? '',
          classwork: edits.classwork ?? '',
          practiceWork: edits.practiceWork ?? '',
        };
      });
    }

    const daySubjects = timetable[activeDayKey];
    return daySubjects.map((defaultSubj, idx) => {
      const lecture = idx + 1;
      const editKey = `${activeDayKey}-${lecture}`;
      const edits = contentEdits[editKey] || {};
      return {
        lecture,
        subject: subjectOverrides[editKey] ?? defaultSubj,
        topic: edits.topic ?? '',
        classwork: edits.classwork ?? '',
        practiceWork: edits.practiceWork ?? '',
      };
    });
  }, [activeDayKey, timetable, subjectOverrides, contentEdits]);

  const handleRoseRockstarChange = (val: string) => {
    setRoseRockstar(val);
    try {
      localStorage.setItem('prashnapatra_daily_rose_rockstar', val);
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleRoseRockstar = () => {
    setShowRoseRockstar((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('prashnapatra_daily_show_rockstar', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const templateData = useMemo(
    () => ({
      classTitle: classTitle.trim() || DEFAULT_CLASS_NAME,
      sheetTitle: sheetTitle.trim() || DEFAULT_SHEET_TITLE,
      dateFormatted,
      dayLabel: dayDisplay,
      rows,
      roseRockstar,
      showRoseRockstar,
    }),
    [classTitle, sheetTitle, dateFormatted, dayDisplay, rows, roseRockstar, showRoseRockstar]
  );

  const handleDateChange = (nextIso: string) => {
    if (!nextIso) return;
    setSelectedIsoDate(nextIso);
    setManualDayOverride(null);
  };

  const handleResetToToday = () => {
    setSelectedIsoDate(toIsoDateInput(new Date()));
    setManualDayOverride(null);
    onShowToast("Reset to today's date and day", 'success');
  };

  const handleJumpToTeachingDay = (targetDay: (typeof TEACHING_DAYS)[number]) => {
    // Move date picker to nearest matching weekday in the current week
    const base = parseIsoDateLocal(selectedIsoDate);
    const currentDow = base.getDay(); // 0..6
    const targetDow = ALL_WEEKDAYS.indexOf(targetDay); // 1..6
    const diff = targetDow - currentDow;
    const nextDate = new Date(base);
    nextDate.setDate(base.getDate() + diff);
    setSelectedIsoDate(toIsoDateInput(nextDate));
    setManualDayOverride(null);
  };

  const handleSubjectCellChange = (lecture: number, value: string) => {
    const key = `${activeDayKey}-${lecture}`;
    setSubjectOverrides((prev) => ({ ...prev, [key]: value }));
  };

  const handleContentCellChange = (
    lecture: number,
    field: 'topic' | 'classwork' | 'practiceWork',
    value: string
  ) => {
    const key = `${activeDayKey}-${lecture}`;
    setContentEdits((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [field]: value },
    }));
  };

  const handleClearBlankColumns = () => {
    setContentEdits({});
    setSubjectOverrides({});
    onShowToast('Cleared inline edits; restored timetable subjects & blank C–E columns');
  };

  const handleDownloadXlsx = async () => {
    setExportingXlsx(true);
    try {
      const filename = await downloadDailyUpdateXlsx(templateData);
      onShowToast(`Downloaded ${filename}`, 'success');
    } catch {
      onShowToast('Failed to generate .xlsx workbook.', 'error');
    } finally {
      setExportingXlsx(false);
    }
  };

  const handleDownloadCsv = () => {
    const filename = downloadDailyUpdateCsv(templateData);
    onShowToast(`Downloaded ${filename}`, 'success');
  };

  const handleCopyForGoogleSheets = async () => {
    try {
      await copyDailyUpdateForGoogleSheets(templateData);
      onShowToast('Copied styled table! Press Ctrl+V inside Google Sheets.', 'success');
    } catch {
      onShowToast('Could not copy table to clipboard.', 'error');
    }
  };

  const getScreenshotFilename = () => {
    const safeClass = (classTitle.trim() || DEFAULT_CLASS_NAME)
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const safeDate = dateFormatted.replace(/\//g, '-');
    return `Daily_Update_${safeClass || 'Class'}_${safeDate}.png`;
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const triggerDataUrlDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const withCleanExportNode = async <T,>(
    renderFn: (node: HTMLElement) => Promise<T>
  ): Promise<T> => {
    const target = dailyTableExportRef.current;
    if (!target) {
      throw new Error('Daily Update table is not ready yet.');
    }

    // Clear active focus/caret inside the live table so no edit cursor or focus ring shows
    const active = document.activeElement;
    if (active instanceof HTMLElement && target.contains(active)) {
      active.blur();
    }

    const liveInputs = Array.from(target.querySelectorAll('input'));
    const exportWidth = Math.max(820, Math.ceil(target.scrollWidth));

    // Build an offscreen clone with wrapped static text nodes (no mic icons, no borders/shadows, no clipping)
    const offscreenHost = document.createElement('div');
    offscreenHost.style.position = 'fixed';
    offscreenHost.style.left = '-12000px';
    offscreenHost.style.top = '0';
    offscreenHost.style.width = `${exportWidth}px`;
    offscreenHost.style.backgroundColor = '#ffffff';
    offscreenHost.style.pointerEvents = 'none';
    offscreenHost.style.zIndex = '-1';

    const clone = target.cloneNode(true) as HTMLElement;
    clone.removeAttribute('data-capturing-screenshot');
    clone.classList.remove('sheet-scale-in', 'overflow-x-auto', 'rounded-xl', 'border');
    clone.style.overflow = 'visible';
    clone.style.boxShadow = 'none';
    clone.style.border = 'none';
    clone.style.borderRadius = '0px';
    clone.style.backgroundColor = '#ffffff';
    clone.style.padding = '16px';
    clone.style.margin = '0';
    clone.style.width = `${exportWidth}px`;
    clone.style.maxWidth = 'none';
    clone.style.animation = 'none';
    clone.style.transform = 'none';
    clone.style.opacity = '1';

    // Omit interactive mic buttons and any no-print controls from the screenshot
    clone.querySelectorAll('.no-print').forEach((el) => {
      el.remove();
    });

    const clonedTable = clone.querySelector('table');
    if (clonedTable instanceof HTMLTableElement) {
      clonedTable.style.width = '100%';
      clonedTable.style.minWidth = '0px';
      clonedTable.style.tableLayout = 'fixed';
      clonedTable.style.borderCollapse = 'collapse';
      clonedTable.style.backgroundColor = '#ffffff';
      clonedTable.style.fontFamily = 'Calibri, "Noto Serif Devanagari", Inter, Arial, sans-serif';
    }

    // Replace <input> controls with wrapped <div> nodes carrying live values so long entries never clip
    const clonedInputs = Array.from(clone.querySelectorAll('input'));
    clonedInputs.forEach((clonedInput, idx) => {
      const liveInput = liveInputs[idx];
      const value = liveInput ? liveInput.value : clonedInput.value;
      const parentTd = clonedInput.closest('td');
      const isHeaderCell = parentTd?.getAttribute('colspan') === '5';
      const isRoseRockstarInput =
        clonedInput.getAttribute('data-rose-rockstar-input') === 'true';
      const isSubjectCell =
        clonedInput.getAttribute('aria-label')?.endsWith('Subject') ?? false;

      const replacement = document.createElement('div');
      replacement.textContent = isRoseRockstarInput ? value.trim() || '—' : value;
      replacement.style.fontFamily = 'Calibri, "Noto Serif Devanagari", Inter, Arial, sans-serif';
      replacement.style.fontSize =
        parentTd?.style.fontSize ||
        (isHeaderCell ? '15px' : isRoseRockstarInput || isSubjectCell ? '13px' : '12.5px');
      replacement.style.fontWeight =
        isHeaderCell || isRoseRockstarInput
          ? '700'
          : isSubjectCell
            ? '500'
            : '400';
      replacement.style.color = '#000000';
      replacement.style.textAlign =
        isHeaderCell || isSubjectCell || isRoseRockstarInput ? 'center' : 'left';
      replacement.style.lineHeight = '1.35';
      replacement.style.padding = isHeaderCell ? '2px 4px' : '5px 6px';
      replacement.style.minHeight = isHeaderCell ? '22px' : '28px';
      replacement.style.width = '100%';
      replacement.style.boxSizing = 'border-box';
      replacement.style.whiteSpace = 'pre-wrap';
      replacement.style.wordBreak = 'break-word';
      replacement.style.backgroundColor = 'transparent';
      replacement.style.border = 'none';
      replacement.style.outline = 'none';

      clonedInput.replaceWith(replacement);
    });

    offscreenHost.appendChild(clone);
    document.body.appendChild(offscreenHost);

    // Wait one paint frame so the browser computes exact layout before SVG rasterization
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    try {
      return await renderFn(clone);
    } finally {
      offscreenHost.remove();
    }
  };

  const captureDailyTablePng = async (): Promise<string> =>
    withCleanExportNode(async (node) => {
      try {
        return await toPng(node, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
        });
      } catch {
        // Fallback if remote webfont CSS cannot be fetched for embedding
        return await toPng(node, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
          skipFonts: true,
        });
      }
    });

  const captureDailyTableBlob = async (): Promise<Blob> =>
    withCleanExportNode(async (node) => {
      let blob: Blob | null = null;
      try {
        blob = await toBlob(node, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
        });
      } catch {
        blob = await toBlob(node, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
          skipFonts: true,
        });
      }
      if (!blob) {
        throw new Error('Could not generate PNG image blob.');
      }
      return blob;
    });

  const handleDownloadScreenshotPng = async () => {
    setExportingPng(true);
    try {
      const dataUrl = await captureDailyTablePng();
      const filename = getScreenshotFilename();
      triggerDataUrlDownload(dataUrl, filename);
      onShowToast(`Saved ${filename}`, 'success');
    } catch (err) {
      onShowToast(
        err instanceof Error ? `Screenshot failed: ${err.message}` : 'Failed to capture PNG screenshot.',
        'error'
      );
    } finally {
      setExportingPng(false);
    }
  };

  const handleCopyScreenshotImage = async () => {
    setCopyingImage(true);
    try {
      const blob = await captureDailyTableBlob();
      const filename = getScreenshotFilename();

      if (
        typeof ClipboardItem !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function'
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          onShowToast('✅ Screenshot copied! Press Ctrl+V in WhatsApp to send.', 'success');
          return;
        } catch {
          // Mobile/restricted browser fallback: download PNG instead
        }
      }

      triggerBlobDownload(blob, filename);
      onShowToast(
        `Clipboard image copy unavailable on this browser — downloaded ${filename} instead.`,
        'neutral'
      );
    } catch (err) {
      onShowToast(
        err instanceof Error ? `Could not copy image: ${err.message}` : 'Failed to capture screenshot image.',
        'error'
      );
    } finally {
      setCopyingImage(false);
    }
  };

  const handleSelectClassProfile = (nextId: string) => {
    const match = profiles.find((p) => p.id === nextId);
    if (!match) return;
    setActiveProfileId(match.id);
    saveActiveClassProfileId(match.id);
    setClassTitle(match.name);
    setSubjectOverrides({});
    onShowToast(`Switched timetable to ${match.name}`, 'success');
  };

  const handleSaveProfiles = (nextProfiles: ClassTimetableProfile[], nextActiveId: string) => {
    setProfiles(nextProfiles);
    saveClassTimetableProfiles(nextProfiles);
    const chosen = nextProfiles.find((p) => p.id === nextActiveId) || nextProfiles[0];
    if (chosen) {
      setActiveProfileId(chosen.id);
      saveActiveClassProfileId(chosen.id);
      setClassTitle(chosen.name);
    }
    setSubjectOverrides({});
  };

  const handleCopyWhatsAppParentMessage = async () => {
    const filled = rows.filter(
      (r) =>
        (r.topic && r.topic.trim()) ||
        (r.classwork && r.classwork.trim()) ||
        (r.practiceWork && r.practiceWork.trim())
    );
    const displayName = classTitle.trim() || DEFAULT_CLASS_NAME;
    const lines: string[] = [
      `📚 *${displayName} — Daily Class Update*`,
      `📅 *Date:* ${dateFormatted} (${dayDisplay})`,
      '',
    ];

    if (filled.length === 0) {
      lines.push('No topic/homework entries filled yet for today.');
    } else {
      for (const r of filled) {
        lines.push(`*${r.lecture}. ${r.subject}*`);
        if (r.topic.trim()) lines.push(`   • Topic: ${r.topic.trim()}`);
        if (r.classwork.trim()) lines.push(`   • Classwork: ${r.classwork.trim()}`);
        if (r.practiceWork.trim()) lines.push(`   • Homework: ${r.practiceWork.trim()}`);
      }
    }

    if (showRoseRockstar && roseRockstar.trim()) {
      lines.push('', `🌟 *Rose Rockstar:* ${roseRockstar.trim()}`);
    }

    lines.push('', 'Regards,', 'Class Teacher');
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onShowToast('💬 WhatsApp parent message copied! Paste straight into your class group.', 'success');
    } catch {
      onShowToast('Could not copy message. Please allow clipboard access.', 'error');
    }
  };

  const stopActiveDictation = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setListeningCellKey(null);
  };

  const handleToggleCellMic = (
    lecture: number,
    field: EditableContentField,
    currentValue: string
  ) => {
    const cellKey = `${activeDayKey}-${lecture}-${field}`;

    if (listeningCellKey === cellKey) {
      stopActiveDictation();
      return;
    }

    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      onShowToast(
        'Voice dictation is not supported in this browser. Try Chrome or Safari on mobile, or type directly.',
        'error'
      );
      return;
    }

    stopActiveDictation();

    const recognition = new SpeechCtor();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    const cleanInitial = currentValue.trim() === '—' ? '' : currentValue.trim();

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res && res[0]?.transcript) {
          transcript += `${res[0].transcript} `;
        }
      }
      const spoken = transcript.trim();
      if (!spoken) return;
      const merged = cleanInitial ? `${cleanInitial} ${spoken}` : spoken;
      handleContentCellChange(lecture, field, merged);
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        onShowToast('Microphone permission denied. Please allow mic access in your browser.', 'error');
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        onShowToast(`Voice dictation error (${event.error}). Please try again.`, 'error');
      }
      setListeningCellKey(null);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setListeningCellKey((prev) => (prev === cellKey ? null : prev));
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };

    try {
      recognitionRef.current = recognition;
      setListeningCellKey(cellKey);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListeningCellKey(null);
      onShowToast('Could not start microphone dictation. Please try again.', 'error');
    }
  };

  const applyOfflineDailyFallback = (combinedText: string, sourceCount: number) => {
    const cleanLines = combinedText
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter((line) => line.length >= 2);

    if (cleanLines.length > 0) {
      setContentEdits((prev) => {
        const next = { ...prev };
        for (let i = 0; i < 8; i += 1) {
          const line = cleanLines[i];
          if (!line) break;
          const parts = line.split(/\s*[|–—:]\s*/).map((p) => p.trim()).filter(Boolean);
          const lecture = i + 1;
          const key = `${activeDayKey}-${lecture}`;
          next[key] = {
            topic: parts[0] || line,
            classwork: parts[1] || '',
            practiceWork: parts.slice(2).join(' · ') || '',
          };
        }
        return next;
      });
      setScanSucceeded(true);
    }

    setUsingOfflineBank(true);
    setScanError(null);
    setNeedsKeyBanner(false);
    onShowToast(
      cleanLines.length > 0
        ? `Using Built-In Offline CBSE Bank — loaded ${Math.min(cleanLines.length, 8)} row(s) from ${sourceCount} file${sourceCount === 1 ? '' : 's'}.`
        : 'Using Built-In Offline CBSE Bank — tap any cell or 🎤 Mic to fill/edit rows.',
      'neutral'
    );
  };

  const runHandwritingScan = async (sourcesToScan: DailySourceState[] = uploadedSources) => {
    if (sourcesToScan.length === 0) {
      onShowToast('Upload one or more register photos or documents first.', 'neutral');
      return;
    }

    const timetableRows = rows.map((r) => ({ lecture: r.lecture, subject: r.subject }));
    const merged = mergeReferenceSources(
      sourcesToScan.map((item) => item.source),
      '',
      14000
    );

    const currentPool = getGeminiPoolStatus(aiSettings);
    if (currentPool.activeKeys === 0) {
      setScanning(false);
      onMobileSwitchToPreview?.();
      applyOfflineDailyFallback(merged.combinedText, sourcesToScan.length);
      return;
    }

    setScanning(true);
    setScanError(null);
    setScanSucceeded(false);
    setNeedsKeyBanner(false);
    onMobileSwitchToPreview?.();

    try {
      const result = await scanHandwrittenDailyUpdate({
        attachments: merged.attachments,
        referenceText: merged.combinedText,
        dateFormatted,
        dayLabel: dayDisplay,
        timetableRows,
        aiSettings,
      });

      setContentEdits((prev) => {
        const next = { ...prev };
        for (const row of result.rows) {
          const key = `${activeDayKey}-${row.lecture}`;
          next[key] = {
            topic: row.topic,
            classwork: row.classwork,
            practiceWork: row.practiceWork,
          };
        }
        return next;
      });

      setUsingOfflineBank(false);
      setScanSucceeded(true);
      onShowToast(
        `Populated Lectures 1–8 from ${sourcesToScan.length} file${sourcesToScan.length === 1 ? '' : 's'} via Gemini 2.5 Flash`,
        'success'
      );
    } catch (err) {
      if (isMissingGeminiKeyError(err) || err) {
        applyOfflineDailyFallback(merged.combinedText, sourcesToScan.length);
      }
    } finally {
      setScanning(false);
    }
  };

  const handleScanFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const added: DailySourceState[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const isImage =
        file.type.startsWith('image/') ||
        /\.(jpg|jpeg|png|webp)$/i.test(file.name || '');

      try {
        if (isImage) {
          validateHandwrittenPhotoFile(file);
          const prepared = await prepareHandwrittenImage(file);
          const source: ReferenceSourceItem = {
            id: createStableId('src'),
            name: file.name || 'handwritten-daily-update.jpg',
            kind: 'file_image',
            sizeBytes: file.size,
            attachment: {
              name: file.name || 'handwritten-daily-update.jpg',
              mimeType: prepared.mimeType,
              base64: prepared.base64,
            },
          };
          added.push({ source, dataUrl: prepared.dataUrl });
        } else {
          validateReferenceFile(file);
          const extracted = await extractReferenceFile(file);
          const source = extractedResultToSourceItem(extracted);
          added.push({ source });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Could not process ${file.name}.`;
        errors.push(`${file.name}: ${msg}`);
      }
    }

    if (errors.length > 0) {
      onShowToast(errors[0], 'error');
    }

    if (added.length === 0) return;

    const nextSources = [...uploadedSources, ...added];
    setUploadedSources(nextSources);
    setScanSucceeded(false);
    setScanError(null);

    const currentPool = getGeminiPoolStatus(aiSettings);
    if (currentPool.activeKeys > 0) {
      await runHandwritingScan(nextSources);
    } else {
      const merged = mergeReferenceSources(
        nextSources.map((item) => item.source),
        '',
        14000
      );
      applyOfflineDailyFallback(merged.combinedText, nextSources.length);
    }
  };

  const handleRemoveSource = (id: string) => {
    setUploadedSources((prev) => prev.filter((item) => item.source.id !== id));
    setScanError(null);
  };

  const handleClearSources = () => {
    setUploadedSources([]);
    setScanError(null);
    setScanSucceeded(false);
    setNeedsKeyBanner(false);
  };

  const imageSources = useMemo(
    () => uploadedSources.filter((item) => Boolean(item.dataUrl)),
    [uploadedSources]
  );

  const hasAnyEdits =
    Object.keys(contentEdits).length > 0 || Object.keys(subjectOverrides).length > 0;

  return (
    <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-[#8fd5f1]/16 shadow-[0_18px_48px_-20px_rgba(20,24,33,0.18)] flex flex-col lg:flex-row bg-[#13284c]/90 backdrop-blur-xl backdrop-blur-xl">
      {/* Left Panel (38%): Daily Update Controls & Export Studio */}
      <aside
        className={`no-print w-full lg:w-[38%] lg:min-w-[360px] lg:max-w-[500px] bg-[#13284c]/90 border-b lg:border-b-0 lg:border-r border-[#8fd5f1]/16 flex-col ${
          mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="px-5 py-4 bg-[#0b1d3a] backdrop-blur-xl border-b border-[#8fd5f1]/16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-zinc-100 truncate leading-tight">
                Daily Class Updates
              </div>
              <div className="text-[10.5px] text-slate-300 truncate">
                Timetable-linked Google Sheets maker
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-[#B8893A]/55 hover:text-zinc-100 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <Settings2 className="w-3.5 h-3.5 text-[var(--accent-light)]" />
            Timetable
          </button>
        </div>

        <div className="px-4 py-2.5 bg-[#0e1f3d] border-b border-[#8fd5f1]/16">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-[#8fd5f1]/16">
            <button
              type="button"
              onClick={() => setDailySubTool('sheet')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                dailySubTool === 'sheet'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                  : 'text-slate-300 hover:text-zinc-100 border border-transparent'
              }`}
            >
              📊 Daily Update Sheet
            </button>
            <button
              type="button"
              onClick={() => setDailySubTool('notice')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                dailySubTool === 'notice'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35'
                  : 'text-slate-300 hover:text-zinc-100 border border-transparent'
              }`}
            >
              📢 School Notice Maker
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto studio-scroll">
          {dailySubTool === 'notice' && (
            <SchoolNoticeMaker
              schoolName={sheetTitle || classTitle || 'PRASHNAPATRA PUBLIC SCHOOL'}
              dateFormatted={dateFormatted}
              schoolBranding={schoolBranding}
              aiSettings={aiSettings}
              onShowToast={onShowToast}
            />
          )}
          <div className={dailySubTool === 'notice' ? 'hidden' : 'space-y-4'}>
          {/* Card 1: Date & Day Controls */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                Date &amp; Day Selection
              </span>
              <button
                type="button"
                onClick={handleResetToToday}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-light)] hover:text-[var(--accent-light)] hover:underline font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Today
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Date <span className="font-mono text-slate-200">({dateFormatted})</span>
                  </label>
                  <input
                    type="date"
                    value={selectedIsoDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 tabular-nums [color-scheme:dark]"
                  />
                </div>

                <input
                  ref={scanInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.md,.jpg,.jpeg,.png,.webp,image/*"
                  onChange={handleScanFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => scanInputRef.current?.click()}
                  title="Upload one or more handwritten register photos, PDFs, DOCX, TXT, or MD files"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  {scanning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Scanning…
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5" />
                      {uploadedSources.length > 0 ? '+ Add Pages / Files' : 'Scan Pages / Files'}
                    </>
                  )}
                </button>
              </div>

              {uploadedSources.length > 0 && (
                <div className="space-y-2">
                  <ReferenceSourceChips
                    items={uploadedSources.map((item) => item.source)}
                    onRemove={handleRemoveSource}
                    onClearAll={handleClearSources}
                    compact
                  />
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => runHandwritingScan(uploadedSources)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold accent-btn-primary rounded-xl disabled:opacity-60 cursor-pointer active:scale-[0.98]"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Scanning {uploadedSources.length} file{uploadedSources.length === 1 ? '' : 's'}…
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Scan {uploadedSources.length} File{uploadedSources.length === 1 ? '' : 's'} with Gemini
                      </>
                    )}
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Day of Week
                </label>
                <select
                  value={activeDayKey}
                  onChange={(e) => setManualDayOverride(e.target.value as WeekdayKey)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 [color-scheme:dark]"
                >
                  {ALL_WEEKDAYS.map((d) => (
                    <option key={d} value={d} className="bg-[#0e1f3d]/90 text-zinc-100">
                      {DAY_DISPLAY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-200 bg-[#13284c]/90 border border-[#8fd5f1]/16 rounded-xl px-2.5 py-1.5">
                <span className="truncate">
                  {showOfflinePill
                    ? 'Using Built-In Offline CBSE Bank · 🎤 Mic ready'
                    : 'Gemini Auto-Pool · 🎤 Mic dictation active'}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenSettings('ai')}
                  className="text-slate-300 hover:text-white hover:underline font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  Personal Key
                </button>
              </div>
            </div>

            {/* Quick Mon–Sat Switcher */}
            <div>
              <div className="text-[11px] font-semibold text-slate-300 mb-1.5">
                Quick Jump (Mon–Sat)
              </div>
              <SpringPillTabs<string>
                ariaLabel="Teaching day quick jump"
                value={TEACHING_DAYS.includes(activeDayKey as typeof TEACHING_DAYS[number]) ? activeDayKey : ''}
                onChange={(d) => handleJumpToTeachingDay(d as typeof TEACHING_DAYS[number])}
                fullWidth
                className="rounded-xl"
                tabClassName="py-1.5 text-[11px] rounded-lg"
                items={TEACHING_DAYS.map((d) => ({
                  id: d,
                  label: DAY_DISPLAY_LABELS[d].slice(0, 3),
                }))}
              />
            </div>
          </div>

          {/* Card 2: Multi-Class Switcher & Header Settings */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  Active Class Timetable ({profiles.length})
                </label>
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="text-[10.5px] font-semibold accent-text hover:underline cursor-pointer"
                >
                  + Manage / Import Photo
                </button>
              </div>
              <select
                value={activeProfileId}
                onChange={(e) => handleSelectClassProfile(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-semibold bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 [color-scheme:dark]"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#0e1f3d]/90 text-zinc-100">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Class Header (Row 1)
                </label>
                <input
                  type="text"
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Sheet Title (Row 2)
                </label>
                <input
                  type="text"
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#8fd5f1]/16 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="rose-rockstar-sidebar-input"
                  className="text-[11px] font-semibold text-zinc-200 flex items-center gap-1"
                >
                  <span aria-hidden="true">🌟</span>
                  Rose Rockstar (Student Name)
                </label>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showRoseRockstar}
                  onClick={handleToggleRoseRockstar}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all cursor-pointer ${
                    showRoseRockstar
                      ? 'bg-[#FFF2CC]/15 border-[#FFF2CC]/40 text-[#FFE599]'
                      : 'bg-white/[0.05] border-[#8fd5f1]/20 text-slate-300 hover:text-zinc-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      showRoseRockstar ? 'bg-[#FFE599]' : 'bg-zinc-500'
                    }`}
                  />
                  {showRoseRockstar ? 'Row On' : 'Hidden'}
                </button>
              </div>
              <input
                id="rose-rockstar-sidebar-input"
                type="text"
                value={roseRockstar}
                onChange={(e) => handleRoseRockstarChange(e.target.value)}
                disabled={!showRoseRockstar}
                placeholder="Enter student name (e.g. Aarav Sharma)…"
                className="w-full px-2.5 py-2 text-xs bg-[#0e1f3d]/90 text-zinc-100 placeholder-zinc-500 border border-[#8fd5f1]/16 rounded-xl focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 disabled:opacity-45"
              />
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              Switch classes above or add/import any class timetable photo via Gemini Vision. TOPIC, CLASSWORK/ACTIVITIES, and PRACTICE WORK export strictly blank unless filled inline.
            </p>
          </div>

          {/* Card 3: Export Actions */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-2.5">
            <button
              type="button"
              disabled={exportingXlsx}
              onClick={handleDownloadXlsx}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/20 rounded-xl transition-all duration-200 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
            >
              <Download className="w-4 h-4" />
              {exportingXlsx ? 'Building Workbook…' : 'Download for Google Sheets (.xlsx)'}
            </button>

            <div className="space-y-2">
              <button
                type="button"
                disabled={exportingPng || copyingImage}
                onClick={handleDownloadScreenshotPng}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 hover:bg-white/[0.10] hover:border-[#B8893A]/65 rounded-xl transition-all duration-200 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
              >
                {exportingPng ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-light)]" />
                    Capturing PNG…
                  </>
                ) : (
                  '📸 Download Screenshot (PNG)'
                )}
              </button>

              <button
                type="button"
                disabled={copyingImage || exportingPng}
                onClick={handleCopyScreenshotImage}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold accent-btn-primary rounded-xl transition-all duration-200 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
              >
                {copyingImage ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Copying Image…
                  </>
                ) : (
                  '🖼️ Copy Image (Paste in WhatsApp)'
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyWhatsAppParentMessage}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 hover:bg-emerald-500/15 rounded-xl transition-all cursor-pointer active:scale-[0.98]"
              >
                💬 Copy WhatsApp Parent Message
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyForGoogleSheets}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 hover:bg-white/[0.10] hover:border-emerald-400/35 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                <Copy className="w-3.5 h-3.5 text-emerald-300" />
                Copy Table
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 hover:bg-white/[0.10] hover:border-[#B8893A]/45 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                Download .csv
              </button>
            </div>

            {hasAnyEdits && (
              <button
                type="button"
                onClick={handleClearBlankColumns}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-200 hover:text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 hover:border-[#8fd5f1]/20 rounded-xl transition-colors cursor-pointer active:scale-[0.98]"
              >
                <Eraser className="w-3.5 h-3.5" />
                Reset Proxy &amp; Blank Columns (C–E)
              </button>
            )}
          </div>
          </div>
        </div>
      </aside>

      {/* Right Panel (62%): Live Spreadsheet-Style Preview */}
      <section
        className={`print-preview-pane relative flex-1 min-w-0 desk-dot-grid flex-col ${
          mobilePane === 'setup' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <PrivacyBlurOverlay
          active={privacyBlur}
          onResume={() => onTogglePrivacyBlur?.()}
        />
        {/* Spreadsheet Canvas (+ Optional Scanned Page Thumbnail Side-by-Side) */}
        <div
          className={`flex-1 overflow-auto studio-scroll px-3 sm:px-6 lg:px-8 pt-4 pb-10 flex flex-col items-center transition-all duration-200 ${
            privacyBlur ? 'blur-xl select-none pointer-events-none' : ''
          }`}
        >
          {/* Floating Glass Action Dock */}
          <div className="no-print sticky top-3 z-20 w-full max-w-[920px] mb-5">
            <div
              data-spotlight=""
              className="spotlight-card shadow-[0_10px_28px_-8px_rgba(20,24,33,0.16)] rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="relative z-10 flex items-center gap-2 text-xs text-slate-200 flex-wrap">
                <span className="font-semibold text-zinc-100">{classTitle}</span>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-[#13284c]/90 border border-[#8fd5f1]/16 text-slate-200 tabular-nums">
                  {dateFormatted}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-semibold">
                  {dayDisplay}
                </span>
              </div>

              <div className="relative z-10 flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyForGoogleSheets}
                  title="Copy styled table to paste directly into Google Sheets"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-emerald-400/35 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-300" />
                  Copy for Sheets
                </button>

                <button
                  type="button"
                  disabled={exportingXlsx}
                  onClick={handleDownloadXlsx}
                  title="Download formatted .xlsx workbook"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .XLSX
                </button>

                <button
                  type="button"
                  disabled={exportingPng || copyingImage}
                  onClick={handleDownloadScreenshotPng}
                  title="Download high-resolution PNG screenshot for WhatsApp"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-[#B8893A]/55 transition-all duration-200 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  {exportingPng ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-light)]" />
                  ) : (
                    <span aria-hidden="true">📸</span>
                  )}
                  PNG
                </button>

                <button
                  type="button"
                  disabled={copyingImage || exportingPng}
                  onClick={handleCopyScreenshotImage}
                  title="Copy screenshot image to clipboard for pasting into WhatsApp"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/16 rounded-xl hover:bg-white/[0.08] hover:border-emerald-400/35 transition-all duration-200 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  {copyingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-300" />
                  ) : (
                    <span aria-hidden="true">🖼️</span>
                  )}
                  Copy Image
                </button>

                <button
                  type="button"
                  onClick={handleCopyWhatsAppParentMessage}
                  title="Copy formatted WhatsApp parent broadcast message"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-xl hover:bg-emerald-500/15 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span aria-hidden="true">💬</span>
                  WhatsApp Msg
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print Daily Update sheet"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold accent-btn-primary rounded-xl cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
            </div>
          </div>

          {isSunday && (
            <div className="no-print w-full max-w-[920px] mb-5 rounded-2xl bg-amber-500/15 border border-amber-400/35 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-amber-300">
                  Sunday — Holiday (No Scheduled Lectures)
                </div>
                <p className="text-xs text-amber-300 mt-0.5">
                  Switch the date picker above to Monday–Saturday, or jump straight to Monday below to prepare tomorrow&apos;s sheet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleJumpToTeachingDay('MONDAY')}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B8893A] hover:bg-[#D2A65A] rounded-xl cursor-pointer whitespace-nowrap active:scale-[0.98]"
              >
                Jump to Monday
              </button>
            </div>
          )}

          {needsKeyBanner && showOfflinePill && (
            <div className="no-print w-full max-w-[920px] mb-5 rounded-full bg-sky-500/10 border border-sky-400/25 px-4 py-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <p className="text-xs text-sky-200 leading-relaxed truncate">
                  Using Built-In Offline CBSE Bank — tap any cell or 🎤 Mic to edit directly.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenSettings('ai')}
                  className="px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:text-white bg-white/[0.06] border border-[#8fd5f1]/16 rounded-full cursor-pointer whitespace-nowrap"
                >
                  Personal Key
                </button>
                <button
                  type="button"
                  onClick={() => setNeedsKeyBanner(false)}
                  aria-label="Dismiss banner"
                  className="p-1 text-slate-300 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {listeningCellKey && (
            <div className="no-print w-full max-w-[920px] mb-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2 text-xs text-rose-300 font-medium">
                <Mic className="w-3.5 h-3.5 text-rose-300 animate-pulse" />
                <span>Listening… Speak clearly, then tap the red Mic button again or pause to finish.</span>
              </div>
              <button
                type="button"
                onClick={stopActiveDictation}
                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg cursor-pointer"
              >
                Stop Mic
              </button>
            </div>
          )}

          <div
            className={`w-full ${
              imageSources.length > 0 ? 'max-w-[1320px]' : 'max-w-[920px]'
            } flex flex-col ${
              imageSources.length > 0 ? 'xl:flex-row xl:items-start' : ''
            } justify-center gap-6`}
          >
            {imageSources.length > 0 && (
              <div
                data-spotlight=""
                className={`no-print w-full ${
                  thumbnailExpanded ? 'xl:w-[440px]' : 'xl:w-[300px]'
                } shrink-0 studio-card rounded-2xl p-3.5 space-y-3 animate-modal-in`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-100 truncate">
                      Attached Register Photos ({imageSources.length})
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {uploadedSources.length} total source{uploadedSources.length === 1 ? '' : 's'} ready to merge
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setThumbnailExpanded((v) => !v)}
                      title={thumbnailExpanded ? 'Shrink preview' : 'Enlarge preview'}
                      className="p-1.5 text-slate-200 hover:text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg cursor-pointer"
                    >
                      {thumbnailExpanded ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSources}
                      title="Clear all attached sources"
                      className="p-1.5 text-slate-200 hover:text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[520px] overflow-y-auto studio-scroll pr-0.5">
                  {imageSources.map((item, idx) => (
                    <div
                      key={item.source.id}
                      className="rounded-xl overflow-hidden border border-[#8fd5f1]/16 bg-[#13284c]/90"
                    >
                      <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-[#8fd5f1]/16 bg-[#13284c]/90">
                        <span className="text-[10.5px] font-medium text-slate-200 truncate">
                          Page {idx + 1} · {item.source.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSource(item.source.id)}
                          aria-label={`Remove ${item.source.name}`}
                          className="p-0.5 text-slate-300 hover:text-rose-300 cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <img
                        src={item.dataUrl}
                        alt={`Uploaded register page ${idx + 1}`}
                        className={`w-full object-contain ${
                          thumbnailExpanded ? 'max-h-[460px]' : 'max-h-[220px]'
                        }`}
                      />
                    </div>
                  ))}
                </div>

                {scanning && (
                  <div className="space-y-2 text-xs text-[var(--accent-light)] bg-[#13284c]/90 border border-[#B8893A]/35 rounded-xl px-3 py-2.5">
                    <div className="flex items-center gap-2 font-medium">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>
                        Reading {uploadedSources.length} source{uploadedSources.length === 1 ? '' : 's'} with Gemini 2.5 Flash…
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full skeleton-shimmer" />
                    <div className="h-1.5 w-3/4 rounded-full skeleton-shimmer" />
                  </div>
                )}

                {scanError && !scanning && (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-2.5 space-y-2">
                    <div className="flex items-start gap-2 text-[11px] text-rose-300">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-300" />
                      <span>{scanError}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => runHandwritingScan(uploadedSources)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-white/[0.06] text-zinc-100 border border-[#8fd5f1]/20 rounded-lg hover:border-[#B8893A] cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSettings('ai')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold accent-btn-primary rounded-lg cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        AI Settings
                      </button>
                    </div>
                  </div>
                )}

                {!scanning && !scanError && scanSucceeded && (
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-[11px] text-emerald-300 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-300" />
                    <span>
                      Merged {uploadedSources.length} source{uploadedSources.length === 1 ? '' : 's'} into {dayDisplay} Lectures 1–8. Click any cell or tap 🎤 Mic to refine.
                    </span>
                  </div>
                )}

                {!scanning && !scanError && !scanSucceeded && showOfflinePill && (
                  <button
                    type="button"
                    onClick={() => onOpenSettings('ai')}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-sky-500/10 hover:bg-sky-500/15 border border-sky-400/25 px-3 py-1.5 text-[11px] font-medium text-sky-200 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-sky-300 shrink-0" />
                    Using Built-In Offline CBSE Bank
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => scanInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[11px] font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 hover:bg-white/[0.12] rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3 h-3" />
                    Add More
                  </button>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => runHandwritingScan(uploadedSources)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[11px] font-medium text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 hover:border-[#B8893A]/55 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Re-scan All
                  </button>
                </div>
              </div>
            )}

            {/* Crisp White Official Spreadsheet Card with Corner Crop Marks & Mobile Auto-Fit */}
            <div className="w-full max-w-[920px] flex-1 min-w-0">
              <MobileAutoFitSheet
                naturalWidth={760}
                minScale={0.42}
                horizontalPadding={8}
              >
                <div className="a4-crop-frame w-full max-w-[920px]">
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
                  <div
                    ref={dailyTableExportRef}
                    data-daily-export-root="true"
                    className="sheet-scale-in w-full bg-white p-4 sm:p-6 rounded-xl border border-[#141821]/14 shadow-[0_18px_48px_-20px_rgba(20,24,33,0.18)] overflow-x-auto"
                  >
            {schoolBranding.logoDataUrl && (
              <div className="flex justify-center mb-3">
                <img
                  src={schoolBranding.logoDataUrl}
                  alt="School logo"
                  style={{ maxHeight: '48px', maxWidth: '120px', objectFit: 'contain' }}
                />
              </div>
            )}
            <table
              className="w-full border-collapse min-w-[700px]"
              style={{
                borderCollapse: 'collapse',
                fontFamily: 'Calibri, Inter, Arial, sans-serif',
                color: '#000000',
              }}
            >
              <colgroup>
                <col style={{ width: '10%' }} />
                <col style={{ width: '16%' }} />
                <col style={{ width: '24%' }} />
                <col style={{ width: '26%' }} />
                <col style={{ width: '24%' }} />
              </colgroup>
              <tbody>
                {/* Row 1 (A1:E1 Merged): Class VII ROSE (#C5E0B4) */}
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      backgroundColor: '#C5E0B4',
                      border: '1px solid #000000',
                      padding: '6px 10px',
                      textAlign: 'center',
                      fontWeight: 700,
                      fontSize: '15px',
                      color: '#000000',
                    }}
                  >
                    <input
                      type="text"
                      value={classTitle}
                      onChange={(e) => setClassTitle(e.target.value)}
                      aria-label="Class Title"
                      className="w-full bg-transparent text-center font-bold text-[#000000] focus:outline-none focus:bg-white/40 rounded px-1"
                    />
                  </td>
                </tr>

                {/* Row 2 (A2:E2 Merged): Daily Class Updates (#B4C6E7) */}
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      backgroundColor: '#B4C6E7',
                      border: '1px solid #000000',
                      padding: '6px 10px',
                      textAlign: 'center',
                      fontWeight: 700,
                      fontSize: '14px',
                      color: '#000000',
                    }}
                  >
                    <input
                      type="text"
                      value={sheetTitle}
                      onChange={(e) => setSheetTitle(e.target.value)}
                      aria-label="Sheet Title"
                      className="w-full bg-transparent text-center font-bold text-[#000000] focus:outline-none focus:bg-white/40 rounded px-1"
                    />
                  </td>
                </tr>

                {/* Row 3 (A3:E3 Merged): Date : DD/MM/YYYY (#FCE4D6) */}
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      backgroundColor: '#FCE4D6',
                      border: '1px solid #000000',
                      padding: '6px 12px',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '13px',
                      color: '#000000',
                    }}
                  >
                    <span className="tabular-nums">Date : {dateFormatted}</span>
                  </td>
                </tr>

                {/* Row 4 (A4:E4 Merged): Day : Monday (#FCE4D6) */}
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      backgroundColor: '#FCE4D6',
                      border: '1px solid #000000',
                      padding: '6px 12px',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '13px',
                      color: '#000000',
                    }}
                  >
                    <span>Day : {dayDisplay}</span>
                  </td>
                </tr>

                {/* Row 5 (A5:E5): Column Headers (#F8CBAD) */}
                <tr>
                  {['Lectures', 'SUBJECT', 'TOPIC', 'CLASSWORK/ACTIVITIES', 'PRACTICE WORK'].map(
                    (header) => (
                      <th
                        key={header}
                        style={{
                          backgroundColor: '#F8CBAD',
                          border: '1px solid #000000',
                          padding: '8px 8px',
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: '12px',
                          color: '#000000',
                        }}
                      >
                        {header}
                      </th>
                    )
                  )}
                </tr>

                {/* Rows 6 to 13: Lectures 1 to 8 */}
                {rows.map((row) => (
                  <tr key={row.lecture}>
                    <td
                      className="tabular-nums"
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #000000',
                        padding: '8px 6px',
                        textAlign: 'center',
                        fontSize: '13px',
                        color: '#000000',
                        height: '38px',
                      }}
                    >
                      {row.lecture}
                    </td>
                    <td
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #000000',
                        padding: '2px 4px',
                        textAlign: 'center',
                        fontSize: '13px',
                        color: '#000000',
                      }}
                    >
                      <input
                        type="text"
                        value={row.subject}
                        onChange={(e) => handleSubjectCellChange(row.lecture, e.target.value)}
                        aria-label={`Lecture ${row.lecture} Subject`}
                        className="w-full h-8 bg-transparent text-center text-[13px] font-medium text-[#000000] focus:outline-none focus:bg-amber-50 rounded px-1"
                      />
                    </td>
                    {(['topic', 'classwork', 'practiceWork'] as const).map((field) => {
                      const cellValue = row[field];
                      const cellKey = `${activeDayKey}-${row.lecture}-${field}`;
                      const isListening = listeningCellKey === cellKey;
                      const labelMap: Record<EditableContentField, string> = {
                        topic: 'Topic',
                        classwork: 'Classwork and Activities',
                        practiceWork: 'Practice Work',
                      };
                      return (
                        <td
                          key={field}
                          style={{
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #000000',
                            padding: '2px 4px',
                            fontSize: '12.5px',
                            color: '#000000',
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={cellValue}
                              onChange={(e) =>
                                handleContentCellChange(row.lecture, field, e.target.value)
                              }
                              aria-label={`Lecture ${row.lecture} ${labelMap[field]}`}
                              className="w-full min-w-0 h-8 bg-transparent text-left text-[12.5px] text-[#000000] focus:outline-none focus:bg-amber-50 rounded px-1.5"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleCellMic(row.lecture, field, cellValue)
                              }
                              title={
                                isListening
                                  ? 'Stop voice dictation'
                                  : `Speak ${labelMap[field]} for Lecture ${row.lecture}`
                              }
                              aria-label={
                                isListening
                                  ? `Stop voice dictation for Lecture ${row.lecture} ${labelMap[field]}`
                                  : `Dictate ${labelMap[field]} for Lecture ${row.lecture}`
                              }
                              className={`no-print w-6 h-6 shrink-0 inline-flex items-center justify-center rounded transition-colors cursor-pointer ${
                                isListening
                                  ? 'bg-red-500/15 text-red-600 ring-1 ring-red-400'
                                  : 'text-slate-300 hover:text-amber-300 hover:bg-amber-500/15'
                              }`}
                            >
                              {isListening ? (
                                <MicOff className="w-3.5 h-3.5" />
                              ) : (
                                <Mic className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Row 14 (Merged A14:B14 & C14:E14): 🌟 Rose Rockstar Recognition Row */}
                {showRoseRockstar && (
                  <tr>
                    <td
                      colSpan={2}
                      style={{
                        backgroundColor: '#FFF2CC',
                        border: '1px solid #000000',
                        padding: '7px 8px',
                        textAlign: 'center',
                        fontWeight: 700,
                        fontSize: '13px',
                        color: '#000000',
                        height: '38px',
                      }}
                    >
                      🌟 Rose Rockstar
                    </td>
                    <td
                      colSpan={3}
                      style={{
                        backgroundColor: '#FFFCF2',
                        border: '1px solid #000000',
                        padding: '2px 8px',
                        textAlign: 'center',
                        fontWeight: 700,
                        fontSize: '13px',
                        color: '#000000',
                      }}
                    >
                      <input
                        type="text"
                        value={roseRockstar}
                        onChange={(e) => handleRoseRockstarChange(e.target.value)}
                        placeholder="—"
                        data-rose-rockstar-input="true"
                        aria-label="Rose Rockstar Student Name"
                        className="keep-paper-input w-full h-8 bg-transparent text-center text-[13px] font-bold text-[#000000] placeholder:text-[#000000]/75 focus:outline-none focus:bg-[#FFF2CC]/60 rounded px-2 cursor-text"
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
                  </div>
                </div>
              </MobileAutoFitSheet>
            </div>
          </div>
        </div>
      </section>

      <TimetableEditorModal
        open={editorOpen}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onClose={() => setEditorOpen(false)}
        onSaveProfiles={handleSaveProfiles}
        aiSettings={aiSettings}
        onRequireGeminiKey={onRequireGeminiKey}
        onShowToast={onShowToast}
      />
    </main>
  );
};
