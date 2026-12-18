import type { AISettings } from '../types/exam';

export interface ScannedLectureRow {
  lecture: number;
  topic: string;
  classwork: string;
  practiceWork: string;
}

export interface ScanHandwrittenResult {
  rows: ScannedLectureRow[];
  engine: 'ai' | 'ocr';
  rawText?: string;
}

const KNOWN_SUBJECT_TOKENS = [
  's.s',
  'ss',
  'maths',
  'math',
  'hindi',
  'english',
  'marathi',
  'sanskrit',
  'skt',
  'jd/skt',
  'physics',
  'chemistry',
  'biology',
  'sci lab',
  'scilab',
  'science',
  'kb',
  'rb',
  'pe',
  'p.e',
  'cs',
  'ls',
  'ml',
  'dmdr',
  'art',
];

function stripKnownSubjectPrefix(line: string, expectedSubject: string): string {
  let cleaned = line.trim();
  // Remove leading lecture number markers like "1.", "1)", "1 -", "Lec 1"
  cleaned = cleaned.replace(/^(?:lec(?:ture)?\s*)?[1-8]\s*[.):\-–—]?\s*/i, '').trim();

  if (expectedSubject && expectedSubject !== '—') {
    const esc = expectedSubject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`^${esc}\\b\\s*[:\\-–—|]?\\s*`, 'i'), '').trim();
  }

  for (const tok of KNOWN_SUBJECT_TOKENS) {
    const esc = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const next = cleaned.replace(new RegExp(`^${esc}\\b\\s*[:\\-–—|]?\\s*`, 'i'), '').trim();
    if (next !== cleaned) {
      cleaned = next;
      break;
    }
  }

  return cleaned;
}

function splitRowIntoColumns(text: string): {
  topic: string;
  classwork: string;
  practiceWork: string;
} {
  const normalized = text.trim();
  if (!normalized || normalized === '-' || normalized === '—') {
    return { topic: '—', classwork: '—', practiceWork: '—' };
  }

  // Try explicit column delimiters first (pipes, tabs, multiple spaces, or double slashes)
  const parts = normalized
    .split(/\s*\|\s*|\t+|\s{3,}|\s*\/\/\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    return {
      topic: parts[0] || '—',
      classwork: parts[1] || '—',
      practiceWork: parts.slice(2).join(', ') || '—',
    };
  }
  if (parts.length === 2) {
    return {
      topic: parts[0] || '—',
      classwork: parts[1] || '—',
      practiceWork: '—',
    };
  }

  // Look for common HW / PW markers inside single-line OCR output
  const hwMatch = normalized.match(/\b(?:hw|h\.w\.?|pw|p\.w\.?|practice\s*work)\s*[:\-–]?\s*(.+)$/i);
  const cwMatch = normalized.match(/\b(?:cw|c\.w\.?|classwork|activity)\s*[:\-–]?\s*(.+)$/i);

  if (hwMatch && hwMatch.index !== undefined) {
    const beforeHw = normalized.slice(0, hwMatch.index).trim();
    const hwText = hwMatch[1].trim() || '—';
    if (cwMatch && cwMatch.index !== undefined && cwMatch.index < hwMatch.index) {
      const topicPart = normalized.slice(0, cwMatch.index).trim() || '—';
      const cwPart = normalized.slice(cwMatch.index, hwMatch.index).replace(/^(?:cw|c\.w\.?|classwork|activity)\s*[:\-–]?\s*/i, '').trim() || '—';
      return { topic: topicPart, classwork: cwPart, practiceWork: hwText };
    }
    return {
      topic: beforeHw || '—',
      classwork: '—',
      practiceWork: hwText,
    };
  }

  // Comma or semicolon fallback if two clear phrases exist
  const semi = normalized.split(/\s*[;]\s*/).filter(Boolean);
  if (semi.length >= 2) {
    return {
      topic: semi[0],
      classwork: semi[1],
      practiceWork: semi[2] || '—',
    };
  }

  return {
    topic: normalized,
    classwork: '—',
    practiceWork: '—',
  };
}

