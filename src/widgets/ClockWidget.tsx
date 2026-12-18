import { useEffect, useState } from 'react';
import type { ClockProps } from '../shared/schema.ts';
import { getNowMs } from './timeSource.ts';

export function ClockWidget({ props }: { props: ClockProps }) {
  const [nowMs, setNowMs] = useState<number>(() => getNowMs());

  useEffect(() => {
    const win = window as unknown as { __LAWHA_FIXED_NOW__?: number };
    if (typeof win.__LAWHA_FIXED_NOW__ === 'number') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const now = new Date(nowMs);

  return (
    <div className="flex h-full flex-col justify-center gap-2 overflow-y-auto">
      {props.zones.map((zone) => {
        let timeStr = '--:--';
        let dateStr = '';
        try {
          timeStr = new Intl.DateTimeFormat('en-GB', {
            timeZone: zone.timeZone,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: props.hour12,
          }).format(now);
          dateStr = new Intl.DateTimeFormat('en-GB', {
            timeZone: zone.timeZone,
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          }).format(now);
        } catch {
          timeStr = 'Invalid TZ';
        }
        return (
          <div
            key={`${zone.label}-${zone.timeZone}`}
            className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/70 px-3 py-2"
          >
            <div>
              <div className="text-sm font-medium text-slate-100">{zone.label}</div>
              <div className="text-[11px] text-slate-400">{dateStr}</div>
            </div>
            <div className="font-mono text-lg font-semibold text-emerald-400">{timeStr}</div>
          </div>
        );
      })}
    </div>
  );
}
