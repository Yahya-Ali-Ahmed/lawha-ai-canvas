import { MoonStar } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PrayerTimesProps } from '../shared/schema.ts';

interface PrayerData {
  timings: Array<{ name: string; time: string }>;
  hijriDate: string;
  gregorianDate: string;
}

const PRAYER_KEYS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;

export function PrayerTimesWidget({ props }: { props: PrayerTimesProps }) {
  const [data, setData] = useState<PrayerData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const countryParam = props.country || (props.city.toLowerCase().includes('makk') ? 'Saudi Arabia' : 'Turkey');
        const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
          props.city
        )}&country=${encodeURIComponent(countryParam)}&method=${props.method}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Aladhan API error (${res.status})`);
        const json = (await res.json()) as {
          code: number;
          data?: {
            timings: Record<string, string>;
            date?: {
              readable?: string;
              hijri?: { date?: string; month?: { en?: string; ar?: string }; year?: string };
            };
          };
        };
        if (!json.data?.timings) throw new Error('Prayer times unavailable for this city');
        if (cancelled) return;

        const hijri = json.data.date?.hijri;
        const hijriDate = hijri
          ? `${hijri.date ?? ''} ${hijri.month?.ar ?? hijri.month?.en ?? ''}`.trim()
          : '';

        setData({
          timings: PRAYER_KEYS.map((k) => ({
            name: k,
            time: (json.data?.timings[k] ?? '--:--').split(' ')[0],
          })),
          hijriDate,
          gregorianDate: json.data.date?.readable ?? '',
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Prayer times unavailable');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [props.city, props.country, props.method]);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-xs text-slate-400">Loading prayer times…</div>;
  }
  if (error || !data) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center text-xs text-amber-200">
        {error ?? 'Prayer times unavailable'}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-start gap-3 overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div>
          <div className="text-xs font-semibold text-emerald-400">{props.city}</div>
          {props.showHijri && data.hijriDate && (
            <div className="text-[11px] text-amber-300/90">{data.hijriDate}</div>
          )}
        </div>
        <MoonStar className="h-4 w-4 text-emerald-400" />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {data.timings.map((row) => (
          <div
            key={row.name}
            className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-xs"
          >
            <span className="text-slate-300">{row.name}</span>
            <span className="font-mono font-semibold text-white">{row.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
