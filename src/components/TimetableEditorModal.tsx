import React, { useEffect, useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import {
  cloneDefaultTimetable,
  DAY_DISPLAY_LABELS,
  stripBookTags,
  TEACHING_DAYS,
} from '../data/dailyTimetable';
import type { WeeklyTimetable } from '../types/dailyUpdate';

interface TimetableEditorModalProps {
  open: boolean;
  timetable: WeeklyTimetable;
  onClose: () => void;
  onSaveTimetable: (next: WeeklyTimetable) => void;
  onResetDefault: () => void;
}

export const TimetableEditorModal: React.FC<TimetableEditorModalProps> = ({
  open,
  timetable,
  onClose,
  onSaveTimetable,
  onResetDefault,
}) => {
  const [draft, setDraft] = useState<WeeklyTimetable>(timetable);

  useEffect(() => {
    if (open) {
      setDraft({
        MONDAY: [...timetable.MONDAY] as WeeklyTimetable['MONDAY'],
        TUESDAY: [...timetable.TUESDAY] as WeeklyTimetable['TUESDAY'],
        WEDNESDAY: [...timetable.WEDNESDAY] as WeeklyTimetable['WEDNESDAY'],
        THURSDAY: [...timetable.THURSDAY] as WeeklyTimetable['THURSDAY'],
        FRIDAY: [...timetable.FRIDAY] as WeeklyTimetable['FRIDAY'],
        SATURDAY: [...timetable.SATURDAY] as WeeklyTimetable['SATURDAY'],
      });
    }
  }, [open, timetable]);

  if (!open) return null;

  const updateCell = (day: (typeof TEACHING_DAYS)[number], periodIdx: number, val: string) => {
    setDraft((prev) => {
      const updatedDay = [...prev[day]] as WeeklyTimetable[typeof day];
      updatedDay[periodIdx] = val;
      return { ...prev, [day]: updatedDay };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cloneDefaultTimetable();
    for (const day of TEACHING_DAYS) {
      cleaned[day] = draft[day].map(
        (s) => stripBookTags(s) || '—'
      ) as WeeklyTimetable[typeof day];
    }
    onSaveTimetable(cleaned);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#141821]/55 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Timetable Editor"
    >
      <form
        onSubmit={handleSave}
        data-spotlight=""
        className="spotlight-card w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl shadow-[0_24px_64px_-20px_rgba(20,24,33,0.34)] overflow-hidden text-[#141821] animate-modal-in"
      >
        <div className="relative z-10 px-6 py-4 border-b border-[#141821]/14 bg-[#EFEAE0] flex items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-2xl font-normal text-[#141821] leading-tight">
              Class VII ROSE Weekly Timetable Editor
            </h3>
            <p className="text-xs text-[#525866] mt-0.5">
              Update any lecture period across Monday–Saturday. Book tags like (TB/NB) or (RB) are stripped automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#525866] hover:text-[#141821] hover:bg-[#141821]/[0.05] cursor-pointer transition-colors"
            aria-label="Close timetable editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 flex-1 overflow-auto studio-scroll p-5">
          <div className="overflow-x-auto rounded-xl border border-[#141821]/14">
            <table className="w-full border-collapse text-xs tabular-nums min-w-[680px]">
              <thead>
                <tr className="bg-[#F1EEE8] text-[#525866]">
                  <th className="border-b border-r border-[#141821]/14 px-3 py-2.5 text-left font-semibold">
                    Day
                  </th>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((lec) => (
                    <th
                      key={lec}
                      className="border-b border-r last:border-r-0 border-[#141821]/14 px-2 py-2.5 text-center font-mono font-semibold"
                    >
                      Lec {lec}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TEACHING_DAYS.map((day) => (
                  <tr key={day} className="hover:bg-[#E9E4D8]/40 border-b last:border-b-0 border-[#141821]/14">
                    <td className="border-r border-[#141821]/14 px-3 py-2 font-semibold text-[#8A6321] whitespace-nowrap bg-[#F1EEE8]">
                      {DAY_DISPLAY_LABELS[day]}
                    </td>
                    {draft[day].map((subj, idx) => (
                      <td key={idx} className="border-r last:border-r-0 border-[#141821]/14 p-1">
                        <input
                          type="text"
                          value={subj}
                          onChange={(e) => updateCell(day, idx, e.target.value)}
                          className="w-full px-2 py-1.5 text-center text-xs bg-white text-[#141821] border border-[#141821]/14 rounded-lg focus:outline-none focus:border-[#B8893A] focus:ring-2 focus:ring-[#B8893A]/20 transition-colors"
                          aria-label={`${DAY_DISPLAY_LABELS[day]} Lecture ${idx + 1}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#141821]/14 flex flex-wrap items-center justify-between gap-3 bg-[#EFEAE0]">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#3B4252] hover:text-[#141821] bg-white border border-[#141821]/18 rounded-xl hover:border-[#141821]/22 cursor-pointer transition-all active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Class VII ROSE Default
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#525866] hover:text-[#141821] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B8893A] hover:bg-[#D2A65A] shadow-lg shadow-[#B8893A]/25 rounded-xl cursor-pointer transition-all active:scale-[0.98]"
            >
              <Save className="w-3.5 h-3.5" />
              Save Timetable
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
