import React, { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import {
  cloneDefaultTimetable,
  createBlankTimetable,
  DAY_DISPLAY_LABELS,
  DEFAULT_CLASS_NAME,
  DEFAULT_CLASS_PROFILE_ID,
  stripBookTags,
  TEACHING_DAYS,
  type ClassTimetableProfile,
} from '../data/dailyTimetable';
import type { AISettings } from '../types/exam';
import type { WeeklyTimetable } from '../types/dailyUpdate';
import { prepareHandwrittenImage } from '../utils/dailyUpdateScanner';
import {
  callGeminiDirect,
  hasConfiguredGeminiKey,
  isMissingGeminiKeyError,
} from '../utils/geminiDirect';

interface TimetableEditorModalProps {
  open: boolean;
  profiles: ClassTimetableProfile[];
  activeProfileId: string;
  onClose: () => void;
  onSaveProfiles: (nextProfiles: ClassTimetableProfile[], nextActiveId: string) => void;
  aiSettings?: AISettings;
  onRequireGeminiKey?: () => void;
  onShowToast?: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

const TIMETABLE_PARSE_SCHEMA = {
  type: 'object',
  properties: {
    className: { type: 'string' },
    timetable: {
      type: 'object',
      properties: {
        MONDAY: { type: 'array', items: { type: 'string' } },
        TUESDAY: { type: 'array', items: { type: 'string' } },
        WEDNESDAY: { type: 'array', items: { type: 'string' } },
        THURSDAY: { type: 'array', items: { type: 'string' } },
        FRIDAY: { type: 'array', items: { type: 'string' } },
        SATURDAY: { type: 'array', items: { type: 'string' } },
      },
      required: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
    },
  },
  required: ['timetable'],
};

function cloneTimetable(tt: WeeklyTimetable): WeeklyTimetable {
  return {
    MONDAY: [...tt.MONDAY] as WeeklyTimetable['MONDAY'],
    TUESDAY: [...tt.TUESDAY] as WeeklyTimetable['TUESDAY'],
    WEDNESDAY: [...tt.WEDNESDAY] as WeeklyTimetable['WEDNESDAY'],
    THURSDAY: [...tt.THURSDAY] as WeeklyTimetable['THURSDAY'],
    FRIDAY: [...tt.FRIDAY] as WeeklyTimetable['FRIDAY'],
    SATURDAY: [...tt.SATURDAY] as WeeklyTimetable['SATURDAY'],
  };
}

export const TimetableEditorModal: React.FC<TimetableEditorModalProps> = ({
  open,
  profiles,
  activeProfileId,
  onClose,
  onSaveProfiles,
  aiSettings,
  onRequireGeminiKey,
  onShowToast,
}) => {
  const [draftProfiles, setDraftProfiles] = useState<ClassTimetableProfile[]>(profiles);
  const [selectedId, setSelectedId] = useState<string>(activeProfileId);
  const [newClassName, setNewClassName] = useState('');
  const [addingClass, setAddingClass] = useState(false);
  const [scanningPhoto, setScanningPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraftProfiles(
        profiles.map((p) => ({
          ...p,
          timetable: cloneTimetable(p.timetable),
        }))
      );
      setSelectedId(activeProfileId);
      setAddingClass(false);
      setNewClassName('');
    }
  }, [open, profiles, activeProfileId]);

  if (!open) return null;

  const activeProfile =
    draftProfiles.find((p) => p.id === selectedId) || draftProfiles[0];

  const updateCell = (day: (typeof TEACHING_DAYS)[number], periodIdx: number, val: string) => {
    setDraftProfiles((prev) =>
      prev.map((p) => {
        if (p.id !== activeProfile.id) return p;
        const updatedDay = [...p.timetable[day]] as WeeklyTimetable[typeof day];
        updatedDay[periodIdx] = val;
        return {
          ...p,
          updatedAt: new Date().toISOString(),
          timetable: { ...p.timetable, [day]: updatedDay },
        };
      })
    );
  };

  const handleRenameActive = (name: string) => {
    setDraftProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id
          ? { ...p, name, updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const handleAddClass = () => {
    const cleanName = newClassName.trim();
    if (!cleanName) return;
    const newId = `cls-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next: ClassTimetableProfile = {
      id: newId,
      name: cleanName,
      timetable: createBlankTimetable(),
      updatedAt: new Date().toISOString(),
    };
    setDraftProfiles((prev) => [...prev, next]);
    setSelectedId(newId);
    setNewClassName('');
    setAddingClass(false);
  };

  const handleDeleteActive = () => {
    if (draftProfiles.length <= 1) return;
    const remaining = draftProfiles.filter((p) => p.id !== activeProfile.id);
    setDraftProfiles(remaining);
    setSelectedId(remaining[0].id);
  };

  const handleResetDefault = () => {
    setDraftProfiles((prev) =>
      prev.map((p) =>
        p.id === DEFAULT_CLASS_PROFILE_ID
          ? {
              ...p,
              name: DEFAULT_CLASS_NAME,
              timetable: cloneDefaultTimetable(),
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    setSelectedId(DEFAULT_CLASS_PROFILE_ID);
    onShowToast?.('Restored Class VII ROSE default schedule', 'neutral');
  };

  const handleScanTimetablePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!aiSettings || !hasConfiguredGeminiKey(aiSettings)) {
      onRequireGeminiKey?.();
      return;
    }

    setScanningPhoto(true);
    try {
      const prepared = await prepareHandwrittenImage(file);
      const result = await callGeminiDirect<{
        className?: string;
        timetable?: Partial<Record<(typeof TEACHING_DAYS)[number], string[]>>;
      }>(
        `Extract the complete Monday–Saturday school class timetable (8 periods/lectures per day) from this photo.
Strip any book tags like (TB/NB), (RB), (WB), (WS), (Lab Book).
Use "—" for blank/free periods. Return JSON matching the schema with exact arrays of 8 strings per day.`,
        null,
        {
          systemInstruction:
            'You are an OCR expert for Indian school timetables. Return strictly valid JSON with MONDAY..SATURDAY arrays of 8 lecture subject strings.',
          attachments: [
            { name: file.name, mimeType: prepared.mimeType, base64: prepared.base64 },
          ],
          responseSchema: TIMETABLE_PARSE_SCHEMA,
          aiSettings,
        }
      );

      if (!result.timetable) {
        throw new Error('Could not read timetable rows from the photo.');
      }

      const parsed = createBlankTimetable();
      for (const day of TEACHING_DAYS) {
        const arr = result.timetable[day];
        if (Array.isArray(arr)) {
          parsed[day] = Array.from({ length: 8 }, (_, idx) =>
            stripBookTags(String(arr[idx] || '—')) || '—'
          ) as WeeklyTimetable[typeof day];
        }
      }

      const scannedName = result.className?.trim();
      setDraftProfiles((prev) =>
        prev.map((p) =>
          p.id === activeProfile.id
            ? {
                ...p,
                name: scannedName && p.id !== DEFAULT_CLASS_PROFILE_ID ? scannedName : p.name,
                timetable: parsed,
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
      onShowToast?.(
        `Imported timetable from "${file.name}" into ${activeProfile.name}! Review & click Save.`,
        'success'
      );
    } catch (err) {
      if (isMissingGeminiKeyError(err)) {
        onRequireGeminiKey?.();
        return;
      }
      onShowToast?.(
        err instanceof Error ? err.message : 'Unable to parse timetable photo.',
        'error'
      );
    } finally {
      setScanningPhoto(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftProfiles.map((p) => {
      const tt = cloneTimetable(p.timetable);
      for (const day of TEACHING_DAYS) {
        tt[day] = tt[day].map((s) => stripBookTags(s) || '—') as WeeklyTimetable[typeof day];
      }
      return {
        ...p,
        name: p.name.trim() || DEFAULT_CLASS_NAME,
        timetable: tt,
        updatedAt: new Date().toISOString(),
      };
    });
    onSaveProfiles(cleaned, selectedId);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#0b1d3a]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Multi-Class Timetable Manager"
    >
      <form
        onSubmit={handleSave}
        data-spotlight=""
        className="spotlight-card w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl shadow-[0_24px_64px_-20px_rgba(20,24,33,0.34)] overflow-hidden text-zinc-100 animate-modal-in"
      >
        {/* Header */}
        <div className="relative z-10 px-6 py-4 border-b border-[#8fd5f1]/16 bg-[#13284c]/90 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-editorial text-2xl font-normal text-zinc-100 leading-tight">
              Multi-Class Timetable Manager
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Save schedules for Class VII, VIII, IX, X, XI, XII &amp; more — or snap a photo to auto-fill with Gemini Vision.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-300 hover:text-zinc-100 hover:bg-white/[0.08] cursor-pointer transition-colors"
            aria-label="Close timetable manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Class Profile Bar */}
        <div className="relative z-10 px-5 py-3 bg-[#13284c]/90 backdrop-blur-xl border-b border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {draftProfiles.map((p) => {
              const isSelected = p.id === activeProfile.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    isSelected
                      ? 'accent-btn-primary border-transparent shadow-xs'
                      : 'bg-white/[0.06] text-slate-200 border-[#8fd5f1]/16 hover:border-[#B8893A]/55'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}

            {!addingClass ? (
              <button
                type="button"
                onClick={() => setAddingClass(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold accent-badge border cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Class
              </button>
            ) : (
              <div className="inline-flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddClass();
                    }
                  }}
                  placeholder="e.g., Class IX A"
                  className="px-2.5 py-1 text-xs bg-[#0e1f3d]/90 border border-[#B8893A] rounded-lg focus:outline-none w-36"
                />
                <button
                  type="button"
                  onClick={handleAddClass}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-[#13284c]/90 rounded-lg cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setAddingClass(false)}
                  className="p-1 text-slate-300 hover:text-zinc-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handleScanTimetablePhoto}
              className="hidden"
            />
            <button
              type="button"
              disabled={scanningPhoto}
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-100 bg-white/[0.06] border border-[#B8893A]/55 hover:bg-white/[0.10] cursor-pointer disabled:opacity-50"
            >
              {scanningPhoto ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-light)]" />
                  Reading Photo…
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-[var(--accent-light)]" />
                  Snap / Import Timetable Photo (AI)
                </>
              )}
            </button>
          </div>
        </div>

        {/* Active Class Name + Grid */}
        <div className="relative z-10 flex-1 overflow-auto studio-scroll p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-300">
                Class / Section Name:
              </label>
              <input
                type="text"
                value={activeProfile.name}
                onChange={(e) => handleRenameActive(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold bg-[#0e1f3d]/90 border border-[#8fd5f1]/16 rounded-lg focus:outline-none focus:border-white/30 w-52"
              />
            </div>

            {draftProfiles.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteActive}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/25 hover:bg-rose-500/15 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Class
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#8fd5f1]/16">
            <table className="w-full border-collapse text-xs tabular-nums min-w-[680px]">
              <thead>
                <tr className="bg-[#0b1d3a] text-slate-300">
                  <th className="border-b border-r border-[#8fd5f1]/16 px-3 py-2.5 text-left font-semibold">
                    Day
                  </th>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((lec) => (
                    <th
                      key={lec}
                      className="border-b border-r last:border-r-0 border-[#8fd5f1]/16 px-2 py-2.5 text-center font-mono font-semibold"
                    >
                      Lec {lec}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TEACHING_DAYS.map((day) => (
                  <tr key={day} className="hover:bg-white/[0.10]/40 border-b last:border-b-0 border-[#8fd5f1]/16">
                    <td className="border-r border-[#8fd5f1]/16 px-3 py-2 font-semibold text-[var(--accent-light)] whitespace-nowrap bg-[#0b1d3a]">
                      {DAY_DISPLAY_LABELS[day]}
                    </td>
                    {activeProfile.timetable[day].map((subj, idx) => (
                      <td key={idx} className="border-r last:border-r-0 border-[#8fd5f1]/16 p-1">
                        <input
                          type="text"
                          value={subj}
                          onChange={(e) => updateCell(day, idx, e.target.value)}
                          className="w-full px-2 py-1.5 text-center text-xs bg-[#0e1f3d]/90 text-zinc-100 border border-[#8fd5f1]/16 rounded-lg focus:outline-none focus:border-white/30 focus:ring-2 focus:ring-white/10 transition-colors"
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

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#8fd5f1]/16 flex flex-wrap items-center justify-between gap-3 bg-[#13284c]/90">
          {draftProfiles.some((p) => p.id === DEFAULT_CLASS_PROFILE_ID) ? (
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-zinc-100 bg-white/[0.06] border border-[#8fd5f1]/20 rounded-xl hover:border-[#8fd5f1]/20 cursor-pointer transition-all active:scale-[0.98]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Class VII ROSE Default
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-zinc-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B8893A] hover:bg-[#D2A65A] shadow-lg shadow-[#B8893A]/25 rounded-xl cursor-pointer transition-all active:scale-[0.98]"
            >
              <Save className="w-3.5 h-3.5" />
              Save All Timetables
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
