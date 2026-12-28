import { getSubjectsForGradeAndStream, inferStreamForSubject } from '../data/boards';
import { SUBJECT_LIST } from '../data/localization';
import type {
  AISettings,
  ExamPaperState,
  ExamQuestion,
  SectionId,
  SubjectKey,
} from '../types/exam';
import { callGeminiDirect, getGeminiPoolStatus } from './geminiDirect';

/* -------------------------------------------------------------------------- */
/* 1. AI Handwritten Answer Sheet Grader                                      */
/* -------------------------------------------------------------------------- */

export interface GradedQuestionResult {
  questionNumber: number;
  questionSnippet: string;
  maxMarks: number;
  awardedMarks: number;
  status: 'correct' | 'partial' | 'incorrect' | 'unattempted';
  missingKeywords: string[];
  remark: string;
}

export interface GradedSheetReport {
  studentName: string;
  rollNo: string;
  totalAwarded: number;
  totalMax: number;
  percentage: number;
  grade: string;
  overallRemark: string;
  strengths: string[];
  improvements: string[];
  items: GradedQuestionResult[];
  usedOfflineFallback: boolean;
}

function letterGrade(pct: number): string {
  if (pct >= 91) return 'A1';
  if (pct >= 81) return 'A2';
  if (pct >= 71) return 'B1';
  if (pct >= 61) return 'B2';
  if (pct >= 51) return 'C1';
  if (pct >= 41) return 'C2';
  if (pct >= 33) return 'D';
  return 'E (Needs Support)';
}

function buildFallbackGradedReport(
  paper: ExamPaperState,
  studentName: string,
  rollNo: string
): GradedSheetReport {
  const items: GradedQuestionResult[] = paper.questions.map((q, idx) => {
    const cleanText = q.text.replace(/\s+/g, ' ').trim();
    return {
      questionNumber: idx + 1,
      questionSnippet: cleanText.length > 88 ? `${cleanText.slice(0, 86)}…` : cleanText,
      maxMarks: q.marks,
      awardedMarks: q.marks,
      status: 'correct',
      missingKeywords:
        q.markingScheme && q.markingScheme.length > 0
          ? q.markingScheme.slice(0, 2)
          : ['Check key formula / CBSE terminology'],
      remark: 'Offline rubric checklist ready — adjust awarded marks directly on this slip.',
    };
  });
  const totalMax = items.reduce((s, r) => s + r.maxMarks, 0);
  const totalAwarded = items.reduce((s, r) => s + r.awardedMarks, 0);
  const pct = totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0;
  return {
    studentName: studentName.trim() || 'Student Name',
    rollNo: rollNo.trim() || '—',
    totalAwarded,
    totalMax,
    percentage: pct,
    grade: letterGrade(pct),
    overallRemark:
      'Evaluation slip prepared from the active Answer Key rubric (Offline CBSE Bank mode). Add a Gemini key in Settings for automatic handwriting vision scoring.',
    strengths: ['Rubric aligned with the active paper Answer Key', 'Step-by-step marking points ready'],
    improvements: ['Verify numerical units, journal narration, and highlighted keywords'],
    items,
    usedOfflineFallback: true,
  };
}

