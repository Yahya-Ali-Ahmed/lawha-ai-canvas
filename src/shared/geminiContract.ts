import {
  computeTokenCost,
  type PinnedWidget,
  type TokenUsageSummary,
  validateIntentPayload,
  WIDGET_TYPES,
  type IntentResponse,
} from './schema.ts';

export const DEFAULT_GEMINI_MODEL = 'gemini-flash-lite-latest';
export const GEMINI_TEMPERATURE = 0;
export const INTENT_TIMEOUT_MS = 8000;

export const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    op: {
      type: 'STRING',
      enum: ['create', 'update', 'delete', 'none'],
    },
    target_id: {
      type: 'STRING',
    },
    message: {
      type: 'STRING',
    },
    widget_type: {
      type: 'STRING',
      enum: [...WIDGET_TYPES],
    },
    title: {
      type: 'STRING',
    },
    w: {
      type: 'INTEGER',
    },
    h: {
      type: 'INTEGER',
    },
    props_json: {
      type: 'STRING',
    },
  },
  required: ['op', 'message', 'widget_type', 'title', 'w', 'h', 'props_json'],
} as const;

export interface IntentCallInput {
  prompt: string;
  locale?: 'tr' | 'ar' | 'en';
  existingWidgets?: Array<Pick<PinnedWidget, 'id' | 'type' | 'title' | 'props' | 'w' | 'h'>>;
  selectedWidgetId?: string | null;
  referenceNowIso?: string;
}

export function buildIntentSystemInstruction(input: IntentCallInput): string {
  const nowIso = input.referenceNowIso ?? new Date().toISOString();
  const localeName =
    input.locale === 'ar' ? 'Arabic' : input.locale === 'en' ? 'English' : 'Turkish';

  const existingSummary = (input.existingWidgets ?? []).map((w) => ({
    id: w.id,
    type: w.type,
    title: w.title,
    w: w.w,
    h: w.h,
    props: w.props,
  }));

  return [
    'You are Lawha (لوحة), a strict JSON intent router for a modular widget canvas ("decision, not generate").',
    'Never output HTML, JavaScript, or prose outside the required JSON schema.',
    `Current UTC timestamp: ${nowIso}. Preferred UI language: ${localeName}.`,
    'Write `message` in the same language as the user prompt (Turkish, Arabic, or English).',
    '',
    'For op="create" or op="update", set widget_type, title, w (3..6), h (2..5), and props_json (a valid JSON object string matching the exact schema of widget_type):',
    '- note: {"text":"...","color":"amber|emerald|sky|rose|slate","tag":"optional"}',
    '- todo: {"items":[{"id":"t1","text":"...","done":false}],"showProgress":true}',
    '- countdown: {"targetIso":"2027-01-15T09:00:00Z","startIso":"optional ISO","eventLabel":"...","showProgress":false}',
    '- clock: {"zones":[{"label":"Istanbul","timeZone":"Europe/Istanbul"}],"hour12":false} (always valid IANA timeZone)',
    '- weather: {"city":"Istanbul","country":"Turkey","unit":"C","showForecast":true}',
    '- prayer_times: {"city":"Makkah","country":"Saudi Arabia","method":4,"showHijri":true} (method 13=Turkey Diyanet, 4=Makkah)',
    '- currency: {"base":"USD","targets":["TRY","SAR","AED"],"amount":100} (3-letter ISO currency codes)',
    '- link: {"url":"https://...","label":"...","description":"optional","category":"optional"} (ONLY https:// or http://)',
    '- habit: {"habitName":"...","targetPerDay":8,"unit":"glasses","currentCount":0,"streakDays":0,"showProgress":true}',
    '- chart: {"chartType":"bar|line","unit":"hrs","data":[{"label":"Mon","value":3}],"showAverage":true}',
    '',
    'Operations:',
    '- create: new widget. Omit target_id.',
    '- update: modify an existing widget (e.g., "ilerleme çubuğu ekle" -> set showProgress:true). Set target_id to an existing widget ID and return the complete updated props_json.',
    '- delete: remove an existing widget. Set target_id to an existing widget ID (set title="", w=2, h=2, widget_type="note", props_json="{}").',
    '- none: empty, nonsensical, unsafe, or out-of-scope prompt; explain politely in message (set title="", w=2, h=2, widget_type="note", props_json="{}").',
    '',
    input.selectedWidgetId
      ? `Selected widget target_id: "${input.selectedWidgetId}". Apply modification requests to this target_id with op="update".`
      : 'No widget is currently selected unless user names an existing widget clearly.',
    `Existing widgets on canvas: ${JSON.stringify(existingSummary)}`,
  ].join('\n');
}

