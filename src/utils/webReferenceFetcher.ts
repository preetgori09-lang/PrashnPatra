function cleanExtractedWebText(raw: string): string {
  return raw
    .replace(/^Title:.*$/gm, '')
    .replace(/^URL Source:.*$/gm, '')
    .replace(/^Markdown Content:\s*/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // Strip markdown image tags
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Convert [text](url) -> text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\r?\n{3,}/g, '\n\n')
    .trim();
}

export async function fetchReferenceFromUrl(rawUrl: string): Promise<{
  text: string;
  sourceUrl: string;
  via: string;
}> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Please paste an eBook, NCERT, or article URL first.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    throw new Error('Please enter a valid web URL (e.g., https://ncert.nic.in/...).');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const normalizedUrl = parsed.toString();

  // 1. Primary path: server-side clean reader proxy (no browser CORS restrictions)
  try {
    const res = await fetch('/api/fetch-reference', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: normalizedUrl }),
    });
    const data = (await res.json()) as { text?: string; via?: string; error?: string };
    if (res.ok && data.text && data.text.trim().length > 40) {
      return {
        text: cleanExtractedWebText(data.text).slice(0, 24000),
        sourceUrl: normalizedUrl,
        via: data.via || 'server',
      };
    }
    if (!res.ok && data.error && res.status === 400) {
      throw new Error(data.error);
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('URL')) {
      throw err;
    }
  }

  // 2. Client fallback via CORS-friendly Jina reader endpoints
  const readerCandidates = [
    `https://r.jina.ai/${normalizedUrl}`,
    `https://jina.ai/${encodeURIComponent(normalizedUrl)}`,
  ];

  for (const readerUrl of readerCandidates) {
    try {
      const res = await fetch(readerUrl, {
        headers: { Accept: 'text/plain, text/markdown' },
      });
      if (res.ok) {
        const body = await res.text();
        const cleaned = cleanExtractedWebText(body);
        if (cleaned.length > 40) {
          return {
            text: cleaned.slice(0, 24000),
            sourceUrl: normalizedUrl,
            via: 'jina-reader',
          };
        }
      }
    } catch {
      // Try next fallback
    }
  }

  throw new Error(
    'Could not extract readable chapter text from this link. The site may require login or block automated readers—try downloading as PDF or pasting the text directly.'
  );
}
