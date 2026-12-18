import { z } from 'zod';

export const WIDGET_TYPES = [
  'note',
  'todo',
  'countdown',
  'clock',
  'weather',
  'prayer_times',
  'currency',
  'link',
  'habit',
  'chart',
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number];

export const INTENT_OPS = ['create', 'update', 'delete', 'none'] as const;
export type IntentOp = (typeof INTENT_OPS)[number];

export const NoteColorSchema = z.enum(['slate', 'amber', 'emerald', 'sky', 'rose']);

export const NotePropsSchema = z.object({
  text: z.string().trim().min(1).max(1500),
  color: NoteColorSchema.default('amber'),
  tag: z.string().trim().max(40).optional(),
});

export const TodoItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  text: z.string().trim().min(1).max(200),
  done: z.boolean().default(false),
});

export const TodoPropsSchema = z.object({
  items: z.array(TodoItemSchema).min(1).max(20),
  showProgress: z.boolean().default(true),
});

const IsoDateStringSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid ISO date/time string',
  });

export const CountdownPropsSchema = z.object({
  targetIso: IsoDateStringSchema,
  eventLabel: z.string().trim().max(120).optional(),
  showProgress: z.boolean().default(false),
  startIso: IsoDateStringSchema.optional(),
});

export const ClockZoneSchema = z.object({
  label: z.string().trim().min(1).max(50),
  timeZone: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .refine((tz) => {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, 'Invalid IANA time zone'),
});

export const ClockPropsSchema = z.object({
  zones: z.array(ClockZoneSchema).min(1).max(6),
  hour12: z.boolean().default(false),
});

export const WeatherPropsSchema = z.object({
  city: z.string().trim().min(1).max(80),
  country: z.string().trim().max(60).optional(),
  unit: z.enum(['C', 'F']).default('C'),
  showForecast: z.boolean().default(false),
});

export const PrayerTimesPropsSchema = z.object({
  city: z.string().trim().min(1).max(80),
  country: z.string().trim().max(60).optional(),
  method: z.number().int().min(0).max(23).default(13),
  showHijri: z.boolean().default(true),
});

const CurrencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Must be a 3-letter ISO currency code');

export const CurrencyPropsSchema = z.object({
  base: CurrencyCodeSchema.default('USD'),
  targets: z.array(CurrencyCodeSchema).min(1).max(5).default(['TRY', 'SAR', 'EUR']),
  amount: z.number().positive().max(1_000_000_000).default(100),
});

export const SafeHttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((u) => {
    try {
      const parsed = new URL(u);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Only http:// and https:// URLs are allowed');

export const LinkPropsSchema = z.object({
  url: SafeHttpUrlSchema,
  label: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional(),
  category: z.string().trim().max(40).optional(),
});

export const HabitPropsSchema = z.object({
  habitName: z.string().trim().min(1).max(100),
  targetPerDay: z.number().int().min(1).max(50).default(1),
  unit: z.string().trim().min(1).max(30).default('x'),
  currentCount: z.number().int().min(0).max(100).default(0),
  streakDays: z.number().int().min(0).max(3650).default(0),
  showProgress: z.boolean().default(true),
});

export const ChartPointSchema = z.object({
  label: z.string().trim().min(1).max(30),
  value: z.number().finite(),
});

export const ChartPropsSchema = z.object({
  chartType: z.enum(['bar', 'line']).default('bar'),
  unit: z.string().trim().max(20).optional(),
  data: z.array(ChartPointSchema).min(1).max(12),
  showAverage: z.boolean().default(true),
});

export type NoteProps = z.infer<typeof NotePropsSchema>;
export type TodoProps = z.infer<typeof TodoPropsSchema>;
export type CountdownProps = z.infer<typeof CountdownPropsSchema>;
export type ClockProps = z.infer<typeof ClockPropsSchema>;
export type WeatherProps = z.infer<typeof WeatherPropsSchema>;
export type PrayerTimesProps = z.infer<typeof PrayerTimesPropsSchema>;
export type CurrencyProps = z.infer<typeof CurrencyPropsSchema>;
export type LinkProps = z.infer<typeof LinkPropsSchema>;
export type HabitProps = z.infer<typeof HabitPropsSchema>;
export type ChartProps = z.infer<typeof ChartPropsSchema>;

export type WidgetPropsByType = {
  note: NoteProps;
  todo: TodoProps;
  countdown: CountdownProps;
  clock: ClockProps;
  weather: WeatherProps;
  prayer_times: PrayerTimesProps;
  currency: CurrencyProps;
  link: LinkProps;
  habit: HabitProps;
  chart: ChartProps;
};

const BaseWidgetFields = {
  title: z.string().trim().min(1).max(100),
  w: z.number().int().min(2).max(12),
  h: z.number().int().min(2).max(8),
};

export const WidgetSpecSchema = z.discriminatedUnion('type', [
  z.object({ ...BaseWidgetFields, type: z.literal('note'), props: NotePropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('todo'), props: TodoPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('countdown'), props: CountdownPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('clock'), props: ClockPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('weather'), props: WeatherPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('prayer_times'), props: PrayerTimesPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('currency'), props: CurrencyPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('link'), props: LinkPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('habit'), props: HabitPropsSchema }),
  z.object({ ...BaseWidgetFields, type: z.literal('chart'), props: ChartPropsSchema }),
]);

export type WidgetSpec = z.infer<typeof WidgetSpecSchema>;

export interface PinnedWidget {
  id: string;
  type: WidgetType;
  title: string;
  props: WidgetPropsByType[WidgetType];
  x: number;
  y: number;
  w: number;
  h: number;
  createdAt: string;
  updatedAt: string;
}

export const IntentResponseSchema = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('create'),
    message: z.string().trim().min(1).max(300),
    widget: WidgetSpecSchema,
  }),
  z.object({
    op: z.literal('update'),
    target_id: z.string().trim().min(1).max(80),
    message: z.string().trim().min(1).max(300),
    widget: WidgetSpecSchema,
  }),
  z.object({
    op: z.literal('delete'),
    target_id: z.string().trim().min(1).max(80),
    message: z.string().trim().min(1).max(300),
  }),
  z.object({
    op: z.literal('none'),
    message: z.string().trim().min(1).max(300),
  }),
]);

