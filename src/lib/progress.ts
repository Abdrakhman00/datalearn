// Lesson progress. Client-only.
//
// localStorage is always the local copy, so progress works without an account.
// Signed in, it is also kept in Supabase (table lesson_progress, see
// supabase/progress.sql; row level security limits every user to their own rows):
// - On sign-in the account's lessons and the local ones are merged. Progress
//   made as a guest joins the account; progress left by another account doesn't.
// - Marking / unmarking a lesson writes locally first, then to Supabase.
// - Signing out clears the local copy (it stays in the account).
// A failed remote write isn't retried right away; the next sign-in merge
// uploads anything that only exists locally.
//
// Hydration: useCompletedLessons() uses useSyncExternalStore with a server
// snapshot of "nothing completed", so the server HTML and the first client
// render always match; real progress appears right after hydration.

import { useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import { getSupabase } from "@/lib/supabase";

const STORAGE_KEY = "datalearn:completed-lessons";
/** User id the local copy belongs to; absent = guest progress. */
const OWNER_KEY = "datalearn:progress-owner";
const TABLE = "lesson_progress";
const EMPTY: readonly string[] = Object.freeze([]);

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedValue: readonly string[] = EMPTY;

export function lessonKey(
  trackId: string,
  moduleId: string,
  lessonId: string,
): string {
  return `${trackId}/${moduleId}/${lessonId}`;
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // SSR, private mode, or storage disabled
  }
}

export function getCompletedLessons(): readonly string[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = readRaw();
  if (raw === cachedRaw) return cachedValue; // stable reference for React
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedValue = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : EMPTY;
  } catch {
    cachedValue = EMPTY;
  }
  return cachedValue;
}

export function isLessonComplete(key: string): boolean {
  return getCompletedLessons().includes(key);
}

function notify(): void {
  listeners.forEach((l) => l());
}

function writeLocal(keys: readonly string[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
    return true;
  } catch {
    return false; // storage full or disabled: progress just isn't saved
  }
}

export function markLessonComplete(key: string): void {
  if (typeof window === "undefined" || isLessonComplete(key)) return;
  startSync();
  if (!writeLocal([...getCompletedLessons(), key])) return;
  notify();
  trackEvent("lesson_completed", { lesson: key });
  if (syncedUser) void upload(syncedUser, [key]);
}

export function unmarkLessonComplete(key: string): void {
  if (typeof window === "undefined" || !isLessonComplete(key)) return;
  startSync();
  if (!writeLocal(getCompletedLessons().filter((k) => k !== key))) return;
  notify();
  const sb = getSupabase();
  if (sb && syncedUser) void sb.from(TABLE).delete().eq("user_id", syncedUser).eq("lesson_key", key);
}

// ---------------------------------------------------------------- account sync

/** The signed-in user whose progress has been merged on this page; null otherwise. */
let syncedUser: string | null = null;
let syncStarted = false;

function readOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function writeOwner(userId: string | null): void {
  try {
    if (userId) window.localStorage.setItem(OWNER_KEY, userId);
    else window.localStorage.removeItem(OWNER_KEY);
  } catch {
    // ignore
  }
}

async function upload(userId: string, keys: readonly string[]): Promise<boolean> {
  const sb = getSupabase();
  if (!sb || keys.length === 0) return true;
  const { error } = await sb
    .from(TABLE)
    .upsert(keys.map((lesson_key) => ({ user_id: userId, lesson_key })), { onConflict: "user_id,lesson_key", ignoreDuplicates: true });
  return !error;
}

async function syncFor(userId: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { data, error } = await sb.from(TABLE).select("lesson_key");
  if (error || !Array.isArray(data)) return;
  const remote = data.map((r: { lesson_key?: unknown }) => r.lesson_key).filter((k): k is string => typeof k === "string");
  const owner = readOwner();
  // Guest progress joins the account; another account's local copy doesn't.
  const local = owner === null || owner === userId ? getCompletedLessons() : EMPTY;
  if (!(await upload(userId, local.filter((k) => !remote.includes(k))))) return;
  writeLocal([...new Set([...remote, ...local])]);
  writeOwner(userId);
  syncedUser = userId;
  notify();
}

