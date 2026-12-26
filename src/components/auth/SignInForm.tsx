"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import { cx, focusRing } from "@/components/ui/styles";
import { safeNext, sendMagicLink, signInWithGoogle, signOut, useAuth, type AuthResult } from "@/lib/auth";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";

const FAILURE: Record<Exclude<AuthResult, { ok: true }>["reason"], TranslationKey> = {
  disabled: "auth.disabled",
  "rate-limit": "auth.error.rateLimit",
  failed: "auth.error.failed",
};

export default function SignInForm({ locale, privacyHref }: { locale: Locale; privacyHref: string }) {
  const params = useSearchParams();
  const auth = useAuth();
  const next = safeNext(params.get("next") ?? `/${locale}`);
  const callbackFailed = params.get("error") === "callback";

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<TranslationKey | null>(null);

  if (auth.status === "loading") {
    return <p className="text-sm text-fg-muted">{t(locale, "auth.checking")}</p>;
  }

  if (auth.status === "disabled") {
    return <p className="rounded-card border border-line bg-surface p-5 text-sm text-fg">{t(locale, "auth.disabled")}</p>;
  }

  if (auth.status === "signed-in") {
    return (
      <div className="space-y-5 rounded-card border border-line bg-surface p-6">
        <p className="text-fg">
          <span aria-hidden>✓ </span>
          {t(locale, "auth.signedInAs", { who: auth.user.email ?? auth.user.name ?? "" })}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button href={next}>{t(locale, "auth.continue")}</Button>
          <Button variant="outline" onClick={() => void signOut()}>
            {t(locale, "auth.signOut")}
          </Button>
        </div>
      </div>
    );
  }

  async function google() {
    setError(null);
    setBusy("google");
    const r = await signInWithGoogle(next);
    // On success the browser is already leaving for Google.
    if (!r.ok) {
      setError(FAILURE[r.reason]);
      setBusy(null);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!value) return;
    setError(null);
    setBusy("email");
    const r = await sendMagicLink(value, next);
    setBusy(null);
    if (r.ok) setSentTo(value);
    else setError(FAILURE[r.reason]);
  }

  if (sentTo) {
    return (
      <div aria-live="polite" className="space-y-4 rounded-card border border-line bg-surface p-6">
        <p className="flex items-center gap-2 text-lg font-semibold text-fg">
          <Mail aria-hidden className="size-5 text-accent" />
          {t(locale, "auth.sent.title")}
        </p>
        <p className="text-sm leading-6 text-fg-muted">{t(locale, "auth.sent.body", { email: sentTo })}</p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className={cx("rounded-sm text-sm font-medium text-accent underline underline-offset-4", focusRing)}
        >
          {t(locale, "auth.sent.again")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-card border border-line bg-surface p-6">
      {(callbackFailed || error) && (
        <p role="alert" className="rounded-btn bg-surface-2 p-3 text-sm text-fg">
          <span aria-hidden>✗ </span>
          {t(locale, error ?? "auth.error.callback")}
        </p>
      )}

      <Button variant="secondary" size="lg" className="w-full" onClick={() => void google()} disabled={busy !== null}>
        {t(locale, busy === "google" ? "auth.redirecting" : "auth.google")}
      </Button>

      <div className="flex items-center gap-3 text-xs text-fg-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        {t(locale, "auth.or")}
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        <label className="block text-sm font-medium text-fg">
          {t(locale, "auth.email")}
          <input
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy !== null}
            placeholder="you@example.com"
            className={cx(
              "mt-2 block h-12 w-full rounded-btn border border-line bg-canvas px-4 text-base text-fg placeholder:text-fg-muted disabled:opacity-60",
              focusRing,
            )}
          />
        </label>
        <Button type="submit" size="lg" className="w-full" disabled={busy !== null}>
          {t(locale, busy === "email" ? "auth.sending" : "auth.sendLink")}
        </Button>
        <p className="text-xs leading-5 text-fg-muted">{t(locale, "auth.linkNote")}</p>
      </form>

      <p className="border-t border-line pt-4 text-xs leading-5 text-fg-muted">
        {t(locale, "auth.legal")}{" "}
        <Link href={privacyHref} className={cx("rounded-sm text-accent underline underline-offset-4", focusRing)}>
          {t(locale, "auth.privacy")}
        </Link>
        .
      </p>
    </div>
  );
}
