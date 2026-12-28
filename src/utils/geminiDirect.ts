import type { AISettings } from '../types/exam';

export const AI_SETTINGS_STORAGE_KEY = 'prashnapatra_ai_settings_v1';
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
export const GEMINI_KEY_SETUP_URL = 'https://aistudio.google.com/app/apikey';

export interface GeminiAttachment {
  name?: string;
  mimeType: string;
  base64: string;
}

export class MissingGeminiKeyError extends Error {
  readonly code: 'MISSING_API_KEY' | 'POOL_EXHAUSTED';

  constructor(
    message = 'No active Gemini API key is available right now. Falling back to the built-in offline CBSE bank.',
    code: 'MISSING_API_KEY' | 'POOL_EXHAUSTED' = 'MISSING_API_KEY'
  ) {
    super(message);
    this.name = 'MissingGeminiKeyError';
    this.code = code;
  }
}

export function isMissingGeminiKeyError(err: unknown): boolean {
  if (err instanceof MissingGeminiKeyError) return true;
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: string }).code;
    return code === 'MISSING_API_KEY' || code === 'POOL_EXHAUSTED';
  }
  return false;
}

const TABLE_SCHEMA = {
  type: 'object',
  properties: {
    caption: { type: 'string' },
    headers: { type: 'array', items: { type: 'string' } },
    rows: {
      type: 'array',
      items: { type: 'array', items: { type: 'string' } },
    },
  },
  required: ['headers', 'rows'],
};

export const QUESTION_LIST_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          section: { type: 'string', description: 'One of A, B, C, D' },
          kind: {
            type: 'string',
            description:
              'One of mcq, assertion_reason, fill_blank, true_false, short, case_study, long',
          },
          marks: { type: 'number' },
          text: { type: 'string' },
          textSecondary: { type: 'string' },
          tableData: TABLE_SCHEMA,
          options: { type: 'array', items: { type: 'string' } },
          optionsSecondary: { type: 'array', items: { type: 'string' } },
          orText: { type: 'string' },
          orTextSecondary: { type: 'string' },
          orTableData: TABLE_SCHEMA,
          answer: { type: 'string' },
          answerSecondary: { type: 'string' },
          answerTableData: TABLE_SCHEMA,
          orAnswer: { type: 'string' },
          markingScheme: { type: 'array', items: { type: 'string' } },
          tags: { type: 'array', items: { type: 'string' } },
        },
        required: ['section', 'kind', 'marks', 'text', 'answer'],
      },
    },
  },
  required: ['questions'],
};

export const DAILY_UPDATE_SCAN_SCHEMA = {
  type: 'object',
  properties: {
    rows: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lecture: { type: 'integer', description: 'Lecture number from 1 to 8' },
          topic: { type: 'string', description: 'Topic taught, or "—" if dashed or blank' },
          classwork: { type: 'string', description: 'Classwork/activities, or "—" if dashed or blank' },
          practiceWork: { type: 'string', description: 'Practice work / homework, or "—" if dashed or blank' },
        },
        required: ['lecture', 'topic', 'classwork', 'practiceWork'],
      },
    },
  },
  required: ['rows'],
};

export interface GeminiDirectOptions {
  systemInstruction?: string;
  mimeType?: string;
  attachments?: GeminiAttachment[];
  responseSchema?: Record<string, unknown>;
  temperature?: number;
  aiSettings?: AISettings;
}

function readStoredAiSettings(): AISettings {
  const fallback: AISettings = {
    provider: 'gemini',
    apiKey: '',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: DEFAULT_GEMINI_MODEL,
  };
  try {
    const raw = localStorage.getItem(AI_SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<AISettings>) };
  } catch {
    return fallback;
  }
}

const RESTING_KEYS_STORAGE_KEY = 'prashnapatra_resting_gemini_keys_v1';
let nextKeyCursor = 0;

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Lightweight non-reversible fingerprint so raw API keys are never duplicated into resting storage. */
function fingerprintKey(key: string): string {
  let hash = 5381;
  for (let i = 0; i < key.length; i += 1) {
    hash = ((hash << 5) + hash) ^ key.charCodeAt(i);
  }
  return `k_${(hash >>> 0).toString(16)}`;
}

