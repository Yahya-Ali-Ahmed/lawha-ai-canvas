import type { IncomingMessage, ServerResponse } from 'node:http';
import { callGeminiIntent, DEFAULT_GEMINI_MODEL } from '../src/shared/geminiContract.ts';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (body: unknown) => void;
}

function sendJson(res: VercelLikeResponse, statusCode: number, body: unknown): void {
  if (typeof res.status === 'function') {
    const nextRes = res.status(statusCode);
    if (typeof nextRes?.json === 'function') {
      nextRes.json(body);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) return {};
  return JSON.parse(text) as Record<string, unknown>;
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, {
      ok: false,
      errorCode: 'METHOD_NOT_ALLOWED',
      errorMessage: 'Use POST /api/intent with a JSON body.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 400, {
      ok: false,
      errorCode: 'INVALID_REQUEST_JSON',
      errorMessage: 'Request body must be valid JSON.',
    });
    return;
  }

  const serverKey = process.env.GEMINI_API_KEY?.trim();
  const userKey = typeof body.userApiKey === 'string' ? body.userApiKey.trim() : '';
  const apiKey = serverKey || userKey;

  if (!apiKey) {
    sendJson(res, 503, {
      ok: false,
      errorCode: 'MISSING_API_KEY',
      errorMessage:
        'Server GEMINI_API_KEY is not configured. Provide GEMINI_API_KEY in Vercel env or enter your own key in Settings.',
    });
    return;
  }

  const result = await callGeminiIntent(
    {
      prompt: typeof body.prompt === 'string' ? body.prompt : '',
      locale:
        body.locale === 'ar' || body.locale === 'en' || body.locale === 'tr' ? body.locale : 'tr',
      existingWidgets: Array.isArray(body.existingWidgets) ? body.existingWidgets : [],
      selectedWidgetId:
        typeof body.selectedWidgetId === 'string' ? body.selectedWidgetId : null,
    },
    {
      apiKey,
      model: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    }
  );

  if (!result.ok) {
    sendJson(res, result.status, {
      ok: false,
      errorCode: result.errorCode,
      errorMessage: result.errorMessage,
      latencyMs: result.latencyMs,
    });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    data: result.data,
    usage: result.usage,
  });
}
