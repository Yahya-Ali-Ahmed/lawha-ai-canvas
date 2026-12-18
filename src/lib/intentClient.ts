import {
  callGeminiIntent,
  DEFAULT_GEMINI_MODEL,
  INTENT_TIMEOUT_MS,
  type IntentCallInput,
} from '../shared/geminiContract.ts';
import type { IntentResponse, TokenUsageSummary } from '../shared/schema.ts';
import { getUserGeminiKey } from './storage.ts';

export type ClientIntentResult =
  | {
      ok: true;
      data: IntentResponse;
      usage: TokenUsageSummary;
    }
  | {
      ok: false;
      errorCode: string;
      errorMessage: string;
    };

export async function submitIntent(input: IntentCallInput): Promise<ClientIntentResult> {
  const userApiKey = getUserGeminiKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTENT_TIMEOUT_MS + 1000);

  try {
    const res = await fetch('/api/intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        ...input,
        userApiKey: userApiKey || undefined,
      }),
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (res.status === 404 || (!isJson && userApiKey)) {
      if (userApiKey) {
        const direct = await callGeminiIntent(input, {
          apiKey: userApiKey,
          model: DEFAULT_GEMINI_MODEL,
          timeoutMs: INTENT_TIMEOUT_MS,
        });
        if (direct.ok) {
          return { ok: true, data: direct.data, usage: direct.usage };
        }
        return {
          ok: false,
          errorCode: direct.errorCode,
          errorMessage: direct.errorMessage,
        };
      }
      return {
        ok: false,
        errorCode: 'PROXY_UNAVAILABLE',
        errorMessage:
          'Intent API proxy (/api/intent) is unavailable. Configure GEMINI_API_KEY on the server or enter your key in Settings.',
      };
    }

    if (!isJson) {
      return {
        ok: false,
        errorCode: 'INVALID_RESPONSE',
        errorMessage: `Unexpected server response (HTTP ${res.status}).`,
      };
    }

    const body = (await res.json()) as {
      ok?: boolean;
      data?: IntentResponse;
      usage?: TokenUsageSummary;
      errorCode?: string;
      errorMessage?: string;
    };

    if (!res.ok || !body.ok || !body.data) {
      return {
        ok: false,
        errorCode: body.errorCode || `HTTP_${res.status}`,
        errorMessage: body.errorMessage || `Server returned HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      data: body.data,
      usage: body.usage ?? {
        model: DEFAULT_GEMINI_MODEL,
        promptTokens: 0,
        candidatesTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: 0,
        latencyMs: 0,
      },
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    if (!isAbort && userApiKey) {
      const direct = await callGeminiIntent(input, {
        apiKey: userApiKey,
        model: DEFAULT_GEMINI_MODEL,
        timeoutMs: INTENT_TIMEOUT_MS,
      });
      if (direct.ok) {
        return { ok: true, data: direct.data, usage: direct.usage };
      }
      return {
        ok: false,
        errorCode: direct.errorCode,
        errorMessage: direct.errorMessage,
      };
    }

    return {
      ok: false,
      errorCode: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      errorMessage: isAbort
        ? `Request timed out after ${INTENT_TIMEOUT_MS / 1000}s. Your canvas is safe — please retry.`
        : err instanceof Error
          ? err.message
          : 'Network failure while processing your intent.',
    };
  } finally {
    clearTimeout(timer);
  }
}
