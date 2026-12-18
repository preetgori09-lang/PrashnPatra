import type { AISettings } from '../types/exam';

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
  if (!file.type.startsWith('image/') && !/\.(?:jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    throw new Error('Please choose a valid photo (.jpg, .png, or .webp).');
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Image is larger than 25 MB. Please choose a smaller photo.');
  }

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
  base64: string;
  mimeType: string;
  dateFormatted: string;
  dayLabel: string;
  timetableRows: Array<{ lecture: number; subject: string }>;
  aiSettings: AISettings;
}): Promise<ScanHandwrittenResult> {
  const { base64, mimeType, dateFormatted, dayLabel, timetableRows, aiSettings } = params;

  const res = await fetch('/api/ai/scan-daily-update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: aiSettings.provider,
      apiKey: aiSettings.apiKey,
      baseUrl: aiSettings.baseUrl,
      model:
        aiSettings.provider === 'gemini'
          ? aiSettings.model || 'gemini-2.5-flash'
          : aiSettings.model,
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
      topic: sanitizeScannedCell(found?.topic),
      classwork: sanitizeScannedCell(found?.classwork),
      practiceWork: sanitizeScannedCell(found?.practiceWork),
    };
  });

  return { rows: normalized, engine: 'ai' };
}
