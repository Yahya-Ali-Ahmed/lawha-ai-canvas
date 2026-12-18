import { ArrowRightLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CurrencyProps } from '../shared/schema.ts';

export function CurrencyWidget({ props }: { props: CurrencyProps }) {
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [amount, setAmount] = useState<number>(props.amount ?? 100);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAmount(props.amount ?? 100);
  }, [props.amount]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `https://open.er-api.com/v6/latest/${encodeURIComponent(props.base)}`
        );
        if (!res.ok) throw new Error(`FX API error (${res.status})`);
        const json = (await res.json()) as { result?: string; rates?: Record<string, number> };
        if (!json.rates) throw new Error('Exchange rates unavailable');
        if (!cancelled) setRates(json.rates);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'FX unavailable');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [props.base]);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-xs text-slate-400">Loading FX rates…</div>;
  }
  if (error || !rates) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center text-xs text-amber-200">
        {error ?? 'FX unavailable'}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
        <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-400" />
        <input
          type="number"
          min={0.01}
          step="any"
          value={amount}
          onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
          aria-label="Currency amount"
          className="w-24 bg-transparent font-mono text-sm font-semibold text-white focus:outline-none"
        />
        <span className="ml-auto rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-300">
          {props.base}
        </span>
      </div>

      <div className="space-y-1.5 overflow-y-auto">
        {props.targets.map((code) => {
          const rate = rates[code];
          const converted = typeof rate === 'number' ? (amount * rate).toFixed(2) : 'N/A';
          return (
            <div
              key={code}
              className="flex items-center justify-between rounded-lg border border-slate-800/70 bg-slate-900/50 px-2.5 py-1.5 text-xs"
            >
              <span className="font-mono font-medium text-slate-300">{code}</span>
              <span className="font-mono font-semibold text-white">{converted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
