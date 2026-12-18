import { SUBJECT_LIST } from '../localization';
import { CISCE_AND_OTHER_CURRICULUM, OFFICIAL_ARCHIVE_LINKS } from './cisceAndStateBoards';
import { MAHARASHTRA_CURRICULUM } from './maharashtraCurriculum';
import { NCERT_CURRICULUM } from './ncertCurriculum';
import type {
  BlueprintPreset,
  BoardMeta,
  BoardSectionMeta,
  BoardType,
  ChapterEntry,
  CurriculumEntry,
  StreamKey,
  StreamOption,
  SubjectKey,
} from './types';

export type {
  BoardMeta,
  BoardSectionMeta,
  ChapterEntry,
  CurriculumEntry,
  OfficialArchiveLink,
  StreamOption,
} from './types';

export { OFFICIAL_ARCHIVE_LINKS };

export const ALL_BOARDS: BoardMeta[] = [
  {
    id: 'CBSE',
    label: 'CBSE (NCERT)',
    shortLabel: 'CBSE',
    classes: [1, 12],
    patternLabel: 'CBSE Competency + Case-Based Pattern',
    publisherLabel: 'NCERT Textbooks',
  },
  {
    id: 'ICSE',
    label: 'CISCE · ICSE (Class I–X)',
    shortLabel: 'ICSE',
    classes: [1, 10],
    patternLabel: 'ICSE Section A Compulsory + Section B Choice',
    publisherLabel: 'CISCE Prescribed Texts',
  },
  {
    id: 'ISC',
    label: 'CISCE · ISC (Class XI–XII)',
    shortLabel: 'ISC',
    classes: [11, 12],
    patternLabel: 'ISC Section A + Section B/C Structured',
    publisherLabel: 'CISCE Senior Texts',
  },
  {
    id: 'Maharashtra State Board',
    label: 'Maharashtra Board (MSBSHSE)',
    shortLabel: 'MSBSHSE',
    classes: [1, 12],
    patternLabel: 'SSC / HSC Activity Sheet Pattern',
    publisherLabel: 'Balbharati (eBalbharati)',
  },
  {
    id: 'UP Board (UPMSP)',
    label: 'UP Board (UPMSP)',
    shortLabel: 'UPMSP',
    classes: [1, 12],
    patternLabel: 'UPMSP / NCERT Pattern',
    publisherLabel: 'UPMSP / NCERT Editions',
  },
  {
    id: 'Karnataka Board (KSEAB)',
    label: 'Karnataka Board (KSEAB)',
    shortLabel: 'KSEAB',
    classes: [1, 12],
    patternLabel: 'KSEAB SSLC / PUC Pattern',
    publisherLabel: 'KTBS / NCERT Textbooks',
  },
  {
    id: 'Tamil Nadu State Board',
    label: 'Tamil Nadu State Board',
    shortLabel: 'TN Board',
    classes: [1, 12],
    patternLabel: 'Samacheer Kalvi Pattern',
    publisherLabel: 'TN Textbook Corp',
  },
  {
    id: 'NIOS',
    label: 'NIOS (Open Schooling)',
    shortLabel: 'NIOS',
    classes: [9, 12],
    patternLabel: 'NIOS TMA + Public Exam Pattern',
    publisherLabel: 'NIOS Study Modules',
  },
  {
    id: 'Cambridge IGCSE / IB',
    label: 'Cambridge IGCSE / IB',
    shortLabel: 'IGCSE / IB',
    classes: [1, 12],
    patternLabel: 'Cambridge Structured Paper Pattern',
    publisherLabel: 'Cambridge / IB Editions',
  },
  {
    id: 'Custom',
    label: 'Custom School / Board',
    shortLabel: 'Custom',
    classes: [1, 12],
    patternLabel: 'Standard Indian School Pattern',
    publisherLabel: 'School Prescribed Texts',
  },
];

export const STREAM_OPTIONS: StreamOption[] = [
  { id: 'science', label: 'Science' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'humanities', label: 'Humanities' },
];

