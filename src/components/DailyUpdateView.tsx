import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Camera,
  Copy,
  Download,
  Eraser,
  ExternalLink,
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
  loadSavedTimetable,
  parseIsoDateLocal,
  resetSavedTimetable,
  saveTimetable,
  TEACHING_DAYS,
  toIsoDateInput,
} from '../data/dailyTimetable';
import { SpringPillTabs } from './SpringPillTabs';
import type { DailyUpdateRow, WeekdayKey, WeeklyTimetable } from '../types/dailyUpdate';
import type { AISettings, ReferenceSourceItem } from '../types/exam';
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
  GEMINI_KEY_SETUP_URL,
  isMissingGeminiKeyError,
} from '../utils/geminiDirect';
import { PrivacyBlurOverlay } from './PrivacyBlurOverlay';
import { ReferenceSourceChips } from './ReferenceSourceChips';
import { TimetableEditorModal } from './TimetableEditorModal';

interface DailyUpdateViewProps {
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  onOpenSettings: (tab?: 'ai' | 'cloud' | 'spotify') => void;
  onRequireGeminiKey: () => void;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
  privacyBlur?: boolean;
  onTogglePrivacyBlur?: () => void;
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

  const runHandwritingScan = async (sourcesToScan: DailySourceState[] = uploadedSources) => {
    if (sourcesToScan.length === 0) {
      onShowToast('Upload one or more register photos or documents first.', 'neutral');
      return;
    }

    if (!hasAiKeyConfigured) {
      setScanning(false);
      setScanSucceeded(false);
      setScanError(null);
      setNeedsKeyBanner(true);
      onRequireGeminiKey();
      return;
    }

    setScanning(true);
    setScanError(null);
    setScanSucceeded(false);
    setNeedsKeyBanner(false);

    const timetableRows = rows.map((r) => ({ lecture: r.lecture, subject: r.subject }));
    const merged = mergeReferenceSources(
      sourcesToScan.map((item) => item.source),
      '',
      14000
    );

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

      setScanSucceeded(true);
      onShowToast(
        `Populated Lectures 1–8 from ${sourcesToScan.length} file${sourcesToScan.length === 1 ? '' : 's'} via Gemini 2.5 Flash`,
        'success'
      );
    } catch (err) {
      if (isMissingGeminiKeyError(err)) {
        setNeedsKeyBanner(true);
        setScanError(null);
        onRequireGeminiKey();
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Unable to extract text from uploaded files.';
      setScanError(msg);
      onShowToast(msg, 'error');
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

    if (hasAiKeyConfigured) {
      await runHandwritingScan(nextSources);
    } else {
      setNeedsKeyBanner(true);
      onShowToast(
        `Attached ${added.length} file${added.length === 1 ? '' : 's'}. Add a free Gemini key to scan automatically.`,
        'neutral'
      );
      onRequireGeminiKey();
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
    <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-white/[0.08] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.75)] flex flex-col lg:flex-row bg-[#0D121F]/85 backdrop-blur-xl">
      {/* Left Panel (38%): Daily Update Controls & Export Studio */}
      <aside className="no-print w-full lg:w-[38%] lg:min-w-[360px] lg:max-w-[500px] bg-[#070A11]/60 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col">
        <div className="px-5 py-4 bg-[#0D121F]/80 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-3">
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 bg-[#070A11]/85 border border-white/[0.08] rounded-xl hover:bg-white/[0.06] hover:border-indigo-400/50 hover:text-white transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <Settings2 className="w-3.5 h-3.5 text-indigo-400" />
            Timetable
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto studio-scroll">
          {/* Card 1: Date & Day Controls */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3.5">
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white accent-btn-primary rounded-xl disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.98]"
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
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white accent-btn-primary rounded-xl disabled:opacity-60 cursor-pointer active:scale-[0.98]"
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
                    ? 'Gemini 2.5 Flash Vision · 🎤 Mic dictation active'
                    : 'Gemini 2.5 Flash Vision · 🎤 Mic dictation available'}
                </span>
                {!hasAiKeyConfigured && (
                  <button
                    type="button"
                    onClick={onRequireGeminiKey}
                    className="accent-text hover:underline font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Get Free Key
                  </button>
                )}
              </div>
            </div>

            {/* Quick Mon–Sat Switcher */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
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

          {/* Card 2: Class & Header Settings */}
          <div data-spotlight="" className="studio-card rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Class Header (Row 1)
                </label>
                <input
                  type="text"
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#070A11]/90 text-slate-100 border border-white/[0.08] rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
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
                  className="w-full px-2.5 py-2 text-xs bg-[#070A11]/90 text-slate-100 border border-white/[0.08] rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Subjects auto-fill cleanly from your Class VII ROSE (2026–27) timetable (book tags stripped). TOPIC, CLASSWORK/ACTIVITIES, and PRACTICE WORK export strictly blank unless typed inline.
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
      <section className="print-preview-pane relative flex-1 min-w-0 desk-dot-grid flex flex-col">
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
              className="spotlight-card shadow-[0_14px_40px_rgba(0,0,0,0.7)] rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="relative z-10 flex items-center gap-2 text-xs text-slate-300 flex-wrap">
                <span className="font-semibold text-slate-100">{classTitle}</span>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-md bg-[#070A11]/85 border border-white/[0.08] text-slate-200 tabular-nums">
                  {dateFormatted}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                  {dayDisplay}
                </span>
              </div>

              <div className="relative z-10 flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyForGoogleSheets}
                  title="Copy styled table to paste directly into Google Sheets"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-100 bg-[#070A11]/85 border border-white/[0.08] rounded-xl hover:bg-white/[0.06] hover:border-emerald-400/50 transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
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
                  onClick={() => window.print()}
                  title="Print Daily Update sheet"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white accent-btn-primary rounded-xl cursor-pointer whitespace-nowrap shrink-0 hover:-translate-y-0.5 active:scale-[0.98]"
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
                <KeyRound className="w-4 h-4 accent-text shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
                  Add a free Gemini 2.5 Flash API key to auto-read uploaded register pages &amp; PDFs — or tap 🎤 Mic on any row below to dictate directly.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <a
                  href={GEMINI_KEY_SETUP_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:text-white bg-white/[0.06] border border-white/[0.1] rounded-xl whitespace-nowrap"
                >
                  AI Studio
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={onRequireGeminiKey}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white accent-btn-primary rounded-xl cursor-pointer whitespace-nowrap active:scale-[0.98]"
                >
                  Get Free Gemini Key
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
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      Attached Register Photos ({imageSources.length})
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {uploadedSources.length} total source{uploadedSources.length === 1 ? '' : 's'} ready to merge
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
                      onClick={handleClearSources}
                      title="Clear all attached sources"
                      className="p-1.5 text-slate-300 hover:text-white bg-slate-800 border border-slate-700 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[520px] overflow-y-auto studio-scroll pr-0.5">
                  {imageSources.map((item, idx) => (
                    <div
                      key={item.source.id}
                      className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950"
                    >
                      <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/70">
                        <span className="text-[10.5px] font-medium text-slate-300 truncate">
                          Page {idx + 1} · {item.source.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSource(item.source.id)}
                          aria-label={`Remove ${item.source.name}`}
                          className="p-0.5 text-slate-400 hover:text-red-400 cursor-pointer shrink-0"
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
                  <div className="space-y-2 text-xs text-indigo-300 bg-indigo-950/50 border border-indigo-500/30 rounded-xl px-3 py-2.5">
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
                  <div className="rounded-xl bg-red-950/50 border border-red-500/30 p-2.5 space-y-2">
                    <div className="flex items-start gap-2 text-[11px] text-red-200">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                      <span>{scanError}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => runHandwritingScan(uploadedSources)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-slate-800 text-slate-100 border border-slate-700 rounded-lg hover:border-indigo-500 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSettings('ai')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold accent-btn-primary text-white rounded-lg cursor-pointer"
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
                      Merged {uploadedSources.length} source{uploadedSources.length === 1 ? '' : 's'} into {dayDisplay} Lectures 1–8. Click any cell or tap 🎤 Mic to refine.
                    </span>
                  </div>
                )}

                {!scanning && !scanError && !scanSucceeded && !hasAiKeyConfigured && (
                  <div className="rounded-xl bg-amber-950/40 border border-amber-500/30 px-3 py-2.5 space-y-2 text-[11px] text-amber-200">
                    <p className="leading-relaxed">
                      Photos loaded! Add a free Gemini 2.5 Flash API key to extract all rows automatically, or tap 🎤 Mic inside any table cell.
                    </p>
                    <button
                      type="button"
                      onClick={onRequireGeminiKey}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-white accent-btn-primary rounded-lg cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      Get Free Gemini Key (1-Min Setup)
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
                    <Plus className="w-3 h-3" />
                    Add More
                  </button>
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => runHandwritingScan(uploadedSources)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[11px] font-medium text-slate-100 bg-slate-800 border border-slate-700 hover:border-indigo-500/50 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Re-scan All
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
              <div className="sheet-scale-in w-full bg-white p-4 sm:p-6 rounded-xl border border-white/[0.1] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.75)] overflow-x-auto">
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
