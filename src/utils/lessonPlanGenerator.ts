import { SUBJECT_LIST } from '../data/localization';
import type { BoardType, SubjectKey } from '../types/exam';
import type { ConceptBranch, LessonPeriod, LessonPlanState } from '../types/lessonPlan';

const DEFAULT_CHAPTERS: Record<SubjectKey, string> = {
  evs: 'Our Families, Water & Green Friends',
  science: 'Nutrition in Plants & Photosynthesis',
  social_science: 'Inside Our Earth & Democratic Institutions',
  mathematics: 'Simple Equations & Applications',
  english: 'Reading Comprehension & Formal Writing',
  hindi: 'व्याकरण: संज्ञा, सर्वनाम एवं क्रिया',
  marathi: 'व्याकरण: काळ व वाक्प्रचार',
  sanskrit: 'सुभाषितानि एवं लट्-लकारः',
  physics: 'Electrostatics, Gauss’s Law & Current Electricity',
  chemistry: 'Solutions, Electrochemistry & Chemical Kinetics',
  biology: 'Molecular Basis of Inheritance & Biotechnology',
  computer_science: 'Python Functions, Stack & SQL Queries',
  accountancy: 'Accounting for Partnership Firms & Reconstitution',
  economics: 'National Income & Related Aggregates',
  business_studies: 'Principles of Management & Marketing Mix',
  secretarial_practice: 'Corporate Finance, Shares & Depository System',
  applied_mathematics: 'Financial Mathematics (EMI, Sinking Fund) & Calculus',
  history: 'Harappan Civilisation, Bhakti-Sufi & Freedom Movement',
  political_science: 'End of Bipolarity, UN & Constitutional Governance',
  geography: 'Human Development Index, Resources & Sustainable Planning',
  sociology: 'Indian Social Institutions, Caste & Cultural Change',
  psychology: 'Psychological Attributes, Personality & Stress Coping',
  fine_arts: 'Rajasthani, Pahari & Mughal Miniature Schools',
};

function extractSentences(text: string): string[] {
  return text
    .replace(/\r?\n+/g, ' ')
    .split(/(?<=[.!?।॥])\s+|[।॥]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20);
}

function buildSubjectConceptBranches(
  subject: SubjectKey,
  chapter: string,
  referenceNotes: string
): ConceptBranch[] {
  const sentences = extractSentences(referenceNotes);
  if (sentences.length >= 4) {
    const chunkSize = Math.max(1, Math.ceil(sentences.length / 4));
    const labels = [
      'Core Definitions',
      'Key Mechanisms & Rules',
      'Worked Examples',
      'Applications & Summary',
    ];
    return labels.map((lbl, idx) => {
      const slice = sentences.slice(idx * chunkSize, (idx + 1) * chunkSize);
      const subNodes = slice
        .slice(0, 2)
        .map((s) => (s.length > 46 ? `${s.slice(0, 44).trim()}…` : s));
      return {
        title: lbl,
        subNodes: subNodes.length > 0 ? subNodes : [`${chapter} — Focus ${idx + 1}`],
      };
    });
  }

  if (subject === 'accountancy') {
    return [
      { title: 'Accounting Principles', subNodes: ['Golden Rules of Dr/Cr', 'Accrual & Entity Basis'] },
      { title: 'Journal & Ledgers', subNodes: ['Chronological Entries', 'T-Account Balancing'] },
      { title: 'Adjustments & Ratios', subNodes: ['Goodwill / Depreciation', 'Sacrificing & Gaining'] },
      { title: 'Final Statements', subNodes: ['Trading & P&L A/c', 'Balance Sheet Matching'] },
    ];
  }
  if (subject === 'economics') {
    return [
      { title: 'Core Theory & Terms', subNodes: ['Scarcity & Choice', 'Factor vs Transfer Income'] },
      { title: 'Schedules & Curves', subNodes: ['Marginal Cost / Utility', 'Equilibrium Conditions'] },
      { title: 'Numerical Methods', subNodes: ['Value Added / Income', 'Money Multiplier = 1/LRR'] },
      { title: 'Policy & Case Links', subNodes: ['Fiscal & Monetary Tools', 'Indian Economy Context'] },
    ];
  }
  if (subject === 'mathematics') {
    return [
      { title: 'Concepts & Axioms', subNodes: ['Variables & Constants', 'Standard Identities'] },
      { title: 'Step-by-Step Rules', subNodes: ['Transposition Method', 'Sign & Bracket Laws'] },
      { title: 'Visual Geometry', subNodes: ['Area & Perimeter Models', 'Coordinate Mapping'] },
      { title: 'Word Problems', subNodes: ['Equation Framing', 'Verification Check'] },
    ];
  }
  return [
    { title: 'Foundational Idea', subNodes: [`Meaning of ${chapter.slice(0, 22)}`, 'Key Vocabulary'] },
    { title: 'Process & Structure', subNodes: ['Inputs & Conditions', 'Stepwise Mechanism'] },
    { title: 'Real-World Evidence', subNodes: ['Classroom Demonstration', 'Daily Life Examples'] },
    { title: 'Assessment Mastery', subNodes: ['Concept Recall', 'Case-Based Reasoning'] },
  ];
}

