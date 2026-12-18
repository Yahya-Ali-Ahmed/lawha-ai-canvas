import {
  AlertCircle,
  History,
  LogOut,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Responsive, WidthProvider, type Layout } from 'react-grid-layout';
import { LoginScreen } from './components/LoginScreen.tsx';
import { MemoryDrawer } from './components/MemoryDrawer.tsx';
import { PreviewModal, type PendingProposal } from './components/PreviewModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { submitIntent } from './lib/intentClient.ts';
import { getDirection, TRANSLATIONS, type Locale } from './lib/i18n.ts';
import {
  hasFirebaseConfig,
  loadLocalSession,
  loadUserCanvas,
  saveUserCanvas,
  signInLocalUsername,
  signInWithGoogleFirebase,
  signOutSession,
  subscribeFirebaseAuth,
  type AuthSession,
  type CanvasEvent,
  type UserCanvasState,
} from './lib/storage.ts';
import type { PinnedWidget, TokenUsageSummary, WidgetPropsByType } from './shared/schema.ts';
import { WidgetRenderer } from './widgets/WidgetRenderer.tsx';

const ResponsiveGridLayout = WidthProvider(Responsive);

function findNextPosition(widgets: PinnedWidget[], w: number): { x: number; y: number } {
  if (widgets.length === 0) return { x: 0, y: 0 };
  const maxY = widgets.reduce((acc, item) => Math.max(acc, item.y + item.h), 0);
  const lastRowItems = widgets.filter((item) => item.y + item.h === maxY);
  const usedRight = lastRowItems.reduce((acc, item) => Math.max(acc, item.x + item.w), 0);
  if (usedRight + w <= 12) {
    const rowTop = lastRowItems[0]?.y ?? maxY;
    return { x: usedRight, y: rowTop };
  }
  return { x: 0, y: maxY };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem('lawha_locale_v1');
    return saved === 'ar' || saved === 'en' || saved === 'tr' ? saved : 'tr';
  });
  const [session, setSession] = useState<AuthSession | null>(() => loadLocalSession());
  const [authError, setAuthError] = useState<string | null>(null);
  const [canvasState, setCanvasState] = useState<UserCanvasState>({ widgets: [], events: [] });
  const [loadedUid, setLoadedUid] = useState<string | null>(null);

  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [infoToast, setInfoToast] = useState<string | null>(null);
  const [proposal, setProposal] = useState<PendingProposal | null>(null);
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [lastUsage, setLastUsage] = useState<TokenUsageSummary | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const t = TRANSLATIONS[locale];
  const dir = getDirection(locale);

  useEffect(() => {
    localStorage.setItem('lawha_locale_v1', locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  useEffect(() => {
    if (!hasFirebaseConfig()) return;
    return subscribeFirebaseAuth((fbSession) => {
      if (fbSession) setSession(fbSession);
    });
  }, []);

  useEffect(() => {
    if (!session) {
      setCanvasState({ widgets: [], events: [] });
      setLoadedUid(null);
      setSelectedWidgetId(null);
      setProposal(null);
      return;
    }
    let cancelled = false;
    void loadUserCanvas(session).then((loaded) => {
      if (cancelled) return;
      setCanvasState(loaded);
      setLoadedUid(session.uid);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const commitState = useCallback(
    (next: UserCanvasState) => {
      setCanvasState(next);
      if (session && loadedUid === session.uid) {
        void saveUserCanvas(session, next);
      }
    },
    [session, loadedUid]
  );

  const appendEvent = useCallback(
    (
      nextWidgets: PinnedWidget[],
      eventMeta: Omit<CanvasEvent, 'id' | 'timestamp' | 'snapshot'>
    ) => {
      const event: CanvasEvent = {
        ...eventMeta,
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        snapshot: JSON.parse(JSON.stringify(nextWidgets)) as PinnedWidget[],
      };
      commitState({
        widgets: nextWidgets,
        events: [event, ...canvasState.events].slice(0, 60),
      });
    },
    [canvasState.events, commitState]
  );

  const handleLocalLogin = (username: string) => {
    try {
      setAuthError(null);
      setSession(signInLocalUsername(username));
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Login failed');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setAuthError(null);
      const fbSession = await signInWithGoogleFirebase();
      setSession(fbSession);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Google sign-in failed');
    }
  };

  const handleLogout = async () => {
    await signOutSession(session);
    setSession(null);
    setErrorBanner(null);
    setInfoToast(null);
  };

  const handleSubmitIntent = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt || submitting) return;

    setSubmitting(true);
    setErrorBanner(null);
    setInfoToast(null);

    const result = await submitIntent({
      prompt: cleanPrompt,
      locale,
      existingWidgets: canvasState.widgets,
      selectedWidgetId,
    });

    setSubmitting(false);

    if (!result.ok) {
      setErrorBanner(`${result.errorCode}: ${result.errorMessage}`);
      return;
    }

    setLastUsage(result.usage);
    const intent = result.data;

    if (intent.op === 'none') {
      setInfoToast(intent.message);
      return;
    }

    if (intent.op === 'delete') {
      const target = canvasState.widgets.find((w) => w.id === intent.target_id);
      if (!target) {
        setErrorBanner(`Target widget "${intent.target_id}" was not found.`);
        return;
      }
      const nextWidgets = canvasState.widgets.filter((w) => w.id !== target.id);
      if (selectedWidgetId === target.id) setSelectedWidgetId(null);
      appendEvent(nextWidgets, {
        kind: 'DELETED',
        summary: `Deleted "${target.title}" via prompt`,
        prompt: cleanPrompt,
        widgetTitle: target.title,
        widgetType: target.type,
        usage: result.usage,
      });
      setPrompt('');
      setInfoToast(intent.message);
      return;
    }

    if (intent.op === 'update') {
      setProposal({
        mode: 'update',
        targetId: intent.target_id,
        prompt: cleanPrompt,
        message: intent.message,
        widget: intent.widget,
      });
      setPrompt('');
      return;
    }

    setProposal({
      mode: 'create',
      prompt: cleanPrompt,
      message: intent.message,
      widget: intent.widget,
    });
    setPrompt('');
  };

  const handleAcceptProposal = () => {
    if (!proposal) return;
    const nowIso = new Date().toISOString();

    if (proposal.mode === 'update' && proposal.targetId) {
      const nextWidgets = canvasState.widgets.map((w) =>
        w.id === proposal.targetId
          ? {
              ...w,
              type: proposal.widget.type,
              title: proposal.widget.title,
              props: proposal.widget.props,
              w: proposal.widget.w,
              h: proposal.widget.h,
              updatedAt: nowIso,
            }
          : w
      );
      appendEvent(nextWidgets, {
        kind: 'UPDATED',
        summary: `Updated "${proposal.widget.title}"`,
        prompt: proposal.prompt,
        widgetTitle: proposal.widget.title,
        widgetType: proposal.widget.type,
        usage: lastUsage ?? undefined,
      });
      setProposal(null);
      setSelectedWidgetId(null);
      return;
    }

    const pos = findNextPosition(canvasState.widgets, proposal.widget.w);
    const created: PinnedWidget = {
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: proposal.widget.type,
      title: proposal.widget.title,
      props: proposal.widget.props,
      x: pos.x,
      y: pos.y,
      w: proposal.widget.w,
      h: proposal.widget.h,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const nextWidgets = [...canvasState.widgets, created];
    appendEvent(nextWidgets, {
      kind: 'PINNED',
      summary: `Pinned "${created.title}" (${created.type})`,
      prompt: proposal.prompt,
      widgetTitle: created.title,
      widgetType: created.type,
      usage: lastUsage ?? undefined,
    });
    setProposal(null);
  };

  const handleRejectProposal = () => {
    if (!proposal) return;
    appendEvent(canvasState.widgets, {
      kind: 'REJECTED',
      summary: `Rejected preview "${proposal.widget.title}" (${proposal.widget.type})`,
      prompt: proposal.prompt,
      widgetTitle: proposal.widget.title,
      widgetType: proposal.widget.type,
      usage: lastUsage ?? undefined,
    });
    setProposal(null);
  };

  const handleDeleteWidget = (id: string) => {
    const target = canvasState.widgets.find((w) => w.id === id);
    if (!target) return;
    const nextWidgets = canvasState.widgets.filter((w) => w.id !== id);
    if (selectedWidgetId === id) setSelectedWidgetId(null);
    appendEvent(nextWidgets, {
      kind: 'DELETED',
      summary: `Deleted "${target.title}"`,
      widgetTitle: target.title,
      widgetType: target.type,
    });
  };

  const handleUpdateWidgetProps = (
    id: string,
    nextProps: WidgetPropsByType[PinnedWidget['type']]
  ) => {
    const nowIso = new Date().toISOString();
    const nextWidgets = canvasState.widgets.map((w) =>
      w.id === id ? { ...w, props: nextProps, updatedAt: nowIso } : w
    );
    commitState({ ...canvasState, widgets: nextWidgets });
  };

  const syncGridPositions = (layout: Layout[]) => {
    const byId = new Map(layout.map((l) => [l.i, l]));
    let changed = false;
    const nowIso = new Date().toISOString();
    const nextWidgets = canvasState.widgets.map((w) => {
      const l = byId.get(w.id);
      if (!l) return w;
      if (l.x !== w.x || l.y !== w.y || l.w !== w.w || l.h !== w.h) {
        changed = true;
        return { ...w, x: l.x, y: l.y, w: l.w, h: l.h, updatedAt: nowIso };
      }
      return w;
    });
    if (changed) {
      appendEvent(nextWidgets, {
        kind: 'MOVED',
        summary: 'Adjusted widget layout (move / resize)',
      });
    }
  };

  const nudgeWidgetSize = (id: string, deltaW: number, deltaH: number) => {
    const nowIso = new Date().toISOString();
    const target = canvasState.widgets.find((w) => w.id === id);
    if (!target) return;
    const nextWidgets = canvasState.widgets.map((w) =>
      w.id === id
        ? {
            ...w,
            w: Math.min(12, Math.max(2, w.w + deltaW)),
            h: Math.min(8, Math.max(2, w.h + deltaH)),
            updatedAt: nowIso,
          }
        : w
    );
    appendEvent(nextWidgets, {
      kind: 'MOVED',
      summary: `Resized "${target.title}"`,
      widgetTitle: target.title,
      widgetType: target.type,
    });
  };

  const handleUndo = () => {
    if (canvasState.events.length === 0) return;
    const prevSnapshot = canvasState.events[1]?.snapshot ?? [];
    appendEvent(prevSnapshot, {
      kind: 'RESTORED',
      summary: 'Undid last canvas change',
    });
  };

  const handleRestoreSnapshot = (eventId: string) => {
    const ev = canvasState.events.find((item) => item.id === eventId);
    if (!ev) return;
    appendEvent(ev.snapshot, {
      kind: 'RESTORED',
      summary: `Restored snapshot from ${new Date(ev.timestamp).toLocaleTimeString()}`,
    });
    setMemoryOpen(false);
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setErrorBanner(t.voiceUnsupported);
      return;
    }
    const rec = new SpeechCtor();
    rec.lang = locale === 'ar' ? 'ar-SA' : locale === 'en' ? 'en-US' : 'tr-TR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = (ev) => {
      setErrorBanner(`Voice input error: ${ev.error}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const layouts = useMemo(
    () => ({
      lg: canvasState.widgets.map((w) => ({
        i: w.id,
        x: w.x,
        y: w.y,
        w: w.w,
        h: w.h,
        minW: 2,
        minH: 2,
      })),
    }),
    [canvasState.widgets]
  );

  const selectedWidget = useMemo(
    () => canvasState.widgets.find((w) => w.id === selectedWidgetId) ?? null,
    [canvasState.widgets, selectedWidgetId]
  );

  if (!session) {
    return (
      <LoginScreen
        locale={locale}
        onChangeLocale={setLocale}
        onLocalLogin={handleLocalLogin}
        onGoogleLogin={handleGoogleLogin}
        authError={authError}
      />
    );
  }

  return (
    <div dir={dir} className="lawha-grid-bg flex min-h-screen flex-col text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b0f17]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">{t.appName}</span>
                <span
                  data-testid="widget-count"
                  className="rounded-full border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                >
                  {canvasState.widgets.length} {t.widgetsCount}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">@{session.username}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastUsage && (
              <div
                data-testid="usage-pill"
                className="hidden items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] text-slate-400 md:inline-flex"
              >
                <span className="text-emerald-400">{lastUsage.model}</span>
                <span>·</span>
                <span>{lastUsage.totalTokens} tok</span>
                <span>·</span>
                <span>${lastUsage.estimatedCostUsd.toFixed(6)}</span>
                <span>·</span>
                <span>{lastUsage.latencyMs}ms</span>
              </div>
            )}

            <div className="flex items-center rounded-full border border-slate-800 bg-slate-900 p-0.5">
              {(['tr', 'ar', 'en'] as Locale[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  data-testid={`lang-${lang}`}
                  onClick={() => setLocale(lang)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
                    locale === lang
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="memory-open"
              onClick={() => setMemoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/40"
            >
              <History className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">{t.memoryButton}</span>
              <span className="rounded bg-slate-800 px-1.5 font-mono text-[10px]">
                {canvasState.events.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.settingsButton}
              className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              data-testid="logout-button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-36 pt-6">
        {errorBanner && (
          <div
            data-testid="error-banner"
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="rounded-lg px-2 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
            >
              {t.errorDismiss}
            </button>
          </div>
        )}

        {infoToast && (
          <div
            data-testid="info-toast"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100"
          >
            <span>{infoToast}</span>
            <button
              type="button"
              onClick={() => setInfoToast(null)}
              className="rounded p-1 hover:bg-emerald-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {canvasState.widgets.length === 0 ? (
          <div
            data-testid="empty-canvas"
            className="flex min-h-[58vh] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800/90 bg-slate-900/20 p-8 text-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-white">{t.emptyTitle}</h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-400">
              {t.emptySubtitle}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {t.samplePrompts.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPrompt(sample.prompt)}
                  className="rounded-full border border-slate-700/80 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div data-testid="canvas-grid">
            <ResponsiveGridLayout
              className="layout"
              layouts={layouts}
              breakpoints={{ lg: 1024, md: 768, sm: 480 }}
              cols={{ lg: 12, md: 8, sm: 4 }}
              rowHeight={76}
              margin={[16, 16]}
              draggableHandle=".lawha-drag-handle"
              onDragStop={(layout) => syncGridPositions(layout)}
              onResizeStop={(layout) => syncGridPositions(layout)}
            >
              {canvasState.widgets.map((widget) => {
                const isSelected = selectedWidgetId === widget.id;
                return (
                  <div
                    key={widget.id}
                    data-testid={`widget-card-${widget.type}`}
                    data-widget-id={widget.id}
                    className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#131b2b]/95 shadow-xl backdrop-blur transition ${
                      isSelected
                        ? 'border-emerald-400 ring-2 ring-emerald-500/40'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/60 px-3.5 py-2">
                      <div className="lawha-drag-handle flex min-w-0 flex-1 cursor-grab items-center gap-2 active:cursor-grabbing">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                        <span className="truncate text-xs font-semibold text-white">
                          {widget.title}
                        </span>
                        <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                          {widget.type}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid={`widget-shrink-${widget.id}`}
                          onClick={() => nudgeWidgetSize(widget.id, -1, 0)}
                          title="Shrink"
                          aria-label="Shrink widget"
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Minimize2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          data-testid={`widget-expand-${widget.id}`}
                          onClick={() => nudgeWidgetSize(widget.id, 1, 1)}
                          title="Expand"
                          aria-label="Expand widget"
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                        >
                          <Maximize2 className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          data-testid={`widget-select-${widget.id}`}
                          onClick={() =>
                            setSelectedWidgetId((prev) => (prev === widget.id ? null : widget.id))
                          }
                          title={t.selectToImprove}
                          aria-label={t.selectToImprove}
                          className={`rounded-md p-1 transition ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'text-slate-400 hover:bg-slate-800 hover:text-emerald-300'
                          }`}
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`widget-delete-${widget.id}`}
                          onClick={() => handleDeleteWidget(widget.id)}
                          title={t.deleteWidget}
                          aria-label={t.deleteWidget}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="min-h-0 flex-1 overflow-hidden p-3.5">
                      <WidgetRenderer
                        type={widget.type}
                        props={widget.props}
                        onUpdateProps={(nextProps) => handleUpdateWidgetProps(widget.id, nextProps)}
                      />
                    </div>
                  </div>
                );
              })}
            </ResponsiveGridLayout>
          </div>
        )}
      </main>

      {proposal && (
        <PreviewModal
          locale={locale}
          proposal={proposal}
          onAccept={handleAcceptProposal}
          onReject={handleRejectProposal}
        />
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/80 bg-[#0b0f17]/90 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto max-w-4xl">
          {selectedWidget && (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-200">
                <Wand2 className="h-3.5 w-3.5" />
                <strong>{t.editSelectedBadge}:</strong> {selectedWidget.title} ({selectedWidget.type})
              </span>
              <button
                type="button"
                onClick={() => setSelectedWidgetId(null)}
                className="text-emerald-300 underline-offset-2 hover:underline"
              >
                {t.clearSelection}
              </button>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmitIntent(e)} className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={listening ? t.voiceStop : t.voiceStart}
              className={`shrink-0 rounded-xl border p-3 transition ${
                listening
                  ? 'animate-pulse border-rose-500 bg-rose-500/20 text-rose-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>

            <input
              type="text"
              data-testid="intent-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={selectedWidget ? t.editModeHint : t.promptPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />

            <button
              type="submit"
              data-testid="intent-submit"
              disabled={submitting || !prompt.trim()}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/60 transition hover:from-emerald-500 hover:to-teal-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? t.sendingButton : t.sendButton}</span>
            </button>
          </form>
        </div>
      </div>

      <MemoryDrawer
        locale={locale}
        open={memoryOpen}
        events={canvasState.events}
        onClose={() => setMemoryOpen(false)}
        onUndo={handleUndo}
        onRestore={handleRestoreSnapshot}
      />

      <SettingsModal
        locale={locale}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
export default App;
