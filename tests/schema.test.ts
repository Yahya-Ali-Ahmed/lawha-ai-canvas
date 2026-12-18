import { describe, expect, it } from 'vitest';
import { computeTokenCost, validateIntentPayload } from '../src/shared/schema.ts';

describe('Intent schema & safety contract (decision, not generate)', () => {
  it('accepts valid create widget payload and clamps out-of-range grid sizes', () => {
    const res = validateIntentPayload({
      op: 'create',
      message: 'Hava durumu hazır',
      widget: {
        type: 'weather',
        title: 'İstanbul',
        w: 99,
        h: 1,
        props: { city: 'Istanbul', unit: 'C', showForecast: false },
      },
    });
    expect(res.ok).toBe(true);
    if (res.ok && res.data.op === 'create') {
      expect(res.data.widget.type).toBe('weather');
      expect(res.data.widget.w).toBe(12);
      expect(res.data.widget.h).toBe(2);
    }
  });

  it('rejects malformed JSON strings safely (Z9)', () => {
    const res = validateIntentPayload('{ "op": "create", broken json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe('MALFORMED_JSON');
    }
  });

  it('rejects unknown/arbitrary widget types outside the catalog (XSS defense)', () => {
    const res = validateIntentPayload({
      op: 'create',
      message: 'Arbitrary HTML',
      widget: {
        type: 'html_iframe',
        title: 'Evil',
        w: 4,
        h: 4,
        props: { html: '<script>alert(1)</script>' },
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe('SCHEMA_VIOLATION');
    }
  });

  it('rejects javascript: URLs in link widgets', () => {
    const res = validateIntentPayload({
      op: 'create',
      message: 'Link',
      widget: {
        type: 'link',
        title: 'Click',
        w: 3,
        h: 2,
        props: { url: 'javascript:alert(1)', label: 'Bad' },
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe('SCHEMA_VIOLATION');
    }
  });

  it('rejects update or delete without valid existing target_id', () => {
    const missing = validateIntentPayload({ op: 'delete', message: 'Delete' }, ['w1']);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errorCode).toBe('MISSING_TARGET');

    const unknown = validateIntentPayload(
      { op: 'delete', target_id: 'w999', message: 'Delete' },
      ['w1']
    );
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.errorCode).toBe('UNKNOWN_TARGET');
  });

  it('computes token cost from usageMetadata accurately', () => {
    const summary = computeTokenCost(
      'gemini-flash-lite-latest',
      { promptTokenCount: 1000, candidatesTokenCount: 200, totalTokenCount: 1200 },
      345.4
    );
    expect(summary.totalTokens).toBe(1200);
    expect(summary.latencyMs).toBe(345);
    expect(summary.estimatedCostUsd).toBeCloseTo(0.00018, 6);
  });
});
