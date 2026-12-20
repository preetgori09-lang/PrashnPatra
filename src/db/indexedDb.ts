import type { ExamPaperState, ExamQuestion, PaperLanguage, SubjectKey } from '../types/exam';
import type { LessonPlanState } from '../types/lessonPlan';
import type {
  DatabaseBackupPayload,
  SavedPaperRecord,
  SavedQuestionRecord,
} from '../types/database';
import { createStableId } from '../utils/fileExtractor';
import { calculateTotalMarks } from '../utils/paperGenerator';

const DB_NAME = 'prashnapatra_db';
const DB_VERSION = 2;
const STORE_PAPERS = 'saved_papers';
const STORE_QUESTIONS = 'question_bank';
const STORE_LESSON_PLANS = 'lesson_plans';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PAPERS)) {
        const paperStore = db.createObjectStore(STORE_PAPERS, { keyPath: 'id' });
        paperStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        paperStore.createIndex('subject', 'subject', { unique: false });
        paperStore.createIndex('classLevel', 'classLevel', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_QUESTIONS)) {
        const qStore = db.createObjectStore(STORE_QUESTIONS, { keyPath: 'id' });
        qStore.createIndex('fingerprint', 'fingerprint', { unique: true });
        qStore.createIndex('subject', 'subject', { unique: false });
        qStore.createIndex('classLevel', 'classLevel', { unique: false });
        qStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_LESSON_PLANS)) {
        const lpStore = db.createObjectStore(STORE_LESSON_PLANS, { keyPath: 'id' });
        lpStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open local IndexedDB database.'));
    };
  });

  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function buildQuestionFingerprint(
  text: string,
  subject: SubjectKey,
  classLevel: number,
  language: PaperLanguage
): string {
  const normalized = text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:"'“”‘’()—–-]+/g, '')
    .trim()
    .slice(0, 140);
  return `${subject}|${classLevel}|${language}|${normalized}`;
}

export function examPaperToSavedRecord(
  id: string,
  paper: ExamPaperState,
  customTitle?: string
): SavedPaperRecord {
  const totalMarks = calculateTotalMarks(paper.questions);
  const title =
    customTitle?.trim() ||
    `${paper.header.examTitle || 'Exam Paper'} — Class ${paper.header.classLevel}`;

  return {
    id,
    title,
    schoolName: paper.header.schoolName,
    classLevel: paper.header.classLevel,
    subject: paper.header.subject,
    board: paper.header.board,
    language: paper.language,
    totalMarks,
    questionCount: paper.questions.length,
    dateLabel: paper.header.dateLabel,
    updatedAt: new Date().toISOString(),
    paper: JSON.parse(JSON.stringify(paper)) as ExamPaperState,
  };
}

export function questionToBankRecord(
  question: ExamQuestion,
  meta: { classLevel: number; subject: SubjectKey; chapter: string; language: PaperLanguage }
): SavedQuestionRecord {
  const cleanText = question.text.trim();
  const fingerprint = buildQuestionFingerprint(cleanText, meta.subject, meta.classLevel, meta.language);
  return {
    id: `qb-${fingerprint.slice(0, 24).replace(/[^a-z0-9]/gi, '')}-${simpleHash(fingerprint)}`,
    fingerprint,
    text: cleanText,
    textSecondary: question.textSecondary,
    tableData: question.tableData,
    options: question.options ? [...question.options] : undefined,
    optionsSecondary: question.optionsSecondary ? [...question.optionsSecondary] : undefined,
    orText: question.orText,
    orTextSecondary: question.orTextSecondary,
    orTableData: question.orTableData,
    answer: question.answer,
    answerSecondary: question.answerSecondary,
    answerTableData: question.answerTableData,
    orAnswer: question.orAnswer,
    markingScheme: question.markingScheme ? [...question.markingScheme] : undefined,
    classLevel: meta.classLevel,
    subject: meta.subject,
    chapter: meta.chapter.trim() || 'General',
    language: meta.language,
    kind: question.kind,
    section: question.section,
    marks: question.marks,
    sourceTag: question.sourceTag || 'manual',
    updatedAt: new Date().toISOString(),
  };
}

function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

// ==================== SAVED PAPERS CRUD ====================

export async function getAllSavedPapers(): Promise<SavedPaperRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_PAPERS, 'readonly');
  const store = tx.objectStore(STORE_PAPERS);
  const items = await requestToPromise(store.getAll() as IDBRequest<SavedPaperRecord[]>);
  return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function upsertSavedPaper(record: SavedPaperRecord): Promise<SavedPaperRecord> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_PAPERS, 'readwrite');
  const store = tx.objectStore(STORE_PAPERS);
  await requestToPromise(store.put(record));
  return record;
}

