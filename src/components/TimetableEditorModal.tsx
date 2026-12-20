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
      className="no-print fixed inset-0 z-50 bg-[#04060B]/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Timetable Editor"
    >
      <form
        onSubmit={handleSave}
        data-spotlight=""
        className="spotlight-card w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] overflow-hidden text-slate-100 animate-modal-in"
      >
        <div className="relative z-10 px-6 py-4 border-b border-white/[0.08] bg-[#070A11]/60 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-2xl font-normal text-slate-50 leading-tight">
              Class VII ROSE Weekly Timetable Editor
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Update any lecture period across Monday–Saturday. Book tags like (TB/NB) or (RB) are stripped automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors"
            aria-label="Close timetable editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 flex-1 overflow-auto studio-scroll p-5">
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full border-collapse text-xs tabular-nums min-w-[680px]">
              <thead>
                <tr className="bg-[#070A11]/80 text-slate-400">
                  <th className="border-b border-r border-slate-800 px-3 py-2.5 text-left font-semibold">
                    Day
                  </th>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((lec) => (
                    <th
                      key={lec}
                      className="border-b border-r last:border-r-0 border-slate-800 px-2 py-2.5 text-center font-mono font-semibold"
                    >
                      Lec {lec}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TEACHING_DAYS.map((day) => (
                  <tr key={day} className="hover:bg-slate-800/40 border-b last:border-b-0 border-slate-800">
                    <td className="border-r border-slate-800 px-3 py-2 font-semibold text-indigo-400 whitespace-nowrap bg-slate-950/50">
                      {DAY_DISPLAY_LABELS[day]}
                    </td>
                    {draft[day].map((subj, idx) => (
                      <td key={idx} className="border-r last:border-r-0 border-slate-800 p-1">
                        <input
                          type="text"
                          value={subj}
                          onChange={(e) => updateCell(day, idx, e.target.value)}
                          className="w-full px-2 py-1.5 text-center text-xs bg-slate-950 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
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

        <div className="px-6 py-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/60">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 border border-slate-700 rounded-xl hover:border-slate-600 cursor-pointer transition-all active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Class VII ROSE Default
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-indigo-500 shadow-lg shadow-indigo-500/25 rounded-xl cursor-pointer transition-all active:scale-[0.98]"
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
