import type { TeachingDayKey, WeekdayKey, WeeklyTimetable } from '../types/dailyUpdate';

export const DEFAULT_CLASS_NAME = 'Class VII ROSE';
export const DEFAULT_SHEET_TITLE = 'Daily Class Updates';
export const DEFAULT_CLASS_PROFILE_ID = 'default-vii-rose';

export interface ClassTimetableProfile {
  id: string;
  name: string;
  timetable: WeeklyTimetable;
  updatedAt: string;
}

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
const MULTI_TIMETABLES_KEY = 'prashnapatra_multi_timetables_v2';
const ACTIVE_CLASS_PROFILE_KEY = 'prashnapatra_active_class_profile_v2';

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

export function createBlankTimetable(): WeeklyTimetable {
  const empty = (): [string, string, string, string, string, string, string, string] => [
    '—', '—', '—', '—', '—', '—', '—', '—',
  ];
  return {
    MONDAY: empty(),
    TUESDAY: empty(),
    WEDNESDAY: empty(),
    THURSDAY: empty(),
    FRIDAY: empty(),
    SATURDAY: empty(),
  };
}

function sanitizeTimetable(raw: Partial<WeeklyTimetable> | undefined): WeeklyTimetable {
  const base = cloneDefaultTimetable();
  if (!raw) return base;
  for (const day of TEACHING_DAYS) {
    if (Array.isArray(raw[day]) && raw[day]!.length === 8) {
      base[day] = raw[day]!.map(
        (s) => stripBookTags(String(s || '—')) || '—'
      ) as WeeklyTimetable[typeof day];
    }
  }
  return base;
}

export function loadSavedTimetable(): WeeklyTimetable {
  try {
    const raw = localStorage.getItem(TIMETABLE_STORAGE_KEY);
    if (!raw) return cloneDefaultTimetable();
    return sanitizeTimetable(JSON.parse(raw) as Partial<WeeklyTimetable>);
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

export function loadClassTimetableProfiles(): ClassTimetableProfile[] {
  try {
    const raw = localStorage.getItem(MULTI_TIMETABLES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClassTimetableProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p) => ({
          id: String(p.id || `cls-${Math.random().toString(36).slice(2, 8)}`),
          name: String(p.name || DEFAULT_CLASS_NAME),
          timetable: sanitizeTimetable(p.timetable),
          updatedAt: p.updatedAt || new Date().toISOString(),
        }));
      }
    }
  } catch {
    // Fall through to migration
  }
  // Migrate legacy single timetable into Class VII ROSE default profile
  return [
    {
      id: DEFAULT_CLASS_PROFILE_ID,
      name: DEFAULT_CLASS_NAME,
      timetable: loadSavedTimetable(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function saveClassTimetableProfiles(profiles: ClassTimetableProfile[]): void {
  try {
    localStorage.setItem(MULTI_TIMETABLES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveClassProfileId(): string {
  try {
    return localStorage.getItem(ACTIVE_CLASS_PROFILE_KEY) || DEFAULT_CLASS_PROFILE_ID;
  } catch {
    return DEFAULT_CLASS_PROFILE_ID;
  }
}

export function saveActiveClassProfileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_CLASS_PROFILE_KEY, id);
  } catch {
    // Ignore
  }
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
