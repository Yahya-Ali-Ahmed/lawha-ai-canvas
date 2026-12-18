import { Check, Sparkles, X } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '../lib/i18n.ts';
import type { WidgetSpec } from '../shared/schema.ts';
import { WidgetRenderer } from '../widgets/WidgetRenderer.tsx';

export interface PendingProposal {
  mode: 'create' | 'update';
  targetId?: string;
  prompt: string;
  message: string;
  widget: WidgetSpec;
}

export function PreviewModal({
  locale,
  proposal,
  onAccept,
  onReject,
}: {
  locale: Locale;
  proposal: PendingProposal;
  onAccept: () => void;
  onReject: () => void;
}) {
  const t = TRANSLATIONS[locale];

  return (
    <div
      data-testid="preview-card"
      className="fixed inset-x-0 bottom-24 z-40 mx-auto max-w-xl px-4"
    >
      <div className="rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-4 shadow-2xl shadow-black/70 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <Sparkles className="h-3 w-3" /> {t.previewBadge}
            </span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
              {proposal.widget.type}
            </span>
          </div>
          <span className="text-xs font-medium text-amber-300">
            {proposal.mode === 'update' ? t.updateQuestion : t.keepQuestion}
          </span>
        </div>

        <p className="mt-2 text-xs text-slate-300">{proposal.message}</p>

        <div className="mt-3 rounded-xl border border-slate-800 bg-[#0b0f17]/90 p-3">
          <div className="mb-2 flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="text-sm font-semibold text-white">{proposal.widget.title}</span>
            <span className="font-mono text-[10px] text-slate-500">
              {proposal.widget.w}x{proposal.widget.h}
            </span>
          </div>
          <div className="max-h-56 overflow-y-auto">
            <WidgetRenderer
              type={proposal.widget.type}
              props={proposal.widget.props}
              readonly
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-end gap-2.5">
          <button
            type="button"
            data-testid="preview-reject"
            onClick={onReject}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            <X className="h-3.5 w-3.5" /> {t.noDiscard}
          </button>
          <button
            type="button"
            data-testid="preview-accept"
            onClick={onAccept}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-950/60 transition hover:bg-emerald-500"
          >
            <Check className="h-3.5 w-3.5" /> {t.yesKeep}
          </button>
        </div>
      </div>
    </div>
  );
}
