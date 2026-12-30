"use client";

// Email sign-up form: POST /api/lead. Used by the Early access section, by
// "lead" steps inside lessons and by the lesson unlock card (LessonGate).

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import { cx, focusRing } from "@/components/ui/styles";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import { EMAIL_MAX_LENGTH, EMAIL_PATTERN, type LeadSource } from "@/lib/lead";
import type { Locale } from "@/types/content";

type Status = "idle" | "sending" | "done" | "invalid" | "error";

export default function LeadForm({
  locale,
  source,
  className,
  submitLabel = "lead.submit",
  note = "lead.note",
  weeklyOptIn = false,
  onSuccess,
}: {
  locale: Locale;
  source: LeadSource;
  className?: string;
  submitLabel?: TranslationKey;
  /** Small print under the field. */
  note?: TranslationKey;
  /** Show the unticked "one short SQL lesson a week" checkbox. */
  weeklyOptIn?: boolean;
  /** Called after the email is saved, instead of showing the thank-you message. */
  onSuccess?: () => void;
}) {
  // Same path as privacyPath() in content.ts (client code doesn't import content).
  const privacyHref = `/${locale}/privacy`;
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState(""); // honeypot
  const [weekly, setWeekly] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const id = useId();
  const inputId = `${id}-email`;
  const messageId = `${id}-message`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    const value = email.trim();
    if (value.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
      setStatus("invalid");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value, source, locale, company, weekly: weeklyOptIn && weekly }),
      });
      if (res.ok) {
        // Never send the email itself to analytics.
        trackEvent("email_submitted", { source, weekly: weeklyOptIn && weekly });
        if (onSuccess) onSuccess();
        else setStatus("done");
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      const invalid =
        typeof data === "object" && data !== null && (data as { error?: unknown }).error === "invalid_email";
      setStatus(invalid ? "invalid" : "error");
      if (!invalid) trackEvent("lead_failed", { source, status: res.status });
    } catch {
      setStatus("error");
      trackEvent("lead_failed", { source, status: 0 });
    }
  };

  if (status === "done") {
    return (
      <div role="status" className={cx("flex items-start gap-3 text-left", className)}>
        <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
        <div>
          <p className="font-semibold text-fg">{t(locale, "lead.successTitle")}</p>
          <p className="mt-1 text-sm leading-6 text-fg-muted">{t(locale, "lead.success")}</p>
        </div>
      </div>
    );
  }

  const hasError = status === "invalid" || status === "error";

  return (
    <form noValidate onSubmit={submit} className={cx("text-left", className)}>
      <label htmlFor={inputId} className="text-sm font-medium text-fg">
        {t(locale, "lead.label")}
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id={inputId}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={EMAIL_MAX_LENGTH}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (hasError) setStatus("idle");
          }}
          placeholder={t(locale, "lead.placeholder")}
          aria-invalid={status === "invalid" || undefined}
          aria-describedby={messageId}
          className={cx(
            "h-12 min-w-0 rounded-btn sm:flex-1 border bg-surface-2 px-4 text-base text-fg placeholder:text-fg-muted focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-accent",
            status === "invalid" ? "border-fg" : "border-line",
          )}
        />
        <Button type="submit" size="lg" disabled={status === "sending"}>
          {t(locale, status === "sending" ? "lead.sending" : submitLabel)}
        </Button>
      </div>

      {weeklyOptIn && (
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm leading-6 text-fg">
          <input
            type="checkbox"
            name="weekly"
            checked={weekly}
            onChange={(e) => setWeekly(e.target.checked)}
            className="mt-1 size-4 shrink-0 cursor-pointer accent-accent"
          />
          {t(locale, "lead.weekly")}
        </label>
      )}

      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          {t(locale, "lead.honeypot")}
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </label>
      </div>

      <p id={messageId} aria-live="polite" className={cx("mt-3 text-sm leading-6", hasError ? "text-fg" : "text-fg-muted")}>
        {status === "invalid"
          ? `⚠ ${t(locale, "lead.invalid")}`
          : status === "error"
            ? `⚠ ${t(locale, "lead.error")}`
            : t(locale, note)}
      </p>
      <p className="mt-1 text-xs text-fg-muted">
        <Link
          href={privacyHref}
          className={cx("rounded-sm underline underline-offset-4 transition-colors hover:text-fg motion-reduce:transition-none", focusRing)}
        >
          {t(locale, "lead.privacy")}
        </Link>
      </p>
    </form>
  );
}
