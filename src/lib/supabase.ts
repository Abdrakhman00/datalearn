import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_LOCALE } from "@/lib/i18n";

// The browser Supabase client. Sessions live in cookies (via @supabase/ssr),
// so the /auth/callback route handler can set them after sign-in.
//
// Env (public): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
// Only the publishable key — never the secret / service_role key.
// Without them, accounts are switched off and the site works as before.

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

let client: SupabaseClient | null = null;

export function isAuthConfigured(): boolean {
  return URL !== "" && KEY !== "";
}

/** The shared browser client, or null on the server or without config. */
export function getSupabase(): SupabaseClient | null {
  if (typeof window === "undefined" || !isAuthConfigured()) return null;
  client ??= createBrowserClient(URL, KEY);
  return client;
}

/** A same-site path to return to after sign-in; anything else → the home page. */
export function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return `/${DEFAULT_LOCALE}`;
  return raw;
}

export function supabaseConfig(): { url: string; key: string } | null {
  return isAuthConfigured() ? { url: URL, key: KEY } : null;
}
