// Analytics facade: every event in the app goes through trackEvent(), so the
// provider can be swapped here without touching call sites.
//
// Provider: Umami (cookieless, no consent banner needed). The script is added
// in the root layout only when NEXT_PUBLIC_UMAMI_WEBSITE_ID is set; without it
// trackEvent() is a no-op (and logs to the console in development).
// Page views are recorded by the Umami script itself.

export type EventProps = Record<string, string | number | boolean>;

interface Umami {
  track: (name: string, data?: EventProps) => void;
}

declare global {
  interface Window {
    umami?: Umami;
  }
}

export const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "";
export const UMAMI_SCRIPT_URL =
  process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL ?? "https://cloud.umami.is/script.js";
/** Comma-separated hostnames to record (e.g. "datalearn.app"); empty = all. */
export const UMAMI_DOMAINS = process.env.NEXT_PUBLIC_UMAMI_DOMAINS ?? "";

export function trackEvent(name: string, props?: EventProps): void {
  if (typeof window === "undefined") return;
  if (process.env.NODE_ENV === "development") {
    console.debug("[analytics]", name, props ?? {});
  }
  try {
    window.umami?.track(name, props);
  } catch {
    // Analytics must never break the page.
  }
}
