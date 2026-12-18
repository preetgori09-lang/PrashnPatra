import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  loadSavedTimetable,
  parseIsoDateLocal,
  resetSavedTimetable,
  saveTimetable,
  TEACHING_DAYS,
  toIsoDateInput,
} from '../data/dailyTimetable';
import type { DailyUpdateRow, WeekdayKey, WeeklyTimetable } from '../types/dailyUpdate';
import type { AISettings } from '../types/exam';
import {
  prepareHandwrittenImage,
  scanHandwrittenDailyUpdate,
} from '../utils/dailyUpdateScanner';
import {
  copyDailyUpdateForGoogleSheets,
  downloadDailyUpdateCsv,
  downloadDailyUpdateXlsx,
} from '../utils/exportDailyUpdateXlsx';
import { TimetableEditorModal } from './TimetableEditorModal';

interface DailyUpdateViewProps {
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  onOpenSettings: (tab?: 'ai' | 'cloud') => void;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

type CellEditsMap = Record<string, string>;
type EditableContentField = 'topic' | 'classwork' | 'practiceWork';

interface ScannedImageState {
  name: string;
  dataUrl: string;
  base64: string;
  mimeType: string;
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
  onShowToast,
}) => {
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(() => toIsoDateInput(new Date()));
  const [manualDayOverride, setManualDayOverride] = useState<WeekdayKey | null>(null);
  const [classTitle, setClassTitle] = useState<string>(DEFAULT_CLASS_NAME);
  const [sheetTitle, setSheetTitle] = useState<string>(DEFAULT_SHEET_TITLE);

  const [timetable, setTimetable] = useState<WeeklyTimetable>(() => loadSavedTimetable());
  const [editorOpen, setEditorOpen] = useState(false);

  // Optional proxy subject & blank C/D/E column edits keyed by `${dayKey}-${lecture}-${field}`
  const [subjectOverrides, setSubjectOverrides] = useState<CellEditsMap>({});
  const [contentEdits, setContentEdits] = useState<
    Record<string, { topic?: string; classwork?: string; practiceWork?: string }>
  >({});
  const [exportingXlsx, setExportingXlsx] = useState(false);

  // Scan Handwritten Page state
  const scanInputRef = useRef<HTMLInputElement | null>(null);
  const [scannedImage, setScannedImage] = useState<ScannedImageState | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanSucceeded, setScanSucceeded] = useState(false);
  const [needsKeyBanner, setNeedsKeyBanner] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [thumbnailExpanded, setThumbnailExpanded] = useState(false);

  // Voice dictation (SpeechRecognition) state
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const [listeningCellKey, setListeningCellKey] = useState<string | null>(null);

  const hasAiKeyConfigured = Boolean(aiSettings.apiKey.trim()) || hasServerGeminiKey;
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

  const templateData = useMemo(
    () => ({
      classTitle: classTitle.trim() || DEFAULT_CLASS_NAME,
      sheetTitle: sheetTitle.trim() || DEFAULT_SHEET_TITLE,
      dateFormatted,
      dayLabel: dayDisplay,
      rows,
    }),
    [classTitle, sheetTitle, dateFormatted, dayDisplay, rows]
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

  const handleSaveEditedTimetable = (next: WeeklyTimetable) => {
    setTimetable(next);
    saveTimetable(next);
    setSubjectOverrides({});
    onShowToast('Saved custom weekly timetable locally', 'success');
  };

  const handleResetDefaultTimetable = () => {
    const def = resetSavedTimetable();
    setTimetable(def);
    setSubjectOverrides({});
    onShowToast('Restored default Class VII ROSE (2026–27) timetable', 'success');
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

  const runHandwritingScan = async (image: ScannedImageState) => {
    if (!hasAiKeyConfigured) {
      setScanning(false);
      setScanSucceeded(false);
      setScanError(null);
      setNeedsKeyBanner(true);
      onShowToast(
        'AI Handwriting Scan needs a free Gemini API key in Settings — or tap 🎤 Mic on any row.',
        'neutral'
      );
      return;
    }

    setScanning(true);
    setScanError(null);
    setScanSucceeded(false);
    setNeedsKeyBanner(false);

    const timetableRows = rows.map((r) => ({ lecture: r.lecture, subject: r.subject }));

    try {
      const result = await scanHandwrittenDailyUpdate({
        base64: image.base64,
        mimeType: image.mimeType,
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

      setScanSucceeded(true);
      onShowToast('Populated Lectures 1–8 from handwritten sheet via Gemini Vision', 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to extract text from handwritten photo.';
      setScanError(msg);
      onShowToast(msg, 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleScanFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const prepared = await prepareHandwrittenImage(file);
      const imageState: ScannedImageState = {
        name: file.name || 'handwritten-daily-update.jpg',
        dataUrl: prepared.dataUrl,
        base64: prepared.base64,
        mimeType: prepared.mimeType,
      };
      setScannedImage(imageState);
      setScanSucceeded(false);
      await runHandwritingScan(imageState);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not process image file.';
      onShowToast(msg, 'error');
    }
  };

  const hasAnyEdits =
    Object.keys(contentEdits).length > 0 || Object.keys(subjectOverrides).length > 0;

  return (
    <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-slate-800 shadow-[0_20px_50px_rgba(2,6,23,0.65)] flex flex-col lg:flex-row bg-[#0F172A]">
      {/* Left Panel (38%): Daily Update Controls & Export Studio */}
      <aside className="no-print w-full lg:w-[38%] lg:min-w-[360px] lg:max-w-[500px] bg-[#0B1120] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col">
        <div className="px-5 py-4 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-100 truncate leading-tight">
                Daily Class Updates
              </div>
              <div className="text-[10.5px] text-slate-400 truncate">
                Timetable-linked Google Sheets maker
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 bg-slate-800 border border-slate-700 rounded-xl hover:bg-slate-800/80 hover:border-indigo-500/40 hover:text-white transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
          >
            <Settings2 className="w-3.5 h-3.5 text-indigo-400" />
            Timetable
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto studio-scroll">
          {/* Card 1: Date & Day Controls */}
          <div className="studio-card rounded-2xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                Date &amp; Day Selection
              </span>
              <button
                type="button"
                onClick={handleResetToToday}
                className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 hover:underline font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Today
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Date <span className="font-mono text-slate-200">({dateFormatted})</span>
                  </label>
                  <input
                    type="date"
                    value={selectedIsoDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 tabular-nums [color-scheme:dark]"
                  />
                </div>

                <input
                  ref={scanInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/*"
                  capture="environment"
                  onChange={handleScanFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => scanInputRef.current?.click()}
                  title="Upload or capture a handwritten daily update page"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 rounded-xl transition-all duration-200 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  {scanning ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Scanning…
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5" />
                      📸 Scan Handwritten Page
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Day of Week
                </label>
                <select
                  value={activeDayKey}
                  onChange={(e) => setManualDayOverride(e.target.value as WeekdayKey)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 [color-scheme:dark]"
                >
                  {ALL_WEEKDAYS.map((d) => (
                    <option key={d} value={d} className="bg-slate-950 text-slate-100">
                      {DAY_DISPLAY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 bg-slate-950/80 border border-slate-800 rounded-xl px-2.5 py-1.5">
                <span>
                  {hasAiKeyConfigured
                    ? 'Handwriting Scan: Gemini Vision ready · 🎤 Mic active'
                    : 'Zero-Key Mode: Tap 🎤 Mic in any cell to dictate'}
                </span>
                {!hasAiKeyConfigured && (
                  <button
                    type="button"
                    onClick={() => onOpenSettings('ai')}
                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Add Gemini Key
                  </button>
                )}
              </div>
            </div>

            {/* Quick Mon–Sat Switcher */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
                Quick Jump (Mon–Sat)
              </div>
              <div className="grid grid-cols-6 gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                {TEACHING_DAYS.map((d) => {
                  const active = activeDayKey === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleJumpToTeachingDay(d)}
                      className={`py-1.5 text-[11px] font-semibold rounded-lg transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                        active
                          ? 'bg-[#4F46E5] text-white shadow-sm shadow-indigo-500/25'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {DAY_DISPLAY_LABELS[d].slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 2: Class & Header Settings */}
          <div className="studio-card rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Class Header (Row 1)
                </label>
                <input
                  type="text"
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Sheet Title (Row 2)
                </label>
                <input
                  type="text"
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-slate-950 text-slate-100 border border-slate-800 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Subjects auto-fill cleanly from your Class VII ROSE (2026–27) timetable (book tags stripped). TOPIC, CLASSWORK/ACTIVITIES, and PRACTICE WORK export strictly blank unless typed inline.
            </p>
          </div>

          {/* Card 3: Export Actions */}
          <div className="studio-card rounded-2xl p-4 space-y-2.5">
            <button
              type="button"
              disabled={exportingXlsx}
              onClick={handleDownloadXlsx}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/20 rounded-xl transition-all duration-200 disabled:opacity-50 cursor-pointer active:scale-[0.98]"
            >
              <Download className="w-4 h-4" />
              {exportingXlsx ? 'Building Workbook…' : 'Download for Google Sheets (.xlsx)'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyForGoogleSheets}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-100 bg-slate-800/80 border border-slate-700 hover:bg-slate-800 hover:border-emerald-500/40 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                <Copy className="w-3.5 h-3.5 text-emerald-400" />
                Copy Table
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-100 bg-slate-800/80 border border-slate-700 hover:bg-slate-800 hover:border-indigo-500/40 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                Download .csv
              </button>
            </div>

            {hasAnyEdits && (
              <button
                type="button"
                onClick={handleClearBlankColumns}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-300 hover:text-white bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl transition-colors cursor-pointer active:scale-[0.98]"
              >
                <Eraser className="w-3.5 h-3.5" />
                Reset Proxy &amp; Blank Columns (C–E)
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Panel (62%): Live Spreadsheet-Style Preview */}
      <section className="print-preview-pane flex-1 min-w-0 desk-dot-grid flex flex-col">
        {/* Spreadsheet Canvas (+ Optional Scanned Page Thumbnail Side-by-Side) */}
        <div className="flex-1 overflow-auto studio-scroll px-3 sm:px-6 lg:px-8 pt-4 pb-10 flex flex-col items-center">
          {/* Floating Glass Action Dock */}
          <div className="no-print sticky top-3 z-20 w-full max-w-[920px] mb-5">
            <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 shadow-[0_12px_36px_rgba(2,6,23,0.65)] rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-300 flex-wrap">
                <span className="font-semibold text-slate-100">{classTitle}</span>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-slate-200 tabular-nums">
                  {dateFormatted}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                  {dayDisplay}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyForGoogleSheets}
                  title="Copy styled table to paste directly into Google Sheets"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-slate-800/80 border border-slate-700 rounded-xl hover:bg-slate-800 hover:border-emerald-500/40 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
                  Copy for Sheets
                </button>

                <button
                  type="button"
                  disabled={exportingXlsx}
                  onClick={handleDownloadXlsx}
                  title="Download formatted .xlsx workbook"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .XLSX
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print Daily Update sheet"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 rounded-xl transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
            </div>
          </div>

          {isSunday && (
            <div className="no-print w-full max-w-[920px] mb-5 rounded-2xl bg-amber-950/40 border border-amber-500/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-amber-200">
                  Sunday — Holiday (No Scheduled Lectures)
                </div>
                <p className="text-xs text-amber-300/85 mt-0.5">
                  Switch the date picker above to Monday–Saturday, or jump straight to Monday below to prepare tomorrow&apos;s sheet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleJumpToTeachingDay('MONDAY')}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-xl cursor-pointer whitespace-nowrap active:scale-[0.98]"
              >
                Jump to Monday
              </button>
            </div>
          )}

          {needsKeyBanner && !hasAiKeyConfigured && (
            <div className="no-print w-full max-w-[920px] mb-5 rounded-2xl bg-indigo-950/50 border border-indigo-500/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <KeyRound className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
                  AI Handwriting Scan needs a free Gemini API key in Settings — or use the 🎤 Mic button on any row below to speak and fill it in seconds!
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenSettings('ai')}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-xl cursor-pointer whitespace-nowrap active:scale-[0.98]"
                >
                  Open AI Settings
                </button>
                <button
                  type="button"
                  onClick={() => setNeedsKeyBanner(false)}
                  aria-label="Dismiss banner"
                  className="p-1.5 text-indigo-300 hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {listeningCellKey && (
            <div className="no-print w-full max-w-[920px] mb-4 rounded-2xl bg-red-950/50 border border-red-500/30 px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2 text-xs text-red-200 font-medium">
                <Mic className="w-3.5 h-3.5 text-red-400 animate-pulse" />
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
              scannedImage ? 'max-w-[1320px]' : 'max-w-[920px]'
            } flex flex-col ${
              scannedImage ? 'xl:flex-row xl:items-start' : ''
            } justify-center gap-6`}
          >
            {scannedImage && (
              <div
                className={`no-print w-full ${
                  thumbnailExpanded ? 'xl:w-[440px]' : 'xl:w-[300px]'
                } shrink-0 studio-card rounded-2xl p-3.5 space-y-3 animate-modal-in`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      Handwritten Sheet Reference
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {scannedImage.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setThumbnailExpanded((v) => !v)}
                      title={thumbnailExpanded ? 'Shrink preview' : 'Enlarge preview'}
                      className="p-1.5 text-slate-300 hover:text-white bg-slate-800 border border-slate-700 rounded-lg cursor-pointer"
                    >
                      {thumbnailExpanded ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScannedImage(null);
                        setScanError(null);
                        setScanSucceeded(false);
                        setNeedsKeyBanner(false);
                      }}
                      title="Close preview"
                      className="p-1.5 text-slate-300 hover:text-white bg-slate-800 border border-slate-700 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                  <img
                    src={scannedImage.dataUrl}
                    alt="Uploaded handwritten daily update sheet"
                    className={`w-full object-contain ${
                      thumbnailExpanded ? 'max-h-[620px]' : 'max-h-[340px]'
                    }`}
                  />
                </div>

                {scanning && (
                  <div className="space-y-2 text-xs text-indigo-300 bg-indigo-950/50 border border-indigo-500/30 rounded-xl px-3 py-2.5">
                    <div className="flex items-center gap-2 font-medium">
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Reading Lectures 1–8 with Gemini Vision…</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full skeleton-shimmer" />
                    <div className="h-1.5 w-3/4 rounded-full skeleton-shimmer" />
                  </div>
                )}

                {scanError && !scanning && (
                  <div className="rounded-xl bg-red-950/50 border border-red-500/30 p-2.5 space-y-2">
                    <div className="flex items-start gap-2 text-[11px] text-red-200">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                      <span>{scanError}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => runHandwritingScan(scannedImage)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-slate-800 text-slate-100 border border-slate-700 rounded-lg hover:border-indigo-500 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSettings('ai')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#4F46E5] text-white rounded-lg hover:bg-indigo-500 cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        AI Settings
                      </button>
                    </div>
                  </div>
                )}

                {!scanning && !scanError && scanSucceeded && (
                  <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/30 px-3 py-2 text-[11px] text-emerald-200 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                    <span>
                      Matched to {dayDisplay} Lectures 1–8 via Gemini Vision. Click any cell or tap 🎤 Mic to refine.
                    </span>
                  </div>
                )}

                {!scanning && !scanError && !scanSucceeded && !hasAiKeyConfigured && (
                  <div className="rounded-xl bg-amber-950/40 border border-amber-500/30 px-3 py-2.5 space-y-2 text-[11px] text-amber-200">
                    <p className="leading-relaxed">
                      Reference photo loaded! Add a free Gemini API key in Settings for auto-fill, or tap 🎤 Mic inside any table cell to dictate cleanly.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenSettings('ai')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 rounded-lg cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      Add Free Gemini API Key
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => scanInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[11px] font-medium text-slate-100 bg-slate-800 border border-slate-700 hover:bg-slate-700/80 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-3 h-3" />
                    New Photo
                  </button>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => runHandwritingScan(scannedImage)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[11px] font-medium text-slate-100 bg-slate-800 border border-slate-700 hover:border-indigo-500/50 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Re-scan
                  </button>
                </div>
              </div>
            )}

            {/* Crisp White Official Spreadsheet Card with Corner Crop Marks */}
            <div className="a4-crop-frame w-full max-w-[920px] flex-1 min-w-0">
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
              <div className="w-full bg-white p-4 sm:p-6 rounded-xl border border-slate-200/20 shadow-[0_25px_60px_-12px_rgba(2,6,23,0.78),0_8px_24px_-4px_rgba(2,6,23,0.55)] overflow-x-auto">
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
                                  ? 'bg-red-100 text-red-600 ring-1 ring-red-400'
                                  : 'text-slate-400 hover:text-amber-700 hover:bg-amber-100/70'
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
              </tbody>
            </table>
            </div>
            </div>
          </div>
        </div>
      </section>

      <TimetableEditorModal
        open={editorOpen}
        timetable={timetable}
        onClose={() => setEditorOpen(false)}
        onSaveTimetable={handleSaveEditedTimetable}
        onResetDefault={handleResetDefaultTimetable}
      />
    </main>
  );
};
