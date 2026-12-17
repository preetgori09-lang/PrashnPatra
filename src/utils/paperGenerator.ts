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

export function bankEntryToExamQuestion(
  entry: BankEntry,
  marks: number,
  language: PaperLanguage,
  secondaryLanguage: SecondaryLanguage,
  includeOrChoice = false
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
}): ExamQuestion[] {
  const { subject, classLevel, language, secondaryLanguage, blueprint, shuffle = true } = params;

  const subjectMatches = QUESTION_BANK.filter((q) => q.subject === subject);
  // Prefer entries matching classLevel, fall back to any entry in same subject, then cross-subject if blueprint asks for more
  const classPrioritized = (section: SectionId): BankEntry[] => {
    const exactClass = subjectMatches.filter((q) => q.section === section && q.classes.includes(classLevel));
    const otherClass = subjectMatches.filter((q) => q.section === section && !q.classes.includes(classLevel));
    const fallbackAny = QUESTION_BANK.filter((q) => q.section === section && q.subject !== subject);

    const a = shuffle ? shuffleArray(exactClass) : exactClass;
    const b = shuffle ? shuffleArray(otherClass) : otherClass;
    const c = shuffle ? shuffleArray(fallbackAny) : fallbackAny;

    // For language-specific subjects (Hindi/Marathi), avoid pulling unrelated English science questions unless necessary
    if (subject === 'hindi' || subject === 'marathi' || subject === 'english') {
      return [...a, ...b];
    }
    return [...a, ...b, ...c];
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
            Boolean(bp.includeOrChoice)
          )
        );
      } else {
        // Generate a neat editable prompt slot if teacher increases count beyond curated pool size
        const strings = PAPER_STRINGS[language === 'bilingual' ? 'en' : language];
        result.push({
          id: uid('q'),
          section: sec,
          kind: sec === 'A' ? 'mcq' : sec === 'D' ? 'long' : 'short',
          marks: bp.marksPerQuestion,
          text:
            sec === 'A'
              ? `${strings.questionStems.mcqLead} [Add question ${i + 1}]`
              : `${strings.questionStems.explain} [Topic / question ${i + 1} — click to edit]`,
          options:
            sec === 'A'
              ? language === 'hi' || language === 'mr'
                ? ['विकल्प 1', 'विकल्प 2', 'विकल्प 3', 'विकल्प 4']
                : ['Option 1', 'Option 2', 'Option 3', 'Option 4']
              : undefined,
          answer: language === 'hi' ? 'उत्तर यहाँ लिखें।' : language === 'mr' ? 'उत्तर येथे लिहा.' : 'Write expected answer here.',
          sourceTag: 'manual',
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
  includeOrChoice: boolean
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
    // Allow reusing another entry from same subject/section
    const reusePool = QUESTION_BANK.filter(
      (entry) => entry.section === current.section && entry.subject === subject && entry.id !== current.bankId
    );
    if (reusePool.length === 0) return null;
    const picked = reusePool[Math.floor(Math.random() * reusePool.length)];
    return {
      ...bankEntryToExamQuestion(picked, current.marks, language, secondaryLanguage, includeOrChoice),
      id: current.id,
    };
  }

  const picked = pool[Math.floor(Math.random() * pool.length)];
  return {
    ...bankEntryToExamQuestion(picked, current.marks, language, secondaryLanguage, includeOrChoice),
    id: current.id,
  };
}

export function relocalizePaperQuestions(
  questions: ExamQuestion[],
  language: PaperLanguage,
  secondaryLanguage: SecondaryLanguage,
  blueprint: Record<SectionId, SectionBlueprint>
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
      Boolean(blueprint[q.section]?.includeOrChoice)
    );
    return {
      ...converted,
      id: q.id,
    };
  });
}

export function calculateTotalMarks(questions: ExamQuestion[]): number {
  return questions.reduce((sum, q) => sum + (Number.isFinite(q.marks) ? q.marks : 0), 0);
}

export function createInitialSamplePaper(): ExamPaperState {
  const preset = BLUEPRINT_PRESETS.find((p) => p.id === 'semester_40') || BLUEPRINT_PRESETS[0];
  const blueprint: Record<SectionId, SectionBlueprint> = {
    A: { id: 'A', ...preset.sections.A },
    B: { id: 'B', ...preset.sections.B },
    C: { id: 'C', ...preset.sections.C },
    D: { id: 'D', ...preset.sections.D },
  };

  // Pre-load a crisp, balanced 40M Science Class 7 sample paper (deterministically clean)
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
  };
}
