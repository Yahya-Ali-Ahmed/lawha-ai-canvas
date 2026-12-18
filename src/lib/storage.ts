import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import type { PinnedWidget, TokenUsageSummary, WidgetType } from '../shared/schema.ts';

export interface CanvasEvent {
  id: string;
  timestamp: string;
  kind: 'PINNED' | 'REJECTED' | 'UPDATED' | 'MOVED' | 'DELETED' | 'RESTORED';
  summary: string;
  prompt?: string;
  widgetTitle?: string;
  widgetType?: WidgetType;
  usage?: TokenUsageSummary;
  snapshot: PinnedWidget[];
}

export interface UserCanvasState {
  widgets: PinnedWidget[];
  events: CanvasEvent[];
}

export interface AuthSession {
  mode: 'firebase' | 'local';
  uid: string;
  username: string;
  displayName: string;
}

const SESSION_KEY = 'lawha_active_session_v1';
const USER_PREFIX = 'lawha_canvas_v1:';
const API_KEY_STORAGE = 'lawha_user_gemini_key_v1';

export function hasFirebaseConfig(): boolean {
  return Boolean(
    import.meta.env?.VITE_FIREBASE_API_KEY && import.meta.env?.VITE_FIREBASE_PROJECT_ID
  );
}

function getFirebaseServices() {
  if (!hasFirebaseConfig()) return null;
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  const app = getApps().length ? getApps()[0] : initializeApp(config);
  return {
    auth: getAuth(app),
    db: getFirestore(app),
  };
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '_')
    .slice(0, 48);
}

export function loadLocalSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.uid || !parsed?.username) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signInLocalUsername(rawUsername: string): AuthSession {
  const clean = normalizeUsername(rawUsername);
  if (!clean) {
    throw new Error('Username cannot be empty.');
  }
  const session: AuthSession = {
    mode: 'local',
    uid: `local:${clean}`,
    username: clean,
    displayName: rawUsername.trim(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function signInWithGoogleFirebase(): Promise<AuthSession> {
  const fb = getFirebaseServices();
  if (!fb) {
    throw new Error('Firebase is not configured.');
  }
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(fb.auth, provider);
  const u = cred.user;
  return {
    mode: 'firebase',
    uid: u.uid,
    username: u.email ?? u.uid,
    displayName: u.displayName ?? u.email ?? 'Google User',
  };
}

export function subscribeFirebaseAuth(cb: (session: AuthSession | null) => void): () => void {
  const fb = getFirebaseServices();
  if (!fb) return () => {};
  return onAuthStateChanged(fb.auth, (user: FirebaseUser | null) => {
    if (!user) {
      cb(null);
      return;
    }
    cb({
      mode: 'firebase',
      uid: user.uid,
      username: user.email ?? user.uid,
      displayName: user.displayName ?? user.email ?? 'Google User',
    });
  });
}

export async function signOutSession(session: AuthSession | null): Promise<void> {
  localStorage.removeItem(SESSION_KEY);
  if (session?.mode === 'firebase') {
    const fb = getFirebaseServices();
    if (fb) await fbSignOut(fb.auth);
  }
}

export async function loadUserCanvas(session: AuthSession): Promise<UserCanvasState> {
  if (session.mode === 'firebase') {
    const fb = getFirebaseServices();
    if (fb) {
      const ref = doc(fb.db, 'users', session.uid, 'canvas', 'default');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as Partial<UserCanvasState>;
        return {
          widgets: Array.isArray(data.widgets) ? data.widgets : [],
          events: Array.isArray(data.events) ? data.events : [],
        };
      }
      return { widgets: [], events: [] };
    }
  }

  try {
    const raw = localStorage.getItem(`${USER_PREFIX}${session.uid}`);
    if (!raw) return { widgets: [], events: [] };
    const parsed = JSON.parse(raw) as Partial<UserCanvasState>;
    return {
      widgets: Array.isArray(parsed.widgets) ? parsed.widgets : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
    };
  } catch {
    return { widgets: [], events: [] };
  }
}

export async function saveUserCanvas(session: AuthSession, state: UserCanvasState): Promise<void> {
  const trimmedEvents = state.events.slice(0, 60);
  const payload: UserCanvasState = {
    widgets: state.widgets,
    events: trimmedEvents,
  };

  if (session.mode === 'firebase') {
    const fb = getFirebaseServices();
    if (fb) {
      const ref = doc(fb.db, 'users', session.uid, 'canvas', 'default');
      await setDoc(ref, payload);
      return;
    }
  }

  localStorage.setItem(`${USER_PREFIX}${session.uid}`, JSON.stringify(payload));
}

export function getUserGeminiKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setUserGeminiKey(key: string): void {
  const clean = key.trim();
  if (!clean) {
    localStorage.removeItem(API_KEY_STORAGE);
  } else {
    localStorage.setItem(API_KEY_STORAGE, clean);
  }
}
