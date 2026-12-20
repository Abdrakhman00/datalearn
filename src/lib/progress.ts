// Lesson progress, stored in localStorage. Client-only.
//
// Hydration: useCompletedLessons() uses useSyncExternalStore with a server
// snapshot of "nothing completed", so the server HTML and the first client
// render always match; real progress appears right after hydration.

import { useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";

const STORAGE_KEY = "datalearn:completed-lessons";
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

export function markLessonComplete(key: string): void {
  if (typeof window === "undefined" || isLessonComplete(key)) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([...getCompletedLessons(), key]),
    );
  } catch {
    return; // storage full or disabled: progress just isn't saved
  }
  listeners.forEach((l) => l());
  trackEvent("lesson_completed", { lesson: key });
}

export function unmarkLessonComplete(key: string): void {
  if (typeof window === "undefined" || !isLessonComplete(key)) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(getCompletedLessons().filter((k) => k !== key)),
    );
  } catch {
    return;
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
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
