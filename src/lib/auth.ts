"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { trackEvent } from "@/lib/analytics";
import { getSupabase, safeNext } from "@/lib/supabase";

export { safeNext };

// Client-side account state. Pages stay static: the session is read in the
// browser, and only /auth/callback runs on the server.
//
// This state drives UI only. Anything that protects data must be enforced by
// Supabase (row level security), never by these checks.

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
}

export type AuthState =
  | { status: "loading" }
  /** Supabase isn't configured: accounts are switched off. */
  | { status: "disabled" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: AuthUser };

const LOADING: AuthState = { status: "loading" };

let state: AuthState = LOADING;
let started = false;
const listeners = new Set<() => void>();

function emit(next: AuthState) {
  state = next;
  listeners.forEach((l) => l());
}

function toUser(u: User): AuthUser {
  const meta = u.user_metadata ?? {};
  const name = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null;
  return { id: u.id, email: u.email ?? null, name };
}

function start() {
  if (started) return;
  started = true;
  const sb = getSupabase();
  if (!sb) {
    emit({ status: "disabled" });
    return;
  }
  // Fires INITIAL_SESSION first, then on every sign-in, sign-out and refresh.
  sb.auth.onAuthStateChange((_event, session) => {
    emit(session?.user ? { status: "signed-in", user: toUser(session.user) } : { status: "signed-out" });
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => {
    listeners.delete(listener);
  };
}

export function useAuth(): AuthState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => LOADING,
  );
}

// ---------------------------------------------------------------- actions

function callbackUrl(next: string): string {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext(next))}`;
}

export type AuthResult = { ok: true } | { ok: false; reason: "disabled" | "rate-limit" | "failed" };

function failure(error: { status?: number; code?: string } | null): AuthResult {
  if (!error) return { ok: true };
  return { ok: false, reason: error.status === 429 || error.code === "over_email_send_rate_limit" ? "rate-limit" : "failed" };
}

/** Emails a one-time sign-in link. New emails get an account automatically. */
export async function sendMagicLink(email: string, next: string): Promise<AuthResult> {
  const sb = getSupabase();
  if (!sb) return { ok: false, reason: "disabled" };
  trackEvent("sign_in_started", { method: "email" });
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: callbackUrl(next), shouldCreateUser: true } });
  return failure(error);
}

/** Redirects to Google; the browser comes back through /auth/callback. */
export async function signInWithGoogle(next: string): Promise<AuthResult> {
  const sb = getSupabase();
  if (!sb) return { ok: false, reason: "disabled" };
  trackEvent("sign_in_started", { method: "google" });
  const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callbackUrl(next) } });
  return failure(error);
}

export async function signOut(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.auth.signOut();
  trackEvent("signed_out");
}