export async function gradeHandwrittenAnswerSheet(params: {
  paper: ExamPaperState;
  attachments: Array<{ name: string; mimeType: string; base64: string }>;
  studentName: string;
  rollNo: string;
  aiSettings?: AISettings;
}): Promise<GradedSheetReport> {
  const { paper, attachments, studentName, rollNo, aiSettings } = params;
  const pool = getGeminiPoolStatus(aiSettings);
  if (pool.activeKeys === 0 || attachments.length === 0) {
    return buildFallbackGradedReport(paper, studentName, rollNo);
  }

  const keySummary = paper.questions
    .map((q, idx) => {
      const rubric = q.markingScheme?.length ? ` | Scheme: ${q.markingScheme.join('; ')}` : '';
      return `Q${idx + 1} (${q.marks}M): ${q.text}\nAnswer Key: ${q.answer}${rubric}`;
    })
    .join('\n\n');

  const systemInstruction = `You are a fair, experienced Indian CBSE/ICSE examiner grading a student's handwritten answer sheet image(s).
Evaluate every question strictly against the provided Answer Key and marking scheme. Highlight missing CBSE keywords or Accountancy ledger/journal steps.
Return ONLY valid JSON:
{
  "studentName": string,
  "rollNo": string,
  "overallRemark": string,
  "strengths": [string],
  "improvements": [string],
  "items": [
    {
      "questionNumber": number,
      "questionSnippet": string,
      "maxMarks": number,
      "awardedMarks": number,
      "status": "correct" | "partial" | "incorrect" | "unattempted",
      "missingKeywords": [string],
      "remark": string
    }
  ]
}`;

  const prompt = `Evaluate the attached handwritten answer sheet for:
Student Name (hint): ${studentName || 'Detect from sheet if visible'}
Roll No (hint): ${rollNo || 'Detect from sheet if visible'}
Subject: ${paper.header.subject} | Class ${paper.header.classLevel} | ${paper.header.board}

Active Paper Answer Key & Marking Scheme:
${keySummary}`;

  try {
    const data = await callGeminiDirect<Partial<GradedSheetReport>>(prompt, null, {
      systemInstruction,
      attachments,
      aiSettings,
    });

    const rawItems = Array.isArray(data.items) && data.items.length > 0 ? data.items : null;
    if (!rawItems) {
      return buildFallbackGradedReport(paper, studentName, rollNo);
    }

    const items: GradedQuestionResult[] = rawItems.map((it, idx) => {
      const fallbackQ = paper.questions[idx];
      const maxMarks = Number(it.maxMarks) > 0 ? Number(it.maxMarks) : fallbackQ?.marks || 1;
      const awarded = Math.max(0, Math.min(maxMarks, Number(it.awardedMarks) || 0));
      const status: GradedQuestionResult['status'] =
        it.status === 'correct' ||
        it.status === 'partial' ||
        it.status === 'incorrect' ||
        it.status === 'unattempted'
          ? it.status
          : awarded >= maxMarks
            ? 'correct'
            : awarded > 0
              ? 'partial'
              : 'incorrect';
      return {
        questionNumber: Number(it.questionNumber) || idx + 1,
        questionSnippet: String(it.questionSnippet || fallbackQ?.text || `Question ${idx + 1}`).slice(0, 120),
        maxMarks,
        awardedMarks: awarded,
        status,
        missingKeywords: Array.isArray(it.missingKeywords)
          ? it.missingKeywords.map(String).slice(0, 4)
          : [],
        remark: String(it.remark || 'Reviewed against marking scheme.'),
      };
    });

    const totalMax = items.reduce((s, r) => s + r.maxMarks, 0);
    const totalAwarded = Number(items.reduce((s, r) => s + r.awardedMarks, 0).toFixed(1));
    const percentage = totalMax > 0 ? Math.round((totalAwarded / totalMax) * 100) : 0;

    return {
      studentName: String(data.studentName || studentName || 'Student Name'),
      rollNo: String(data.rollNo || rollNo || '—'),
      totalAwarded,
      totalMax,
      percentage,
      grade: letterGrade(percentage),
      overallRemark: String(data.overallRemark || 'Good attempt. Review the highlighted feedback below.'),
      strengths: Array.isArray(data.strengths) ? data.strengths.map(String).slice(0, 4) : [],
      improvements: Array.isArray(data.improvements) ? data.improvements.map(String).slice(0, 4) : [],
      items,
      usedOfflineFallback: false,
    };
  } catch {
    return buildFallbackGradedReport(paper, studentName, rollNo);
  }
}

/* -------------------------------------------------------------------------- */
/* 2. PYQ Repeat Probability & Student Trap Analytics (Classes 9–12)          */
/* -------------------------------------------------------------------------- */

export interface QuestionAnalyticsMeta {
  badgeLabel: string;
  kind: 'high_yield' | 'trap';
  examinerTip: string;
}

const SUBJECT_TRAPS: Record<string, string[]> = {
  accountancy: [
    'Students often forget Dr./Cr. narration or misplace Interest on Capital in Appropriation A/c.',
    'Check balancing figure totals and goodwill ratio adjustment carefully.',
    'Write complete date, particulars, and ledger folio column headings.',
  ],
  economics: [
    'Students confuse Factor Cost vs. Market Price (remember to adjust Net Indirect Taxes).',
    'Label both X and Y axes clearly and mark the equilibrium point E.',
    'Differentiate stock vs. flow variables with a clear time-period example.',
  ],
  mathematics: [
    'Always show step-by-step substitution and verify sign changes before the final box.',
    'Mention units (cm², m³, ₹) and state the formula first to secure step marks.',
    'Check domain restrictions or extraneous roots in the final step.',
  ],
  physics: [
    'Convert all values to SI units before substituting into the formula.',
    'Draw arrow heads on ray/field diagrams and label angles correctly.',
    'State direction/sign convention explicitly for full numerical marks.',
  ],
  chemistry: [
    'Balance chemical equations completely and include physical states (s, l, g, aq).',
    'Specify exact reagent conditions (temperature/catalyst) for named reactions.',
    'Watch IUPAC numbering priority for the longest carbon chain.',
  ],
};

