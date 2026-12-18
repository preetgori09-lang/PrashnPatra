import type { AISettings } from '../types/exam';

export const AI_SETTINGS_STORAGE_KEY = 'prashnapatra_ai_settings_v1';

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
  responseSchema?: Record<string, unknown>;
  temperature?: number;
  aiSettings?: AISettings;
}

function readStoredAiSettings(): AISettings {
  const fallback: AISettings = {
    provider: 'gemini',
    apiKey: '',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'gemini-2.5-flash',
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
  if (settings.provider === 'gemini') {
    return getEnvGeminiKey();
  }
  return '';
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
    if (msg) return `${providerLabel} (${status}): ${msg}`;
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
 * Sends AI requests directly from the browser to Gemini (or user's OpenAI-compatible provider),
 * reading the API key from localStorage Settings or VITE_GEMINI_API_KEY without any /api/ backend routes.
 */
export async function callGeminiDirect<T = unknown>(
  prompt: string,
  imageBase64?: string | null,
  options: GeminiDirectOptions = {}
): Promise<T> {
  const settings = options.aiSettings ?? readStoredAiSettings();
  const provider = settings.provider || 'gemini';

  if (provider === 'openai') {
    const apiKey = (settings.apiKey || '').trim();
    if (!apiKey) {
      throw new Error('Please enter an API key in AI Settings for your OpenAI-compatible provider.');
    }
    const baseUrl = (settings.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    const model = (settings.model || 'gpt-4o-mini').trim();

    const userContent: Array<Record<string, unknown>> = [{ type: 'text', text: prompt }];
    if (imageBase64 && imageBase64.trim()) {
      const { cleanBase64, mimeType } = stripBase64DataUrl(imageBase64, options.mimeType);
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

  // Direct Google Gemini REST API call
  const apiKey = getConfiguredApiKey(settings);
  if (!apiKey) {
    throw new Error(
      'No Gemini API key configured. Open AI Settings to paste your free Google AI Studio key, or use Instant Mode (no key required).'
    );
  }

  const chosenModel = (settings.model || '').trim() || 'gemini-2.5-flash';
  const parts: Array<Record<string, unknown>> = [];

  if (imageBase64 && imageBase64.trim()) {
    const { cleanBase64, mimeType } = stripBase64DataUrl(imageBase64, options.mimeType);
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
