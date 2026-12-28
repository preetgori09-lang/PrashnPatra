export type WeekdayKey =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export type TeachingDayKey = Exclude<WeekdayKey, 'SUNDAY'>;

export type WeeklyTimetable = Record<TeachingDayKey, [string, string, string, string, string, string, string, string]>;

export interface DailyUpdateRow {
  lecture: number;
  subject: string;
  topic: string;
  classwork: string;
  practiceWork: string;
}

export interface DailyUpdateTemplateData {
  classTitle: string;
  sheetTitle: string;
  dateFormatted: string; // DD/MM/YYYY
  dayLabel: string; // e.g. Monday
  rows: DailyUpdateRow[];
  roseRockstar?: string;
  showRoseRockstar?: boolean;
}