function clearLocal(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  writeOwner(null);
  notify();
}

/** Starts following sign-in / sign-out (once per page). */
function startSync(): void {
  if (syncStarted) return;
  syncStarted = true;
  const sb = getSupabase();
  if (!sb) return;
  sb.auth.onAuthStateChange((event, session) => {
    // Supabase calls can't run inside this callback (they'd wait on its lock).
    setTimeout(() => {
      if (event === "SIGNED_OUT") {
        syncedUser = null;
        clearLocal();
        return;
      }
      const id = session?.user?.id;
      if (id && id !== syncedUser && (event === "INITIAL_SESSION" || event === "SIGNED_IN")) void syncFor(id);
    }, 0);
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  startSync();
  // Keep other tabs in sync.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** React hook: completed lesson keys, re-rendering when they change. */
export function useCompletedLessons(): readonly string[] {
  return useSyncExternalStore(subscribe, getCompletedLessons, () => EMPTY);
}

// ---------------------------------------------------------------- solved SQL tasks

// SQL editor tasks the learner solved, with the query that solved them:
// { [taskKey]: sql }. Kept in localStorage only (not in the account). If
// storage is blocked, solved tasks are remembered until the page closes.

const SOLVED_KEY = "datalearn:solved-sql";
const solvedListeners = new Set<() => void>();
const solvedInMemory: Record<string, string> = {};
let solvedRaw: string | null = null;
let solvedStored: Record<string, string> = {};

function readSolved(): Record<string, string> {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(SOLVED_KEY);
  } catch {
    raw = null;
  }
  if (raw === solvedRaw) return solvedStored;
  solvedRaw = raw;
  solvedStored = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed)) if (typeof v === "string") solvedStored[k] = v;
    }
  } catch {
    // broken JSON: start over
  }
  return solvedStored;
}

/** The query that solved this task, or null if it isn't solved yet. */
export function getSolvedSql(taskId: string): string | null {
  if (typeof window === "undefined") return null;
  return solvedInMemory[taskId] ?? readSolved()[taskId] ?? null;
}

export function saveSolvedSql(taskId: string, sql: string): void {
  if (typeof window === "undefined") return;
  solvedInMemory[taskId] = sql;
  try {
    window.localStorage.setItem(SOLVED_KEY, JSON.stringify({ ...readSolved(), [taskId]: sql }));
  } catch {
    // storage full or blocked: kept in memory only
  }
  solvedListeners.forEach((l) => l());
}

function subscribeSolved(listener: () => void): () => void {
  solvedListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SOLVED_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    solvedListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** React hook: the saved query of a solved task (null on the server and until solved). */
export function useSolvedSql(taskId: string): string | null {
  return useSyncExternalStore(
    subscribeSolved,
    () => getSolvedSql(taskId),
    () => null,
  );
}

// ---------------------------------------------------------------- email unlock

// Set once the visitor has left an email (see content/access.ts for which
// lessons need it). Only a flag is stored here, never the email itself. If
// storage is blocked, the unlock lasts until the page closes.

const UNLOCK_KEY = "datalearn:lessons-unlocked";
const unlockListeners = new Set<() => void>();
let unlockedInMemory = false;

export function areLessonsUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  if (unlockedInMemory) return true;
  try {
    return window.localStorage.getItem(UNLOCK_KEY) === "1";
  } catch {
    return false;
  }
}

export function unlockLessons(): void {
  if (typeof window === "undefined") return;
  unlockedInMemory = true;
  try {
    window.localStorage.setItem(UNLOCK_KEY, "1");
  } catch {
    // blocked: unlocked for this page only
  }
  unlockListeners.forEach((l) => l());
}

function subscribeUnlock(listener: () => void): () => void {
  unlockListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === UNLOCK_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    unlockListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** React hook: true once unlocked; null on the server and during hydration (not known yet). */
export function useLessonsUnlocked(): boolean | null {
  return useSyncExternalStore(subscribeUnlock, areLessonsUnlocked, () => null);
}