export async function deleteSavedPaper(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_PAPERS, 'readwrite');
  await requestToPromise(tx.objectStore(STORE_PAPERS).delete(id));
}

export async function duplicateSavedPaper(record: SavedPaperRecord): Promise<SavedPaperRecord> {
  const copy: SavedPaperRecord = {
    ...JSON.parse(JSON.stringify(record)),
    id: createStableId('paper'),
    title: `${record.title} (Copy)`,
    updatedAt: new Date().toISOString(),
  };
  await upsertSavedPaper(copy);
  return copy;
}

// ==================== LESSON PLANS CRUD ====================

export async function getAllSavedLessonPlans(): Promise<LessonPlanState[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_LESSON_PLANS, 'readonly');
  const items = await requestToPromise(
    tx.objectStore(STORE_LESSON_PLANS).getAll() as IDBRequest<LessonPlanState[]>
  );
  return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function upsertSavedLessonPlan(plan: LessonPlanState): Promise<LessonPlanState> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_LESSON_PLANS, 'readwrite');
  const record: LessonPlanState = {
    ...JSON.parse(JSON.stringify(plan)),
    id: plan.id || createStableId('lesson'),
    updatedAt: new Date().toISOString(),
  };
  await requestToPromise(tx.objectStore(STORE_LESSON_PLANS).put(record));
  return record;
}

export async function deleteSavedLessonPlan(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_LESSON_PLANS, 'readwrite');
  await requestToPromise(tx.objectStore(STORE_LESSON_PLANS).delete(id));
}

// ==================== QUESTION BANK CRUD ====================

export async function getAllSavedQuestions(): Promise<SavedQuestionRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_QUESTIONS, 'readonly');
  const items = await requestToPromise(tx.objectStore(STORE_QUESTIONS).getAll() as IDBRequest<SavedQuestionRecord[]>);
  return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

export async function upsertSavedQuestion(record: SavedQuestionRecord): Promise<SavedQuestionRecord> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_QUESTIONS, 'readwrite');
  const store = tx.objectStore(STORE_QUESTIONS);
  const idx = store.index('fingerprint');
  const existing = await requestToPromise(idx.get(record.fingerprint) as IDBRequest<SavedQuestionRecord | undefined>);
  const toSave: SavedQuestionRecord = existing
    ? {
        ...record,
        id: existing.id,
        updatedAt: new Date().toISOString(),
      }
    : record;
  await requestToPromise(store.put(toSave));
  return toSave;
}

export async function upsertManyQuestions(records: SavedQuestionRecord[]): Promise<number> {
  if (records.length === 0) return 0;
  let savedCount = 0;
  const db = await openDatabase();
  const tx = db.transaction(STORE_QUESTIONS, 'readwrite');
  const store = tx.objectStore(STORE_QUESTIONS);
  const idx = store.index('fingerprint');

  for (const record of records) {
    if (!record.text || record.text.includes('[Add question') || record.text.includes('click to edit')) {
      continue;
    }
    const existing = await requestToPromise(
      idx.get(record.fingerprint) as IDBRequest<SavedQuestionRecord | undefined>
    );
    const toSave: SavedQuestionRecord = existing
      ? { ...record, id: existing.id, updatedAt: new Date().toISOString() }
      : record;
    store.put(toSave);
    savedCount += 1;
  }

  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return savedCount;
}

export async function deleteSavedQuestion(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_QUESTIONS, 'readwrite');
  await requestToPromise(tx.objectStore(STORE_QUESTIONS).delete(id));
}

// ==================== BACKUP EXPORT / IMPORT ====================

export async function exportDatabasePayload(): Promise<DatabaseBackupPayload> {
  const [savedPapers, questionBank] = await Promise.all([
    getAllSavedPapers(),
    getAllSavedQuestions(),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'PrashnaPatra',
    savedPapers,
    questionBank,
  };
}

export async function importDatabasePayload(
  payload: DatabaseBackupPayload
): Promise<{ papersImported: number; questionsImported: number }> {
  let papersImported = 0;
  let questionsImported = 0;

  if (Array.isArray(payload.savedPapers)) {
    for (const p of payload.savedPapers) {
      if (p && typeof p.id === 'string' && p.paper) {
        await upsertSavedPaper(p);
        papersImported += 1;
      }
    }
  }

  if (Array.isArray(payload.questionBank)) {
    const normalized = payload.questionBank
      .filter((q) => q && typeof q.text === 'string' && q.text.trim().length > 0)
      .map((q) => ({
        ...q,
        fingerprint:
          q.fingerprint ||
          buildQuestionFingerprint(q.text, q.subject || 'science', q.classLevel || 7, q.language || 'en'),
      }));
    questionsImported = await upsertManyQuestions(normalized);
  }

  return { papersImported, questionsImported };
}
