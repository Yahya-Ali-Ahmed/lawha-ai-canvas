import { History, RotateCcw, Undo2, X } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '../lib/i18n.ts';
import type { CanvasEvent } from '../lib/storage.ts';

export function MemoryDrawer({
  locale,
  open,
  events,
  onClose,
  onUndo,
  onRestore,
}: {
  locale: Locale;
  open: boolean;
  events: CanvasEvent[];
  onClose: () => void;
  onUndo: () => void;
  onRestore: (eventId: string) => void;
}) {
  if (!open) return null;
  const t = TRANSLATIONS[locale];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
      <aside
        data-testid="memory-drawer"
        className="flex h-full w-full max-w-md flex-col border-s border-slate-800 bg-slate-950 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <History className="h-4 w-4 text-emerald-400" />
            {t.memoryTitle}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory drawer"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-xs text-slate-400">{events.length} events</span>
          <button
            type="button"
            disabled={events.length === 0}
            onClick={onUndo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/50 disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" /> {t.undoButton}
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {events.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs leading-relaxed text-slate-400">
              {t.memoryEmpty}
            </p>
          ) : (
            events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {ev.kind}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="mt-1.5 font-medium text-slate-100">{ev.summary}</div>
                {ev.prompt && (
                  <div className="mt-1 truncate text-[11px] text-slate-400">“{ev.prompt}”</div>
                )}
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{ev.snapshot.length} widgets</span>
                  <button
                    type="button"
                    onClick={() => onRestore(ev.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-emerald-400 hover:bg-emerald-500/10"
                  >
                    <RotateCcw className="h-3 w-3" /> {t.restoreSnapshot}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