export type IntentResponse = z.infer<typeof IntentResponseSchema>;

export const DEFAULT_DIMENSIONS: Record<WidgetType, { w: number; h: number }> = {
  note: { w: 4, h: 3 },
  todo: { w: 4, h: 4 },
  countdown: { w: 4, h: 3 },
  clock: { w: 4, h: 3 },
  weather: { w: 4, h: 3 },
  prayer_times: { w: 4, h: 4 },
  currency: { w: 4, h: 3 },
  link: { w: 3, h: 2 },
  habit: { w: 4, h: 3 },
  chart: { w: 6, h: 4 },
};

const PROP_SCHEMAS: Record<WidgetType, z.ZodTypeAny> = {
  note: NotePropsSchema,
  todo: TodoPropsSchema,
  countdown: CountdownPropsSchema,
  clock: ClockPropsSchema,
  weather: WeatherPropsSchema,
  prayer_times: PrayerTimesPropsSchema,
  currency: CurrencyPropsSchema,
  link: LinkPropsSchema,
  habit: HabitPropsSchema,
  chart: ChartPropsSchema,
};

function sanitizeRawProps(type: WidgetType, rawProps: unknown): Record<string, unknown> {
  const src = (rawProps && typeof rawProps === 'object' ? rawProps : {}) as Record<string, unknown>;
  const cleaned: Record<string, unknown> = { ...src };

  if (type === 'todo' && Array.isArray(cleaned.items)) {
    cleaned.items = cleaned.items.map((item, idx) => {
      if (typeof item === 'string') {
        return { id: `item-${idx + 1}`, text: item, done: false };
      }
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : `item-${idx + 1}`,
        text: typeof obj.text === 'string' ? obj.text : String(obj.text ?? ''),
        done: Boolean(obj.done),
      };
    });
  }

  if (type === 'countdown' && cleaned.showProgress && !cleaned.startIso) {
    cleaned.startIso = new Date().toISOString();
  }

  return cleaned;
}

export interface ValidateIntentResult {
  ok: true;
  data: IntentResponse;
}

export interface ValidateIntentError {
  ok: false;
  errorCode: 'MALFORMED_JSON' | 'SCHEMA_VIOLATION' | 'MISSING_TARGET' | 'UNKNOWN_TARGET';
  errorMessage: string;
}

/**
 * Deterministically validates and normalizes raw LLM output against the Lawha contract.
 * Rejects unknown widget types, unsafe URLs, malformed fields, and missing/unknown target_id.
 */
