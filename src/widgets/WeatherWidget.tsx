import { Cloud, CloudRain, Sun, Wind, Droplets } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { WeatherProps } from '../shared/schema.ts';

interface WeatherData {
  resolvedName: string;
  temp: number;
  apparent: number;
  humidity: number;
  windKmh: number;
  code: number;
  forecast: Array<{ date: string; max: number; min: number }>;
}

function describeWeatherCode(code: number): { label: string; icon: 'sun' | 'cloud' | 'rain' } {
  if (code === 0 || code === 1) return { label: 'Clear', icon: 'sun' };
  if (code >= 51 && code <= 86) return { label: 'Rain / Showers', icon: 'rain' };
  return { label: 'Cloudy', icon: 'cloud' };
}

export function WeatherWidget({ props }: { props: WeatherProps }) {
  const [data, setData] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            props.city
          )}&count=1&language=en&format=json`
        );
        if (!geoRes.ok) throw new Error(`Geocoding failed (${geoRes.status})`);
        const geo = (await geoRes.json()) as {
          results?: Array<{ latitude: number; longitude: number; name: string; country?: string }>;
        };
        const first = geo.results?.[0];
        if (!first) throw new Error(`City "${props.city}" not found`);

        const unitParam = props.unit === 'F' ? '&temperature_unit=fahrenheit' : '';
        const wxRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${first.latitude}&longitude=${first.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&forecast_days=3&timezone=auto${unitParam}`
        );
        if (!wxRes.ok) throw new Error(`Weather API failed (${wxRes.status})`);
        const wx = (await wxRes.json()) as {
          current: {
            temperature_2m: number;
            apparent_temperature: number;
            relative_humidity_2m: number;
            wind_speed_10m: number;
            weather_code: number;
          };
          daily?: {
            time: string[];
            temperature_2m_max: number[];
            temperature_2m_min: number[];
          };
        };

        if (cancelled) return;
        const forecast = (wx.daily?.time ?? []).map((date, idx) => ({
          date: date.slice(5),
          max: Math.round(wx.daily?.temperature_2m_max[idx] ?? 0),
          min: Math.round(wx.daily?.temperature_2m_min[idx] ?? 0),
        }));

        setData({
          resolvedName: first.country ? `${first.name}, ${first.country}` : first.name,
          temp: Math.round(wx.current.temperature_2m),
          apparent: Math.round(wx.current.apparent_temperature),
          humidity: Math.round(wx.current.relative_humidity_2m),
          windKmh: Math.round(wx.current.wind_speed_10m),
          code: wx.current.weather_code,
          forecast,
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Weather unavailable');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [props.city, props.unit]);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-xs text-slate-400">Loading weather…</div>;
  }
  if (error || !data) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center text-xs text-amber-200">
        {error ?? 'Weather unavailable'}
      </div>
    );
  }

  const desc = describeWeatherCode(data.code);
  const Icon = desc.icon === 'sun' ? Sun : desc.icon === 'rain' ? CloudRain : Cloud;
  const unitSym = props.unit === 'F' ? '°F' : '°C';

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-400">{data.resolvedName}</div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-white">
              {data.temp}
              {unitSym}
            </span>
            <span className="text-xs text-slate-400">{desc.label}</span>
          </div>
        </div>
        <div className="rounded-2xl bg-sky-500/15 p-3 text-sky-400">
          <Icon className="h-7 w-7" />
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-slate-300">
        <span className="flex items-center gap-1">
          <Droplets className="h-3.5 w-3.5 text-sky-400" /> {data.humidity}%
        </span>
        <span className="flex items-center gap-1">
          <Wind className="h-3.5 w-3.5 text-teal-400" /> {data.windKmh} km/h
        </span>
        <span className="text-slate-400">Feels {data.apparent}{unitSym}</span>
      </div>

      {props.showForecast && data.forecast.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5 border-t border-slate-800 pt-2">
          {data.forecast.map((d) => (
            <div key={d.date} className="rounded-lg bg-slate-900/70 px-2 py-1 text-center text-[11px]">
              <div className="text-slate-400">{d.date}</div>
              <div className="font-mono text-slate-100">
                {d.max}° / {d.min}°
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
