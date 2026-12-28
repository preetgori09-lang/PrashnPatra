export type PaperLanguage = 'en' | 'hi' | 'mr' | 'bilingual';
export type SecondaryLanguage = 'hi' | 'mr';
export type PreviewTab = 'paper' | 'answerKey';
export type WorkspaceMode = 'exam' | 'lesson' | 'daily_update';

export interface ReferenceSourceItem {
  id: string;
  kind: 'file_text' | 'file_image' | 'url';
  name: string;
  wordCount?: number;
  pageCount?: number;
  sizeBytes?: number;
  extractedText?: string;
  attachment?: {
    name: string;
    mimeType: string;
    base64: string;
  };
  sourceUrl?: string;
}

export type BoardType =
  | 'CBSE'
  | 'ICSE'
  | 'ISC'
  | 'Maharashtra State Board'
  | 'UP Board (UPMSP)'
  | 'Karnataka Board (KSEAB)'
  | 'Tamil Nadu State Board'
  | 'NIOS'
  | 'Cambridge IGCSE / IB'
  | 'Custom';

export type StreamKey = 'science' | 'commerce' | 'humanities';

export type SubjectKey =
  | 'evs'
  | 'science'
  | 'social_science'
  | 'mathematics'
  | 'english'
  | 'hindi'
  | 'marathi'
  | 'sanskrit'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'computer_science'
  | 'accountancy'
  | 'economics'
  | 'business_studies'
  | 'secretarial_practice'
  | 'applied_mathematics'
  | 'history'
  | 'political_science'
  | 'geography'
  | 'sociology'
  | 'psychology'
  | 'fine_arts';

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
  tags?: string[]; // e.g. ['PYQ Pattern', 'Competency Based']
  bankId?: string;
  subject?: SubjectKey;
  classLevel?: number;
  diagramSvg?: string;
  diagramCaption?: string;
  chapter?: string;
  examinerTip?: string;
  repeatProbability?: 'High-Yield Board PYQ' | 'Common Student Trap';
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
  stream?: StreamKey; // Optional stream for Classes 11-12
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

export type PaperStylePreset = 'classic_serif' | 'modern_sans' | 'official_double';

export interface ExamPaperState {
  language: PaperLanguage;
  secondaryLanguage: SecondaryLanguage;
  header: ExamHeaderConfig;
  blueprint: Record<SectionId, SectionBlueprint>;
  questions: ExamQuestion[];
  chapterFocus?: string;
  selectedChapters?: string[];
  pyqMode?: boolean;
  includeWritingLines?: boolean;
  showPyqTagsOnStudent?: boolean;
  includeHodMatrix?: boolean;
  includeGlossaryBox?: boolean;
  paperStylePreset?: PaperStylePreset;
  schoolMotto?: string;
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
  boardHint?: BoardType;
  sections: Record<SectionId, { count: number; marksPerQuestion: number; includeOrChoice?: boolean; enabled: boolean }>;
}