const ALL_CURRICULUM_ENTRIES: CurriculumEntry[] = [
  ...NCERT_CURRICULUM,
  ...MAHARASHTRA_CURRICULUM,
  ...CISCE_AND_OTHER_CURRICULUM,
];

const PRIMARY_SUBJECTS: SubjectKey[] = ['evs', 'mathematics', 'english', 'hindi', 'marathi'];
const MIDDLE_SUBJECTS: SubjectKey[] = [
  'science',
  'mathematics',
  'social_science',
  'english',
  'hindi',
  'marathi',
  'sanskrit',
];
const SECONDARY_SUBJECTS: SubjectKey[] = [
  'science',
  'mathematics',
  'social_science',
  'english',
  'hindi',
  'marathi',
  'sanskrit',
  'economics',
  'computer_science',
];

const STREAM_SUBJECTS: Record<StreamKey, SubjectKey[]> = {
  science: ['physics', 'chemistry', 'biology', 'mathematics', 'computer_science', 'english', 'hindi'],
  commerce: [
    'accountancy',
    'economics',
    'business_studies',
    'secretarial_practice',
    'applied_mathematics',
    'mathematics',
    'english',
  ],
  humanities: [
    'history',
    'political_science',
    'geography',
    'economics',
    'sociology',
    'psychology',
    'fine_arts',
    'english',
    'hindi',
    'marathi',
    'sanskrit',
  ],
};

export function inferStreamForSubject(subject: SubjectKey): StreamKey {
  if (STREAM_SUBJECTS.commerce.includes(subject)) return 'commerce';
  if (STREAM_SUBJECTS.humanities.includes(subject)) return 'humanities';
  return 'science';
}

export function getSubjectsForGradeAndStream(
  classLevel: number,
  stream?: StreamKey
): typeof SUBJECT_LIST {
  let allowedKeys: SubjectKey[];
  if (classLevel <= 2) {
    allowedKeys = PRIMARY_SUBJECTS;
  } else if (classLevel <= 5) {
    allowedKeys = ['evs', 'science', 'mathematics', 'english', 'hindi', 'marathi'];
  } else if (classLevel <= 8) {
    allowedKeys = MIDDLE_SUBJECTS;
  } else if (classLevel <= 10) {
    allowedKeys = SECONDARY_SUBJECTS;
  } else {
    allowedKeys = stream ? STREAM_SUBJECTS[stream] : SUBJECT_LIST.filter((s) => s.key !== 'evs' && s.key !== 'science' && s.key !== 'social_science').map((s) => s.key);
  }

  return SUBJECT_LIST.filter((item) => allowedKeys.includes(item.key));
}

export function getCurriculumForSelection(
  board: BoardType,
  classLevel: number,
  subject: SubjectKey
): { textbooks: string[]; chapters: ChapterEntry[]; boardNote: string } {
  const effectiveBoard: BoardType =
    board === 'ISC' && classLevel <= 10
      ? 'ICSE'
      : board === 'ICSE' && classLevel >= 11
        ? 'ISC'
        : board;

  // 1. Exact board + class range + subject
  const exact = ALL_CURRICULUM_ENTRIES.find(
    (e) =>
      e.board === effectiveBoard &&
      e.subject === subject &&
      classLevel >= e.classRange[0] &&
      classLevel <= e.classRange[1]
  );
  if (exact) {
    return {
      textbooks: exact.textbooks,
      chapters: exact.chapters,
      boardNote: `${effectiveBoard} Prescribed Curriculum (Class ${classLevel})`,
    };
  }

  // 2. Same board + subject (closest class range)
  const boardSubject = ALL_CURRICULUM_ENTRIES.find(
    (e) => e.board === effectiveBoard && e.subject === subject
  );
  if (boardSubject) {
    return {
      textbooks: boardSubject.textbooks,
      chapters: boardSubject.chapters,
      boardNote: `${effectiveBoard} Reference Curriculum`,
    };
  }

  // 3. Fallback to NCERT / CBSE aligned curriculum (standard across UPMSP, KSEAB, NIOS, etc.)
  const ncertExact = NCERT_CURRICULUM.find(
    (e) =>
      e.subject === subject &&
      classLevel >= e.classRange[0] &&
      classLevel <= e.classRange[1]
  );
  const ncertFallback =
    ncertExact || NCERT_CURRICULUM.find((e) => e.subject === subject);

  if (ncertFallback) {
    const boardMeta = ALL_BOARDS.find((b) => b.id === effectiveBoard);
    return {
      textbooks:
        effectiveBoard === 'Maharashtra State Board'
          ? ncertFallback.textbooks.map((t) => t.replace('(NCERT)', '(State / NCERT Aligned)'))
          : ncertFallback.textbooks,
      chapters: ncertFallback.chapters,
      boardNote: `${boardMeta?.shortLabel || effectiveBoard} (NCERT Aligned Syllabus)`,
    };
  }

  const subjectLabel = SUBJECT_LIST.find((s) => s.key === subject)?.label || subject;
  return {
    textbooks: [`${effectiveBoard} ${subjectLabel} Textbook (Class ${classLevel})`],
    chapters: [
      {
        id: `${subject}-gen-1`,
        number: 'Unit 1',
        title: `Core Concepts & Foundations of ${subjectLabel}`,
        keywords: [subject],
        pyqFrequency: 'high',
      },
      {
        id: `${subject}-gen-2`,
        number: 'Unit 2',
        title: `Applications, Case Studies & Board Practice`,
        keywords: [subject],
        pyqFrequency: 'medium',
      },
    ],
    boardNote: `${effectiveBoard} Syllabus`,
  };
}