function buildSubjectPeriods(params: {
  subject: SubjectKey;
  classLevel: number;
  chapter: string;
  periodCount: number;
  duration: number;
  referenceNotes: string;
}): LessonPeriod[] {
  const { subject, classLevel, chapter, periodCount, duration, referenceNotes } = params;
  const sentences = extractSentences(referenceNotes);

  const methodRotation = [
    'Concept Framing & Board Walk',
    'Guided Illustration & Drill',
    'Collaborative Problem Solving',
    'Case Study & Formative Check',
    'Revision & Doubt Clinic',
    'Summative Worksheet Wrap',
  ];

  const periods: LessonPeriod[] = [];

  for (let i = 0; i < periodCount; i++) {
    const pNum = i + 1;
    const refSnippet = sentences[i] || sentences[i % Math.max(1, sentences.length)] || '';

    let title = '';
    let visualBox: LessonPeriod['visualBox'];
    let objectives: string[] = [];
    let teacherActivities: string[] = [];
    let studentActivities: string[] = [];
    let assessmentCheck = '';
    let homework = '';

    if (subject === 'accountancy') {
      const accTitles = [
        'Conceptual Foundation & Accounting Rules',
        'Journal Entries & Narration Drill',
        'Ledger Posting & T-Account Balancing',
        'Adjustments & Final Financial Statements',
        'CBSE Case-Based & 6M Numerical Practice',
        'Common Errors Review & Assessment',
      ];
      title = accTitles[i % accTitles.length];
      if (i % 2 === 0) {
        visualBox = {
          kind: 't_account',
          title: `Board Visual: Specimen T-Account — ${chapter}`,
          leftLabel: 'Dr. (Debit Side)',
          rightLabel: 'Cr. (Credit Side)',
          leftRows: [
            'To Balance b/d ............ ₹ 1,20,000',
            'To Bank / Cash A/c ........ ₹ 80,000',
            'To Revaluation Gain ....... ₹ 7,200',
          ],
          rightRows: [
            'By Drawings / Dep. A/c .... ₹ 12,000',
            'By Balance c/d ............ ₹ 1,95,200',
            'Total ..................... ₹ 2,07,200',
          ],
        };
      } else {
        visualBox = {
          kind: 'schedule',
          title: 'Board Visual: CBSE Journal Format',
          tableHeaders: ['Date', 'Particulars', 'L.F.', 'Debit (₹)', 'Credit (₹)'],
          tableRows: [
            ['Apr 01', 'Bank A/c ...Dr.\n  To Capital / Share App. A/c', '', '80,000', '80,000'],
            ['Apr 01', 'Asset / Revaluation A/c ...Dr.\n  To Partner Capital A/c', '', '15,000', '15,000'],
          ],
        };
      }
      objectives = [
        `Identify core accounting treatment in ${chapter} for Class ${classLevel}.`,
        'Apply proper Debit/Credit rules and CBSE Schedule III / NCERT formats.',
      ];
      teacherActivities = [
        `Demonstrate worked numerical step-by-step on the board using the T-Account / Journal grid.`,
        refSnippet ? `Connect textbook rule: "${refSnippet}"` : 'Highlight common board-exam adjustment traps (accrued vs prepaid, pro-rata).',
      ];
      studentActivities = [
        'Draw ruled Journal/Ledger columns neatly in notebooks and verify totals.',
        'Solve 1 guided problem in pairs and cross-check balancing figures.',
      ];
      assessmentCheck = '2-minute cold-call check on Debit/Credit rule and closing balance calculation.';
      homework = `Solve 2 NCERT numericals from "${chapter}" with complete narrations and working notes.`;
    } else if (subject === 'economics') {
      const ecoTitles = [
        'Core Definitions & Assumptions',
        'Schedule Construction & Curve Intuition',
        'Formula Derivation & Numerical Drill',
        'Comparative Analysis & Policy Application',
        'Assertion–Reason & Case-Based Workshop',
        'Timed Board-Pattern Revision',
      ];
      title = ecoTitles[i % ecoTitles.length];
      if (i % 2 === 0) {
        visualBox = {
          kind: 'formula',
          title: `Blackboard Formula Box — ${chapter}`,
          lines: [
            '• National Income (NNP_FC) = NDP_FC + NFIA',
            '• GDP_MP = NDP_FC + Depreciation + Net Indirect Taxes',
            '• Money Multiplier (k) = 1 / LRR   |   Investment Multiplier = 1 / (1 − MPC)',
            '• Equilibrium Condition: MRS_XY = P_X / P_Y  (with diminishing MRS)',
          ],
        };
      } else {
        visualBox = {
          kind: 'schedule',
          title: 'Board Visual: Economic Schedule & Marginal Analysis',
          tableHeaders: ['Output (Q)', 'TFC (₹)', 'TVC (₹)', 'TC (₹)', 'MC (₹)'],
          tableRows: [
            ['0', '60', '0', '60', '—'],
            ['1', '60', '30', '90', '30'],
            ['2', '60', '54', '114', '24'],
            ['3', '60', '84', '144', '30'],
          ],
        };
      }
      objectives = [
        `Distinguish between key economic aggregates and cause-effect relationships in ${chapter}.`,
        'Interpret numerical schedules and Assertion–Reason statements accurately.',
      ];
      teacherActivities = [
        'Plot the relationship table on the board and trace marginal changes row by row.',
        refSnippet ? `Explain core principle: "${refSnippet}"` : 'Contrast Microeconomics vs Macroeconomics / Revenue vs Capital distinctions.',
      ];
      studentActivities = [
        'Compute missing schedule values independently and sketch the corresponding curve.',
        'Discuss 1 Assertion–Reason statement with seat partner and justify Reason (R).',
      ];
      assessmentCheck = 'Exit slip: Write formula and solve one 1-mark multiplier/aggregate numerical.';
      homework = `Complete the NCERT schedule table and draft 2 comparison points for "${chapter}".`;
    } else {
      const genTitles = [
        `Introduction & Core Concepts of ${chapter}`,
        'Deep Dive: Mechanism, Rules & Examples',
        'Visual Models & Guided Practice',
        'Application, Case Study & Problem Solving',
        'Consolidation & Concept Recap',
        'Formative Assessment & Doubt Resolution',
      ];
      title = genTitles[i % genTitles.length];
      visualBox = {
        kind: subject === 'mathematics' ? 'formula' : 'blackboard',
        title: `Blackboard Summary — Period ${pNum}`,
        lines: refSnippet
          ? [
              `• Key Takeaway: ${refSnippet}`,
              `• Focus Area: ${chapter}`,
              `• Remember: Always label units, steps, and key scientific/grammatical terms.`,
            ]
          : [
              `• Topic: ${chapter} (Part ${pNum})`,
              `• Core Principle: Observe → Define → Apply with real examples`,
              `• Exam Tip: Underline keywords and write neat point-wise answers`,
            ],
      };
      objectives = [
        `Understand and define the primary concepts covered in Period ${pNum} of ${chapter}.`,
        'Apply classroom concepts to textbook exercises and short reasoning prompts.',
      ];
      teacherActivities = [
        `Introduce Period ${pNum} concept with a concrete real-life hook and structured board notes.`,
        refSnippet ? `Walk through key passage: "${refSnippet}"` : 'Model 2 solved examples aloud, pausing to check student reasoning.',
      ];
      studentActivities = [
        'Record the blackboard summary box and highlight key vocabulary terms.',
        'Attempt 2 practice questions in notebooks and share answers with the class.',
      ];
      assessmentCheck = 'Quick 3-question oral / mini-whiteboard check at the end of the period.';
      homework = `Revise today's blackboard box and write answers to 2 short questions on ${chapter}.`;
    }

    periods.push({
      periodNumber: pNum,
      title,
      durationMinutes: duration,
      method: methodRotation[i % methodRotation.length],
      objectives,
      teacherActivities,
      studentActivities,
      visualBox,
      assessmentCheck,
      homework,
    });
  }

  return periods;
}