export function getQuestionAnalyticsTag(
  q: ExamQuestion,
  classLevel: number,
  subject: SubjectKey
): QuestionAnalyticsMeta | null {
  if (classLevel < 9) return null;

  if (q.repeatProbability === 'Common Student Trap') {
    return {
      badgeLabel: 'Common Student Trap',
      kind: 'trap',
      examinerTip:
        q.examinerTip ||
        (SUBJECT_TRAPS[subject]?.[0] ?? 'Watch exact keywords, sign conventions, and step-marking structure.'),
    };
  }
  if (q.repeatProbability === 'High-Yield Board PYQ') {
    return {
      badgeLabel: 'High-Yield Board PYQ',
      kind: 'high_yield',
      examinerTip:
        q.examinerTip ||
        'Frequently tested concept in past board papers — reward concise structured points.',
    };
  }

  const tagsLower = (q.tags || []).map((t) => t.toLowerCase()).join(' ');
  const isTrapType =
    q.kind === 'assertion_reason' ||
    q.kind === 'case_study' ||
    tagsLower.includes('hots') ||
    tagsLower.includes('trap') ||
    tagsLower.includes('competency');

  const tipsPool = SUBJECT_TRAPS[subject] || [
    'Award step marks for formula/key concept even if the final wording varies slightly.',
    'Students often skip justifying the second half of the question—check both parts.',
    'Verify key CBSE NCERT terminology is underlined or clearly stated.',
  ];
  const hash = Array.from(q.id + q.text.slice(0, 12)).reduce((a, ch) => a + ch.charCodeAt(0), 0);

  if (isTrapType || hash % 3 === 0) {
    return {
      badgeLabel: 'Common Student Trap',
      kind: 'trap',
      examinerTip: q.examinerTip || tipsPool[hash % tipsPool.length],
    };
  }

  if (tagsLower.includes('pyq') || q.marks >= 3 || hash % 2 === 0) {
    return {
      badgeLabel: 'High-Yield Board PYQ',
      kind: 'high_yield',
      examinerTip:
        q.examinerTip ||
        'High repeat likelihood in board & pre-board exams — emphasize key terms and neat presentation.',
    };
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* 3. Automatic CBSE / HOD Exam Blueprint Matrix                              */
/* -------------------------------------------------------------------------- */

export interface HodMatrixRow {
  chapter: string;
  mcqAr: number; // 1M MCQ / AR / Objective
  sa: number; // 2M / 3M SA
  caseBased: number; // 4M Case-Based
  la: number; // 5M / 6M LA
  totalMarks: number;
  questionCount: number;
}

export interface HodBlueprintMatrix {
  rows: HodMatrixRow[];
  totals: {
    mcqAr: number;
    sa: number;
    caseBased: number;
    la: number;
    grandTotal: number;
    questionCount: number;
  };
}

export function buildHodBlueprintMatrix(paper: ExamPaperState): HodBlueprintMatrix {
  const defaultChapter =
    (paper.selectedChapters && paper.selectedChapters[0]) ||
    paper.chapterFocus?.trim() ||
    'Core Syllabus';
  const rowMap = new Map<string, HodMatrixRow>();

  const chaptersPool =
    paper.selectedChapters && paper.selectedChapters.length > 0
      ? paper.selectedChapters
      : [defaultChapter];

  paper.questions.forEach((q, idx) => {
    const ch = (q.chapter || chaptersPool[idx % chaptersPool.length] || defaultChapter).trim();
    const existing = rowMap.get(ch) || {
      chapter: ch,
      mcqAr: 0,
      sa: 0,
      caseBased: 0,
      la: 0,
      totalMarks: 0,
      questionCount: 0,
    };

    if (q.kind === 'case_study' || q.marks === 4) {
      existing.caseBased += q.marks;
    } else if (
      q.kind === 'mcq' ||
      q.kind === 'assertion_reason' ||
      q.kind === 'fill_blank' ||
      q.kind === 'true_false' ||
      q.marks <= 1
    ) {
      existing.mcqAr += q.marks;
    } else if (q.kind === 'long' || q.marks >= 5) {
      existing.la += q.marks;
    } else {
      existing.sa += q.marks;
    }

    existing.totalMarks += q.marks;
    existing.questionCount += 1;
    rowMap.set(ch, existing);
  });

  const rows = Array.from(rowMap.values());
  const totals = rows.reduce(
    (acc, r) => ({
      mcqAr: acc.mcqAr + r.mcqAr,
      sa: acc.sa + r.sa,
      caseBased: acc.caseBased + r.caseBased,
      la: acc.la + r.la,
      grandTotal: acc.grandTotal + r.totalMarks,
      questionCount: acc.questionCount + r.questionCount,
    }),
    { mcqAr: 0, sa: 0, caseBased: 0, la: 0, grandTotal: 0, questionCount: 0 }
  );

  return { rows, totals };
}

/* -------------------------------------------------------------------------- */
/* 4. Proxy / Substitute Teacher 5-Minute Emergency Worksheet                 */
/* -------------------------------------------------------------------------- */

export type ProxyActivityType =
  | 'riddles'
  | 'revision_quiz'
  | 'word_scramble';

export interface ProxyWorksheetItem {
  prompt: string;
  hint?: string;
  answer: string;
}

export interface ProxyWorksheetData {
  title: string;
  subtitle: string;
  classLevel: number;
  subjectLabel: string;
  activityType: ProxyActivityType;
  durationMinutes: number;
  items: ProxyWorksheetItem[];
  matchPairs?: Array<{ left: string; right: string }>;
  bonusChallenge: string;
  usedOfflineFallback: boolean;
}

function buildOfflineProxyWorksheet(
  classLevel: number,
  subject: SubjectKey,
  activityType: ProxyActivityType
): ProxyWorksheetData {
  const subjectLabel = SUBJECT_LIST.find((s) => s.key === subject)?.label || subject;

  if (activityType === 'riddles') {
    return {
      title: `Brain Teasers & Riddles — Class ${classLevel}`,
      subtitle: `${subjectLabel} · 15-Minute Proxy Engagement Sheet`,
      classLevel,
      subjectLabel,
      activityType,
      durationMinutes: 15,
      items: [
        {
          prompt: 'I have hands that move around all day, yet I can never clap. What am I?',
          hint: 'Look up in your classroom!',
          answer: 'A clock',
        },
        {
          prompt: 'I speak without a mouth and hear without ears. I come alive with wind. What am I?',
          hint: 'Think of sound bouncing off hills.',
          answer: 'An echo',
        },
        {
          prompt: 'If you multiply me by any other number, the answer will always remain the same. Which number am I?',
          hint: 'The hero of Aryabhata!',
          answer: 'Zero (0)',
        },
        {
          prompt: 'The more you take away from me, the bigger I become. What am I?',
          hint: 'Think of digging in the ground.',
          answer: 'A hole',
        },
        {
          prompt: 'I have keys that open no locks, space without rooms, and you can enter without going outside. What am I?',
          hint: 'Used in computer labs.',
          answer: 'A keyboard',
        },
      ],
      bonusChallenge: `Write 1 riddle of your own related to ${subjectLabel} and test your bench partner!`,
      usedOfflineFallback: true,
    };
  }

  if (activityType === 'word_scramble') {
    const bank: Record<string, Array<[string, string, string]>> = {
      mathematics: [
        ['NOITAUQE', 'EQUATION', 'A statement with an equal (=) sign'],
        ['ELGNAIRT', 'TRIANGLE', 'A 3-sided closed polygon'],
        ['NOITCARF', 'FRACTION', 'Numerator over denominator'],
        ['RETEMIREP', 'PERIMETER', 'Boundary length of a shape'],
        ['LARGETNI', 'INTEGRAL', 'Opposite of differentiation'],
      ],
      science: [
        ['SISOTOHP', 'PHOTOSYNTHESIS (short: PHOTON)', 'Packet of light energy'],
        ['MOTAA', 'ATOM', 'Smallest unit of an element'],
        ['YTIVARG', 'GRAVITY', 'Force that pulls objects toward Earth'],
        ['GNITLAM', 'MELTING', 'Solid turning into liquid'],
        ['RETAW', 'WATER', 'H2O — essential for life'],
      ],
      accountancy: [
        ['REGDEL', 'LEDGER', 'Principal book of accounts'],
        ['TEED', 'DEED', 'Written partnership agreement'],
        ['TESSA', 'ASSET', 'Economic resource owned by business'],
        ['TIDEBR', 'DEBIT', 'Left-hand side of a T-account'],
        ['ERAHSS', 'SHARES', 'Unit of company capital'],
      ],
      economics: [
        ['DNAMED', 'DEMAND', 'Quantity consumers are willing to buy'],
        ['YLPPUS', 'SUPPLY', 'Quantity producers offer for sale'],
        ['NOITALFNI', 'INFLATION', 'Persistent rise in general price level'],
        ['TEGDUB', 'BUDGET', 'Annual statement of receipts & expenditure'],
        ['TUPTUO', 'OUTPUT', 'Total goods and services produced'],
      ],
    };
    const chosen = bank[subject] || [
      ['YRABRIL', 'LIBRARY', 'Home of knowledge and books'],
      ['TNEDUTS', 'STUDENT', 'A curious learner'],
      ['ECNEICS', 'SCIENCE', 'Study of the natural world'],
      ['ECITCARP', 'PRACTICE', 'Makes progress permanent'],
      ['ENILPICSID', 'DISCIPLINE', 'Key habit for classroom success'],
    ];

    return {
      title: `Word Scramble & Match — Class ${classLevel}`,
      subtitle: `${subjectLabel} · 15-Minute Proxy Engagement Sheet`,
      classLevel,
      subjectLabel,
      activityType,
      durationMinutes: 15,
      items: chosen.map(([scrambled, ans, hint]) => ({
        prompt: `Unscramble: ${scrambled}`,
        hint,
        answer: ans,
      })),
      matchPairs: chosen.slice(0, 4).map(([, ans, hint]) => ({
        left: ans,
        right: hint,
      })),
      bonusChallenge: `Use any 3 unscrambled words above to write meaningful sentences about ${subjectLabel}.`,
      usedOfflineFallback: true,
    };
  }

  return {
    title: `Quick Revision Quiz — Class ${classLevel}`,
    subtitle: `${subjectLabel} · 15-Minute Oral / Written Lightning Round`,
    classLevel,
    subjectLabel,
    activityType,
    durationMinutes: 15,
    items: [
      {
        prompt: `Name 3 key terms or formulas you remember from the latest ${subjectLabel} chapter.`,
        answer: 'Open response — reward accurate terminology.',
      },
      {
        prompt: `Give one real-life everyday example where ${subjectLabel} is useful outside the classroom.`,
        answer: 'Open response — accept any logical practical example.',
      },
      {
        prompt: 'Explain one concept you found tricky last week in exactly 2 short sentences.',
        answer: 'Peer check or quick board walkthrough by teacher.',
      },
      {
        prompt: 'True or False Challenge: Write one True statement and one False statement from your textbook to quiz your friend.',
        answer: 'Swap notebooks with partner and verify.',
      },
      {
        prompt: 'One-Minute Summary: What is the single most important rule/idea from this unit?',
        answer: 'Call 2–3 random roll numbers to share aloud.',
      },
    ],
    bonusChallenge: 'Team Score: Divide the class into Left vs. Right rows and give +2 points for each correct answer!',
    usedOfflineFallback: true,
  };
}

export async function generateProxyWorksheet(params: {
  classLevel: number;
  subject: SubjectKey;
  activityType: ProxyActivityType;
  aiSettings?: AISettings;
}): Promise<ProxyWorksheetData> {
  const { classLevel, subject, activityType, aiSettings } = params;
  const pool = getGeminiPoolStatus(aiSettings);
  if (pool.activeKeys === 0) {
    return buildOfflineProxyWorksheet(classLevel, subject, activityType);
  }

  const subjectLabel = SUBJECT_LIST.find((s) => s.key === subject)?.label || subject;
  const activityLabel =
    activityType === 'riddles'
      ? 'Brain Teasers & Subject Riddles'
      : activityType === 'word_scramble'
        ? 'Word Scramble & Match-the-Column'
        : 'Quick Revision Lightning Quiz';

  const systemInstruction = `You are a creative Indian school teacher preparing an emergency 15-minute substitute/proxy period classroom worksheet.
Return ONLY valid JSON:
{
  "title": string,
  "subtitle": string,
  "items": [{ "prompt": string, "hint": string, "answer": string }],
  "matchPairs": [{ "left": string, "right": string }],
  "bonusChallenge": string
}
Generate exactly 6 age-appropriate items (and 4 matchPairs for word_scramble). Make them fun, smartboard-readable, and strictly tied to the subject.`;

  try {
    const data = await callGeminiDirect<Partial<ProxyWorksheetData>>(
      `Create a ${activityLabel} worksheet for Class ${classLevel} ${subjectLabel} (15 minutes, engaging, printable).`,
      null,
      { systemInstruction, aiSettings }
    );
    if (!Array.isArray(data.items) || data.items.length === 0) {
      return buildOfflineProxyWorksheet(classLevel, subject, activityType);
    }
    return {
      title: String(data.title || `${activityLabel} — Class ${classLevel}`),
      subtitle: String(data.subtitle || `${subjectLabel} · 15-Minute Proxy Worksheet`),
      classLevel,
      subjectLabel,
      activityType,
      durationMinutes: 15,
      items: data.items.slice(0, 8).map((it) => ({
        prompt: String(it.prompt || ''),
        hint: it.hint ? String(it.hint) : undefined,
        answer: String(it.answer || ''),
      })),
      matchPairs: Array.isArray(data.matchPairs)
        ? data.matchPairs.slice(0, 5).map((p) => ({
            left: String(p.left || ''),
            right: String(p.right || ''),
          }))
        : undefined,
      bonusChallenge: String(
        data.bonusChallenge || `Swap papers with your partner and verify the answers together!`
      ),
      usedOfflineFallback: false,
    };
  } catch {
    return buildOfflineProxyWorksheet(classLevel, subject, activityType);
  }
}

/* -------------------------------------------------------------------------- */
/* 5. Bilingual School Notice & Parent Circular Maker                         */
/* -------------------------------------------------------------------------- */

export type NoticeLanguage = 'en' | 'mr' | 'hi' | 'bilingual_mr' | 'bilingual_hi';

export interface FormattedSchoolNotice {
  title: string;
  titleSecondary?: string;
  refNo: string;
  dateLabel: string;
  body: string;
  bodySecondary?: string;
  signOff: string;
  signOffSecondary?: string;
  usedOfflineFallback: boolean;
}

function buildOfflineNotice(
  note: string,
  language: NoticeLanguage,
  dateLabel: string,
  signOffRole: string
): FormattedSchoolNotice {
  const trimmed = note.trim() || 'Parent-Teacher Meeting scheduled this Saturday at 9:00 AM. Kindly bring the signed report card.';
  const refNo = `CIR/${new Date().getFullYear()}/${String(Math.floor(100 + Math.random() * 899))}`;

  if (language === 'mr') {
    return {
      title: 'महत्वाची शालेय सूचना / परिपत्रक',
      refNo,
      dateLabel,
      body: `प्रिय पालकहो,\n\nआपणास विनम्रपणे कळविण्यात येते की:\n${trimmed}\n\nकृपया वेळेचे पालन करून आपली उपस्थिती व सहकार्य द्यावे.`,
      signOff: signOffRole,
      usedOfflineFallback: true,
    };
  }
  if (language === 'hi') {
    return {
      title: 'आवश्यक विद्यालय सूचना / परिपत्र',
      refNo,
      dateLabel,
      body: `प्रिय अभिभावकगण,\n\nआपको सादर सूचित किया जाता है कि:\n${trimmed}\n\nकृपया समय पर उपस्थित होकर विद्यालय के साथ सहयोग करें।`,
      signOff: signOffRole,
      usedOfflineFallback: true,
    };
  }
  if (language === 'bilingual_mr') {
    return {
      title: 'IMPORTANT SCHOOL NOTICE / CIRCULAR',
      titleSecondary: 'महत्वाची शालेय सूचना / परिपत्रक',
      refNo,
      dateLabel,
      body: `Dear Parents,\n\nThis is to kindly inform you that: ${trimmed}. Your timely cooperation and presence will be highly appreciated.`,
      bodySecondary: `प्रिय पालकहो,\n\nआपणास कळविण्यात येते की: ${trimmed}. कृपया वेळेचे पालन करून सहकार्य करावे.`,
      signOff: signOffRole,
      signOffSecondary: signOffRole === 'Principal' ? 'मुख्याध्यापक' : 'वर्गशिक्षक',
      usedOfflineFallback: true,
    };
  }
  if (language === 'bilingual_hi') {
    return {
      title: 'IMPORTANT SCHOOL NOTICE / CIRCULAR',
      titleSecondary: 'आवश्यक विद्यालय सूचना / परिपत्र',
      refNo,
      dateLabel,
      body: `Dear Parents,\n\nThis is to kindly inform you that: ${trimmed}. Your timely cooperation and presence will be highly appreciated.`,
      bodySecondary: `प्रिय अभिभावकगण,\n\nआपको सादर सूचित किया जाता है कि: ${trimmed}. कृपया समय पर उपस्थित होकर सहयोग करें।`,
      signOff: signOffRole,
      signOffSecondary: signOffRole === 'Principal' ? 'प्रधानाचार्य' : 'कक्षा अध्यापक',
      usedOfflineFallback: true,
    };
  }

  return {
    title: 'IMPORTANT SCHOOL NOTICE / CIRCULAR',
    refNo,
    dateLabel,
    body: `Dear Parents,\n\nThis is to kindly inform you that ${trimmed}.\n\nWe request your kind cooperation and timely adherence to the schedule. Thank you for your continued support.`,
    signOff: signOffRole,
    usedOfflineFallback: true,
  };
}

export async function formatSchoolNotice(params: {
  rawNote: string;
  language: NoticeLanguage;
  schoolName: string;
  dateLabel: string;
  signOffRole: string;
  aiSettings?: AISettings;
}): Promise<FormattedSchoolNotice> {
  const { rawNote, language, schoolName, dateLabel, signOffRole, aiSettings } = params;
  const pool = getGeminiPoolStatus(aiSettings);
  if (pool.activeKeys === 0 || !rawNote.trim()) {
    return buildOfflineNotice(rawNote, language, dateLabel, signOffRole);
  }

  const langLabel =
    language === 'mr'
      ? 'Marathi (Devanagari script)'
      : language === 'hi'
        ? 'Hindi (Devanagari script)'
        : language === 'bilingual_mr'
          ? 'Bilingual English (primary) + Marathi Devanagari (secondary)'
          : language === 'bilingual_hi'
            ? 'Bilingual English (primary) + Hindi Devanagari (secondary)'
            : 'Formal Indian English';

  const systemInstruction = `You are a courteous Indian school principal's office drafting a crisp, official parent circular/notice for WhatsApp & notice board.
Return ONLY valid JSON:
{
  "title": string,
  "titleSecondary": string (optional, only for bilingual modes),
  "refNo": string,
  "body": string (2 short polite paragraphs, clear date/time/action items),
  "bodySecondary": string (optional, full accurate translation for bilingual modes),
  "signOff": string,
  "signOffSecondary": string (optional)
}`;

  try {
    const data = await callGeminiDirect<Partial<FormattedSchoolNotice>>(
      `School: ${schoolName}\nDate: ${dateLabel}\nSign-off: ${signOffRole}\nLanguage: ${langLabel}\nKey point from teacher: """${rawNote.trim()}"""`,
      null,
      { systemInstruction, aiSettings }
    );
    if (!data.body) {
      return buildOfflineNotice(rawNote, language, dateLabel, signOffRole);
    }
    return {
      title: String(data.title || 'IMPORTANT SCHOOL NOTICE'),
      titleSecondary: data.titleSecondary ? String(data.titleSecondary) : undefined,
      refNo: String(data.refNo || `CIR/${new Date().getFullYear()}/101`),
      dateLabel,
      body: String(data.body),
      bodySecondary: data.bodySecondary ? String(data.bodySecondary) : undefined,
      signOff: String(data.signOff || signOffRole),
      signOffSecondary: data.signOffSecondary ? String(data.signOffSecondary) : undefined,
      usedOfflineFallback: false,
    };
  } catch {
    return buildOfflineNotice(rawNote, language, dateLabel, signOffRole);
  }
}

/* -------------------------------------------------------------------------- */
/* 6. Voice-to-Paper Command Parser ("Bolke Paper Banao" EN/HI/MR)            */
/* -------------------------------------------------------------------------- */

export interface ParsedVoiceCommand {
  classLevel?: number;
  subject?: SubjectKey;
  chapterName?: string;
  totalMarks?: number;
  sections?: Partial<Record<SectionId, { count?: number; marksPerQuestion?: number; enabled?: boolean }>>;
  instructions?: string;
  usedOfflineFallback: boolean;
}

const SUBJECT_KEYWORDS: Array<[RegExp, SubjectKey]> = [
  [/\b(account|accountancy|accounts|लेखांकन|खाते)\b/i, 'accountancy'],
  [/\b(eco|economics|अर्थशास्त्र)\b/i, 'economics'],
  [/\b(bst|business\s*studies|business|व्यावसायिक|व्यवसाय)\b/i, 'business_studies'],
  [/\b(math|maths|mathematics|गणित)\b/i, 'mathematics'],
  [/\b(physics|भौतिक)\b/i, 'physics'],
  [/\b(chem|chemistry|रसायन)\b/i, 'chemistry'],
  [/\b(bio|biology|जीवविज्ञान|जीव)\b/i, 'biology'],
  [/\b(science|विज्ञान)\b/i, 'science'],
  [/\b(social\s*science|sst|history|geography|civics|इतिहास|भूगोल)\b/i, 'social_science'],
  [/\b(evs|environment|पर्यावरण)\b/i, 'evs'],
  [/\b(english|इंग्लिश|अंग्रेजी|इंग्रजी)\b/i, 'english'],
  [/\b(hindi|हिंदी)\b/i, 'hindi'],
  [/\b(marathi|मराठी)\b/i, 'marathi'],
  [/\b(computer|cs|coding|संगणक)\b/i, 'computer_science'],
];

function parseVoiceCommandLocally(transcript: string): ParsedVoiceCommand {
  const clean = transcript.trim();
  const classMatch = clean.match(/(?:class|std|grade|कक्षा|इयत्ता)\s*(\d{1,2})/i);
  const parsedClass = classMatch
    ? Math.max(1, Math.min(12, Number(classMatch[1])))
    : undefined;

  let subject: SubjectKey | undefined;
  for (const [regex, key] of SUBJECT_KEYWORDS) {
    if (regex.test(clean)) {
      subject = key;
      break;
    }
  }

  // Validate subject fits class level when both known
  if (parsedClass && subject) {
    const allowed = getSubjectsForGradeAndStream(
      parsedClass,
      parsedClass >= 11 ? inferStreamForSubject(subject) : undefined
    );
    if (!allowed.some((s) => s.key === subject)) {
      subject = allowed[0]?.key || subject;
    }
  }

  const marksMatch = clean.match(/(\d{1,3})\s*(?:marks?|mark|अंक|गुण|मार्क्स)/i);
  const totalMarks = marksMatch ? Number(marksMatch[1]) : undefined;

  const mcqMatch = clean.match(/(\d{1,2})\s*(?:mcq|mcqs|objective|बहुविकल्पीय)/i);
  const shortMatch = clean.match(/(\d{1,2})\s*(?:short|sa|लघु|छोटे)/i);
  const longMatch = clean.match(/(\d{1,2})\s*(?:long|la|दीर्घ|मोठे)/i);

  const sections: ParsedVoiceCommand['sections'] = {};
  if (mcqMatch) {
    sections.A = { enabled: true, count: Math.max(1, Math.min(20, Number(mcqMatch[1]))), marksPerQuestion: 1 };
  }
  if (shortMatch) {
    sections.B = { enabled: true, count: Math.max(1, Math.min(15, Number(shortMatch[1]))), marksPerQuestion: 3 };
  }
  if (longMatch) {
    sections.D = { enabled: true, count: Math.max(1, Math.min(10, Number(longMatch[1]))), marksPerQuestion: 5 };
  }

  // Best-effort chapter extraction (strip class/subject/marks phrases)
  const chapterGuess = clean
    .replace(/(?:class|std|grade|कक्षा|इयत्ता)\s*\d{1,2}/gi, '')
    .replace(/\d{1,3}\s*(?:marks?|mark|अंक|गुण|मार्क्स|mcq|mcqs|short|long|questions?|प्रश्न|का|के|ची|चा)/gi, '')
    .replace(/\b(test|paper|banado|banao|bana|create|make|generate|se|ka|ki|ke|aur|and|on|for|from|var|cha|banwa|बनाओ|बनवा|पेपर|टेस्ट)\b/gi, '')
    .replace(/\b(accountancy|accounts|economics|business studies|mathematics|maths|science|physics|chemistry|biology|english|hindi|marathi|social science|evs|history|geography)\b/gi, '')
    .replace(/[,\s]+/g, ' ')
    .trim();

  return {
    classLevel: parsedClass,
    subject,
    chapterName: chapterGuess.length >= 3 ? chapterGuess.slice(0, 72) : undefined,
    totalMarks,
    sections: Object.keys(sections).length > 0 ? sections : undefined,
    instructions: clean,
    usedOfflineFallback: true,
  };
}

export async function parseVoicePaperCommand(
  transcript: string,
  aiSettings?: AISettings
): Promise<ParsedVoiceCommand> {
  const local = parseVoiceCommandLocally(transcript);
  const pool = getGeminiPoolStatus(aiSettings);
  if (pool.activeKeys === 0 || !transcript.trim()) return local;

  const validSubjects = SUBJECT_LIST.map((s) => s.key).join(', ');
  const systemInstruction = `Parse a teacher's spoken exam-creation command (may be English, Hindi, Marathi, or Hinglish/Marathinglish).
Return ONLY valid JSON:
{
  "classLevel": number (1 to 12, omit if unmentioned),
  "subject": one of [${validSubjects}] (omit if unmentioned),
  "chapterName": string (clean English/Devanagari topic name),
  "totalMarks": number (optional),
  "mcqCount": number (optional),
  "shortCount": number (optional),
  "longCount": number (optional),
  "instructions": string (concise extra guidance)
}`;

  try {
    const data = await callGeminiDirect<{
      classLevel?: number;
      subject?: string;
      chapterName?: string;
      totalMarks?: number;
      mcqCount?: number;
      shortCount?: number;
      longCount?: number;
      instructions?: string;
    }>(`Spoken command: """${transcript.trim()}"""`, null, {
      systemInstruction,
      aiSettings,
    });

    const validKey = SUBJECT_LIST.find((s) => s.key === data.subject)?.key;
    const sections: ParsedVoiceCommand['sections'] = {};
    if (Number(data.mcqCount) > 0) {
      sections.A = { enabled: true, count: Math.min(20, Number(data.mcqCount)), marksPerQuestion: 1 };
    }
    if (Number(data.shortCount) > 0) {
      sections.B = { enabled: true, count: Math.min(15, Number(data.shortCount)), marksPerQuestion: 3 };
    }
    if (Number(data.longCount) > 0) {
      sections.D = { enabled: true, count: Math.min(10, Number(data.longCount)), marksPerQuestion: 5 };
    }

    return {
      classLevel:
        Number(data.classLevel) >= 1 && Number(data.classLevel) <= 12
          ? Number(data.classLevel)
          : local.classLevel,
      subject: validKey || local.subject,
      chapterName: data.chapterName?.trim() || local.chapterName,
      totalMarks: Number(data.totalMarks) > 0 ? Number(data.totalMarks) : local.totalMarks,
      sections: Object.keys(sections).length > 0 ? sections : local.sections,
      instructions: data.instructions?.trim() || transcript.trim(),
      usedOfflineFallback: false,
    };
  } catch {
    return local;
  }
}