function readRestingKeyHashes(): Set<string> {
  try {
    const raw = localStorage.getItem(RESTING_KEYS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as { date?: string; hashes?: string[] };
    if (parsed.date !== getTodayDateKey() || !Array.isArray(parsed.hashes)) {
      localStorage.removeItem(RESTING_KEYS_STORAGE_KEY);
      return new Set();
    }
    return new Set(parsed.hashes.filter((h): h is string => typeof h === 'string'));
  } catch {
    return new Set();
  }
}

function markKeyRestingToday(key: string): void {
  const hashes = readRestingKeyHashes();
  hashes.add(fingerprintKey(key));
  try {
    localStorage.setItem(
      RESTING_KEYS_STORAGE_KEY,
      JSON.stringify({
        date: getTodayDateKey(),
        hashes: Array.from(hashes),
      })
    );
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('prashnapatra:key-pool-updated'));
    }
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function parseKeyList(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  return raw
    .split(/[,\n]+/)
    .map((part) => part.trim().replace(/^["']+|["']+$/g, ''))
    .filter((k) => k.length > 0);
}

/** Reads comma-separated VITE_GEMINI_KEYS and single VITE_GEMINI_API_KEY (deduped). */
export function getEnvGeminiKeyPool(): string[] {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const combined = [...parseKeyList(env?.VITE_GEMINI_KEYS), ...parseKeyList(env?.VITE_GEMINI_API_KEY)];
  return Array.from(new Set(combined));
}

export function getEnvGeminiKey(): string {
  const activeEnv = getEnvGeminiKeyPool().filter((k) => !readRestingKeyHashes().has(fingerprintKey(k)));
  return activeEnv[0] || getEnvGeminiKeyPool()[0] || '';
}

/** Full ordered Gemini key pool: optional personal key in Settings first, then env free key pool. */
export function getGeminiKeyPool(aiSettings?: AISettings): string[] {
  const settings = aiSettings ?? readStoredAiSettings();
  const userKey = (settings.apiKey || '').trim();
  const envKeys = getEnvGeminiKeyPool();
  const merged: string[] = [];
  if (userKey && (settings.provider || 'gemini') === 'gemini') {
    merged.push(userKey);
  }
  for (const k of envKeys) {
    if (!merged.includes(k)) merged.push(k);
  }
  return merged;
}

export function getActiveGeminiKeys(aiSettings?: AISettings): string[] {
  const resting = readRestingKeyHashes();
  return getGeminiKeyPool(aiSettings).filter((k) => !resting.has(fingerprintKey(k)));
}

export interface GeminiPoolStatus {
  totalKeys: number;
  activeKeys: number;
  restingKeys: number;
  hasPersonalKey: boolean;
  usingOfflineFallback: boolean;
}

export function getGeminiPoolStatus(aiSettings?: AISettings): GeminiPoolStatus {
  const settings = aiSettings ?? readStoredAiSettings();
  const hasPersonalKey = Boolean((settings.apiKey || '').trim());
  if ((settings.provider || 'gemini') === 'openai') {
    return {
      totalKeys: hasPersonalKey ? 1 : 0,
      activeKeys: hasPersonalKey ? 1 : 0,
      restingKeys: 0,
      hasPersonalKey,
      usingOfflineFallback: !hasPersonalKey,
    };
  }
  const pool = getGeminiKeyPool(settings);
  const resting = readRestingKeyHashes();
  const activeCount = pool.filter((k) => !resting.has(fingerprintKey(k))).length;
  return {
    totalKeys: pool.length,
    activeKeys: activeCount,
    restingKeys: Math.max(0, pool.length - activeCount),
    hasPersonalKey,
    usingOfflineFallback: activeCount === 0,
  };
}

export function getConfiguredApiKey(aiSettings?: AISettings): string {
  const settings = aiSettings ?? readStoredAiSettings();
  if ((settings.provider || 'gemini') === 'openai') {
    return (settings.apiKey || '').trim();
  }
  return getActiveGeminiKeys(settings)[0] || '';
}

export function hasConfiguredGeminiKey(aiSettings?: AISettings): boolean {
  return Boolean(getConfiguredApiKey(aiSettings));
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const firstBracket = trimmed.indexOf('[');
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    const lastBracket = trimmed.lastIndexOf(']');
    if (lastBracket > firstBracket) {
      return trimmed.slice(firstBracket, lastBracket + 1);
    }
  }
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function parseJsonSafely<T>(rawText: string, contextLabel: string): T {
  try {
    return JSON.parse(rawText) as T;
  } catch {
    const preview = rawText.trim().slice(0, 140) || 'Empty response';
    throw new Error(`${contextLabel} returned non-JSON response: ${preview}`);
  }
}

function extractErrorMessage(rawText: string, status: number, providerLabel: string): string {
  try {
    const parsed = JSON.parse(rawText) as {
      error?: { message?: string } | string;
      message?: string;
    };
    const msg =
      typeof parsed.error === 'string'
        ? parsed.error
        : parsed.error?.message || parsed.message;
    if (msg) {
      if (status === 400 && /api key/i.test(msg)) {
        return 'Invalid Gemini API key. Please check your key in Settings and try again.';
      }
      if (status === 429) {
        return 'Gemini rate limit reached. Wait a moment and try again.';
      }
      return `${providerLabel} (${status}): ${msg}`;
    }
  } catch {
    // Non-JSON error body (e.g. HTML/text)
  }
  const cleanPreview = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220);
  return `${providerLabel} returned HTTP ${status}${cleanPreview ? `: ${cleanPreview}` : '.'}`;
}

function stripBase64DataUrl(
  input: string,
  explicitMimeType?: string
): { cleanBase64: string; mimeType: string } {
  const trimmed = input.trim();
  const dataUrlMatch = trimmed.match(/^data:([^;]+);base64,(.*)$/i);
  if (dataUrlMatch) {
    return {
      mimeType: explicitMimeType || dataUrlMatch[1] || 'image/jpeg',
      cleanBase64: dataUrlMatch[2].trim(),
    };
  }
  const stripped = trimmed.replace(/^data:[^,]+,/, '').trim();
  return {
    mimeType: explicitMimeType || 'image/jpeg',
    cleanBase64: stripped,
  };
}

/**
 * Sends BYOK requests directly from the browser to Google Gemini 2.5 Flash
 * (or user's OpenAI-compatible provider), supporting multiple images/PDFs.
 */
export async function callGeminiDirect<T = unknown>(
  prompt: string,
  imageBase64?: string | null,
  options: GeminiDirectOptions = {}
): Promise<T> {
  const settings = options.aiSettings ?? readStoredAiSettings();
  const provider = settings.provider || 'gemini';

  // Normalize single imageBase64 + multi-attachment array cleanly
  const allAttachments: GeminiAttachment[] = [];
  if (Array.isArray(options.attachments)) {
    for (const att of options.attachments) {
      if (att && att.base64 && att.base64.trim()) {
        allAttachments.push(att);
      }
    }
  }
  if (imageBase64 && imageBase64.trim()) {
    allAttachments.push({
      mimeType: options.mimeType || 'image/jpeg',
      base64: imageBase64,
    });
  }

  if (provider === 'openai') {
    const apiKey = (settings.apiKey || '').trim();
    if (!apiKey) {
      throw new MissingGeminiKeyError(
        'Please enter your API key in Settings (or switch to Google Gemini for a free 1-min key).'
      );
    }
    const baseUrl = (settings.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    const model = (settings.model || 'gpt-4o-mini').trim();

    const userContent: Array<Record<string, unknown>> = [{ type: 'text', text: prompt }];
    for (const att of allAttachments) {
      const { cleanBase64, mimeType } = stripBase64DataUrl(att.base64, att.mimeType);
      if (mimeType.startsWith('image/')) {
        userContent.push({
          type: 'image_url',
          image_url: { url: `data:${mimeType};base64,${cleanBase64}` },
        });
      }
    }

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: `${options.systemInstruction || ''}\nReturn strictly valid JSON only.`,
          },
          { role: 'user', content: userContent.length === 1 ? prompt : userContent },
        ],
        temperature: typeof options.temperature === 'number' ? options.temperature : 0.4,
      }),
    });

    const rawText = await res.text();
    if (!res.ok) {
      throw new Error(extractErrorMessage(rawText, res.status, 'AI Provider'));
    }

    const payload = parseJsonSafely<{
      choices?: Array<{ message?: { content?: string } }>;
    }>(rawText, 'AI Provider');
    const content = payload.choices?.[0]?.message?.content || '{}';
    return parseJsonSafely<T>(extractJsonBlock(content), 'AI JSON output');
  }

  // Direct Google Gemini REST API call with automatic multi-key pool rotation
  const activeKeys = getActiveGeminiKeys(settings);
  if (activeKeys.length === 0) {
    const totalPool = getGeminiKeyPool(settings).length;
    throw new MissingGeminiKeyError(
      totalPool > 0
        ? 'All free Gemini keys are resting for today. Using Built-In Offline CBSE Bank.'
        : 'Using Built-In Offline CBSE Bank.',
      totalPool > 0 ? 'POOL_EXHAUSTED' : 'MISSING_API_KEY'
    );
  }

  // Rotate starting key across the active pool while keeping personal key prioritized if entered
  const personalKey = (settings.apiKey || '').trim();
  let orderedKeys: string[];
  if (personalKey && activeKeys[0] === personalKey) {
    const rest = activeKeys.slice(1);
    const startIdx = rest.length > 0 ? nextKeyCursor % rest.length : 0;
    const rotatedRest = rest.length > 0 ? [...rest.slice(startIdx), ...rest.slice(0, startIdx)] : [];
    orderedKeys = [personalKey, ...rotatedRest];
    nextKeyCursor = (nextKeyCursor + 1) % Math.max(1, rest.length);
  } else {
    const startIdx = nextKeyCursor % activeKeys.length;
    orderedKeys = [...activeKeys.slice(startIdx), ...activeKeys.slice(0, startIdx)];
    nextKeyCursor = (nextKeyCursor + 1) % activeKeys.length;
  }

  const chosenModel = (settings.model || '').trim() || DEFAULT_GEMINI_MODEL;
  const parts: Array<Record<string, unknown>> = [];

  for (const att of allAttachments) {
    const { cleanBase64, mimeType } = stripBase64DataUrl(att.base64, att.mimeType);
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: cleanBase64,
      },
    });
  }

  parts.push({ text: prompt });

  const requestBody = JSON.stringify({
    ...(options.systemInstruction
      ? { system_instruction: { parts: [{ text: options.systemInstruction }] } }
      : {}),
    contents: [{ role: 'user', parts }],
    generationConfig: {
      response_mime_type: 'application/json',
      ...(typeof options.temperature === 'number' ? { temperature: options.temperature } : {}),
      ...(options.responseSchema ? { response_schema: options.responseSchema } : {}),
    },
  });

  let lastNonQuotaError: Error | null = null;
  let allKeysExhausted = true;

  for (let i = 0; i < orderedKeys.length; i += 1) {
    const candidateKey = orderedKeys[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      chosenModel
    )}:generateContent?key=${encodeURIComponent(candidateKey)}`;

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
      });
    } catch (networkErr) {
      allKeysExhausted = false;
      lastNonQuotaError =
        networkErr instanceof Error
          ? networkErr
          : new Error('Network error reaching Gemini API.');
      continue;
    }

    const rawText = await res.text();
    if (!res.ok) {
      const isQuotaOrAuth =
        res.status === 429 ||
        res.status === 403 ||
        (res.status === 400 && /api key|quota|rate limit/i.test(rawText));

      if (isQuotaOrAuth) {
        markKeyRestingToday(candidateKey);
        continue;
      }

      allKeysExhausted = false;
      lastNonQuotaError = new Error(extractErrorMessage(rawText, res.status, 'Gemini API'));
      continue;
    }

    const geminiJson = parseJsonSafely<{
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
    }>(rawText, 'Gemini API');

    const candidateParts = geminiJson.candidates?.[0]?.content?.parts || [];
    const combinedText = candidateParts
      .map((p) => (typeof p.text === 'string' ? p.text : ''))
      .join('\n')
      .trim();

    if (!combinedText) {
      allKeysExhausted = false;
      lastNonQuotaError = new Error('Gemini returned an empty response. Please try again.');
      continue;
    }

    return parseJsonSafely<T>(extractJsonBlock(combinedText), 'Gemini JSON output');
  }

  if (allKeysExhausted) {
    throw new MissingGeminiKeyError(
      'All free Gemini keys are resting for today. Using Built-In Offline CBSE Bank.',
      'POOL_EXHAUSTED'
    );
  }

  throw lastNonQuotaError || new MissingGeminiKeyError();
}
