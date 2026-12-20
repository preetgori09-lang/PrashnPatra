import { QUESTION_BANK, resolveBankText, type BankEntry } from '../data/questionBank';
import { BLUEPRINT_PRESETS, PAPER_STRINGS } from '../data/localization';
import type {
  ExamPaperState,
  ExamQuestion,
  PaperLanguage,
  SecondaryLanguage,
  SectionBlueprint,
  SectionId,
  SubjectKey,
} from '../types/exam';

function uid(prefix = 'q'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function extractChapterKeywords(selectedChapters?: string[]): string[] {
  if (!selectedChapters || selectedChapters.length === 0) return [];
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'from', 'into', 'part', 'unit', 'chapter',
    'class', 'introduction', 'basic', 'basics', 'their', 'about',
  ]);
  const tokens = new Set<string>();
  for (const ch of selectedChapters) {
    for (const word of ch.toLowerCase().split(/[^a-z0-9\u0900-\u097F]+/)) {
      if (word.length >= 3 && !stopWords.has(word)) {
        tokens.add(word);
      }
    }
  }
  return Array.from(tokens);
}

function scoreEntryRelevance(
  entry: BankEntry,
  chapterKeywords: string[],
  pyqMode: boolean
): number {
  let score = 0;
  if (pyqMode && (entry.pyq || entry.tags?.length)) {
    score += 12;
  }
  if (chapterKeywords.length > 0) {
    const haystack = `${entry.text.en} ${entry.answer.en}`.toLowerCase();
    for (const kw of chapterKeywords) {
      if (haystack.includes(kw)) score += 5;
    }
  }
  return score;
}

export function bankEntryToExamQuestion(
  entry: BankEntry,
  marks: number,
  language: PaperLanguage,
  secondaryLanguage: SecondaryLanguage,
  includeOrChoice = false,
  pyqMode = false
): ExamQuestion {
  const main = resolveBankText(entry.text, language, secondaryLanguage);
  const ans = resolveBankText(entry.answer, language, secondaryLanguage);

  let options: string[] | undefined;
  let optionsSecondary: string[] | undefined;

  if (entry.options) {
    if (language === 'bilingual') {
      options = entry.options.en;
      const secOpts = entry.options[secondaryLanguage];
      if (secOpts && secOpts.length === entry.options.en.length && secOpts.join('|') !== entry.options.en.join('|')) {
        optionsSecondary = secOpts;
      }
    } else if (language === 'hi') {
      options = entry.options.hi || entry.options.en;
    } else if (language === 'mr') {
      options = entry.options.mr || entry.options.en;
    } else {
      options = entry.options.en;
    }
  }

  let orText: string | undefined;
  let orTextSecondary: string | undefined;
  let orAnswer: string | undefined;

  if (includeOrChoice && entry.orText) {
    const orResolved = resolveBankText(entry.orText, language, secondaryLanguage);
    orText = orResolved.primary;
    orTextSecondary = orResolved.secondary;
    if (entry.orAnswer) {
      orAnswer = resolveBankText(entry.orAnswer, language, secondaryLanguage).primary;
    }
  }

  let markingScheme: string[] | undefined;
  if (entry.markingScheme) {
    if (language === 'hi') markingScheme = entry.markingScheme.hi || entry.markingScheme.en;
    else if (language === 'mr') markingScheme = entry.markingScheme.mr || entry.markingScheme.en;
    else markingScheme = entry.markingScheme.en;
  }

  let tags = entry.tags ? [...entry.tags] : undefined;
  if (pyqMode && (!tags || tags.length === 0)) {
    tags = entry.kind === 'case_study' || entry.kind === 'assertion_reason'
      ? ['Competency Based']
      : ['PYQ Pattern'];
  }

  return {
    id: uid('q'),
    section: entry.section,
    kind: entry.kind,
    marks,
    text: main.primary,
    textSecondary: main.secondary,
    tableData: entry.tableData,
    options,
    optionsSecondary,
    orText,
    orTextSecondary,
    orTableData: includeOrChoice ? entry.orTableData : undefined,
    answer: ans.primary,
    answerSecondary: ans.secondary,
    answerTableData: entry.answerTableData,
    orAnswer,
    markingScheme,
    sourceTag: 'bank',
    tags,
    bankId: entry.id,
    subject: entry.subject,
  };
}

