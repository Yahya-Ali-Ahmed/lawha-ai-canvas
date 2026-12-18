import { ExternalLink } from 'lucide-react';
import type { LinkProps } from '../shared/schema.ts';

export function LinkWidget({ props }: { props: LinkProps }) {
  let hostname = props.url;
  try {
    hostname = new URL(props.url).hostname;
  } catch {
    hostname = props.url;
  }

  return (
    <a
      href={props.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 transition hover:border-emerald-500/50 hover:bg-slate-900"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-white group-hover:text-emerald-300">
            {props.label}
          </div>
          {props.description && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-400">{props.description}</p>
          )}
        </div>
        <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-emerald-400" />
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <span className="font-mono">{hostname}</span>
        {props.category && (
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-300">
            {props.category}
          </span>
        )}
      </div>
    </a>
  );
}
