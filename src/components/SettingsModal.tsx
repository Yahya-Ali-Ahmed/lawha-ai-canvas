import { KeyRound, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { TRANSLATIONS, type Locale } from '../lib/i18n.ts';
import { getUserGeminiKey, setUserGeminiKey } from '../lib/storage.ts';

export function SettingsModal({
  locale,
  open,
  onClose,
}: {
  locale: Locale;
  open: boolean;
  onClose: () => void;
}) {
  const [keyInput, setKeyInput] = useState(() => getUserGeminiKey());
  if (!open) return null;
  const t = TRANSLATIONS[locale];

  const handleSave = () => {
    setUserGeminiKey(keyInput);
    onClose();
  };

  const handleClear = () => {
    setKeyInput('');
    setUserGeminiKey('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <KeyRound className="h-4 w-4 text-emerald-400" />
            {t.settingsTitle}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <label htmlFor="byok-input" className="block text-xs font-medium text-slate-300">
            {t.apiKeyLabel}
          </label>
          <input
            id="byok-input"
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="AIza..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          <p className="text-[11px] leading-relaxed text-slate-400">{t.apiKeyHint}</p>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" /> {t.clearKey}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            {t.saveSettings}
          </button>
        </div>
      </div>
    </div>
  );
}
