import type { BoardType, SubjectKey } from './exam';

export type VisualBoxKind = 'blackboard' | 'formula' | 't_account' | 'schedule';

export interface LessonVisualBox {
  kind: VisualBoxKind;
  title: string;
  lines?: string[];
  leftLabel?: string;
  rightLabel?: string;
  leftRows?: string[];
  rightRows?: string[];
  tableHeaders?: string[];
  tableRows?: string[][];
}

export interface LessonPeriod {
  periodNumber: number;
  title: string;
  durationMinutes: number;
  method: string;
  objectives: string[];
  teacherActivities: string[];
  studentActivities: string[];
  visualBox: LessonVisualBox;
  assessmentCheck: string;
  homework: string;
  diagramSvg?: string;
  diagramCaption?: string;
  completed?: boolean;
}

export interface ConceptBranch {
  title: string;
  subNodes: string[];
}

export interface LessonPlanState {
  id: string;
  updatedAt?: string;
  schoolName: string;
  board: BoardType;
  classLevel: number;
  subject: SubjectKey;
  chapterTitle: string;
  teacherName: string;
  hodName: string;
  academicSession: string;
  periodDuration: number;
  learningObjectives: string[];
  teachingAids: string[];
  differentiationNote: string;
  keyConcepts: ConceptBranch[];
  periods: LessonPeriod[];
  referenceNotes: string;
}