function newLessonPlanId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `lesson-${crypto.randomUUID()}`;
  }
  return `lesson-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createStarterLessonPlan(params: {
  id?: string;
  schoolName: string;
  board: BoardType;
  classLevel: number;
  subject: SubjectKey;
  chapterTitle?: string;
  periodCount?: number;
  duration?: number;
  teacherName?: string;
  referenceNotes?: string;
}): LessonPlanState {
  const {
    id,
    schoolName,
    board,
    classLevel,
    subject,
    chapterTitle,
    periodCount = 4,
    duration = 40,
    teacherName = 'Subject Teacher',
    referenceNotes = '',
  } = params;

  const chapter = (chapterTitle || '').trim() || DEFAULT_CHAPTERS[subject];
  const subjLabel = SUBJECT_LIST.find((s) => s.key === subject)?.label || subject;
  const clampedPeriods = Math.max(2, Math.min(6, periodCount));

  return {
    id: id || newLessonPlanId(),
    updatedAt: new Date().toISOString(),
    schoolName: schoolName || 'Vidya Mandir Public School',
    board,
    classLevel,
    subject,
    chapterTitle: chapter,
    teacherName,
    hodName: 'Head of Department',
    academicSession: '2026–27',
    periodDuration: duration,
    learningObjectives: [
      `Master the foundational definitions, principles, and terminology of ${chapter} (${subjLabel}, Class ${classLevel}).`,
      'Solve structured objective, case-based, and long-answer problems aligned with board marking schemes.',
      'Connect classroom concepts to practical real-world and analytical contexts.',
    ],
    teachingAids: [
      'NCERT / State Board Textbook & Reference Notes',
      'Blackboard / Digital Board Visual Tables & Concept Map',
      'Printed Practice Worksheet & Marking Rubric',
    ],
    differentiationNote:
      'Remedial learners receive guided formula/vocabulary scaffolds and step-wise templates; advanced learners tackle multi-step case studies and assertion–reason extensions.',
    keyConcepts: buildSubjectConceptBranches(subject, chapter, referenceNotes),
    periods: buildSubjectPeriods({
      subject,
      classLevel,
      chapter,
      periodCount: clampedPeriods,
      duration,
      referenceNotes,
    }),
    referenceNotes,
  };
}

export function lessonPlanToNotesText(plan: LessonPlanState): string {
  const parts: string[] = [];
  if (plan.referenceNotes.trim().length > 30) {
    parts.push(plan.referenceNotes.trim());
  }
  for (const obj of plan.learningObjectives) {
    parts.push(obj.endsWith('.') ? obj : `${obj}.`);
  }
  for (const p of plan.periods) {
    parts.push(`${p.title} focuses on ${p.objectives.join(' ')}`);
    if (p.visualBox.lines) {
      parts.push(p.visualBox.lines.map((l) => l.replace(/^[•\-\s]+/, '')).join('. ') + '.');
    }
    for (const act of p.teacherActivities) {
      parts.push(act.endsWith('.') ? act : `${act}.`);
    }
  }
  return parts.join(' ');
}
