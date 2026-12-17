import type { SavedPaperRecord, SavedQuestionRecord, SupabaseConfig } from '../types/database';

export const SUPABASE_SQL_SCHEMA = `-- Run once in your free Supabase SQL Editor to enable cross-device sync
create table if not exists public.saved_papers (
  id text primary key,
  title text not null,
  school_name text,
  class_level integer not null default 7,
  subject text not null default 'science',
  board text not null default 'CBSE',
  language text not null default 'en',
  total_marks integer not null default 0,
  question_count integer not null default 0,
  date_label text,
  paper jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.question_bank (
  id text primary key,
  fingerprint text unique not null,
  text text not null,
  text_secondary text,
  options jsonb,
  options_secondary jsonb,
  or_text text,
  or_text_secondary text,
  answer text not null default '',
  answer_secondary text,
  or_answer text,
  marking_scheme jsonb,
  class_level integer not null default 7,
  subject text not null default 'science',
  chapter text not null default 'General',
  language text not null default 'en',
  kind text not null default 'short',
  section text not null default 'B',
  marks integer not null default 2,
  source_tag text,
  updated_at timestamptz not null default now()
);

-- Allow anon access for single-teacher personal sync (or add RLS policies if using auth)
alter table public.saved_papers enable row level security;
alter table public.question_bank enable row level security;

create policy "Allow public read/write saved_papers" on public.saved_papers
  for all using (true) with check (true);
create policy "Allow public read/write question_bank" on public.question_bank
  for all using (true) with check (true);`;

function normalizeSupabaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function buildHeaders(anonKey: string): Record<string, string> {
  return {
    apikey: anonKey.trim(),
    Authorization: `Bearer ${anonKey.trim()}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=minimal',
  };
}

function paperToRow(p: SavedPaperRecord) {
  return {
    id: p.id,
    title: p.title,
    school_name: p.schoolName,
    class_level: p.classLevel,
    subject: p.subject,
    board: p.board,
    language: p.language,
    total_marks: p.totalMarks,
    question_count: p.questionCount,
    date_label: p.dateLabel,
    paper: p.paper,
    updated_at: p.updatedAt,
  };
}

function rowToPaper(row: Record<string, unknown>): SavedPaperRecord {
  return {
    id: String(row.id),
    title: String(row.title || 'Saved Paper'),
    schoolName: String(row.school_name || ''),
    classLevel: Number(row.class_level || 7),
    subject: (row.subject as SavedPaperRecord['subject']) || 'science',
    board: (row.board as SavedPaperRecord['board']) || 'CBSE',
    language: (row.language as SavedPaperRecord['language']) || 'en',
    totalMarks: Number(row.total_marks || 0),
    questionCount: Number(row.question_count || 0),
    dateLabel: String(row.date_label || ''),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    paper: row.paper as SavedPaperRecord['paper'],
  };
}

function questionToRow(q: SavedQuestionRecord) {
  return {
    id: q.id,
    fingerprint: q.fingerprint,
    text: q.text,
    text_secondary: q.textSecondary ?? null,
    options: q.options ?? null,
    options_secondary: q.optionsSecondary ?? null,
    or_text: q.orText ?? null,
    or_text_secondary: q.orTextSecondary ?? null,
    answer: q.answer,
    answer_secondary: q.answerSecondary ?? null,
    or_answer: q.orAnswer ?? null,
    marking_scheme: q.markingScheme ?? null,
    class_level: q.classLevel,
    subject: q.subject,
    chapter: q.chapter,
    language: q.language,
    kind: q.kind,
    section: q.section,
    marks: q.marks,
    source_tag: q.sourceTag ?? 'manual',
    updated_at: q.updatedAt,
  };
}

function rowToQuestion(row: Record<string, unknown>): SavedQuestionRecord {
  return {
    id: String(row.id),
    fingerprint: String(row.fingerprint),
    text: String(row.text),
    textSecondary: row.text_secondary ? String(row.text_secondary) : undefined,
    options: Array.isArray(row.options) ? (row.options as string[]) : undefined,
    optionsSecondary: Array.isArray(row.options_secondary) ? (row.options_secondary as string[]) : undefined,
    orText: row.or_text ? String(row.or_text) : undefined,
    orTextSecondary: row.or_text_secondary ? String(row.or_text_secondary) : undefined,
    answer: String(row.answer || ''),
    answerSecondary: row.answer_secondary ? String(row.answer_secondary) : undefined,
    orAnswer: row.or_answer ? String(row.or_answer) : undefined,
    markingScheme: Array.isArray(row.marking_scheme) ? (row.marking_scheme as string[]) : undefined,
    classLevel: Number(row.class_level || 7),
    subject: (row.subject as SavedQuestionRecord['subject']) || 'science',
    chapter: String(row.chapter || 'General'),
    language: (row.language as SavedQuestionRecord['language']) || 'en',
    kind: (row.kind as SavedQuestionRecord['kind']) || 'short',
    section: (row.section as SavedQuestionRecord['section']) || 'B',
    marks: Number(row.marks || 2),
    sourceTag: (row.source_tag as SavedQuestionRecord['sourceTag']) || 'manual',
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export async function testSupabaseConnection(config: SupabaseConfig): Promise<void> {
  const base = normalizeSupabaseUrl(config.url);
  if (!base || !config.anonKey.trim()) {
    throw new Error('Please enter both Supabase Project URL and Anon Public Key.');
  }
  const res = await fetch(`${base}/rest/v1/saved_papers?select=id&limit=1`, {
    headers: {
      apikey: config.anonKey.trim(),
      Authorization: `Bearer ${config.anonKey.trim()}`,
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Supabase responded ${res.status}: ${body || 'Check table names and anon key.'}`);
  }
}

