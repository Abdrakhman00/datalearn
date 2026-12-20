"use client";

// Right-hand "On this page" panel (xl and up): time left, a link back to the
// first unfinished lesson, and the lesson's headings with the current one
// highlighted while you scroll. Server HTML shows the full time and no active
// heading; both update after hydration, so nothing mismatches.

import { CornerDownRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cx } from "@/components/ui/styles";
import { t } from "@/lib/i18n";
import { useCompletedLessons } from "@/lib/progress";
import type { Locale } from "@/types/content";

export interface TocItem {
  id: string;
  text: string;
}

export interface TocLesson {
  /** lessonKey() of the lesson. */
  key: string;
  href: string;
  title: string;
}

interface Props {
  locale: Locale;
  items: TocItem[];
  /** Element whose scroll position drives "min left" and the active heading. */
  articleId: string;
  minutes?: number;
  /** Every lesson of the track, in order. */
  lessons: TocLesson[];
  currentKey: string;
}

/** A heading counts as "current" once its top passes this line (px from the top). */
const ACTIVE_LINE = 140;
const insetFocus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

export default function LessonToc({ locale, items, articleId, minutes, lessons, currentKey }: Props) {
  const completed = useCompletedLessons();
  const [active, setActive] = useState<string | null>(null);
  const [minutesLeft, setMinutesLeft] = useState(minutes ?? 0);

  useEffect(() => {
    const article = document.getElementById(articleId);
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    let frame = 0;

    const update = () => {
      frame = 0;
      let current: string | null = null;
      for (const el of headings) {
        if (el.getBoundingClientRect().top <= ACTIVE_LINE) current = el.id;
      }
      // Scrolled to the very bottom: the last heading may never reach the line.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom && headings.length > 0) current = headings[headings.length - 1].id;
      setActive(current ?? headings[0]?.id ?? null);

      if (article && minutes) {
        const rect = article.getBoundingClientRect();
        const scrollable = rect.height - window.innerHeight;
        const read = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 1;
        setMinutesLeft(Math.ceil(minutes * (1 - read)));
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [articleId, items, minutes]);

  const anyDone = lessons.some((l) => completed.includes(l.key));
  const resume = anyDone ? lessons.find((l) => !completed.includes(l.key) && l.key !== currentKey) : undefined;
  const activeIndex = items.findIndex((i) => i.id === active);

  if (items.length === 0 && !resume && !minutes) return null;

  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-baseline justify-between gap-3 px-4 py-3.5">
        <p className="font-mono text-[0.7rem] font-semibold tracking-[0.14em] text-fg-muted uppercase">
          {t(locale, "lesson.onThisPage")}
        </p>
        {minutes ? (
          <p className="font-mono text-xs text-fg-muted tabular-nums">
            {minutesLeft > 0 ? t(locale, "lesson.minLeft", { count: minutesLeft }) : t(locale, "lesson.almostDone")}
          </p>
        ) : null}
      </div>

      {resume && (
        <div className="border-t border-line px-2 py-2">
          <Link
            href={resume.href}
            className={cx("flex items-start gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-surface-2 motion-reduce:transition-none", insetFocus)}
          >
            <CornerDownRight aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
            <span className="min-w-0">
              <span className="block text-xs text-fg-muted">{t(locale, "lesson.continue")}</span>
              <span className="block text-sm font-medium text-fg">{resume.title}</span>
            </span>
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <nav aria-label={t(locale, "lesson.onThisPage")} className="border-t border-line px-2 py-3">
          <ol className="relative">
            {/* The rail behind the dots. */}
            <span aria-hidden className="absolute top-4 bottom-4 left-3 w-px -translate-x-1/2 bg-line" />
            {items.map((item, i) => {
              const isActive = i === activeIndex;
              const passed = activeIndex >= 0 && i < activeIndex;
              return (
                <li key={item.id} className="relative">
                  <a
                    href={`#${item.id}`}
                    aria-current={isActive ? "location" : undefined}
                    className={cx(
                      "flex items-start gap-3 rounded-lg px-2 py-1.5 text-sm leading-5 transition-colors motion-reduce:transition-none",
                      isActive ? "bg-accent-soft font-medium text-fg" : "text-fg-muted hover:text-fg",
                      insetFocus,
                    )}
                  >
                    <span
                      aria-hidden
                      className={cx(
                        "relative mt-1.5 size-2 shrink-0 rounded-full ring-4 ring-surface transition-colors motion-reduce:transition-none",
                        isActive || passed ? "bg-accent" : "bg-line-strong",
                        isActive && "ring-accent-soft",
                      )}
                    />
                    <span className="min-w-0">{item.text}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      )}
    </div>
  );
}
