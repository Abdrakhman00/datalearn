"use client";

import Link from "next/link";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { lessonKey, useCompletedLessons } from "@/lib/progress";
import type { Locale } from "@/types/content";

interface SidebarLesson {
  id: string;
  title: string;
  href: string;
}

interface Props {
  locale: Locale;
  trackId: string;
  moduleId: string;
  moduleTitle: string;
  currentLessonId: string;
  lessons: SidebarLesson[];
}

export default function LessonSidebar({
  locale,
  trackId,
  moduleId,
  moduleTitle,
  currentLessonId,
  lessons,
}: Props) {
  const [open, setOpen] = useState(false);
  const completed = useCompletedLessons();

  const list = (
    <nav aria-label={t(locale, "lesson.lessons")}>
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {moduleTitle}
      </p>
      <ol className="mt-3 space-y-1">
        {lessons.map((lesson, i) => {
          const current = lesson.id === currentLessonId;
          const done = completed.includes(lessonKey(trackId, moduleId, lesson.id));
          return (
            <li key={lesson.id}>
              <Link
                href={lesson.href}
                onClick={() => setOpen(false)}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  current
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${
                    done
                      ? "bg-accent text-white"
                      : "border border-zinc-300 text-zinc-500"
                  }`}
                >
                  {done ? (
                    <span aria-label={t(locale, "lesson.completed")}>✓</span>
                  ) : (
                    i + 1
                  )}
                </span>
                {lesson.title}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );

  return (
    <>
      {/* Mobile: toggle button + drawer */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700"
        >
          {t(locale, "lesson.lessons")}
          <span aria-hidden>☰</span>
        </button>
        {open && (
          <div className="fixed inset-0 z-40" role="dialog" aria-modal="true">
            <div
              className="absolute inset-0 bg-zinc-900/30"
              onClick={() => setOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-white p-5 shadow-xl">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded px-2 py-1 text-sm text-zinc-500 hover:text-zinc-900"
                >
                  {t(locale, "lesson.closeMenu")} ✕
                </button>
              </div>
              {list}
            </div>
          </div>
        )}
      </div>

      {/* Desktop: sticky sidebar */}
      <aside className="hidden w-60 shrink-0 md:block">
        <div className="sticky top-8">{list}</div>
      </aside>
    </>
  );
}