export function generatePaperFromBank(params: {
  subject: SubjectKey;
  classLevel: number;
  language: PaperLanguage;
  secondaryLanguage: SecondaryLanguage;
  blueprint: Record<SectionId, SectionBlueprint>;
  shuffle?: boolean;
  selectedChapters?: string[];
  pyqMode?: boolean;
}): ExamQuestion[] {
  const {
    subject,
    classLevel,
    language,
    secondaryLanguage,
    blueprint,
    shuffle = true,
    selectedChapters,
    pyqMode = false,
  } = params;

  const chapterKeywords = extractChapterKeywords(selectedChapters);
  const subjectMatches = QUESTION_BANK.filter((q) => q.subject === subject);

  const prioritizePool = (items: BankEntry[]): BankEntry[] => {
    const base = shuffle ? shuffleArray(items) : [...items];
    if (chapterKeywords.length === 0 && !pyqMode) return base;
    return base.sort(
      (a, b) =>
        scoreEntryRelevance(b, chapterKeywords, pyqMode) -
        scoreEntryRelevance(a, chapterKeywords, pyqMode)
    );
  };

  // Prefer entries matching classLevel, fall back to same subject, then cross-subject if needed
  const classPrioritized = (section: SectionId): BankEntry[] => {
    const exactClass = prioritizePool(
      subjectMatches.filter((q) => q.section === section && q.classes.includes(classLevel))
    );
    const otherClass = prioritizePool(
      subjectMatches.filter((q) => q.section === section && !q.classes.includes(classLevel))
    );
    const fallbackAny = prioritizePool(
      QUESTION_BANK.filter((q) => q.section === section && q.subject !== subject)
    );

    if (subject === 'hindi' || subject === 'marathi' || subject === 'english' || subject === 'sanskrit') {
      return [...exactClass, ...otherClass];
    }
    return [...exactClass, ...otherClass, ...fallbackAny];
  };

  const result: ExamQuestion[] = [];
  const sections: SectionId[] = ['A', 'B', 'C', 'D'];

  for (const sec of sections) {
    const bp = blueprint[sec];
    if (!bp.enabled || bp.count <= 0) continue;

    const pool = classPrioritized(sec);
    for (let i = 0; i < bp.count; i++) {
      if (i < pool.length) {
        result.push(
          bankEntryToExamQuestion(
            pool[i],
            bp.marksPerQuestion,
            language,
            secondaryLanguage,
            Boolean(bp.includeOrChoice),
            pyqMode
          )
        );
      } else {
        const strings = PAPER_STRINGS[language === 'bilingual' ? 'en' : language];
        const topicHint = selectedChapters?.[i % Math.max(1, selectedChapters.length)] || `Topic ${i + 1}`;
        result.push({
          id: uid('q'),
          section: sec,
          kind: sec === 'A' ? 'mcq' : sec === 'D' ? 'long' : 'short',
          marks: bp.marksPerQuestion,
          text:
            sec === 'A'
              ? `${strings.questionStems.mcqLead} [${topicHint}]`
              : `${strings.questionStems.explain} [${topicHint} — click to edit]`,
          options:
            sec === 'A'
              ? language === 'hi' || language === 'mr'
                ? ['विकल्प 1', 'विकल्प 2', 'विकल्प 3', 'विकल्प 4']
                : ['Option 1', 'Option 2', 'Option 3', 'Option 4']
              : undefined,
          answer:
            language === 'hi'
              ? 'उत्तर यहाँ लिखें।'
              : language === 'mr'
                ? 'उत्तर येथे लिहा.'
                : 'Write expected answer here.',
          sourceTag: 'manual',
          tags: pyqMode ? ['PYQ Pattern'] : undefined,
          subject,
        });
      }
    }
  }

  return result;
}