export function getBoardSectionMetadata(board: BoardType, classLevel: number): BoardSectionMeta {
  if (board === 'ICSE' || board === 'ISC') {
    return {
      titles: {
        A: 'Section A — Compulsory Objective & Short Questions',
        B: 'Section B — Structured Questions (Part I)',
        C: 'Section C — Structured Analytical Questions (Part II)',
        D: 'Section D — Long / Case & Problem-Solving Questions (Attempt with Internal Choice)',
      },
      subtitles: {
        A: 'Attempt ALL questions from this section (MCQs, Assertion–Reason & 1-mark items).',
        B: 'Attempt structured sub-questions with clear definitions and reasoning.',
        C: 'Show full working, equations, or textual references for each sub-part.',
        D: 'Attempt required long structured questions with internal choice (OR).',
      },
    };
  }

  if (board === 'Maharashtra State Board') {
    return {
      titles: {
        A: 'Q.1 Objectives (MCQ, Odd Man Out, Match / Correlation, True or False)',
        B: 'Q.2 Give Scientific / Economic Reasons & Distinguish Between',
        C: 'Q.3 Answer in Brief / Short Notes & Diagram / Table Analysis',
        D: 'Q.4–Q.5 Detailed Answers, Activity Study & Practical Problems',
      },
      subtitles: {
        A: 'All objective questions are compulsory. Write complete option letters/statements.',
        B: 'Write two clear distinguishing points or scientific/economic reasons each.',
        C: classLevel >= 11 ? 'Solve HSC structured short questions / ledger workings neatly.' : 'Write 40–60 words with neat examples or labelled points.',
        D: 'Attempt detailed answers / practical numericals. Internal choice (OR) is provided.',
      },
    };
  }

  // CBSE & NCERT-aligned boards
  return {
    titles: {
      A: 'Section A — Objective & Assertion–Reason Questions',
      B: classLevel >= 11 ? 'Section B — Short Answer Type Questions (SA-I)' : 'Section B — Very Short Answer Questions',
      C: classLevel >= 11 ? 'Section C — Case-Based / Source-Based & Short Analytical (SA-II)' : 'Section C — Short Answer Questions',
      D: 'Section D — Long Answer / Numerical & Competency Questions',
    },
    subtitles: {
      A: 'MCQs, Assertion–Reason, Fill in the Blanks & True/False (1 mark each).',
      B: classLevel >= 11 ? 'Answer in 50–80 words or show concise accounting/numerical steps.' : 'Answer the following questions in 1–2 sentences each.',
      C: 'Carefully read case extracts / schedules and answer in 40–80 words.',
      D: 'Answer in detail with neat bordered tables/diagrams. Attempt only one in OR choices.',
    },
  };
}

