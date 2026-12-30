"use client";

// Wraps everything after a locked lesson's introduction. Shows it once the
// visitor has left an email (or is signed in, which also gave us an email);
// otherwise shows the unlock card. Which lessons are locked: content/access.ts.
//
// This is a soft gate for a free course: it runs in the browser only.

import { LockOpen } from "lucide-react";
import { useEffect, useId, type ReactNode } from "react";
import LeadForm from "@/components/home/LeadForm";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { unlockLessons, useLessonsUnlocked } from "@/lib/progress";
import type { Locale } from "@/types/content";

export default function LessonGate({
  locale,
  lessonKey,
  children,
}: {
  locale: Locale;
  lessonKey: string;
  children: ReactNode;
}) {
  const unlocked = useLessonsUnlocked();
  const auth = useAuth();
  const titleId = useId();

  // null = not known yet (server render, hydration, or the session is still loading).
  const open = unlocked === true || auth.status === "signed-in" ? true : unlocked === null || auth.status === "loading" ? null : false;

  useEffect(() => {
    if (open === false) trackEvent("gate_viewed", { lesson: lessonKey });
  }, [open, lessonKey]);

  if (open) return <>{children}</>;

  if (open === null) {
    // Keeps the page from jumping while the browser checks the unlock.
    return (
      <p role="status" className="min-h-64 text-sm text-fg-muted">
        <span className="sr-only">{t(locale, "gate.checking")}</span>
      </p>
    );
  }

  return (
    <section
      aria-labelledby={titleId}
      className="max-w-[70ch] rounded-card border border-line bg-surface p-6 sm:p-8"
    >
      <span aria-hidden className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        <LockOpen className="size-5" />
      </span>
      <h2 id={titleId} className="mt-5 text-2xl font-bold tracking-tight text-fg">
        {t(locale, "gate.title")}
      </h2>
      <p className="mt-2 leading-7 text-fg-muted">{t(locale, "gate.body")}</p>
      <LeadForm
        locale={locale}
        source="gate"
        className="mt-6"
        submitLabel="gate.submit"
        note="gate.note"
        weeklyOptIn
        onSuccess={unlockLessons}
      />
    </section>
  );
}
