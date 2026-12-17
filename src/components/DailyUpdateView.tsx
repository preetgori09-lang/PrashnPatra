import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Copy,
  Download,
  Eraser,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Settings2,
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
import {
  copyDailyUpdateForGoogleSheets,
  downloadDailyUpdateCsv,
  downloadDailyUpdateXlsx,
} from '../utils/exportDailyUpdateXlsx';
import { TimetableEditorModal } from './TimetableEditorModal';

interface DailyUpdateViewProps {
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

type CellEditsMap = Record<string, string>;

export const DailyUpdateView: React.FC<DailyUpdateViewProps> = ({ onShowToast }) => {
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

  const activeDayKey: WeekdayKey = manualDayOverride ?? getWeekdayKeyFromIso(selectedIsoDate);
  const isSunday = activeDayKey === 'SUNDAY';
  const dateFormatted = formatDdMmYyyy(selectedIsoDate);
  const dayDisplay = DAY_DISPLAY_LABELS[activeDayKey];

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

  const hasAnyEdits =
    Object.keys(contentEdits).length > 0 || Object.keys(subjectOverrides).length > 0;

  return (
    <main className="print-workspace max-w-[1600px] mx-auto rounded-2xl overflow-hidden border border-white/[0.08] flex flex-col lg:flex-row bg-[#0A0A0B]">
      {/* Left Panel (38%): Daily Update Controls & Export Studio */}
      <aside className="no-print w-full lg:w-[38%] lg:min-w-[360px] lg:max-w-[500px] bg-[#141416] border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#EAB308]" />
            <span className="text-xs font-semibold text-[#F4F4F5]">
              Daily Class Updates · Sheet Generator
            </span>
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.12] rounded-lg hover:border-[#EAB308] hover:text-[#EAB308] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5" />
            Timetable Editor
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto studio-scroll">
          {/* Date & Day Controls */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F4F4F5] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#EAB308]" />
                Date &amp; Day Selection
              </span>
              <button
                type="button"
                onClick={handleResetToToday}
                className="inline-flex items-center gap-1 text-[11px] text-[#EAB308] hover:underline font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Today
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                  Date ({dateFormatted})
                </label>
                <input
                  type="date"
                  value={selectedIsoDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                  Day of Week
                </label>
                <select
                  value={activeDayKey}
                  onChange={(e) => setManualDayOverride(e.target.value as WeekdayKey)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                >
                  {ALL_WEEKDAYS.map((d) => (
                    <option key={d} value={d}>
                      {DAY_DISPLAY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Mon–Sat Switcher */}
            <div>
              <div className="text-[11px] text-[#A1A1AA] mb-1.5">Quick Jump (Mon–Sat):</div>
              <div className="grid grid-cols-6 gap-1 p-1 bg-[#0A0A0B] border border-white/[0.08] rounded-lg">
                {TEACHING_DAYS.map((d) => {
                  const active = activeDayKey === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleJumpToTeachingDay(d)}
                      className={`py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EAB308] text-[#0A0A0B]'
                          : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {DAY_DISPLAY_LABELS[d].slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-white/[0.08]" />

          {/* Class & Header Settings */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                  Class Header (Row 1)
                </label>
                <input
                  type="text"
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#A1A1AA] mb-1">
                  Sheet Title (Row 2)
                </label>
                <input
                  type="text"
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
              Subjects auto-fill cleanly from your Class VII ROSE (2026–27) timetable (book tags stripped). TOPIC, CLASSWORK/ACTIVITIES, and PRACTICE WORK export strictly blank unless typed inline.
            </p>
          </div>

          <div className="border-t border-white/[0.08]" />

          {/* Export Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={exportingXlsx}
              onClick={handleDownloadXlsx}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg transition-all duration-200 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {exportingXlsx ? 'Building Workbook…' : 'Download for Google Sheets (.xlsx)'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyForGoogleSheets}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.12] hover:border-white/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5 text-[#EAB308]" />
                Copy Table
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.12] hover:border-white/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download .csv
              </button>
            </div>

            {hasAnyEdits && (
              <button
                type="button"
                onClick={handleClearBlankColumns}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F5] border border-white/[0.08] rounded-lg transition-colors cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                Reset Proxy &amp; Blank Columns (C–E)
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Panel (62%): Live Spreadsheet-Style Preview */}
      <section className="print-preview-pane flex-1 min-w-0 bg-[#0A0A0B] flex flex-col">
        {/* Toolbar */}
        <div className="no-print px-4 sm:px-6 py-3 bg-[#141416]/90 backdrop-blur-md border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#A1A1AA] tabular-nums">
            <span className="font-semibold text-[#F4F4F5]">{classTitle}</span>
            <span className="mx-2">·</span>
            <span>{dateFormatted}</span>
            <span className="mx-2">·</span>
            <span className="text-[#EAB308] font-medium">{dayDisplay}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyForGoogleSheets}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.14] rounded-lg hover:border-[#EAB308] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Table for Google Sheets
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F4F4F5] bg-[#0A0A0B] border border-white/[0.14] rounded-lg hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>
        </div>

        {/* Spreadsheet Canvas */}
        <div className="flex-1 overflow-auto studio-scroll p-4 sm:p-8 flex flex-col items-center">
          {isSunday && (
            <div className="no-print w-full max-w-[920px] mb-5 rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-amber-200">
                  Sunday — Holiday (No Scheduled Lectures)
                </div>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Switch the date picker above to Monday–Saturday, or jump straight to Monday below to prepare tomorrow&apos;s sheet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleJumpToTeachingDay('MONDAY')}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Jump to Monday
              </button>
            </div>
          )}

          {/* Crisp White Official Spreadsheet Card */}
          <div className="w-full max-w-[920px] bg-white p-4 sm:p-6 rounded-lg shadow-2xl overflow-x-auto">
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
                    <td
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #000000',
                        padding: '2px 4px',
                        fontSize: '12.5px',
                        color: '#000000',
                      }}
                    >
                      <input
                        type="text"
                        value={row.topic}
                        onChange={(e) =>
                          handleContentCellChange(row.lecture, 'topic', e.target.value)
                        }
                        aria-label={`Lecture ${row.lecture} Topic`}
                        className="w-full h-8 bg-transparent text-left text-[12.5px] text-[#000000] focus:outline-none focus:bg-amber-50 rounded px-1.5"
                      />
                    </td>
                    <td
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #000000',
                        padding: '2px 4px',
                        fontSize: '12.5px',
                        color: '#000000',
                      }}
                    >
                      <input
                        type="text"
                        value={row.classwork}
                        onChange={(e) =>
                          handleContentCellChange(row.lecture, 'classwork', e.target.value)
                        }
                        aria-label={`Lecture ${row.lecture} Classwork and Activities`}
                        className="w-full h-8 bg-transparent text-left text-[12.5px] text-[#000000] focus:outline-none focus:bg-amber-50 rounded px-1.5"
                      />
                    </td>
                    <td
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #000000',
                        padding: '2px 4px',
                        fontSize: '12.5px',
                        color: '#000000',
                      }}
                    >
                      <input
                        type="text"
                        value={row.practiceWork}
                        onChange={(e) =>
                          handleContentCellChange(row.lecture, 'practiceWork', e.target.value)
                        }
                        aria-label={`Lecture ${row.lecture} Practice Work`}
                        className="w-full h-8 bg-transparent text-left text-[12.5px] text-[#000000] focus:outline-none focus:bg-amber-50 rounded px-1.5"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
