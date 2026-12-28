"use client";

// Sticky bar at the bottom of a lesson: Previous · Lessons (mobile) ·
// Mark as complete · Next. It sticks inside the lesson wrapper, so it stops
// above the footer instead of covering it. Below `lg` the "Lessons" button
// opens the whole course as a bottom sheet.

import { ChevronLeft, ChevronRight, Circle, CircleCheck, ListTree, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CourseNav, type CourseNavData } from "@/components/layout/LessonSidebar";
import { cx, focusRing } from "@/components/ui/styles";
import { t } from "@/lib/i18n";
import { lessonKey, markLessonComplete, unmarkLessonComplete, useCompletedLessons } from "@/lib/progress";
import type { Locale } from "@/types/content";

interface NavTarget {
  href: string;
  title: string;
}

interface Props {
  locale: Locale;
  nav: CourseNavData;
  prev: NavTarget | null;
  next: NavTarget | null;
}

const LG_QUERY = "(min-width: 64rem)";
const barButton = cx(
  "inline-flex h-10 min-w-0 items-center gap-2 rounded-btn px-3 text-sm font-medium text-fg transition-colors hover:bg-surface-2 motion-reduce:transition-none",
  focusRing,
);

export default function LessonBar({ locale, nav, prev, next }: Props) {
  const key = lessonKey(nav.trackId, nav.currentModuleId, nav.currentLessonId);
  const done = useCompletedLessons().includes(key);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetId = useId();
  const titleId = useId();

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const mq = window.matchMedia(LG_QUERY);
    const onWide = () => mq.matches && setOpen(false);
    document.addEventListener("keydown", onKeyDown);
    mq.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      mq.removeEventListener("change", onWide);
    };
  }, [open]);

  // Keep Tab / Shift+Tab inside the sheet.
  const trapFocus = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input"),
    ).filter((el) => el.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const toggleDone = () => (done ? unmarkLessonComplete(key) : markLessonComplete(key));

  return (
    <>
      <div className="sticky bottom-0 z-30 border-t border-line bg-canvas/90 backdrop-blur-md">
        <nav
          aria-label={t(locale, "lesson.lessonNav")}
          className="mx-auto flex h-14 max-w-[100rem] items-center justify-between gap-2 px-3 sm:px-5"
        >
          {/* Phones: the three groups keep their natural width and justify-between
              spaces them out. From md the side groups share the free space for titles. */}
          <div className="flex items-center gap-1 md:min-w-0 md:flex-1">
            {prev ? (
              <Link href={prev.href} className={barButton} aria-label={`${t(locale, "lesson.previous")}: ${prev.title}`}>
                <ChevronLeft aria-hidden className="size-4 shrink-0" />
                <span className="hidden truncate md:inline md:max-w-48 xl:max-w-64">{prev.title}</span>
              </Link>
            ) : (
              <span aria-hidden className="size-10" />
            )}
            <button
              ref={buttonRef}
              type="button"
              aria-expanded={open}
              aria-controls={sheetId}
              onClick={() => setOpen(true)}
              className={cx(barButton, "lg:hidden")}
            >
              <ListTree aria-hidden className="size-4 shrink-0" />
              {t(locale, "lesson.lessons")}
            </button>
          </div>

          <button
            type="button"
            aria-pressed={done}
            onClick={toggleDone}
            className={cx(barButton, "shrink-0", done && "text-accent")}
          >
            {done ? <CircleCheck aria-hidden className="size-4" /> : <Circle aria-hidden className="size-4" />}
            <span className="hidden sm:inline">{t(locale, done ? "lesson.completed" : "lesson.markComplete")}</span>
            <span className="sm:hidden">{t(locale, done ? "lesson.completedShort" : "lesson.markCompleteShort")}</span>
          </button>

          <div className="flex justify-end md:min-w-0 md:flex-1">
            <Link
              href={next ? next.href : nav.trackHref}
              onClick={() => markLessonComplete(key)}
              aria-label={next ? `${t(locale, "lesson.next")}: ${next.title}` : t(locale, "lesson.finish")}
              className={barButton}
            >
              <span className="hidden truncate md:inline md:max-w-48 xl:max-w-64">
                {next ? next.title : t(locale, "lesson.finish")}
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0" />
            </Link>
          </div>
        </nav>
      </div>

      {/* Mobile bottom sheet with the whole course. */}
      <div
        inert={!open}
        className={cx(
          "fixed inset-0 z-50 transition-[visibility] duration-300 motion-reduce:transition-none lg:hidden",
          open ? "visible" : "invisible",
        )}
      >
        <div
          aria-hidden
          onClick={() => close()}
          className={cx(
            "absolute inset-0 bg-canvas/70 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none",
            open ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          id={sheetId}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onKeyDown={trapFocus}
          className={cx(
            "absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-line bg-surface transition-transform duration-300 ease-out motion-reduce:transition-none",
            open ? "translate-y-0" : "translate-y-full",
          )}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-line py-2 pr-3 pl-5">
            <p id={titleId} className="text-sm font-semibold text-fg">
              {t(locale, "lesson.courseNav")}
            </p>
            <button
              ref={closeRef}
              type="button"
              aria-label={t(locale, "lesson.closeMenu")}
              onClick={() => close()}
              className={cx("inline-flex size-10 items-center justify-center rounded-btn text-fg hover:bg-surface-2", focusRing)}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <CourseNav locale={locale} data={nav} onNavigate={() => close(false)} />
          </div>
        </div>
      </div>
    </>
  );
}