export function regenerateSingleQuestion(
  current: ExamQuestion,
  existingIds: Set<string>,
  subject: SubjectKey,
  classLevel: number,
  language: PaperLanguage,
  secondaryLanguage: SecondaryLanguage,
  includeOrChoice: boolean,
  pyqMode = false
): ExamQuestion | null {
  const candidates = QUESTION_BANK.filter(
    (entry) =>
      entry.section === current.section &&
      entry.subject === subject &&
      entry.id !== current.bankId &&
      !existingIds.has(entry.id)
  );

  const classPreferred = candidates.filter((c) => c.classes.includes(classLevel));
  const pool = classPreferred.length > 0 ? classPreferred : candidates;

  if (pool.length === 0) {
    const reusePool = QUESTION_BANK.filter(
      (entry) => entry.section === current.section && entry.subject === subject && entry.id !== current.bankId
    );
    if (reusePool.length === 0) return null;
    const picked = reusePool[Math.floor(Math.random() * reusePool.length)];
    return {
      ...bankEntryToExamQuestion(picked, current.marks, language, secondaryLanguage, includeOrChoice, pyqMode),
      id: current.id,
    };
  }

  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...bankEntryToExamQuestion(picked, current.marks, language, secondaryLanguage, includeOrChoice, pyqMode),
    id: current.id,
  };
}

export function relocalizePaperQuestions(
  questions: ExamQuestion[],
  language: PaperLanguage,
  secondaryLanguage: SecondaryLanguage,
  blueprint: Record<SectionId, SectionBlueprint>,
  pyqMode = false
): ExamQuestion[] {
  return questions.map((q) => {
    if (!q.bankId) return q;
    const entry = QUESTION_BANK.find((b) => b.id === q.bankId);
    if (!entry) return q;
    const converted = bankEntryToExamQuestion(
      entry,
      q.marks,
      language,
      secondaryLanguage,
      Boolean(blueprint[q.section]?.includeOrChoice),
      pyqMode || Boolean(q.tags?.length)
    );
    return {
      ...converted,
      id: q.id,
      tags: q.tags || converted.tags,
    };
  });
}

export function calculateTotalMarks(questions: ExamQuestion[]): number {
  const sectionIds: SectionId[] = ['A', 'B', 'C', 'D'];
  const sections = sectionIds.map((sec) => ({
    id: sec,
    questions: questions.filter((q) => q.section === sec),
  }));
  return sections.reduce(
    (sum, sec) => sum + sec.questions.reduce((qSum, q) => qSum + Number(q.marks || 0), 0),
    0
  );
}

export function createInitialSamplePaper(): ExamPaperState {
  const preset = BLUEPRINT_PRESETS.find((p) => p.id === 'semester_40') || BLUEPRINT_PRESETS[0];
  const blueprint: Record<SectionId, SectionBlueprint> = {
    A: { id: 'A', ...preset.sections.A },
    B: { id: 'B', ...preset.sections.B },
    C: { id: 'C', ...preset.sections.C },
    D: { id: 'D', ...preset.sections.D },
  };

  const questions = generatePaperFromBank({
    subject: 'science',
    classLevel: 7,
    language: 'en',
    secondaryLanguage: 'hi',
    blueprint,
    shuffle: false,
  });

  return {
    language: 'en',
    secondaryLanguage: 'hi',
    header: {
      schoolName: 'Vidya Mandir Public School',
      schoolSubtitle: 'Affiliated to CBSE, New Delhi',
      board: 'CBSE',
      customBoardName: '',
      classLevel: 7,
      subject: 'science',
      customSubjectLabel: '',
      examTitle: 'Mid-Term Examination',
      academicSession: '2026–27',
      timeAllowed: '1½ Hours',
      dateLabel: '16 Dec 2026',
      showStudentInfoStrip: true,
      showInnerBorder: true,
      customInstructions: '',
    },
    blueprint,
    questions,
    chapterFocus: 'Nutrition in Plants, Heat, Acids & Bases',
    selectedChapters: [],
    pyqMode: false,
  };
}