function mapOcrTextToLectures(
  rawText: string,
  timetableRows: Array<{ lecture: number; subject: string }>
): ScannedLectureRow[] {
  const headerNoise = /^(?:class\s+vii|daily\s+class\s+updates|date\s*:|day\s*:|lectures\b|subject\b|topic\b|classwork|practice\s*work)/i;
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 2 && !headerNoise.test(l));

  const byLecture = new Map<number, string>();
  const unnumbered: string[] = [];

  for (const line of lines) {
    const numMatch = line.match(/^(?:lec(?:ture)?\s*)?([1-8])(?:\s*[.):\-–—]|\s+)(.+)$/i);
    if (numMatch) {
      const lec = Number(numMatch[1]);
      if (lec >= 1 && lec <= 8 && !byLecture.has(lec)) {
        byLecture.set(lec, numMatch[2].trim());
        continue;
      }
    }
    unnumbered.push(line);
  }

  let unnumberedCursor = 0;
  return Array.from({ length: 8 }, (_, idx) => {
    const lecture = idx + 1;
    const expectedSubj = timetableRows.find((r) => r.lecture === lecture)?.subject || '';
    const matchedLine =
      byLecture.get(lecture) ??
      (unnumberedCursor < unnumbered.length ? unnumbered[unnumberedCursor++] : '');

    if (!matchedLine) {
      return { lecture, topic: '—', classwork: '—', practiceWork: '—' };
    }

    const stripped = stripKnownSubjectPrefix(matchedLine, expectedSubj);
    const cols = splitRowIntoColumns(stripped);
    return {
      lecture,
      ...cols,
    };
  });
}

export function readFileAsDataUrl(file: File): Promise<{
  dataUrl: string;
  base64: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('Image is larger than 12 MB. Please choose a smaller photo.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({
        dataUrl,
        base64,
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.onerror = () => reject(new Error('Unable to read the uploaded photo.'));
    reader.readAsDataURL(file);
  });
}

export async function scanHandwrittenDailyUpdate(params: {
  imageDataUrl: string;
  base64: string;
  mimeType: string;
  dateFormatted: string;
  dayLabel: string;
  timetableRows: Array<{ lecture: number; subject: string }>;
  aiSettings: AISettings;
  hasServerGeminiKey: boolean;
  forceOfflineOcr?: boolean;
  onOcrProgress?: (progressPct: number) => void;
}): Promise<ScanHandwrittenResult> {
  const {
    imageDataUrl,
    base64,
    mimeType,
    dateFormatted,
    dayLabel,
    timetableRows,
    aiSettings,
    hasServerGeminiKey,
    forceOfflineOcr = false,
    onOcrProgress,
  } = params;

  const hasAiKey = Boolean(aiSettings.apiKey.trim()) || hasServerGeminiKey;

  if (hasAiKey && !forceOfflineOcr) {
    const res = await fetch('/api/ai/scan-daily-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: aiSettings.provider,
        apiKey: aiSettings.apiKey,
        baseUrl: aiSettings.baseUrl,
        model: aiSettings.provider === 'gemini' ? aiSettings.model || 'gemini-2.5-flash' : aiSettings.model,
        dateFormatted,
        dayLabel,
        timetableRows,
        attachment: { mimeType, base64 },
      }),
    });

    const data = (await res.json()) as {
      rows?: Partial<ScannedLectureRow>[];
      error?: string;
    };

    if (!res.ok || data.error) {
      throw new Error(data.error || `Handwriting scan failed (${res.status}).`);
    }

    const rawRows = Array.isArray(data.rows) ? data.rows : [];
    const normalized: ScannedLectureRow[] = Array.from({ length: 8 }, (_, idx) => {
      const lecture = idx + 1;
      const found = rawRows.find((r) => Number(r.lecture) === lecture) || rawRows[idx];
      return {
        lecture,
        topic: String(found?.topic || '').trim() || '—',
        classwork: String(found?.classwork || '').trim() || '—',
        practiceWork: String(found?.practiceWork || '').trim() || '—',
      };
    });

    return { rows: normalized, engine: 'ai' };
  }

  // Zero-Key Offline Fallback via client-side tesseract.js OCR
  const Tesseract = await import('tesseract.js');
  const ocrResult = await Tesseract.recognize(imageDataUrl, 'eng', {
    logger: (msg) => {
      if (msg.status === 'recognizing text' && typeof msg.progress === 'number' && onOcrProgress) {
        onOcrProgress(Math.round(msg.progress * 100));
      }
    },
  });

  const rawText = ocrResult?.data?.text || '';
  const rows = mapOcrTextToLectures(rawText, timetableRows);
  return { rows, engine: 'ocr', rawText };
}
