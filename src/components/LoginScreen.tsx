import { Sparkles, UserCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getDirection, TRANSLATIONS, type Locale } from '../lib/i18n.ts';
import { hasFirebaseConfig } from '../lib/storage.ts';

export function LoginScreen({
  locale,
  onChangeLocale,
  onLocalLogin,
  onGoogleLogin,
  authError,
}: {
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  onLocalLogin: (username: string) => void;
  onGoogleLogin: () => Promise<void>;
  authError: string | null;
}) {
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const t = TRANSLATIONS[locale];
  const dir = getDirection(locale);
  const firebaseReady = hasFirebaseConfig();

  const submitForm = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    onLocalLogin(username);
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await onGoogleLogin();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      dir={dir}
      className="lawha-grid-bg flex min-h-screen flex-col items-center justify-center p-4"
    >
      <div className="mb-6 flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 p-1">
        {(['tr', 'ar', 'en'] as Locale[]).map((lang) => (
          <button
            key={lang}
            type="button"
            onClick={() => onChangeLocale(lang)}
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase transition ${
              locale === lang
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {lang}
          </button>
        ))}
      </div>

      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-7 shadow-2xl backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-900/40">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{t.appName}</h1>
            <p className="text-xs text-slate-400">{t.tagline}</p>
          </div>
        </div>

        <h2 className="mt-6 text-lg font-semibold text-white">{t.loginTitle}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{t.loginSubtitle}</p>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
          <UserCheck className="h-3.5 w-3.5" />
          {firebaseReady ? t.authFirebaseBadge : t.authFallbackBadge}
        </div>

        {firebaseReady && (
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:opacity-60"
          >
            {t.googleLoginButton}
          </button>
        )}

        <form onSubmit={submitForm} className="mt-5 space-y-4">
          <div>
            <label htmlFor="username-input" className="block text-xs font-medium text-slate-300">
              {t.usernameLabel}
            </label>
            <input
              id="username-input"
              data-testid="login-username"
              type="text"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t.usernamePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {authError}
            </div>
          )}

          <button
            type="submit"
            data-testid="login-submit"
            className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/50 transition hover:from-emerald-500 hover:to-teal-400"
          >
            {t.loginButton}
          </button>
        </form>
      </div>
    </div>
  );
}