export async function syncWithSupabase(
  config: SupabaseConfig,
  localPapers: SavedPaperRecord[],
  localQuestions: SavedQuestionRecord[]
): Promise<{
  remotePapers: SavedPaperRecord[];
  remoteQuestions: SavedQuestionRecord[];
  pushedPapers: number;
  pushedQuestions: number;
}> {
  const base = normalizeSupabaseUrl(config.url);
  const headers = buildHeaders(config.anonKey);

  // Push local papers (upsert)
  let pushedPapers = 0;
  if (localPapers.length > 0) {
    const res = await fetch(`${base}/rest/v1/saved_papers?on_conflict=id`, {
      method: 'POST',
      headers,
      body: JSON.stringify(localPapers.map(paperToRow)),
    });
    if (!res.ok) {
      throw new Error(`Failed to upload saved_papers (${res.status}).`);
    }
    pushedPapers = localPapers.length;
  }

  // Push local questions (upsert on fingerprint)
  let pushedQuestions = 0;
  if (localQuestions.length > 0) {
    const res = await fetch(`${base}/rest/v1/question_bank?on_conflict=fingerprint`, {
      method: 'POST',
      headers,
      body: JSON.stringify(localQuestions.map(questionToRow)),
    });
    if (!res.ok) {
      throw new Error(`Failed to upload question_bank (${res.status}).`);
    }
    pushedQuestions = localQuestions.length;
  }

  // Pull merged remote state
  const [papersRes, questionsRes] = await Promise.all([
    fetch(`${base}/rest/v1/saved_papers?select=*&order=updated_at.desc`, {
      headers: { apikey: config.anonKey.trim(), Authorization: `Bearer ${config.anonKey.trim()}` },
    }),
    fetch(`${base}/rest/v1/question_bank?select=*&order=updated_at.desc`, {
      headers: { apikey: config.anonKey.trim(), Authorization: `Bearer ${config.anonKey.trim()}` },
    }),
  ]);

  if (!papersRes.ok || !questionsRes.ok) {
    throw new Error('Failed to fetch updated records from Supabase.');
  }

  const papersJson = (await papersRes.json()) as Record<string, unknown>[];
  const questionsJson = (await questionsRes.json()) as Record<string, unknown>[];

  return {
    remotePapers: papersJson.filter((r) => r.paper).map(rowToPaper),
    remoteQuestions: questionsJson.filter((r) => r.text).map(rowToQuestion),
    pushedPapers,
    pushedQuestions,
  };
}

export async function pushSinglePaperToSupabase(
  config: SupabaseConfig,
  paper: SavedPaperRecord
): Promise<void> {
  if (!config.enabled || !config.url.trim() || !config.anonKey.trim()) return;
  const base = normalizeSupabaseUrl(config.url);
  await fetch(`${base}/rest/v1/saved_papers?on_conflict=id`, {
    method: 'POST',
    headers: buildHeaders(config.anonKey),
    body: JSON.stringify([paperToRow(paper)]),
  });
}

export async function pushSingleQuestionToSupabase(
  config: SupabaseConfig,
  question: SavedQuestionRecord
): Promise<void> {
  if (!config.enabled || !config.url.trim() || !config.anonKey.trim()) return;
  const base = normalizeSupabaseUrl(config.url);
  await fetch(`${base}/rest/v1/question_bank?on_conflict=fingerprint`, {
    method: 'POST',
    headers: buildHeaders(config.anonKey),
    body: JSON.stringify([questionToRow(question)]),
  });
}
