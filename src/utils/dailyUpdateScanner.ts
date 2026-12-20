import type { AISettings } from '../types/exam';
import { validateHandwrittenPhotoFile } from './fileGuardrails';
import { callGeminiDirect, DAILY_UPDATE_SCAN_SCHEMA, type GeminiAttachment } from './geminiDirect';

export interface ScannedLectureRow {
  lecture: number;
  topic: string;
  classwork: string;
  practiceWork: string;
}

export interface ScanHandwrittenResult {
  rows: ScannedLectureRow[];
  engine: 'ai';
}

export interface PreparedHandwrittenImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
  width: number;
  height: number;
}

const MAX_SCAN_WIDTH = 1600;
const SCAN_JPEG_QUALITY = 0.88;

function sanitizeScannedCell(value: unknown): string {
  const raw = String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!raw) return '—';
  if (/^[-–—_.]+$/.test(raw)) return '—';
  if (/^(?:n\/?a|nil|none|blank|empty)$/i.test(raw)) return '—';
  return raw;
}

async function decodeImageWithExifOrientation(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      try {
        const bitmap = await createImageBitmap(file);
        return {
          width: bitmap.width,
          height: bitmap.height,
          draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
          cleanup: () => bitmap.close(),
        };
      } catch {
        // Fall through to HTMLImageElement loader
      }
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode the uploaded photo.'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Resizes an uploaded camera photo on an offscreen canvas (max width 1600px,
 * JPEG quality 0.88, honoring EXIF orientation) so uploads are fast and sharp.
 */
export async function prepareHandwrittenImage(file: File): Promise<PreparedHandwrittenImage> {
  validateHandwrittenPhotoFile(file);

  const decoded = await decodeImageWithExifOrientation(file);
  try {
    const srcW = Math.max(1, decoded.width);
    const srcH = Math.max(1, decoded.height);
    const scale = srcW > MAX_SCAN_WIDTH ? MAX_SCAN_WIDTH / srcW : 1;
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image processing.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    decoded.draw(ctx, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', SCAN_JPEG_QUALITY);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

    return {
      dataUrl,
      base64,
      mimeType: 'image/jpeg',
      width: targetW,
      height: targetH,
    };
  } finally {
    decoded.cleanup();
  }
}

export async function scanHandwrittenDailyUpdate(params: {
  attachments: GeminiAttachment[];
  referenceText?: string;
  dateFormatted: string;
  dayLabel: string;
  timetableRows: Array<{ lecture: number; subject: string }>;
  aiSettings: AISettings;
}): Promise<ScanHandwrittenResult> {
  const { attachments, referenceText, dateFormatted, dayLabel, timetableRows, aiSettings } = params;

  const scheduleList = timetableRows
    .map((r) => `Lecture ${r.lecture}: ${r.subject || '—'}`)
    .join('\n');

  const systemInstruction = `You are an expert Indian school academic assistant transcribing one or more handwritten "Daily Class Updates" register pages or notes into clean structured JSON.
Read the rows corresponding to Lectures 1 through 8 across ALL attached pages/documents and merge them accurately. Use the provided subject list to align each row accurately. If a cell is empty, crossed out, or has a dash, output '—'. Never output random symbols or unreadable characters; if a word is unclear, infer the closest valid academic/textbook term for that subject.`;

  const prompt = `Read ALL attached Daily Class Updates photos/documents (${attachments.length} attachment${attachments.length === 1 ? '' : 's'}) for ${dayLabel ? `${dayLabel}, ` : ''}${dateFormatted || 'Today'}.

Expected Timetable for Lectures 1 to 8:
${scheduleList}
${referenceText && referenceText.trim() ? `\nExtracted Text / Notes from Uploaded Documents:\n"""\n${referenceText.trim().slice(0, 14000)}\n"""\n` : ''}
Instructions:
1. Combine information across all attached register pages and extracted text for Lectures 1 through 8.
2. Use the provided subject list above (Lecture 1–8) to align each row accurately, even if the handwritten column lines are slanted or split across two pages.
3. For each Lecture 1 to 8, extract:
   - lecture: integer 1 to 8
   - topic: TOPIC text (or "—" if empty, crossed out, or dashed)
   - classwork: CLASSWORK / ACTIVITIES text (or "—" if empty, crossed out, or dashed)
   - practiceWork: PRACTICE WORK / HW text (or "—" if empty, crossed out, or dashed)
4. If a cell is empty, crossed out, or has a dash, output '—'.`;

  const parsed = await callGeminiDirect<
    { rows?: Partial<ScannedLectureRow>[] } | Partial<ScannedLectureRow>[]
  >(prompt, null, {
    systemInstruction,
    attachments,
    responseSchema: DAILY_UPDATE_SCAN_SCHEMA,
    temperature: 0.1,
    aiSettings,
  });

  const rawRows = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.rows)
      ? parsed.rows
      : [];

  const normalized: ScannedLectureRow[] = Array.from({ length: 8 }, (_, idx) => {
    const lecture = idx + 1;
    const found = rawRows.find((r) => Number(r.lecture) === lecture) || rawRows[idx];
    return {
      lecture,
      topic: sanitizeScannedCell(found?.topic),
      classwork: sanitizeScannedCell(found?.classwork),
      practiceWork: sanitizeScannedCell(found?.practiceWork),
    };
  });

  return { rows: normalized, engine: 'ai' };
}