export function validateIntentPayload(
  rawInput: unknown,
  existingIds?: string[]
): ValidateIntentResult | ValidateIntentError {
  let parsedJson: unknown = rawInput;
  if (typeof rawInput === 'string') {
    try {
      parsedJson = JSON.parse(rawInput);
    } catch {
      return {
        ok: false,
        errorCode: 'MALFORMED_JSON',
        errorMessage: 'Model response could not be parsed as valid JSON.',
      };
    }
  }

  if (!parsedJson || typeof parsedJson !== 'object') {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      errorMessage: 'Model response must be a JSON object.',
    };
  }

  const obj = { ...(parsedJson as Record<string, unknown>) };
  const opResult = z.enum(INTENT_OPS).safeParse(obj.op);
  if (!opResult.success) {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      errorMessage: `Unsupported operation "${String(obj.op)}". Expected create, update, delete, or none.`,
    };
  }

  const op = opResult.data;
  const message =
    typeof obj.message === 'string' && obj.message.trim().length > 0
      ? obj.message.trim().slice(0, 300)
      : op === 'create'
        ? 'Widget proposed.'
        : op === 'update'
          ? 'Widget update proposed.'
          : op === 'delete'
            ? 'Widget removal proposed.'
            : 'No canvas change needed.';

  if (op === 'none') {
    return { ok: true, data: { op: 'none', message } };
  }

  if (op === 'delete') {
    if (typeof obj.target_id !== 'string' || !obj.target_id.trim()) {
      return {
        ok: false,
        errorCode: 'MISSING_TARGET',
        errorMessage: 'Delete operation requires a valid target_id.',
      };
    }
    const targetId = obj.target_id.trim();
    if (existingIds && !existingIds.includes(targetId)) {
      return {
        ok: false,
        errorCode: 'UNKNOWN_TARGET',
        errorMessage: `Target widget "${targetId}" does not exist on the canvas.`,
      };
    }
    return { ok: true, data: { op: 'delete', target_id: targetId, message } };
  }

  if (op === 'update') {
    if (typeof obj.target_id !== 'string' || !obj.target_id.trim()) {
      return {
        ok: false,
        errorCode: 'MISSING_TARGET',
        errorMessage: 'Update operation requires a valid target_id.',
      };
    }
    const targetId = obj.target_id.trim();
    if (existingIds && !existingIds.includes(targetId)) {
      return {
        ok: false,
        errorCode: 'UNKNOWN_TARGET',
        errorMessage: `Target widget "${targetId}" does not exist on the canvas.`,
      };
    }
  }

  const rawWidget = obj.widget;
  if (!rawWidget || typeof rawWidget !== 'object') {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      errorMessage: `Operation "${op}" requires a widget object.`,
    };
  }

  const wObj = rawWidget as Record<string, unknown>;
  const typeParse = z.enum(WIDGET_TYPES).safeParse(wObj.type);
  if (!typeParse.success) {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      errorMessage: `Unknown widget type "${String(wObj.type)}". Allowed: ${WIDGET_TYPES.join(', ')}.`,
    };
  }

  const widgetType = typeParse.data;
  const defaults = DEFAULT_DIMENSIONS[widgetType];
  const normalizedW =
    typeof wObj.w === 'number' && Number.isFinite(wObj.w)
      ? Math.min(12, Math.max(2, Math.round(wObj.w)))
      : defaults.w;
  const normalizedH =
    typeof wObj.h === 'number' && Number.isFinite(wObj.h)
      ? Math.min(8, Math.max(2, Math.round(wObj.h)))
      : defaults.h;

  const cleanedProps = sanitizeRawProps(widgetType, wObj.props);
  const propResult = PROP_SCHEMAS[widgetType].safeParse(cleanedProps);
  if (!propResult.success) {
    const issue = propResult.error.issues[0];
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      errorMessage: `Invalid ${widgetType} props (${issue.path.join('.') || 'props'}): ${issue.message}`,
    };
  }

  const normalizedWidget = {
    type: widgetType,
    title: typeof wObj.title === 'string' && wObj.title.trim() ? wObj.title.trim().slice(0, 100) : widgetType,
    w: normalizedW,
    h: normalizedH,
    props: propResult.data,
  } as WidgetSpec;

  const finalPayload =
    op === 'create'
      ? { op: 'create' as const, message, widget: normalizedWidget }
      : { op: 'update' as const, target_id: String(obj.target_id).trim(), message, widget: normalizedWidget };

  const strictCheck = IntentResponseSchema.safeParse(finalPayload);
  if (!strictCheck.success) {
    return {
      ok: false,
      errorCode: 'SCHEMA_VIOLATION',
      errorMessage: strictCheck.error.issues[0]?.message ?? 'Schema validation failed.',
    };
  }

  return { ok: true, data: strictCheck.data };
}

export interface TokenUsageSummary {
  model: string;
  promptTokens: number;
  candidatesTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
}

/**
 * Computes approximate USD cost for Gemini Flash-Lite paid tier
 * ($0.10 / 1M input tokens, $0.40 / 1M output tokens) for transparency in README & UI.
 * Note: Free tier on Gemini AI Studio has $0 monetary charge within quota limits.
 */
export function computeTokenCost(
  model: string,
  usage: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number } | undefined,
  latencyMs: number
): TokenUsageSummary {
  const promptTokens = usage?.promptTokenCount ?? 0;
  const candidatesTokens = usage?.candidatesTokenCount ?? 0;
  const totalTokens = usage?.totalTokenCount ?? promptTokens + candidatesTokens;
  const estimatedCostUsd = (promptTokens / 1_000_000) * 0.1 + (candidatesTokens / 1_000_000) * 0.4;
  return {
    model,
    promptTokens,
    candidatesTokens,
    totalTokens,
    estimatedCostUsd: Number(estimatedCostUsd.toFixed(6)),
    latencyMs: Math.round(latencyMs),
  };
}
