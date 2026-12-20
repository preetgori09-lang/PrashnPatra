import { countWords } from './fileExtractor';

const BLOCKED_OR_LOGIN_PATTERNS = [
  /please\s+sign\s+in/i,
  /log\s*in\s+to\s+continue/i,
  /enable\s+javascript\s+and\s+cookies/i,
  /checking\s+your\s+browser/i,
  /attention\s+required!\s*\|\s*cloudflare/i,
  /access\s+denied/i,
  /403\s+forbidden/i,
  /verify\s+you\s+are\s+human/i,
  /captcha/i,
];

function looksBlockedOrLoginWalled(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 40) return true;
  if (trimmed.length < 900) {
    return BLOCKED_OR_LOGIN_PATTERNS.some((re) => re.test(trimmed));
  }
  return false;
}

function cleanExtractedWebText(raw: string): string {
  return raw
    .replace(/^Title:.*$/gm, '')
    .replace(/^URL Source:.*$/gm, '')
    .replace(/^Markdown Content:\s*/gm, '')
    .replace(/^Published Time:.*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // Strip markdown image tags
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Convert [text](url) -> text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\r?\n{3,}/g, '\n\n')
    .trim();
}

function htmlToCleanText(html: string): string {
  // Parse safely using inert DOMParser (never executes scripts or touches live document DOM)
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Remove non-content elements
  const junkSelectors = [
    'script',
    'style',
    'noscript',
    'svg',
    'iframe',
    'object',
    'embed',
    'nav',
    'footer',
    'aside',
    'header',
    'form',
    'button',
    'input',
    'select',
    'textarea',
    '[aria-hidden="true"]',
  ];
  for (const sel of junkSelectors) {
    doc.querySelectorAll(sel).forEach((el) => el.remove());
  }

  const root = doc.querySelector('article') || doc.querySelector('main') || doc.body;
  const rawText = root?.textContent || '';
  return rawText
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\r?\n\s*\r?\n+/g, '\n\n')
    .trim();
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 11000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export function normalizeWebUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Please paste an eBook, NCERT, or article link first.');
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error('Please enter a valid web link (for example: ncert.nic.in or https://en.wikipedia.org/...).');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// web links are supported.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host.includes('.')) {
    throw new Error('Please enter a complete web address (e.g., https://ncert.nic.in/...).');
  }

  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local')
  ) {
    throw new Error('Local or private network links cannot be imported.');
  }

  return parsed.toString();
}

export async function fetchReferenceFromUrl(rawUrl: string): Promise<{
  text: string;
  sourceUrl: string;
  label: string;
  wordCount: number;
  via: string;
}> {
  const cleanUrl = normalizeWebUrl(rawUrl);
  const parsed = new URL(cleanUrl);
  const pathTail = parsed.pathname.split('/').filter(Boolean).pop() || '';
  const shortLabel = pathTail
    ? `${parsed.hostname}/${pathTail.slice(0, 22)}${pathTail.length > 22 ? '…' : ''}`
    : parsed.hostname;

  // Attempt 1: Jina Reader (CORS-safe Markdown/text extraction)
  const jinaEndpoints = [
    `https://r.jina.ai/${cleanUrl}`,
    `https://r.jina.ai/${encodeURIComponent(cleanUrl)}`,
  ];

  for (const endpoint of jinaEndpoints) {
    try {
      const res = await fetchWithTimeout(endpoint, {
        headers: { Accept: 'text/plain, text/markdown' },
      });
      if (res.ok) {
        const body = await res.text();
        const cleaned = cleanExtractedWebText(body);
        if (!looksBlockedOrLoginWalled(cleaned)) {
          const text = cleaned.slice(0, 24000);
          return {
            text,
            sourceUrl: cleanUrl,
            label: shortLabel,
            wordCount: countWords(text),
            via: 'jina-reader',
          };
        }
      }
    } catch {
      // Fall through to next CORS-safe fallback
    }
  }

  // Attempt 2: AllOrigins CORS proxy + safe inert DOMParser HTML-to-text extraction
  try {
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(cleanUrl)}`;
    const res = await fetchWithTimeout(proxyUrl, {
      headers: { Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8' },
    });
    if (res.ok) {
      const rawBody = await res.text();
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const extracted = contentType.includes('text/plain')
        ? rawBody.trim()
        : /<html|<body|<p|<div|<article/i.test(rawBody)
          ? htmlToCleanText(rawBody)
          : cleanExtractedWebText(rawBody);

      if (!looksBlockedOrLoginWalled(extracted)) {
        const text = extracted.slice(0, 24000);
        return {
          text,
          sourceUrl: cleanUrl,
          label: shortLabel,
          wordCount: countWords(text),
          via: 'allorigins-dom',
        };
      }
    }
  } catch {
    // Fall through to friendly user message
  }

  throw new Error(
    `Could not import "${parsed.hostname}". That site appears login-walled, blocks automated readers, or returned no readable text—try saving it as a PDF or pasting the text directly.`
  );
}
