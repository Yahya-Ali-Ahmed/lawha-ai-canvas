import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  callGeminiIntent,
  DEFAULT_GEMINI_MODEL,
  type IntentCallInput,
} from '../src/shared/geminiContract.ts';
import { validateIntentPayload, type PinnedWidget } from '../src/shared/schema.ts';

interface GoldenCase {
  id: string;
  locale: 'tr' | 'ar' | 'en';
  prompt: string;
  selectedWidgetId?: string;
  existingWidgets?: Array<Pick<PinnedWidget, 'id' | 'type' | 'title' | 'props' | 'w' | 'h'>>;
  expectedOp: 'create' | 'update' | 'delete' | 'none';
  expectedType: string | null;
  expectedTargetId?: string;
  expectedWidget?: Record<string, unknown>;
}

interface CachedEvalRecord {
  id: string;
  op: string;
  type: string | null;
  target_id: string | null;
  schemaValid: boolean;
  opMatch: boolean;
  typeMatch: boolean;
  usage: {
    model: string;
    promptTokens: number;
    candidatesTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
    latencyMs: number;
  };
}

const GOLDEN_PATH = path.resolve(process.cwd(), 'tests/golden.json');
const CACHE_PATH = path.resolve(process.cwd(), 'tests/golden.cache.json');
const goldenCases = JSON.parse(readFileSync(GOLDEN_PATH, 'utf8')) as GoldenCase[];

function loadLocalGeminiKey(): string | null {
  if (process.env.GEMINI_API_KEY?.trim()) return process.env.GEMINI_API_KEY.trim();
  const envPath = path.resolve(process.cwd(), '.env');
  if (existsSync(envPath)) {
    const line = readFileSync(envPath, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.trim().startsWith('GEMINI_API_KEY='));
    if (line) return line.split('=', 2)[1].trim();
  }
  return null;
}

describe('Golden intent suite (tests/golden.json)', () => {
  it('has at least 10 TR/AR/EN golden intents and every expected specification passes Zod validation', () => {
    expect(goldenCases.length).toBeGreaterThanOrEqual(10);

    for (const tc of goldenCases) {
      const payload =
        tc.expectedOp === 'delete'
          ? { op: 'delete', target_id: tc.expectedTargetId, message: 'OK' }
          : tc.expectedOp === 'update'
            ? {
                op: 'update',
                target_id: tc.expectedTargetId,
                message: 'OK',
                widget: tc.expectedWidget,
              }
            : { op: tc.expectedOp, message: 'OK', widget: tc.expectedWidget };

      const existingIds = (tc.existingWidgets ?? []).map((w) => w.id);
      const result = validateIntentPayload(payload, existingIds);
      expect(result.ok, `Golden fixture "${tc.id}" failed Zod validation`).toBe(true);
      if (result.ok) {
        expect(result.data.op).toBe(tc.expectedOp);
        if (result.data.op === 'create' || result.data.op === 'update') {
          expect(result.data.widget.type).toBe(tc.expectedType);
        }
      }
    }
  });

  it('verifies measured Gemini accuracy on golden.json (uses cache unless RUN_LIVE_EVAL=1)', async () => {
    const runLive = process.env.RUN_LIVE_EVAL === '1';
    let records: CachedEvalRecord[] = [];

    if (runLive) {
      const apiKey = loadLocalGeminiKey();
      expect(apiKey, 'GEMINI_API_KEY required when RUN_LIVE_EVAL=1').toBeTruthy();

      for (let i = 0; i < goldenCases.length; i += 1) {
        const tc = goldenCases[i];
        if (i > 0) {
          await new Promise((r) => setTimeout(r, 5000));
        }
        const input: IntentCallInput = {
          prompt: tc.prompt,
          locale: tc.locale,
          existingWidgets: tc.existingWidgets,
          selectedWidgetId: tc.selectedWidgetId,
          referenceNowIso: '2026-12-18T12:00:00Z',
        };

        let res = await callGeminiIntent(input, {
          apiKey: apiKey!,
          model: DEFAULT_GEMINI_MODEL,
          timeoutMs: 16_000,
        });

        for (let retry = 0; retry < 2 && !res.ok; retry += 1) {
          if (res.errorCode === 'RATE_LIMITED') {
            await new Promise((r) => setTimeout(r, 17_000));
          } else if (res.errorCode === 'UPSTREAM_ERROR' || res.errorCode === 'TIMEOUT') {
            await new Promise((r) => setTimeout(r, 4_000));
          } else {
            break;
          }
          res = await callGeminiIntent(input, {
            apiKey: apiKey!,
            model: DEFAULT_GEMINI_MODEL,
            timeoutMs: 16_000,
          });
        }

        if (res.ok) {
          const actualType =
            res.data.op === 'create' || res.data.op === 'update' ? res.data.widget.type : null;
          const actualTarget =
            res.data.op === 'update' || res.data.op === 'delete' ? res.data.target_id : null;

          records.push({
            id: tc.id,
            op: res.data.op,
            type: actualType,
            target_id: actualTarget,
            schemaValid: true,
            opMatch: res.data.op === tc.expectedOp,
            typeMatch: actualType === tc.expectedType,
            usage: res.usage,
          });
        } else {
          records.push({
            id: tc.id,
            op: `ERROR:${res.errorCode}`,
            type: null,
            target_id: null,
            schemaValid: false,
            opMatch: false,
            typeMatch: false,
            usage: {
              model: DEFAULT_GEMINI_MODEL,
              promptTokens: 0,
              candidatesTokens: 0,
              totalTokens: 0,
              estimatedCostUsd: 0,
              latencyMs: res.latencyMs,
            },
          });
        }
      }

      mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
      writeFileSync(
        CACHE_PATH,
        JSON.stringify(
          {
            measuredAt: new Date().toISOString(),
            model: DEFAULT_GEMINI_MODEL,
            temperature: 0,
            totalCases: records.length,
            records,
          },
          null,
          2
        )
      );
    } else if (existsSync(CACHE_PATH)) {
      const cached = JSON.parse(readFileSync(CACHE_PATH, 'utf8')) as {
        records: CachedEvalRecord[];
      };
      records = cached.records;
    }

    if (records.length > 0) {
      expect(records.length).toBe(goldenCases.length);
      const schemaValidCount = records.filter((r) => r.schemaValid).length;
      const opMatches = records.filter((r) => r.opMatch).length;
      const typeMatches = records.filter((r) => r.typeMatch).length;
      expect(schemaValidCount / records.length).toBeGreaterThanOrEqual(0.9);
      expect(opMatches / records.length).toBeGreaterThanOrEqual(0.9);
      expect(typeMatches / records.length).toBeGreaterThanOrEqual(0.9);
    }
  }, 300_000);
});
