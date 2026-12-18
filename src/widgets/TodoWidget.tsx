import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import type { TodoProps } from '../shared/schema.ts';

export function TodoWidget({
  props,
  onUpdateProps,
  readonly = false,
}: {
  props: TodoProps;
  onUpdateProps?: (next: TodoProps) => void;
  readonly?: boolean;
}) {
  const [draft, setDraft] = useState('');
  const completedCount = props.items.filter((i) => i.done).length;
  const pct = props.items.length > 0 ? Math.round((completedCount / props.items.length) * 100) : 0;

  const toggleItem = (id: string) => {
    if (readonly || !onUpdateProps) return;
    onUpdateProps({
      ...props,
      items: props.items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)),
    });
  };

  const addItem = () => {
    const text = draft.trim();
    if (!text || readonly || !onUpdateProps) return;
    onUpdateProps({
      ...props,
      items: [...props.items, { id: `t-${Date.now()}`, text, done: false }],
    });
    setDraft('');
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      {props.showProgress && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              {completedCount}/{props.items.length}
            </span>
            <span className="font-mono text-emerald-400">{pct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <ul className="flex-1 space-y-1.5 overflow-y-auto pr-1">
        {props.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={readonly}
              onClick={() => toggleItem(item.id)}
              className={`flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2 text-start text-xs transition ${
                item.done
                  ? 'border-emerald-500/20 bg-emerald-500/5 text-slate-400 line-through'
                  : 'border-slate-800 bg-slate-900/60 text-slate-200 hover:border-slate-700'
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  item.done
                    ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                    : 'border-slate-600 bg-slate-950'
                }`}
              >
                {item.done && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span className="flex-1 break-words">{item.text}</span>
            </button>
          </li>
        ))}
      </ul>

      {!readonly && onUpdateProps && (
        <div className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
            placeholder="+"
            aria-label="Add todo item"
            className="min-w-0 flex-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={addItem}
            aria-label="Add task"
            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:bg-emerald-600 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
