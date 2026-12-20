"use client";

// End-of-lesson navigation: two large cards, "← Previous" and "Next →".
// Following "Next" (or "Finish") marks the current lesson as completed.

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { cx, focusRing } from "@/components/ui/styles";
import { t } from "@/lib/i18n";
import { lessonKey, markLessonComplete } from "@/lib/progress";
import type { Locale } from "@/types/content";

interface NavTarget {
  href: string;
  title: string;
}

interface Props {
  locale: Locale;
  trackId: string;
  moduleId: string;
  lessonId: string;
  prev: NavTarget | null;
  next: NavTarget | null;
  /** Where "Finish" goes when there is no next lesson. */
  trackHref: string;
}

const card = cx(
  "group flex min-h-24 flex-col justify-center gap-1 rounded-card border p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0",
  focusRing,
);

export default function LessonNav({ locale, trackId, moduleId, lessonId, prev, next, trackHref }: Props) {
  const complete = () => markLessonComplete(lessonKey(trackId, moduleId, lessonId));

  return (
    <nav
      aria-label={t(locale, "lesson.lessonNavEnd")}
      className="mt-16 grid gap-3 border-t border-line pt-8 sm:grid-cols-2"
    >
      {prev ? (
        <Link href={prev.href} className={cx(card, "border-line bg-surface hover:border-line-strong")}>
          <span className="flex items-center gap-1.5 text-xs font-medium text-fg-muted">
            <ArrowLeft aria-hidden className="size-3.5 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
            {t(locale, "lesson.previous")}
          </span>
          <span className="font-semibold text-fg">{prev.title}</span>
        </Link>
      ) : (
        <span aria-hidden className="hidden sm:block" />
      )}

      <Link
        href={next ? next.href : trackHref}
        onClick={complete}
        className={cx(card, "border-accent/40 bg-accent-soft text-right hover:border-accent sm:items-end")}
      >
        <span className="flex items-center justify-end gap-1.5 text-xs font-medium text-accent">
          {next ? t(locale, "lesson.next") : t(locale, "lesson.finish")}
          {next ? (
            <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
          ) : (
            <Check aria-hidden className="size-3.5" />
          )}
        </span>
        <span className="font-semibold text-fg">{next ? next.title : t(locale, "lesson.finishHint")}</span>
      </Link>
    </nav>
  );
}
