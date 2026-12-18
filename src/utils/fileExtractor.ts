import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Configure pdf.js worker cleanly to matching CDN .mjs worker version (prevents CORS / Vite worker bundling errors)
const PDFJS_VERSION = pdfjsLib.version || '5.4.149';
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;

export interface ExtractedReferenceResult {
  kind: 'text' | 'image';
  fileName: string;
  extractedText?: string;
  pageCount?: number;
  attachment?: {
    name: string;
    mimeType: string;
    base64: string;
  };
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
  const lower = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();

  // Image files (.jpg, .jpeg, .png, .webp) -> pass as attachment for Gemini Vision in AI Mode
  if (
    mime.startsWith('image/') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp')
  ) {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Image file is larger than 10 MB. Please upload a smaller textbook page image.');
    }
    const base64 = await readFileAsBase64(file);
    return {
      kind: 'image',
      fileName: file.name,
      attachment: {
        name: file.name,
        mimeType: mime || 'image/jpeg',
        base64,
      },
    };
  }

  // Plain text (.txt)
  if (mime === 'text/plain' || lower.endsWith('.txt') || lower.endsWith('.md')) {
    const raw = await file.text();
    const cleaned = raw.trim();
    if (!cleaned) throw new Error('The uploaded text file appears to be empty.');
    return {
      kind: 'text',
      fileName: file.name,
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
      throw new Error('Could not extract readable text from this .docx file.');
    }
    return {
      kind: 'text',
      fileName: file.name,
      extractedText: cleaned,
    };
  }

  // PDF document (.pdf)
  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    const { text, pageCount } = await extractPdfText(file);
    if (text.trim().length > 30) {
      const base64 = await readFileAsBase64(file);
      return {
        kind: 'text',
        fileName: file.name,
        extractedText: text,
        pageCount,
        attachment:
          file.size <= 10 * 1024 * 1024
            ? { name: file.name, mimeType: 'application/pdf', base64 }
            : undefined,
      };
    }
    // Scanned PDF with no embedded text layer -> still attach for AI Mode if under 10MB
    const base64 = await readFileAsBase64(file);
    return {
      kind: 'image',
      fileName: file.name,
      pageCount,
      attachment: {
        name: file.name,
        mimeType: 'application/pdf',
        base64,
      },
    };
  }

  throw new Error('Unsupported file format. Please upload .pdf, .docx, .txt, .jpg, .png, or .webp.');
}
