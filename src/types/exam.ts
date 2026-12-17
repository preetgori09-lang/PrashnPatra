export type PaperLanguage = 'en' | 'hi' | 'mr' | 'bilingual';
export type SecondaryLanguage = 'hi' | 'mr';
export type EngineMode = 'instant' | 'ai';
export type InstantSourceTab = 'bank' | 'notes' | 'manual';
export type PreviewTab = 'paper' | 'answerKey';
export type WorkspaceMode = 'exam' | 'lesson' | 'daily_update';

export type BoardType =
  | 'CBSE'
  | 'ICSE'
  | 'Maharashtra State Board'
  | 'Custom';

export type SubjectKey =
  | 'science'
  | 'social_science'
  | 'mathematics'
  | 'english'
  | 'hindi'
  | 'marathi'
  | 'accountancy'
  | 'economics';

export type SectionId = 'A' | 'B' | 'C' | 'D';

export type QuestionKind =
  | 'mcq'
  | 'assertion_reason'
  | 'fill_blank'
  | 'true_false'
  | 'short'
  | 'case_study'
  | 'long';

export interface QuestionTableData {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface LocalizedText {
  en: string;
  hi?: string;
  mr?: string;
}

export interface ExamQuestion {
  id: string;
  section: SectionId;
  kind: QuestionKind;
  marks: number;
  text: string;
  textSecondary?: string; // Used in Bilingual mode
  tableData?: QuestionTableData; // Structured bordered HTML table (Journal, Ledger, Balance Sheet, Schedule)
  options?: string[]; // For MCQ (4 options)
  optionsSecondary?: string[]; // Bilingual options
  orText?: string; // Optional internal choice ("OR / अथवा / किंवा")
  orTextSecondary?: string;
  orTableData?: QuestionTableData;
  answer: string; // Concise answer / correct MCQ option
  answerSecondary?: string;
  answerTableData?: QuestionTableData; // Structured Answer Key table (Journal Entry, T-Account, Balance Sheet, Schedule)
  markingScheme?: string[]; // Step-by-step rubric lines for Teacher Copy
  orAnswer?: string; // Answer for the OR alternative
  orAnswerTableData?: QuestionTableData;
  orMarkingScheme?: string[];
  sourceTag?: 'bank' | 'notes' | 'manual' | 'ai';
  bankId?: string;
  subject?: SubjectKey;
  classLevel?: number;
}

export interface SectionBlueprint {
  id: SectionId;
  count: number;
  marksPerQuestion: number;
  includeOrChoice?: boolean;
  enabled: boolean;
}

export interface ExamHeaderConfig {
  schoolName: string;
  schoolSubtitle: string;
  board: BoardType;
  customBoardName: string;
  classLevel: number; // 1 to 12
  subject: SubjectKey;
  customSubjectLabel: string;
  examTitle: string;
  academicSession: string;
  timeAllowed: string;
  dateLabel: string;
  showStudentInfoStrip: boolean;
  showInnerBorder: boolean;
  customInstructions: string; // Optional override
}

export interface ExamPaperState {
  language: PaperLanguage;
  secondaryLanguage: SecondaryLanguage;
  header: ExamHeaderConfig;
  blueprint: Record<SectionId, SectionBlueprint>;
  questions: ExamQuestion[];
  chapterFocus?: string;
}

export type AIProvider = 'gemini' | 'openai';

export interface AISettings {
  provider: AIProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface BlueprintPreset {
  id: string;
  label: string;
  marks: number;
  time: string;
  examTitleKey: 'unit_test' | 'mid_term' | 'annual' | 'quiz';
  sections: Record<SectionId, { count: number; marksPerQuestion: number; includeOrChoice?: boolean; enabled: boolean }>;
}
