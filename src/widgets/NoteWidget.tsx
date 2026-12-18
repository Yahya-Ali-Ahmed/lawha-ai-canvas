import type { NoteProps } from '../shared/schema.ts';

const NOTE_THEMES: Record<NoteProps['color'], string> = {
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-100',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100',
  sky: 'border-sky-500/30 bg-sky-500/10 text-sky-100',
  rose: 'border-rose-500/30 bg-rose-500/10 text-rose-100',
  slate: 'border-slate-600/50 bg-slate-800/60 text-slate-100',
};

export function NoteWidget({ props }: { props: NoteProps }) {
  const theme = NOTE_THEMES[props.color ?? 'amber'];
  return (
    <div className={`flex h-full flex-col justify-between rounded-xl border p-3.5 ${theme}`}>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{props.text}</p>
      {props.tag && (
        <div className="mt-3 flex justify-end">
          <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-medium tracking-wide opacity-85">
            #{props.tag}
          </span>
        </div>
      )}
    </div>
  );
}
