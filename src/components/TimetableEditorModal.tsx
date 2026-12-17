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
      className="no-print fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Timetable Editor"
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#141416] border border-white/[0.12] shadow-2xl overflow-hidden text-[#F4F4F5]"
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#F4F4F5]">
              Class VII ROSE Weekly Timetable Editor
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Update any lecture period across Monday–Saturday. Book tags like (TB/NB) or (RB) are stripped automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close timetable editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto studio-scroll p-5">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs tabular-nums min-w-[680px]">
              <thead>
                <tr className="bg-[#0A0A0B] text-[#A1A1AA]">
                  <th className="border border-white/[0.1] px-2.5 py-2 text-left font-semibold">
                    Day
                  </th>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((lec) => (
                    <th
                      key={lec}
                      className="border border-white/[0.1] px-2 py-2 text-center font-semibold"
                    >
                      Lec {lec}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TEACHING_DAYS.map((day) => (
                  <tr key={day} className="hover:bg-white/[0.02]">
                    <td className="border border-white/[0.1] px-2.5 py-1.5 font-semibold text-[#EAB308] whitespace-nowrap">
                      {DAY_DISPLAY_LABELS[day]}
                    </td>
                    {draft[day].map((subj, idx) => (
                      <td key={idx} className="border border-white/[0.1] p-1">
                        <input
                          type="text"
                          value={subj}
                          onChange={(e) => updateCell(day, idx, e.target.value)}
                          className="w-full px-2 py-1 text-center text-xs bg-[#0A0A0B] text-[#F4F4F5] border border-white/[0.08] rounded focus:outline-none focus:border-[#EAB308]"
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

        <div className="px-6 py-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#141416]">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F5] border border-white/[0.12] rounded-lg hover:border-white/25 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Class VII ROSE Default
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-lg cursor-pointer"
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
