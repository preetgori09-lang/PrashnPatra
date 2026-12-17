import type {
  BoardType,
  ExamPaperState,
  ExamQuestion,
  PaperLanguage,
  QuestionKind,
  QuestionTableData,
  SectionId,
  SubjectKey,
} from './exam';

export interface SavedPaperRecord {
  id: string;
  title: string;
  schoolName: string;
  classLevel: number;
  subject: SubjectKey;
  board: BoardType;
  language: PaperLanguage;
  totalMarks: number;
  questionCount: number;
  dateLabel: string;
  updatedAt: string; // ISO string
  paper: ExamPaperState;
}

export interface SavedQuestionRecord {
  id: string;
  fingerprint: string; // Normalized hash/key for deduplication
  text: string;
  textSecondary?: string;
  tableData?: QuestionTableData;
  options?: string[];
  optionsSecondary?: string[];
  orText?: string;
  orTextSecondary?: string;
  orTableData?: QuestionTableData;
  answer: string;
  answerSecondary?: string;
  answerTableData?: QuestionTableData;
  orAnswer?: string;
  orAnswerTableData?: QuestionTableData;
  markingScheme?: string[];
  classLevel: number;
  subject: SubjectKey;
  chapter: string;
  language: PaperLanguage;
  kind: QuestionKind;
  section: SectionId;
  marks: number;
  sourceTag?: ExamQuestion['sourceTag'];
  updatedAt: string; // ISO string
}

export interface SupabaseConfig {
  enabled: boolean;
  url: string;
  anonKey: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface DatabaseBackupPayload {
  version: number;
  exportedAt: string;
  app: 'PrashnaPatra';
  savedPapers: SavedPaperRecord[];
  questionBank: SavedQuestionRecord[];
}
