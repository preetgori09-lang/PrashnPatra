import type { ExamPaperState, ExamQuestion, SectionId } from '../types/exam';

export type PaperSetCode = 'A' | 'B' | 'C';

const EN_LABELS = ['a', 'b', 'c', 'd'];
const DEVA_LABELS = ['अ', 'ब', 'क', 'ड'];

/**
 * Finds the 0-based index of the correct option in an MCQ/Assertion-Reason answer string.
 */
export function detectCorrectOptionIndex(q: ExamQuestion): number {
  const opts = q.options || [];
  if (opts.length === 0) return -1;
  const ans = (q.answer || '').trim();
  if (!ans) return -1;

  // Check leading "(a)" / "a)" / "a." / "(अ)" style markers
  const enMatch = ans.match(/^\(?([a-d])\)?[.\s:-]/i) || ans.match(/^\(([a-d])\)$/i);
  if (enMatch) {
    const idx = EN_LABELS.indexOf(enMatch[1].toLowerCase());
    if (idx >= 0 && idx < opts.length) return idx;
  }

  const devaMatch = ans.match(/^\(?([अबकड])\)?[.\s:-]/);
  if (devaMatch) {
    const idx = DEVA_LABELS.indexOf(devaMatch[1]);
    if (idx >= 0 && idx < opts.length) return idx;
  }

  // Fallback: match exact or substring option text
  const lowerAns = ans.toLowerCase();
  const exactIdx = opts.findIndex((o) => {
    const cleaned = o.trim().toLowerCase();
    return cleaned.length > 0 && (lowerAns === cleaned || lowerAns.includes(cleaned));
  });
  return exactIdx;
}

/**
 * Returns a deterministic permutation of length n for a given set & question index.
 */
function buildPermutation(n: number, shift: number, reverse = false): number[] {
  const indices = Array.from({ length: n }, (_, i) => i);
  if (reverse) indices.reverse();
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    out.push(indices[(i + shift) % n]);
  }
  return out;
}

function remapAnswerMarker(
  answer: string,
  newOptionIdx: number,
  useDeva: boolean,
  newOptionText?: string
): string {
  const labels = useDeva ? DEVA_LABELS : EN_LABELS;
  const newLabel = labels[newOptionIdx] || labels[0];
  const trimmed = (answer || '').trim();

  if (useDeva) {
    if (/^\(?[अबकड]\)?[.\s:-]?/.test(trimmed)) {
      return trimmed.replace(/^\(?[अबकड]\)?/, `(${newLabel})`);
    }
  } else {
    if (/^\(?[a-dA-D]\)?[.\s:-]/.test(trimmed) || /^\(?[a-dA-D]\)?$/.test(trimmed)) {
      return trimmed.replace(/^\(?[a-dA-D]\)?/, `(${newLabel})`);
    }
  }
  return newOptionText ? `(${newLabel}) ${newOptionText}` : trimmed;
}

function shuffleQuestionOptions(
  q: ExamQuestion,
  setCode: PaperSetCode,
  idx: number,
  isDeva: boolean
): ExamQuestion {
  const opts = q.options;
  if (!opts || opts.length < 2) return { ...q };

  // Set A keeps original order so Set A matches the teacher's master draft
  if (setCode === 'A') return { ...q };

  const shift = setCode === 'B' ? (idx % (opts.length - 1)) + 1 : ((idx * 2 + 2) % (opts.length - 1)) + 1;
  const reverse = setCode === 'C';
  const perm = buildPermutation(opts.length, shift, reverse);

  const origCorrectIdx = detectCorrectOptionIndex(q);
  const nextOpts = perm.map((oldIdx) => opts[oldIdx]);
  const nextOptsSecondary =
    q.optionsSecondary && q.optionsSecondary.length === opts.length
      ? perm.map((oldIdx) => q.optionsSecondary![oldIdx])
      : q.optionsSecondary;

  let nextAnswer = q.answer;
  let nextAnswerSecondary = q.answerSecondary;

  if (origCorrectIdx >= 0) {
    const newCorrectIdx = perm.indexOf(origCorrectIdx);
    if (newCorrectIdx >= 0) {
      nextAnswer = remapAnswerMarker(q.answer, newCorrectIdx, isDeva, nextOpts[newCorrectIdx]);
      if (q.answerSecondary) {
        nextAnswerSecondary = remapAnswerMarker(
          q.answerSecondary,
          newCorrectIdx,
          true,
          nextOptsSecondary?.[newCorrectIdx]
        );
      }
    }
  }

  return {
    ...q,
    options: nextOpts,
    optionsSecondary: nextOptsSecondary,
    answer: nextAnswer,
    answerSecondary: nextAnswerSecondary,
  };
}

/**
 * Generates 3 synchronized sets (A, B, C) by rotating question order within
 * each section and shuffling MCQ options while accurately remapping the Answer Key.
 */
export function generateThreePaperSets(
  basePaper: ExamPaperState
): Record<PaperSetCode, ExamPaperState> {
  const isDeva = basePaper.language === 'hi' || basePaper.language === 'mr';
  const sectionsOrder: SectionId[] = ['A', 'B', 'C', 'D'];

  const buildSet = (setCode: PaperSetCode): ExamPaperState => {
    const rotatedQuestions: ExamQuestion[] = [];

    for (const sec of sectionsOrder) {
      const secQs = basePaper.questions.filter((q) => q.section === sec);
      if (secQs.length === 0) continue;

      let ordered: ExamQuestion[];
      if (setCode === 'A' || secQs.length === 1) {
        ordered = secQs;
      } else if (setCode === 'B') {
        const shift = Math.max(1, Math.floor(secQs.length / 2));
        ordered = [...secQs.slice(shift), ...secQs.slice(0, shift)];
      } else {
        const reversed = [...secQs].reverse();
        const shift = secQs.length > 2 ? 1 : 0;
        ordered = [...reversed.slice(shift), ...reversed.slice(0, shift)];
      }

      ordered.forEach((q, idx) => {
        rotatedQuestions.push(shuffleQuestionOptions(q, setCode, idx, isDeva));
      });
    }

    return {
      ...basePaper,
      questions: rotatedQuestions,
    };
  };

  return {
    A: buildSet('A'),
    B: buildSet('B'),
    C: buildSet('C'),
  };
}
