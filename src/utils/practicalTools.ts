import { SUBJECT_LIST } from '../data/localization';
import type { AISettings, ExamPaperState, ExamQuestion, SectionId, SubjectKey } from '../types/exam';
import { callGeminiDirect, getGeminiPoolStatus } from './geminiDirect';
import { calculateTotalMarks } from './paperGenerator';

/* -------------------------------------------------------------------------- */
/* 1. HOD Pre-Check Paper Auditor                                             */
/* -------------------------------------------------------------------------- */

export interface HodAuditCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface HodAuditReport {
  overallScore: number;
  passCount: number;
  warnCount: number;
  failCount: number;
  checks: HodAuditCheckItem[];
  totalQuestions: number;
  totalMarks: number;
  mcqCount: number;
}

export function auditPaperForHod(paper: ExamPaperState): HodAuditReport {
  const qs = paper.questions;
  const totalMarks = calculateTotalMarks(qs);
  const mcqCount = qs.filter((q) => q.kind === 'mcq' || (q.options && q.options.length > 0)).length;
  const checks: HodAuditCheckItem[] = [];

  // 1. Non-empty question count & sequential order
  const sectionsOrder: SectionId[] = ['A', 'B', 'C', 'D'];
  let seenLastIdx = -1;
  let sectionOrderOk = true;
  qs.forEach((q) => {
    const idx = sectionsOrder.indexOf(q.section);
    if (idx < seenLastIdx) sectionOrderOk = false;
    else seenLastIdx = idx;
  });
  checks.push({
    id: 'seq',
    label: 'Sequential Question & Section Ordering',
    status: qs.length === 0 ? 'fail' : sectionOrderOk ? 'pass' : 'warn',
    detail:
      qs.length === 0
        ? 'No questions added yet.'
        : sectionOrderOk
          ? `Questions 1–${qs.length} flow cleanly in Section A → D order.`
          : 'Some questions appear out of Section A → D order (auto-sorted in A4 preview).',
  });

  // 2. Duplicate question detection
  const seenTexts = new Map<string, number>();
  const duplicates: number[] = [];
  qs.forEach((q, idx) => {
    const norm = q.text.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, ' ').trim();
    if (norm.length > 8 && seenTexts.has(norm)) {
      duplicates.push(idx + 1);
    } else if (norm.length > 8) {
      seenTexts.set(norm, idx + 1);
    }
  });
  checks.push({
    id: 'dupes',
    label: 'Zero Duplicate Questions',
    status: duplicates.length === 0 ? 'pass' : 'fail',
    detail:
      duplicates.length === 0
        ? 'All questions are unique.'
        : `Possible duplicate detected at Q${duplicates.join(', Q')}.`,
  });

  // 3. MCQ options completeness
  const badMcqs: number[] = [];
  qs.forEach((q, idx) => {
    if (q.kind === 'mcq') {
      const opts = q.options || [];
      if (opts.length < 4 || opts.some((o) => !o || !o.trim())) {
        badMcqs.push(idx + 1);
      }
    }
  });
  checks.push({
    id: 'mcq_opts',
    label: 'All MCQ Options Present (a–d)',
    status: badMcqs.length === 0 ? 'pass' : 'warn',
    detail:
      mcqCount === 0
        ? 'No MCQs in this paper.'
        : badMcqs.length === 0
          ? `All ${mcqCount} MCQ(s) have 4 complete options.`
          : `Incomplete or blank option(s) in Q${badMcqs.join(', Q')}.`,
  });

  // 4. Section-to-header marks reconciliation
  const plannedMarks = sectionsOrder.reduce((sum, s) => {
    const bp = paper.blueprint[s];
    return sum + (bp.enabled ? bp.count * bp.marksPerQuestion : 0);
  }, 0);
  const marksMatch = totalMarks === plannedMarks || plannedMarks === 0;
  checks.push({
    id: 'marks',
    label: 'Section-to-Header Marks Reconciliation',
    status: totalMarks === 0 ? 'fail' : marksMatch ? 'pass' : 'warn',
    detail: marksMatch
      ? `Actual sum (${totalMarks} M) matches blueprint total (${plannedMarks || totalMarks} M).`
      : `Actual question sum is ${totalMarks} M while blueprint target is ${plannedMarks} M.`,
  });

  // 5. Teacher Answer Key completeness
  const missingAnswers: number[] = [];
  qs.forEach((q, idx) => {
    if (!q.answer || !q.answer.trim() || q.answer.toLowerCase().includes('write expected answer')) {
      missingAnswers.push(idx + 1);
    }
  });
  checks.push({
    id: 'answers',
    label: 'Teacher Answer Key Completeness',
    status: missingAnswers.length === 0 ? 'pass' : 'warn',
    detail:
      missingAnswers.length === 0
        ? 'Every question has a populated answer in the Teacher Copy.'
        : `Review placeholder/blank answer(s) at Q${missingAnswers.join(', Q')}.`,
  });

  // 6. Header readiness
  const headerOk = Boolean(paper.header.schoolName.trim() && paper.header.examTitle.trim() && paper.header.timeAllowed.trim());
  checks.push({
    id: 'header',
    label: 'Official School Header & Time Metadata',
    status: headerOk ? 'pass' : 'warn',
    detail: headerOk
      ? `${paper.header.schoolName} · Class ${paper.header.classLevel} · ${paper.header.timeAllowed}.`
      : 'Fill School Name, Exam Title, and Time Allowed before printing.',
  });

  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;
  const overallScore = Math.round(((passCount + warnCount * 0.5) / checks.length) * 100);

  return {
    overallScore,
    passCount,
    warnCount,
    failCount,
    checks,
    totalQuestions: qs.length,
    totalMarks,
    mcqCount,
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Per-Question Quick Actions (Harder / Easier / Rephrase)                 */
/* -------------------------------------------------------------------------- */

export type QuestionTransformAction = 'harder' | 'easier' | 'rephrase';

export async function transformSingleQuestion(params: {
  question: ExamQuestion;
  action: QuestionTransformAction;
  classLevel: number;
  subject: SubjectKey;
  aiSettings?: AISettings;
}): Promise<Partial<ExamQuestion> & { usedOfflineFallback: boolean }> {
  const { question, action, classLevel, subject, aiSettings } = params;
  const pool = getGeminiPoolStatus(aiSettings);

  if (pool.activeKeys > 0) {
    const subjectLabel = SUBJECT_LIST.find((s) => s.key === subject)?.label || subject;
    const goal =
      action === 'harder'
        ? 'Increase difficulty to HOTS / board-exam analytical level (add subtle application or reasoning twist).'
        : action === 'easier'
          ? 'Simplify language and cognitive load so an average or remedial learner can understand and attempt it clearly.'
          : 'Rephrase clearly with fresh wording while preserving exact marks, concept, and syllabus level.';

    const systemInstruction = `You are a senior Indian CBSE/ICSE paper setter. Return ONLY valid JSON:
{
  "text": string,
  "options": [string, string, string, string] (ONLY if input question has options, else omit),
  "answer": string,
  "markingScheme": [string]
}`;
    try {
      const data = await callGeminiDirect<{
        text?: string;
        options?: string[];
        answer?: string;
        markingScheme?: string[];
      }>(
        `Class ${classLevel} ${subjectLabel} (${question.marks}M, ${question.kind}).\nTask: ${goal}\n\nOriginal Question:\n${question.text}\n${question.options ? `Options: ${question.options.join(' | ')}` : ''}\nOriginal Answer:\n${question.answer}`,
        null,
        { systemInstruction, aiSettings }
      );
      if (data.text && data.text.trim().length > 4) {
        return {
          text: data.text.trim(),
          options:
            question.options && Array.isArray(data.options) && data.options.length === 4
              ? data.options.map(String)
              : question.options,
          answer: data.answer?.trim() || question.answer,
          markingScheme: Array.isArray(data.markingScheme)
            ? data.markingScheme.map(String)
            : question.markingScheme,
          usedOfflineFallback: false,
        };
      }
    } catch {
      // fall through to offline transform
    }
  }

  // Instant clean local fallback
  const base = question.text.trim();
  if (action === 'harder') {
    return {
      text: `${base.replace(/[.?]+$/, '')}. Justify your answer with suitable reasoning or a real-world example.`,
      answer: `${question.answer} (Award 1 mark for valid justification / example.)`,
      usedOfflineFallback: true,
    };
  }
  if (action === 'easier') {
    return {
      text: `Simple Check: ${base} (Hint: Focus on the main definition or core formula first.)`,
      answer: question.answer,
      usedOfflineFallback: true,
    };
  }
  return {
    text: base.startsWith('Explain')
      ? base.replace(/^Explain/i, 'Describe clearly')
      : base.startsWith('Define')
        ? base.replace(/^Define/i, 'State the meaning of')
        : `Briefly answer the following: ${base}`,
    answer: question.answer,
    usedOfflineFallback: true,
  };
}

/* -------------------------------------------------------------------------- */
/* 3. Remedial "Booster Worksheet" Generator                                  */
/* -------------------------------------------------------------------------- */

export interface RemedialItem {
  question: string;
  hint: string;
  starterFrame: string;
  answer: string;
}

export interface RemedialBoosterSheet {
  title: string;
  subtitle: string;
  encouragementNote: string;
  items: RemedialItem[];
  usedOfflineFallback: boolean;
}

function buildOfflineRemedialSheet(paper: ExamPaperState): RemedialBoosterSheet {
  const chapter = paper.chapterFocus?.trim() || 'Core Chapter';
  const subjectLabel = SUBJECT_LIST.find((s) => s.key === paper.header.subject)?.label || paper.header.subject;
  const sourceQs = paper.questions.slice(0, 6);

  const items: RemedialItem[] =
    sourceQs.length > 0
      ? sourceQs.map((q) => ({
          question: q.text.replace(/\s+/g, ' ').trim(),
          hint:
            q.markingScheme && q.markingScheme.length > 0
              ? `Key clue: ${q.markingScheme[0]}`
              : `Re-read the main keyword in the question and write 1–2 short points.`,
          starterFrame:
            q.kind === 'mcq'
              ? 'Tick the best option: (a) / (b) / (c) / (d) because _______________.'
              : 'The main concept here is _______________. Therefore, _______________.',
          answer: q.answer,
        }))
      : [
          {
            question: `Write the meaning of 2 important terms from "${chapter}".`,
            hint: 'Look at the bold headings in your textbook.',
            starterFrame: '1. _______ means _______.  2. _______ means _______.',
            answer: 'Teacher-guided textbook definition check.',
          },
        ];

  return {
    title: `🌱 Remedial Booster Worksheet — ${chapter}`,
    subtitle: `Class ${paper.header.classLevel} · ${subjectLabel} · Guided Step-by-Step Practice`,
    encouragementNote:
      'Take your time! Use the Hint Box and Sentence Starters below — every small step earns marks.',
    items,
    usedOfflineFallback: true,
  };
}

export async function generateRemedialBoosterSheet(params: {
  paper: ExamPaperState;
  aiSettings?: AISettings;
}): Promise<RemedialBoosterSheet> {
  const { paper, aiSettings } = params;
  const pool = getGeminiPoolStatus(aiSettings);
  if (pool.activeKeys === 0) return buildOfflineRemedialSheet(paper);

  const chapter = paper.chapterFocus?.trim() || 'Core Chapter';
  const subjectLabel = SUBJECT_LIST.find((s) => s.key === paper.header.subject)?.label || paper.header.subject;
  const qSample = paper.questions.slice(0, 6).map((q, i) => `${i + 1}. ${q.text}`).join('\n');

  const systemInstruction = `You are a supportive Indian remedial education teacher designing a confidence-building, hint-assisted worksheet for slow learners.
Return ONLY valid JSON:
{
  "title": string,
  "encouragementNote": string,
  "items": [
    {
      "question": string (short, simple language),
      "hint": string (helpful clue without giving full answer),
      "starterFrame": string (fill-in sentence starter),
      "answer": string (concise simple answer)
    }
  ]
}
Generate 6 scaffolded items.`;

  try {
    const data = await callGeminiDirect<Partial<RemedialBoosterSheet>>(
      `Class ${paper.header.classLevel} ${subjectLabel}, Chapter: "${chapter}".\nReference questions:\n${qSample || 'General chapter essentials.'}`,
      null,
      { systemInstruction, aiSettings }
    );
    if (!Array.isArray(data.items) || data.items.length === 0) {
      return buildOfflineRemedialSheet(paper);
    }
    return {
      title: String(data.title || `🌱 Remedial Booster Worksheet — ${chapter}`),
      subtitle: `Class ${paper.header.classLevel} · ${subjectLabel} · Guided Step-by-Step Practice`,
      encouragementNote: String(
        data.encouragementNote || 'Use the hints and sentence starters — you can do this!'
      ),
      items: data.items.slice(0, 6).map((it) => ({
        question: String(it.question || ''),
        hint: String(it.hint || ''),
        starterFrame: String(it.starterFrame || 'Answer: _______________________'),
        answer: String(it.answer || ''),
      })),
      usedOfflineFallback: false,
    };
  } catch {
    return buildOfflineRemedialSheet(paper);
  }
}

/* -------------------------------------------------------------------------- */
/* 4. 1-Page Student Revision Cheat-Sheet Generator                           */
/* -------------------------------------------------------------------------- */

export interface RevisionCheatSheet {
  title: string;
  chapter: string;
  keyDefinitions: Array<{ term: string; meaning: string }>;
  formulasOrRules: string[];
  importantDatesOrFacts: string[];
  quickTips: string[];
  usedOfflineFallback: boolean;
}

function buildOfflineCheatSheet(paper: ExamPaperState): RevisionCheatSheet {
  const chapter = paper.chapterFocus?.trim() || 'Active Chapter';
  const isAccountancy = paper.header.subject === 'accountancy';
  const isEco = paper.header.subject === 'economics';
  const isMathOrSci = ['mathematics', 'physics', 'chemistry', 'science', 'applied_mathematics'].includes(
    paper.header.subject
  );

  return {
    title: `⚡ 1-Page Revision Cheat-Sheet — Class ${paper.header.classLevel}`,
    chapter,
    keyDefinitions: [
      { term: chapter, meaning: 'Focus on NCERT bold keywords, exact distinctions, and 1-line examples.' },
      { term: 'Assertion–Reason Check', meaning: 'Verify Statement (A) alone, then (R) alone, then check the "because" link.' },
      { term: 'Case-Based Reading', meaning: 'Underline numerical values and action verbs inside the passage first.' },
    ],
    formulasOrRules: isAccountancy
      ? [
          'Debit what comes in, Credit what goes out (Real A/c)',
          'Debit all expenses & losses, Credit all incomes & gains (Nominal A/c)',
          'Accounting Equation: Assets = Liabilities + Capital',
          'Always verify Debit Total = Credit Total with brief narration.',
        ]
      : isEco
        ? [
            'GDP_MP = C + I + G + (X − M)',
            'NNP_FC (National Income) = GDP_MP − Depreciation + NFIA − NIT',
            'Price Elasticity (Ed) = (% Change in Qd) / (% Change in P)',
            'MPC + MPS = 1  |  Multiplier (K) = 1 / MPS = 1 / (1 − MPC)',
          ]
        : isMathOrSci
          ? [
              'Always list Given → Formula → Substitution → Answer with SI units.',
              'Box your final answer clearly for neat examiner presentation.',
              'Draw labelled diagrams with pencil and arrow directions.',
            ]
          : [
              'Write long answers in clear numbered bullet points with underlined keywords.',
              'Match tense and exact terminology from the NCERT chapter summary.',
            ],
    importantDatesOrFacts: [
      `Paper Format: ${paper.header.board} · Class ${paper.header.classLevel} · Total ${calculateTotalMarks(paper.questions)} Marks`,
      'Highlight key dates, sections, chemical states (s, l, g, aq), or accounting periods.',
      'Re-check units, sign conventions, and rounding off in the last 5 minutes.',
    ],
    quickTips: [
      'Attempt high-confidence 1M MCQs first to build momentum.',
      'Never leave a question blank — write relevant formula or key term for step marks.',
      'Read internal OR options carefully before choosing the faster, clearer one.',
    ],
    usedOfflineFallback: true,
  };
}

export async function generateRevisionCheatSheet(params: {
  paper: ExamPaperState;
  aiSettings?: AISettings;
}): Promise<RevisionCheatSheet> {
  const { paper, aiSettings } = params;
  const pool = getGeminiPoolStatus(aiSettings);
  if (pool.activeKeys === 0) return buildOfflineCheatSheet(paper);

  const chapter = paper.chapterFocus?.trim() || 'Active Chapter';
  const subjectLabel = SUBJECT_LIST.find((s) => s.key === paper.header.subject)?.label || paper.header.subject;

  const systemInstruction = `Create a crisp, ultra-useful 1-page Student Revision Cheat-Sheet for Indian CBSE/ICSE students.
Return ONLY valid JSON:
{
  "keyDefinitions": [{ "term": string, "meaning": string }] (4 to 6 concise items),
  "formulasOrRules": [string] (4 to 6 key formulas, golden rules, or accounting entries),
  "importantDatesOrFacts": [string] (3 to 5 must-remember facts/dates/laws),
  "quickTips": [string] (3 exam-hall tips)
}`;

  try {
    const data = await callGeminiDirect<Partial<RevisionCheatSheet>>(
      `Class ${paper.header.classLevel} ${paper.header.board} ${subjectLabel}\nChapter: ${chapter}`,
      null,
      { systemInstruction, aiSettings }
    );
    if (!Array.isArray(data.keyDefinitions) || data.keyDefinitions.length === 0) {
      return buildOfflineCheatSheet(paper);
    }
    return {
      title: `⚡ 1-Page Revision Cheat-Sheet — Class ${paper.header.classLevel}`,
      chapter,
      keyDefinitions: data.keyDefinitions.slice(0, 6).map((d) => ({
        term: String(d.term || ''),
        meaning: String(d.meaning || ''),
      })),
      formulasOrRules: Array.isArray(data.formulasOrRules)
        ? data.formulasOrRules.slice(0, 6).map(String)
        : [],
      importantDatesOrFacts: Array.isArray(data.importantDatesOrFacts)
        ? data.importantDatesOrFacts.slice(0, 5).map(String)
        : [],
      quickTips: Array.isArray(data.quickTips) ? data.quickTips.slice(0, 4).map(String) : [],
      usedOfflineFallback: false,
    };
  } catch {
    return buildOfflineCheatSheet(paper);
  }
}

/* -------------------------------------------------------------------------- */
/* 5. Optional Bilingual Glossary Box (English → हिंदी / मराठी)               */
/* -------------------------------------------------------------------------- */

export interface GlossaryEntry {
  en: string;
  hi: string;
  mr: string;
}

const GLOSSARY_BANK: Array<{ pattern: RegExp; entry: GlossaryEntry }> = [
  { pattern: /photosynthesis/i, entry: { en: 'Photosynthesis', hi: 'प्रकाश संश्लेषण', mr: 'प्रकाशसंश्लेषण' } },
  { pattern: /equation/i, entry: { en: 'Equation', hi: 'समीकरण', mr: 'समीकरण' } },
  { pattern: /equilibrium/i, entry: { en: 'Equilibrium', hi: 'संतुलन', mr: 'समतोल' } },
  { pattern: /acid|base|salt/i, entry: { en: 'Acid / Base', hi: 'अम्ल / क्षार', mr: 'आम्ल / आम्लारी' } },
  { pattern: /inflation/i, entry: { en: 'Inflation', hi: 'मुद्रास्फीति', mr: 'चलनवाढ' } },
  { pattern: /depreciation/i, entry: { en: 'Depreciation', hi: 'मूल्यह्रास', mr: 'घसारा' } },
  { pattern: /ledger/i, entry: { en: 'Ledger', hi: 'खाता बही', mr: 'खतावणी' } },
  { pattern: /goodwill/i, entry: { en: 'Goodwill', hi: 'ख्याति', mr: 'लौकिक / सदिच्छा' } },
  { pattern: /liabilit/i, entry: { en: 'Liabilities', hi: 'देयताएँ', mr: 'देयता' } },
  { pattern: /asset/i, entry: { en: 'Assets', hi: 'परिसंपत्तियाँ', mr: 'मालमत्ता' } },
  { pattern: /fraction/i, entry: { en: 'Fraction', hi: 'भिन्न', mr: 'अपूर्णांक' } },
  { pattern: /perimeter/i, entry: { en: 'Perimeter', hi: 'परिमाप', mr: 'परिमिती' } },
  { pattern: /democracy/i, entry: { en: 'Democracy', hi: 'लोकतंत्र', mr: 'लोकशाही' } },
  { pattern: /constitution/i, entry: { en: 'Constitution', hi: 'संविधान', mr: 'राज्यघटना' } },
  { pattern: /demand/i, entry: { en: 'Demand', hi: 'माँग', mr: 'मागणी' } },
  { pattern: /supply/i, entry: { en: 'Supply', hi: 'पूर्ति', mr: 'पुरवठा' } },
  { pattern: /elasticit/i, entry: { en: 'Elasticity', hi: 'लोच', mr: 'लवचिकता' } },
  { pattern: /velocity/i, entry: { en: 'Velocity', hi: 'वेग', mr: 'वेग' } },
  { pattern: /triangle/i, entry: { en: 'Triangle', hi: 'त्रिभुज', mr: 'त्रिकोण' } },
  { pattern: /national income/i, entry: { en: 'National Income', hi: 'राष्ट्रीय आय', mr: 'राष्ट्रीय उत्पन्न' } },
  { pattern: /ratio/i, entry: { en: 'Ratio', hi: 'अनुपात', mr: 'गुणोत्तर' } },
];

export function buildBilingualGlossary(paper: ExamPaperState): GlossaryEntry[] {
  const haystack = `${paper.chapterFocus || ''} ${paper.questions.map((q) => q.text).join(' ')}`;
  const matched = GLOSSARY_BANK.filter((item) => item.pattern.test(haystack)).map((i) => i.entry);
  if (matched.length >= 4) return matched.slice(0, 8);
  const defaults: GlossaryEntry[] = [
    { en: 'Definition', hi: 'परिभाषा', mr: 'व्याख्या' },
    { en: 'Difference', hi: 'अंतर', mr: 'फरक' },
    { en: 'Example', hi: 'उदाहरण', mr: 'उदाहरण' },
    { en: 'Justify', hi: 'तर्क सहित सिद्ध करें', mr: 'कारणांसह स्पष्ट करा' },
  ];
  return [...matched, ...defaults.filter((d) => !matched.some((m) => m.en === d.en))].slice(0, 6);
}
