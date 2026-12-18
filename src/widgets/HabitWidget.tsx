import { Flame, Minus, Plus } from 'lucide-react';
import type { HabitProps } from '../shared/schema.ts';

export function HabitWidget({
  props,
  onUpdateProps,
  readonly = false,
}: {
  props: HabitProps;
  onUpdateProps?: (next: HabitProps) => void;
  readonly?: boolean;
}) {
  const pct = Math.min(100, Math.round((props.currentCount / Math.max(1, props.targetPerDay)) * 100));

  const adjust = (delta: number) => {
    if (readonly || !onUpdateProps) return;
    const nextCount = Math.max(0, Math.min(100, props.currentCount + delta));
    onUpdateProps({ ...props, currentCount: nextCount });
  };

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">{props.habitName}</div>
          <div className="font-mono text-xs text-slate-400">
            {props.currentCount} / {props.targetPerDay} {props.unit}
          </div>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-amber-300">
          <Flame className="h-3.5 w-3.5" /> {props.streakDays}d
        </span>
      </div>

      {props.showProgress && (
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {!readonly && onUpdateProps && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => adjust(-1)}
            aria-label="Decrease habit"
            className="flex flex-1 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-slate-300 hover:bg-slate-800"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => adjust(1)}
            aria-label="Increase habit"
            className="flex flex-1 items-center justify-center rounded-lg bg-emerald-600 py-1.5 font-semibold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