function adaptModelPayloadToIntent(rawText: string): unknown {
  const outer = JSON.parse(rawText) as Record<string, unknown>;
  if (outer.widget && typeof outer.widget === 'object') {
    return outer;
  }
  const op = outer.op;
  if (op === 'create' || op === 'update') {
    let parsedProps: unknown = {};
    if (typeof outer.props_json === 'string' && outer.props_json.trim()) {
      parsedProps = JSON.parse(outer.props_json);
    } else if (outer.props && typeof outer.props === 'object') {
      parsedProps = outer.props;
    }
    return {
      op,
      target_id: outer.target_id,
      message: outer.message,
      widget: {
        type: outer.widget_type,
        title: outer.title,
        w: outer.w,
        h: outer.h,
        props: parsedProps,
      },
    };
  }
  return {
    op,
    target_id: outer.target_id,
    message: outer.message,
  };
}

export interface GeminiIntentSuccess {
  ok: true;
  data: IntentResponse;
  usage: TokenUsageSummary;
  rawText: string;
}

export interface GeminiIntentFailure {
  ok: false;
  status: number;
  errorCode: string;
  errorMessage: string;
  latencyMs: number;
}

export async function callGeminiIntent(
  input: IntentCallInput,
  options: {
    apiKey: string;
    model?: string;
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
  }
): Promise<GeminiIntentSuccess | GeminiIntentFailure> {
  const startedAt = Date.now();
  const prompt = (input.prompt ?? '').trim();
  if (!prompt) {
    return {
      ok: false,
      status: 400,
      errorCode: 'EMPTY_PROMPT',
      errorMessage: 'Please enter an intent prompt before submitting.',
      latencyMs: 0,
    };
  }

  const model = options.model || DEFAULT_GEMINI_MODEL;
  const timeoutMs = options.timeoutMs ?? INTENT_TIMEOUT_MS;
  const fetchFn = options.fetchImpl ?? fetch;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const systemInstruction = buildIntentSystemInstruction(input);
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(options.apiKey)}`;

  try {
    let response: Response | null = null;
    let payload: Record<string, unknown> | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      response = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: GEMINI_TEMPERATURE,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_SCHEMA,
          },
        }),
      });

      payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      const canRetry =
        attempt === 0 &&
        (response.status === 503 || response.status === 500) &&
        Date.now() - startedAt < timeoutMs - 2500;
      if (!canRetry) break;
      await new Promise((r) => setTimeout(r, 350));
    }

    const latencyMs = Date.now() - startedAt;
    if (!response) {
      return {
        ok: false,
        status: 502,
        errorCode: 'NETWORK_ERROR',
        errorMessage: 'No response from Gemini API.',
        latencyMs,
      };
    }

    if (!response.ok) {
      const apiErr =
        (payload?.error as { message?: string } | undefined)?.message ||
        `Gemini API returned HTTP ${response.status}`;
      return {
        ok: false,
        status: response.status >= 400 && response.status < 600 ? response.status : 502,
        errorCode: response.status === 429 ? 'RATE_LIMITED' : 'UPSTREAM_ERROR',
        errorMessage: apiErr,
        latencyMs,
      };
    }

    const candidates =
      (payload?.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }>) ?? [];
    const rawText = candidates[0]?.content?.parts?.[0]?.text ?? '';

    if (!rawText) {
      return {
        ok: false,
        status: 502,
        errorCode: 'EMPTY_RESPONSE',
        errorMessage: 'Gemini returned an empty response payload.',
        latencyMs,
      };
    }

    let adapted: unknown;
    try {
      adapted = adaptModelPayloadToIntent(rawText);
    } catch {
      return {
        ok: false,
        status: 422,
        errorCode: 'MALFORMED_JSON',
        errorMessage: 'Model response contained malformed JSON.',
        latencyMs,
      };
    }

    const existingIds = (input.existingWidgets ?? []).map((w) => w.id);
    const validated = validateIntentPayload(adapted, existingIds);

    if (!validated.ok) {
      return {
        ok: false,
        status: 422,
        errorCode: validated.errorCode,
        errorMessage: validated.errorMessage,
        latencyMs,
      };
    }

    const usageMeta = payload?.usageMetadata as
      | { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number }
      | undefined;

    return {
      ok: true,
      data: validated.data,
      usage: computeTokenCost(model, usageMeta, latencyMs),
      rawText,
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      errorCode: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      errorMessage: isAbort
        ? `Request timed out after ${timeoutMs} ms. Please try again.`
        : err instanceof Error
          ? err.message
          : 'Unexpected network failure while contacting Gemini.',
      latencyMs,
    };
  } finally {
    clearTimeout(timer);
  }
}
