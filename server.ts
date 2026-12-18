import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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

const QUESTION_LIST_SCHEMA = {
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
        },
        required: ['section', 'kind', 'marks', 'text', 'answer'],
      },
    },
  },
  required: ['questions'],
};

const DAILY_UPDATE_SCAN_SCHEMA = {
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

function isSafePublicUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function runAiCompletion(params: {
  provider: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  systemInstruction: string;
  prompt: string;
  attachment?: { mimeType?: string; base64?: string } | null;
  schema?: Record<string, unknown>;
  temperature?: number;
}): Promise<string> {
  const {
    provider = 'gemini',
    apiKey = '',
    baseUrl = '',
    model = '',
    systemInstruction = '',
    prompt,
    attachment = null,
    schema,
    temperature,
  } = params;

  const trimmedKey = typeof apiKey === 'string' ? apiKey.trim() : '';
  const serverKey = (process.env.GEMINI_API_KEY || '').trim();

  if (provider === 'openai') {
    if (!trimmedKey) {
      throw Object.assign(
        new Error('Please enter an API key in AI Settings for your OpenAI-compatible provider.'),
        { status: 400 }
      );
    }
    const endpointBase = (
      typeof baseUrl === 'string' && baseUrl.trim() ? baseUrl.trim() : 'https://api.openai.com/v1'
    ).replace(/\/+$/, '');

    if (!isSafePublicUrl(endpointBase)) {
      throw Object.assign(
        new Error('Please enter a valid public http(s) Base URL in AI Settings.'),
        { status: 400 }
      );
    }

    const chosenModel = typeof model === 'string' && model.trim() ? model.trim() : 'gpt-4o-mini';
    const userContent: Array<Record<string, unknown>> = [{ type: 'text', text: prompt }];
    if (
      attachment &&
      typeof attachment.mimeType === 'string' &&
      typeof attachment.base64 === 'string' &&
      attachment.mimeType.startsWith('image/')
    ) {
      userContent.push({
        type: 'image_url',
        image_url: { url: `data:${attachment.mimeType};base64,${attachment.base64}` },
      });
    }

    const response = await fetch(`${endpointBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${trimmedKey}`,
      },
      body: JSON.stringify({
        model: chosenModel,
        messages: [
          {
            role: 'system',
            content: `${systemInstruction}\nReturn strictly valid JSON only matching the requested schema.`,
          },
          { role: 'user', content: userContent.length === 1 ? prompt : userContent },
        ],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw Object.assign(
        new Error(`AI provider returned ${response.status}: ${errText.slice(0, 260) || 'Request failed.'}`),
        { status: response.status }
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return extractJsonBlock(data.choices?.[0]?.message?.content || '{}');
  }

  if (trimmedKey) {
    const chosenModel = typeof model === 'string' && model.trim() ? model.trim() : 'gemini-2.5-flash';
    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (attachment && typeof attachment.mimeType === 'string' && typeof attachment.base64 === 'string') {
      parts.unshift({
        inlineData: {
          mimeType: attachment.mimeType,
          data: attachment.base64,
        },
      });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(trimmedKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            ...(typeof temperature === 'number' ? { temperature } : {}),
            ...(schema ? { responseSchema: schema } : {}),
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => '');
      throw Object.assign(
        new Error(
          `Gemini API returned ${geminiRes.status}: ${errText.slice(0, 260) || 'Check your API key and model name.'}`
        ),
        { status: geminiRes.status }
      );
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return extractJsonBlock(geminiJson.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
  }

  if (!serverKey) {
    throw Object.assign(
      new Error(
        'No AI API key configured. Open AI Settings to add a free Google AI Studio key, or switch to Instant Mode (no key required).'
      ),
      { status: 400 }
    );
  }

  const ai = new GoogleGenAI({
    apiKey: serverKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const inputBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'document'; mime_type: string; data: string }
  > = [];

  if (attachment && typeof attachment.mimeType === 'string' && typeof attachment.base64 === 'string') {
    if (attachment.mimeType === 'application/pdf') {
      inputBlocks.push({
        type: 'document',
        mime_type: attachment.mimeType,
        data: attachment.base64,
      });
    } else if (attachment.mimeType.startsWith('image/')) {
      inputBlocks.push({
        type: 'image',
        mime_type: attachment.mimeType,
        data: attachment.base64,
      });
    }
  }
  inputBlocks.push({ type: 'text', text: prompt });

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: systemInstruction,
    input: inputBlocks.length === 1 ? prompt : inputBlocks,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      ...(schema ? { schema } : {}),
    },
  });

  return extractJsonBlock(interaction.output_text?.trim() || '{}');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/ai/status', (_req, res) => {
    res.json({
      hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
    });
  });

  // Clean eBook / NCERT Web Link text extraction endpoint
  app.post('/api/fetch-reference', async (req, res) => {
    try {
      const rawUrl = String(req.body?.url || '').trim();
      if (!isSafePublicUrl(rawUrl)) {
        res.status(400).json({ error: 'Please enter a valid public http(s) URL.' });
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      // Try Jina clean reader first for crisp article/chapter markdown
      try {
        const jinaRes = await fetch(`https://r.jina.ai/${rawUrl}`, {
          headers: { Accept: 'text/plain', 'User-Agent': 'PrashnaPatra-Reader/1.0' },
          signal: controller.signal,
        });
        if (jinaRes.ok) {
          const text = await jinaRes.text();
          if (text && text.trim().length > 80) {
            clearTimeout(timeout);
            res.json({ text: text.slice(0, 25000), via: 'jina-reader' });
            return;
          }
        }
      } catch {
        // Fallback to direct HTML fetch
      }

      const directRes = await fetch(rawUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PrashnaPatra/1.0)' },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!directRes.ok) {
        res.status(422).json({ error: `Source URL responded with HTTP ${directRes.status}.` });
        return;
      }

      const contentType = directRes.headers.get('content-type') || '';
      const rawBody = await directRes.text();
      const text = contentType.includes('text/plain') ? rawBody : stripHtmlToText(rawBody);

      if (text.trim().length < 40) {
        res.status(422).json({ error: 'No readable chapter text found on that page.' });
        return;
      }

      res.json({ text: text.slice(0, 25000), via: 'direct-html' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch link.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/ai/generate', async (req, res) => {
    try {
      const {
        provider = 'gemini',
        apiKey = '',
        baseUrl = '',
        model = '',
        systemInstruction = '',
        prompt = '',
        attachment = null,
      } = req.body || {};

      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required to generate exam questions.' });
        return;
      }

      const jsonText = await runAiCompletion({
        provider,
        apiKey,
        baseUrl,
        model,
        systemInstruction,
        prompt,
        attachment,
        schema: QUESTION_LIST_SCHEMA,
      });

      const parsed = JSON.parse(jsonText) as { questions?: unknown[] };
      res.json({ questions: Array.isArray(parsed.questions) ? parsed.questions : [] });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message = err instanceof Error ? err.message : 'Unexpected server error while generating questions.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/lesson-plan', async (req, res) => {
    try {
      const {
        provider = 'gemini',
        apiKey = '',
        baseUrl = '',
        model = '',
        systemInstruction = '',
        prompt = '',
      } = req.body || {};

      if (typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required to generate a lesson plan.' });
        return;
      }

      const jsonText = await runAiCompletion({
        provider,
        apiKey,
        baseUrl,
        model,
        systemInstruction,
        prompt,
      });

      const parsed = JSON.parse(jsonText) as { lessonPlan?: unknown };
      res.json({ lessonPlan: parsed.lessonPlan || parsed });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message = err instanceof Error ? err.message : 'Unexpected server error while generating lesson plan.';
      res.status(status).json({ error: message });
    }
  });

  // Scan handwritten Daily Class Updates photo via Gemini Vision
  app.post('/api/ai/scan-daily-update', async (req, res) => {
    try {
      const {
        provider = 'gemini',
        apiKey = '',
        baseUrl = '',
        model = '',
        dateFormatted = '',
        dayLabel = '',
        timetableRows = [],
        attachment = null,
      } = req.body || {};

      if (
        !attachment ||
        typeof attachment.base64 !== 'string' ||
        !attachment.base64.trim() ||
        typeof attachment.mimeType !== 'string' ||
        !attachment.mimeType.startsWith('image/')
      ) {
        res.status(400).json({ error: 'Please upload a valid image (.jpg, .png, .webp) of the handwritten page.' });
        return;
      }

      const scheduleList = Array.isArray(timetableRows)
        ? timetableRows
            .map((r: { lecture?: number; subject?: string }) => `Lecture ${r.lecture}: ${r.subject || '—'}`)
            .join('\n')
        : '';

      const systemInstruction = `You are an expert Indian school academic assistant transcribing a handwritten "Daily Class Updates" register table into clean structured JSON.
Read the handwritten rows corresponding to Lectures 1 through 8. Use the provided subject list to align each row accurately. If a cell is empty, crossed out, or has a dash, output '—'. Never output random symbols or unreadable characters; if a word is unclear, infer the closest valid academic/textbook term for that subject.`;

      const prompt = `Read the attached handwritten Daily Class Updates photo (${dayLabel ? `${dayLabel}, ` : ''}${dateFormatted || 'Today'}).

Expected Timetable for Lectures 1 to 8:
${scheduleList}

Instructions:
1. Read the handwritten rows corresponding to Lectures 1 through 8.
2. Use the provided subject list above (Lecture 1–8) to align each row accurately, even if the handwritten column lines are slanted or tight.
3. For each Lecture 1 to 8, extract:
   - lecture: integer 1 to 8
   - topic: handwritten TOPIC text (or "—" if empty, crossed out, or dashed)
   - classwork: handwritten CLASSWORK / ACTIVITIES text (or "—" if empty, crossed out, or dashed)
   - practiceWork: handwritten PRACTICE WORK / HW text (or "—" if empty, crossed out, or dashed)
4. If a cell is empty, crossed out, or has a dash, output '—'. Never output random symbols or unreadable characters; if a word is unclear, infer the closest valid academic/textbook term for that subject.`;

      const jsonText = await runAiCompletion({
        provider,
        apiKey,
        baseUrl,
        model: provider === 'gemini' ? model || 'gemini-2.5-flash' : model,
        systemInstruction,
        prompt,
        attachment,
        schema: DAILY_UPDATE_SCAN_SCHEMA,
        temperature: 0.1,
      });

      const parsed = JSON.parse(jsonText) as
        | {
            rows?: Array<{
              lecture?: number;
              topic?: string;
              classwork?: string;
              practiceWork?: string;
            }>;
          }
        | Array<{
            lecture?: number;
            topic?: string;
            classwork?: string;
            practiceWork?: string;
          }>;

      const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed.rows) ? parsed.rows : [];
      res.json({ rows });
    } catch (err) {
      const status = (err as { status?: number })?.status || 500;
      const message =
        err instanceof Error ? err.message : 'Unexpected server error while scanning handwritten page.';
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PrashnaPatra server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
