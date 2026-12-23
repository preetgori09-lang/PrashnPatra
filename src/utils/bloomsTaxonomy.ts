import type { ExamQuestion } from '../types/exam';

export type BloomsTier = 'foundation' | 'application' | 'hots';

export interface BloomsBreakdown {
  totalMarks: number;
  foundationMarks: number;
  applicationMarks: number;
  hotsMarks: number;
  foundationPct: number;
  applicationPct: number;
  hotsPct: number;
  isBalancedCbse: boolean;
}

const HOTS_RE =
  /\b(analyz|analys|evaluat|justif|critiqu|design|compar|contrast|case[\s-]study|source[\s-]based|assertion|reason|hots|prove|derive|why does|predict|assess|recommend|infer)\b/i;

const FOUNDATION_RE =
  /\b(define|state|name|list|identify|what is|who|when|which of the following|fill in|true or false|recall|mention|match)\b/i;

export function classifyQuestionBlooms(q: ExamQuestion): BloomsTier {
  const tagText = (q.tags || []).join(' ').toLowerCase();
  const body = `${q.text || ''} ${tagText}`;

  if (
    q.kind === 'case_study' ||
    q.kind === 'assertion_reason' ||
    q.kind === 'long' ||
    HOTS_RE.test(body) ||
    tagText.includes('hots') ||
    tagText.includes('competency') ||
    q.marks >= 5
  ) {
    return 'hots';
  }

  if (
    q.kind === 'fill_blank' ||
    q.kind === 'true_false' ||
    (q.kind === 'mcq' && !HOTS_RE.test(body)) ||
    (q.marks <= 1 && FOUNDATION_RE.test(body))
  ) {
    return 'foundation';
  }

  if (FOUNDATION_RE.test(body) && q.marks <= 2) {
    return 'foundation';
  }

  return 'application';
}

export function calculateBloomsBreakdown(questions: ExamQuestion[]): BloomsBreakdown {
  let foundationMarks = 0;
  let applicationMarks = 0;
  let hotsMarks = 0;

  for (const q of questions) {
    const m = Number(q.marks) || 0;
    const tier = classifyQuestionBlooms(q);
    if (tier === 'foundation') foundationMarks += m;
    else if (tier === 'application') applicationMarks += m;
    else hotsMarks += m;
  }

  const totalMarks = foundationMarks + applicationMarks + hotsMarks;
  if (totalMarks <= 0) {
    return {
      totalMarks: 0,
      foundationMarks: 0,
      applicationMarks: 0,
      hotsMarks: 0,
      foundationPct: 0,
      applicationPct: 0,
      hotsPct: 0,
      isBalancedCbse: false,
    };
  }

  const foundationPct = Math.round((foundationMarks / totalMarks) * 100);
  const applicationPct = Math.round((applicationMarks / totalMarks) * 100);
  const hotsPct = Math.max(0, 100 - foundationPct - applicationPct);

  // CBSE roughly targets ~25–50% foundation/application and >=20% competency/HOTS
  const isBalancedCbse = foundationPct >= 15 && applicationPct >= 15 && hotsPct >= 15;

  return {
    totalMarks,
    foundationMarks,
    applicationMarks,
    hotsMarks,
    foundationPct,
    applicationPct,
    hotsPct,
    isBalancedCbse,
  };
}
