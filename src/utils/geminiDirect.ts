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
  readonly code = 'MISSING_API_KEY';

  constructor(
    message = 'Please add your free Google Gemini API key in Settings (1-min setup) to generate with AI.'
  ) {
    super(message);
    this.name = 'MissingGeminiKeyError';
  }
}

export function isMissingGeminiKeyError(err: unknown): boolean {
  if (err instanceof MissingGeminiKeyError) return true;
  if (err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === 'MISSING_API_KEY') {
    return true;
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

export function getEnvGeminiKey(): string {
  const envVal = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_GEMINI_API_KEY;
  return typeof envVal === 'string' ? envVal.trim() : '';
}

export function getConfiguredApiKey(aiSettings?: AISettings): string {
  const settings = aiSettings ?? readStoredAiSettings();
  const userKey = (settings.apiKey || '').trim();
  if (userKey) return userKey;
  if ((settings.provider || 'gemini') === 'gemini') {
    return getEnvGeminiKey();
  }
  return '';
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

  // Direct Google Gemini REST API call (pure BYOK)
  const apiKey = getConfiguredApiKey(settings);
  if (!apiKey) {
    throw new MissingGeminiKeyError();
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

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    chosenModel
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(options.systemInstruction
        ? { system_instruction: { parts: [{ text: options.systemInstruction }] } }
        : {}),
      contents: [{ role: 'user', parts }],
      generationConfig: {
        response_mime_type: 'application/json',
        ...(typeof options.temperature === 'number' ? { temperature: options.temperature } : {}),
        ...(options.responseSchema ? { response_schema: options.responseSchema } : {}),
      },
    }),
  });

  const rawText = await res.text();
  if (!res.ok) {
    throw new Error(extractErrorMessage(rawText, res.status, 'Gemini API'));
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
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  return parseJsonSafely<T>(extractJsonBlock(combinedText), 'Gemini JSON output');
}
