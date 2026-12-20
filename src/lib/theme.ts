// Theme preference: "dark" (default) | "light" | "system".
// The resolved theme is applied as a `dark` class on <html>, which Tailwind's
// `dark:` variant and the dark token values in globals.css key off.
// The server always renders class="dark"; the init script corrects it
// before first paint if the user chose light (or system resolves to light).

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME: ThemePreference = "dark";
export const THEME_STORAGE_KEY = "datalearn:theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export function getStoredTheme(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" || value === "system" ? value : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref !== "system") return pref;
  try {
    return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
  } catch {
    return "dark";
  }
}

export function applyTheme(pref: ThemePreference): void {
  const resolved = resolveTheme(pref);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

const listeners = new Set<() => void>();
let sessionPref: ThemePreference | null = null; // fallback if storage is blocked

export function setStoredTheme(pref: ThemePreference): void {
  sessionPref = pref;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Storage unavailable: the choice still applies for this page view.
  }
  applyTheme(pref);
  listeners.forEach((l) => l());
}

/** Current preference, including a choice made while storage is blocked. */
export function getThemePreference(): ThemePreference {
  try {
    if (window.localStorage.getItem(THEME_STORAGE_KEY) === null && sessionPref) return sessionPref;
  } catch {
    return sessionPref ?? DEFAULT_THEME;
  }
  return getStoredTheme();
}

/**
 * Subscribe to preference changes (this tab, other tabs, and OS theme changes
 * while "system" is selected). For useSyncExternalStore.
 */
export function subscribeTheme(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_STORAGE_KEY) return;
    applyTheme(getThemePreference());
    onChange();
  };
  window.addEventListener("storage", onStorage);
  const stopSystem = watchSystemTheme(() => {
    if (getThemePreference() === "system") applyTheme("system");
  });
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
    stopSystem();
  };
}

/** Calls `onChange` when the OS theme changes. Returns an unsubscribe function. */
export function watchSystemTheme(onChange: () => void): () => void {
  try {
    const mq = window.matchMedia(DARK_QUERY);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  } catch {
    return () => {};
  }
}

/**
 * Inline script for <head>: applies the theme before first paint (no flash).
 * Must stay dependency-free and mirror getStoredTheme/resolveTheme above.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=p==="light"?false:p==="system"?window.matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches:true;var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
