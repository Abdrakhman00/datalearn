"use client";

import Link from "next/link";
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
  /** Where "Finish lesson" goes when there is no next lesson. */
  trackHref: string;
}

export default function LessonNav({
  locale,
  trackId,
  moduleId,
  lessonId,
  prev,
  next,
  trackHref,
}: Props) {
  const complete = () => markLessonComplete(lessonKey(trackId, moduleId, lessonId));

  return (
    <nav className="mt-16 flex flex-col-reverse gap-3 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
      {prev ? (
        <Link
          href={prev.href}
          className="rounded-lg border border-line px-4 py-3 text-sm text-fg transition hover:border-line-strong"
        >
          <span className="block text-xs text-fg-muted">← {t(locale, "lesson.previous")}</span>
          {prev.title}
        </Link>
      ) : (
        <span />
      )}

      <Link
        href={next ? next.href : trackHref}
        onClick={complete}
        className="rounded-lg bg-accent px-5 py-3 text-sm font-medium text-accent-fg transition hover:bg-accent-hover sm:text-right"
      >
        {next ? (
          <>
            <span className="block text-xs text-accent-fg/75">{t(locale, "lesson.next")} →</span>
            {next.title}
          </>
        ) : (
          <>{t(locale, "lesson.finish")} ✓</>
        )}
      </Link>
    </nav>
  );
}
