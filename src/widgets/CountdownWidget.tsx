import { useEffect, useState } from 'react';
import type { CountdownProps } from '../shared/schema.ts';
import { getNowMs } from './timeSource.ts';

export function CountdownWidget({ props }: { props: CountdownProps }) {
  const [nowMs, setNowMs] = useState<number>(() => getNowMs());

  useEffect(() => {
    const win = window as unknown as { __LAWHA_FIXED_NOW__?: number };
    if (typeof win.__LAWHA_FIXED_NOW__ === 'number') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = Date.parse(props.targetIso);
  const diff = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);

  const startMs = props.startIso ? Date.parse(props.startIso) : targetMs - 30 * 86_400_000;
  const totalSpan = Math.max(1, targetMs - startMs);
  const elapsed = Math.min(totalSpan, Math.max(0, nowMs - startMs));
  const progressPct = Math.round((elapsed / totalSpan) * 100);

  const cells = [
    { label: 'D', val: days },
    { label: 'H', val: hours },
    { label: 'M', val: minutes },
    { label: 'S', val: seconds },
  ];

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div>
        {props.eventLabel && (
          <div className="text-xs font-medium text-emerald-400">{props.eventLabel}</div>
        )}
        <div className="mt-0.5 font-mono text-[11px] text-slate-400">
          {new Date(targetMs).toLocaleString()}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cells.map((c) => (
          <div
            key={c.label}
            className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-900/80 py-2"
          >
            <span className="font-mono text-xl font-bold text-white">
              {String(c.val).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">{c.label}</span>
          </div>
        ))}
      </div>

      {props.showProgress && (
        <div data-testid="countdown-progress" className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Progress</span>
            <span className="font-mono text-amber-400">{progressPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
