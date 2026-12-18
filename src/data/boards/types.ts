import type {
  BlueprintPreset,
  BoardType,
  SectionId,
  StreamKey,
  SubjectKey,
} from '../../types/exam';

export interface BoardMeta {
  id: BoardType;
  label: string;
  shortLabel: string;
  classes: [number, number];
  patternLabel: string;
  publisherLabel: string;
}

export interface ChapterEntry {
  id: string;
  number: string;
  title: string;
  unit?: string;
  keywords: string[];
  pyqFrequency?: 'high' | 'medium';
}

export interface CurriculumEntry {
  board: BoardType;
  classRange: [number, number];
  subject: SubjectKey;
  textbooks: string[];
  chapters: ChapterEntry[];
}

export interface OfficialArchiveLink {
  id: string;
  boardTag: string;
  title: string;
  subtitle: string;
  url: string;
  category: 'textbooks' | 'sample_papers' | 'question_bank' | 'portal';
}

export interface BoardSectionMeta {
  titles: Record<SectionId, string>;
  subtitles: Record<SectionId, string>;
}

export interface StreamOption {
  id: StreamKey;
  label: string;
}

export type { BlueprintPreset, BoardType, SectionId, StreamKey, SubjectKey };
