import type { TeachingDayKey, WeekdayKey, WeeklyTimetable } from '../types/dailyUpdate';

export const DEFAULT_CLASS_NAME = 'Class VII ROSE';
export const DEFAULT_SHEET_TITLE = 'Daily Class Updates';

export const TEACHING_DAYS: TeachingDayKey[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export const ALL_WEEKDAYS: WeekdayKey[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export const DAY_DISPLAY_LABELS: Record<WeekdayKey, string> = {
  SUNDAY: 'Sunday',
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
};

/**
 * Official Class VII ROSE (2026–27) Timetable — Lectures 1 to 8
 * Strictly stripped of (TB/NB), (RB), (WB), (ASL), (WS), (Lab Book) tags.
 */
export const CLASS_VII_ROSE_TIMETABLE: WeeklyTimetable = {
  MONDAY: ['S.S', 'Maths', 'Hindi', 'KB', 'KB', 'English', 'Physics', 'JD/SKT'],
  TUESDAY: ['S.S', 'PE', 'RB', 'RB', 'English', 'Maths', 'Sanskrit', 'Hindi'],
  WEDNESDAY: ['Marathi', 'English', 'S.S', 'Sci Lab', 'CS', 'Maths', 'Hindi', 'LS'],
  THURSDAY: ['Hindi', 'Marathi', 'Maths', 'CS', 'English', 'Sanskrit', 'S.S', 'Art'],
  FRIDAY: ['Maths', 'Chemistry', 'ML', 'PE', 'DMDR', 'English', 'S.S', 'Hindi'],
  SATURDAY: ['Biology', 'S.S', 'English', 'Maths', 'Sci Lab', 'Hindi', '—', '—'],
};

const TIMETABLE_STORAGE_KEY = 'prashnapatra_daily_timetable_v1';

/**
 * Strips any book tags like (TB/NB), (RB), (WB), (ASL), (WS), (Lab Book) cleanly.
 */
export function stripBookTags(subject: string): string {
  return subject
    .replace(/\((?:TB\/NB|TB|NB|RB|WB|ASL|WS|Lab Book)\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function cloneDefaultTimetable(): WeeklyTimetable {
  return {
    MONDAY: [...CLASS_VII_ROSE_TIMETABLE.MONDAY] as WeeklyTimetable['MONDAY'],
    TUESDAY: [...CLASS_VII_ROSE_TIMETABLE.TUESDAY] as WeeklyTimetable['TUESDAY'],
    WEDNESDAY: [...CLASS_VII_ROSE_TIMETABLE.WEDNESDAY] as WeeklyTimetable['WEDNESDAY'],
    THURSDAY: [...CLASS_VII_ROSE_TIMETABLE.THURSDAY] as WeeklyTimetable['THURSDAY'],
    FRIDAY: [...CLASS_VII_ROSE_TIMETABLE.FRIDAY] as WeeklyTimetable['FRIDAY'],
    SATURDAY: [...CLASS_VII_ROSE_TIMETABLE.SATURDAY] as WeeklyTimetable['SATURDAY'],
  };
}

export function loadSavedTimetable(): WeeklyTimetable {
  try {
    const raw = localStorage.getItem(TIMETABLE_STORAGE_KEY);
    if (!raw) return cloneDefaultTimetable();
    const parsed = JSON.parse(raw) as Partial<WeeklyTimetable>;
    const base = cloneDefaultTimetable();
    for (const day of TEACHING_DAYS) {
      if (Array.isArray(parsed[day]) && parsed[day].length === 8) {
        base[day] = parsed[day].map((s) => stripBookTags(String(s || '—')) || '—') as WeeklyTimetable[typeof day];
      }
    }
    return base;
  } catch {
    return cloneDefaultTimetable();
  }
}

export function saveTimetable(timetable: WeeklyTimetable): void {
  try {
    localStorage.setItem(TIMETABLE_STORAGE_KEY, JSON.stringify(timetable));
  } catch {
    // Ignore storage errors silently
  }
}

export function resetSavedTimetable(): WeeklyTimetable {
  try {
    localStorage.removeItem(TIMETABLE_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return cloneDefaultTimetable();
}

export function toIsoDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateLocal(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map((n) => Number(n));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function formatDdMmYyyy(isoDate: string): string {
  const dt = parseIsoDateLocal(isoDate);
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const y = dt.getFullYear();
  return `${d}/${m}/${y}`;
}

export function getWeekdayKeyFromIso(isoDate: string): WeekdayKey {
  const dt = parseIsoDateLocal(isoDate);
  return ALL_WEEKDAYS[dt.getDay()] || 'MONDAY';
}
