import LZString from 'lz-string';
import type { ExamPaperState } from '../types/exam';
import { detectCorrectOptionIndex } from './paperSets';

export interface QuizQuestionPayload {
  /** Question text */
  t: string;
  /** 4 option texts */
  o: string[];
  /** Correct option index (0-based) */
  c: number;
  /** Marks */
  m: number;
  /** Optional short explanation */
  e?: string;
}

export interface SharedQuizPayload {
  title: string;
  school: string;
  subject: string;
  board: string;
  classLevel: number;
  durationMin: number;
  questions: QuizQuestionPayload[];
}

function parseMinutes(timeStr: string, questionCount: number): number {
  const hrs = timeStr.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour)/i);
  const mins = timeStr.match(/(\d+)\s*(?:m|min|mins|minute)/i);
  let total = 0;
  if (hrs) total += Math.round(Number(hrs[1]) * 60);
  if (mins) total += Number(mins[1]);
  if (total > 0) return Math.min(180, Math.max(5, Math.min(total, questionCount * 3)));
  return Math.max(10, questionCount * 2);
}

export function buildQuizPayloadFromPaper(paper: ExamPaperState): SharedQuizPayload {
  const mcqQuestions: QuizQuestionPayload[] = paper.questions
    .filter((q) => Array.isArray(q.options) && q.options.length >= 2)
    .map((q) => {
      const detected = detectCorrectOptionIndex(q);
      const explanationParts: string[] = [];
      if (q.answer) explanationParts.push(q.answer);
      if (q.markingScheme && q.markingScheme.length > 0) {
        explanationParts.push(q.markingScheme.join(' • '));
      }
      return {
        t: q.text,
        o: (q.options || []).map((opt) => String(opt)),
        c: detected >= 0 ? detected : 0,
        m: Number(q.marks) || 1,
        e: explanationParts.join(' — ').slice(0, 260) || undefined,
      };
    });

  return {
    title: paper.header.examTitle || 'Practice Quiz',
    school: paper.header.schoolName || '',
    subject: paper.header.customSubjectLabel || paper.header.subject.replace(/_/g, ' '),
    board: paper.header.board,
    classLevel: paper.header.classLevel,
    durationMin: parseMinutes(paper.header.timeAllowed || '', mcqQuestions.length || 5),
    questions: mcqQuestions,
  };
}

export function encodeQuizShareUrl(paper: ExamPaperState): { url: string; count: number } {
  const payload = buildQuizPayloadFromPaper(paper);
  const json = JSON.stringify(payload);
  const compressed = LZString.compressToEncodedURIComponent(json);
  const url = `${window.location.origin}/?quiz=${compressed}`;
  return { url, count: payload.questions.length };
}

export function decodeQuizFromLocation(): SharedQuizPayload | null {
  try {
    const params = new URLSearchParams(window.location.search);
    let raw = params.get('quiz');
    if (!raw && window.location.hash.includes('quiz=')) {
      const hashQuery = window.location.hash.split('quiz=')[1] || '';
      raw = hashQuery.split('&')[0];
    }
    if (!raw) return null;
    const json = LZString.decompressFromEncodedURIComponent(raw);
    if (!json) return null;
    const parsed = JSON.parse(json) as Partial<SharedQuizPayload>;
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) return null;
    return {
      title: String(parsed.title || 'Student Practice Quiz'),
      school: String(parsed.school || ''),
      subject: String(parsed.subject || 'General'),
      board: String(parsed.board || 'CBSE'),
      classLevel: Number(parsed.classLevel) || 10,
      durationMin: Math.max(2, Number(parsed.durationMin) || 15),
      questions: parsed.questions
        .filter((q) => q && typeof q.t === 'string' && Array.isArray(q.o) && q.o.length >= 2)
        .map((q) => ({
          t: String(q.t),
          o: q.o.map(String),
          c: Math.max(0, Math.min(q.o.length - 1, Number(q.c) || 0)),
          m: Math.max(1, Number(q.m) || 1),
          e: q.e ? String(q.e) : undefined,
        })),
    };
  } catch {
    return null;
  }
}