export function getBoardBlueprintPresets(
  board: BoardType,
  classLevel: number
): BlueprintPreset[] {
  const base: BlueprintPreset[] = [
    {
      id: 'unit_20',
      label: '20M Unit Test',
      marks: 20,
      time: '1 Hour',
      examTitleKey: 'unit_test',
      sections: {
        A: { count: 5, marksPerQuestion: 1, enabled: true },
        B: { count: 3, marksPerQuestion: 2, enabled: true },
        C: { count: 3, marksPerQuestion: 3, enabled: true },
        D: { count: 0, marksPerQuestion: 5, includeOrChoice: false, enabled: false },
      },
    },
    {
      id: 'semester_40',
      label: '40M Semester',
      marks: 40,
      time: '1½ Hours',
      examTitleKey: 'mid_term',
      sections: {
        A: { count: 8, marksPerQuestion: 1, enabled: true },
        B: { count: 5, marksPerQuestion: 2, enabled: true },
        C: { count: 4, marksPerQuestion: 3, enabled: true },
        D: { count: 2, marksPerQuestion: 5, includeOrChoice: true, enabled: true },
      },
    },
  ];

  if (board === 'ICSE' || board === 'ISC') {
    base.push({
      id: 'cisce_80',
      label: `80M ${board === 'ISC' || classLevel >= 11 ? 'ISC' : 'ICSE'} Pattern`,
      marks: 80,
      time: '3 Hours',
      examTitleKey: 'annual',
      boardHint: board,
      sections: {
        A: { count: 16, marksPerQuestion: 1, enabled: true },
        B: { count: 6, marksPerQuestion: 2, enabled: true },
        C: { count: 8, marksPerQuestion: 4, enabled: true },
        D: { count: 2, marksPerQuestion: 10, includeOrChoice: true, enabled: true },
      },
    });
  } else if (board === 'Maharashtra State Board') {
    base.push({
      id: 'maharashtra_80',
      label: `80M ${classLevel >= 11 ? 'HSC' : 'SSC'} Activity`,
      marks: 80,
      time: '3 Hours',
      examTitleKey: 'annual',
      boardHint: 'Maharashtra State Board',
      sections: {
        A: { count: 20, marksPerQuestion: 1, enabled: true },
        B: { count: 6, marksPerQuestion: 2, enabled: true },
        C: { count: 6, marksPerQuestion: 4, enabled: true },
        D: { count: 3, marksPerQuestion: 8, includeOrChoice: true, enabled: true },
      },
    });
  } else if (classLevel >= 11) {
    base.push({
      id: 'cbse_11_12_80',
      label: '80M CBSE XI–XII',
      marks: 80,
      time: '3 Hours',
      examTitleKey: 'annual',
      boardHint: 'CBSE',
      sections: {
        A: { count: 20, marksPerQuestion: 1, enabled: true },
        B: { count: 4, marksPerQuestion: 3, enabled: true },
        C: { count: 6, marksPerQuestion: 4, enabled: true },
        D: { count: 4, marksPerQuestion: 6, includeOrChoice: true, enabled: true },
      },
    });
  } else {
    base.push({
      id: 'full_80',
      label: '80M Full Paper',
      marks: 80,
      time: '3 Hours',
      examTitleKey: 'annual',
      sections: {
        A: { count: 20, marksPerQuestion: 1, enabled: true },
        B: { count: 6, marksPerQuestion: 2, enabled: true },
        C: { count: 8, marksPerQuestion: 3, enabled: true },
        D: { count: 4, marksPerQuestion: 6, includeOrChoice: true, enabled: true },
      },
    });
  }

  base.push({
    id: 'quiz_15',
    label: '15M MCQ Quiz',
    marks: 15,
    time: '40 Minutes',
    examTitleKey: 'quiz',
    sections: {
      A: { count: 15, marksPerQuestion: 1, enabled: true },
      B: { count: 0, marksPerQuestion: 2, enabled: false },
      C: { count: 0, marksPerQuestion: 3, enabled: false },
      D: { count: 0, marksPerQuestion: 5, includeOrChoice: false, enabled: false },
    },
  });

  return base;
}
