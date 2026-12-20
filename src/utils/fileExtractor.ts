import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import type { ReferenceSourceItem } from '../types/exam';
import { validateReferenceFile } from './fileGuardrails';

// Configure pdf.js worker cleanly to matching CDN .mjs worker version (prevents CORS / Vite worker bundling errors)
const PDFJS_VERSION = pdfjsLib.version || '5.4.149';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

export interface ExtractedReferenceResult {
  kind: 'text' | 'image';
  fileName: string;
  wordCount?: number;
  pageCount?: number;
  sizeBytes?: number;
  extractedText?: string;
  attachment?: {
    name: string;
    mimeType: string;
    base64: string;
  };
}

export function createStableId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function countWords(text?: string): number {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(file);
  });
}

async function extractPdfText(file: File): Promise<{ text: string; pageCount: number }> {
  try {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const maxPages = Math.min(pdf.numPages, 40);
    const pages: string[] = [];

    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      const pageText = strings.join(' ').replace(/\s+/g, ' ').trim();
      if (pageText) pages.push(pageText);
    }

    return {
      text: pages.join('\n\n'),
      pageCount: pdf.numPages,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (/password/i.test(msg)) {
      throw new Error('This PDF is password-protected. Please unlock it first or copy-paste the chapter text.');
    }
    throw new Error(
      'Unable to read this PDF in-browser. Try pasting the chapter text directly or uploading a clearer PDF.'
    );
  }
}

export async function extractReferenceFile(file: File): Promise<ExtractedReferenceResult> {
  validateReferenceFile(file);
  const lower = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();

  // Image files (.jpg, .jpeg, .png, .webp) -> pass as attachment for Gemini Vision
  if (
    mime.startsWith('image/') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp')
  ) {
    const base64 = await readFileAsBase64(file);
    return {
      kind: 'image',
      fileName: file.name,
      sizeBytes: file.size,
      attachment: {
        name: file.name,
        mimeType: mime || 'image/jpeg',
        base64,
      },
    };
  }

  // Plain text (.txt / .md)
  if (mime === 'text/plain' || mime === 'text/markdown' || lower.endsWith('.txt') || lower.endsWith('.md')) {
    const raw = await file.text();
    const cleaned = raw.trim();
    if (!cleaned) throw new Error(`"${file.name}" appears to be empty.`);
    return {
      kind: 'text',
      fileName: file.name,
      sizeBytes: file.size,
      wordCount: countWords(cleaned),
      extractedText: cleaned,
    };
  }

  // Word document (.docx)
  if (
    lower.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    const cleaned = (res.value || '').replace(/\r?\n{3,}/g, '\n\n').trim();
    if (!cleaned) {
      throw new Error(`Could not extract readable text from "${file.name}".`);
    }
    return {
      kind: 'text',
      fileName: file.name,
      sizeBytes: file.size,
      wordCount: countWords(cleaned),
      extractedText: cleaned,
    };
  }

  // PDF document (.pdf)
  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    const { text, pageCount } = await extractPdfText(file);
    const cleaned = text.trim();
    if (cleaned.length > 30) {
      const base64 = await readFileAsBase64(file);
      return {
        kind: 'text',
        fileName: file.name,
        sizeBytes: file.size,
        wordCount: countWords(cleaned),
        extractedText: cleaned,
        pageCount,
        attachment:
          file.size <= 10 * 1024 * 1024
            ? { name: file.name, mimeType: 'application/pdf', base64 }
            : undefined,
      };
    }
    // Scanned PDF with no embedded text layer -> attach for Gemini Vision / Document reading
    const base64 = await readFileAsBase64(file);
    return {
      kind: 'image',
      fileName: file.name,
      sizeBytes: file.size,
      pageCount,
      attachment: {
        name: file.name,
        mimeType: 'application/pdf',
        base64,
      },
    };
  }

  throw new Error('Unsupported file format. Please upload .pdf, .docx, .txt, .md, .jpg, .png, or .webp.');
}

export function extractedResultToSourceItem(res: ExtractedReferenceResult): ReferenceSourceItem {
  return {
    id: createStableId('ref'),
    kind: res.kind === 'image' ? 'file_image' : 'file_text',
    name: res.fileName,
    wordCount: res.wordCount ?? countWords(res.extractedText),
    pageCount: res.pageCount,
    sizeBytes: res.sizeBytes,
    extractedText: res.extractedText,
    attachment: res.attachment,
  };
}

export function mergeReferenceSources(
  sources: ReferenceSourceItem[],
  manualText = '',
  maxChars = 28000
): {
  combinedText: string;
  attachments: Array<{ name: string; mimeType: string; base64: string }>;
  totalWords: number;
} {
  const textParts: string[] = [];
  const attachments: Array<{ name: string; mimeType: string; base64: string }> = [];

  for (const src of sources) {
    if (src.extractedText && src.extractedText.trim()) {
      const label = src.kind === 'url' ? `Web Link: ${src.name}` : `File: ${src.name}`;
      textParts.push(`--- ${label} ---\n${src.extractedText.trim()}`);
    }
    if (src.attachment && src.attachment.base64) {
      attachments.push(src.attachment);
    }
  }

  if (manualText && manualText.trim()) {
    textParts.push(`--- Additional Teacher Notes ---\n${manualText.trim()}`);
  }

  const combinedText = textParts.join('\n\n').slice(0, maxChars);
  return {
    combinedText,
    attachments,
    totalWords: countWords(combinedText),
  };
}
