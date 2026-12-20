import DOMPurify from 'dompurify';

const ALLOWED_RICHTEXT_TAGS = [
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'colgroup',
  'col',
  'div',
  'p',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'sub',
  'sup',
  'br',
  'ul',
  'ol',
  'li',
  'code',
  'pre',
];

const ALLOWED_RICHTEXT_ATTRS = ['colspan', 'rowspan', 'align', 'class'];

const KNOWN_HTML_TAG_RE =
  /<\/?(?:table|thead|tbody|tfoot|tr|th|td|caption|colgroup|col|div|p|span|strong|b|em|i|u|sub|sup|br|ul|ol|li|code|pre|script|style|iframe|svg|img|object|embed|form|a)\b/i;

/**
 * Escapes bare math comparison angle brackets (e.g. "x < 5") when input is plain text,
 * while preserving genuine HTML tags and suspicious payloads for DOMPurify to sanitize.
 */
function preserveMathAnglesBeforeSanitize(input: string): string {
  if (!input) return '';
  if (KNOWN_HTML_TAG_RE.test(input)) {
    return input;
  }
  return input.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Sanitizes rendered HTML tables (Accountancy Journal/Ledger/Balance Sheets,
 * Economics comparison tables) and inline-edited HTML blocks via DOMPurify
 * before mounting via dangerouslySetInnerHTML.
 */
export function sanitizeRichHtml(dirty: string): string {
  const prepared = preserveMathAnglesBeforeSanitize(String(dirty ?? ''));
  return DOMPurify.sanitize(prepared, {
    ALLOWED_TAGS: ALLOWED_RICHTEXT_TAGS,
    ALLOWED_ATTR: ALLOWED_RICHTEXT_ATTRS,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'style'],
    ALLOW_DATA_ATTR: false,
  });
}

/**
 * Strips all HTML tags cleanly via DOMPurify for plain-text fields and serialized exports.
 */
export function sanitizePlainText(dirty: string): string {
  const stripped = DOMPurify.sanitize(String(dirty ?? ''), {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
  return stripped.replace(/\u0000/g, '').trim();
}
