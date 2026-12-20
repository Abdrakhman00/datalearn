"use client";

// The whole course in one menu: progress, lesson search and every module as a
// collapsible group. Used in two places: the desktop sidebar (default export)
// and the mobile bottom sheet (CourseNav, opened from LessonBar).
// Parents pass plain, already-localized data — never import content.ts here.

import { ArrowLeft, ChevronDown, Circle, CircleCheck, PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import Badge from "@/components/ui/Badge";
import { cx, focusRing } from "@/components/ui/styles";
import { t } from "@/lib/i18n";
import { lessonKey, useCompletedLessons } from "@/lib/progress";
import type { Locale } from "@/types/content";

export interface NavLesson {
  id: string;
  title: string;
  href: string;
}

export interface NavModule {
  id: string;
  title: string;
  /** False for "soon" modules: shown, but not expandable. */
  live: boolean;
  lessons: NavLesson[];
}

export interface CourseNavData {
  trackId: string;
  trackTitle: string;
  trackHref: string;
  modules: NavModule[];
  currentModuleId: string;
  currentLessonId: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
const insetFocus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

export function CourseNav({
  locale,
  data,
  onNavigate,
}: {
  locale: Locale;
  data: CourseNavData;
  /** Called when a link is followed (the bottom sheet closes itself). */
  onNavigate?: () => void;
}) {
  const completed = useCompletedLessons();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set([data.currentModuleId]));
  const baseId = useId();
  const searchId = `${baseId}-search`;
  const progressId = `${baseId}-progress`;

  const isDone = (moduleId: string, lessonId: string) =>
    completed.includes(lessonKey(data.trackId, moduleId, lessonId));

  const all = data.modules.flatMap((m) => m.lessons.map((l) => ({ moduleId: m.id, lessonId: l.id })));
  const total = all.length;
  const done = all.filter((l) => isDone(l.moduleId, l.lessonId)).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  const q = query.trim().toLowerCase();
  const modules = q
    ? data.modules
        .map((m) => ({ ...m, lessons: m.lessons.filter((l) => l.title.toLowerCase().includes(q)) }))
        .filter((m) => m.lessons.length > 0)
    : data.modules;

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <nav aria-label={t(locale, "lesson.courseNav")} className="flex flex-col gap-5">
      <div>
        <Link
          href={data.trackHref}
          onClick={onNavigate}
          className={cx("inline-flex items-center gap-2 rounded-md text-sm text-fg-muted transition-colors hover:text-fg", focusRing)}
        >
          <ArrowLeft aria-hidden className="size-4" />
          {t(locale, "lesson.courseOverview")}
        </Link>
        <p className="mt-3 text-lg font-bold tracking-tight text-fg">{data.trackTitle}</p>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <span id={progressId} className="text-2xl font-bold text-fg tabular-nums">
            {percent}
            <span className="ml-0.5 text-sm font-medium text-fg-muted">%</span>
            <span className="sr-only"> {t(locale, "track.progress")}</span>
          </span>
          <span className="font-mono text-xs text-fg-muted tabular-nums">
            {done}/{total}
          </span>
        </div>
        <div
          role="progressbar"
          aria-labelledby={progressId}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={t(locale, "track.progressText", { done, total })}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          {t(locale, "lesson.search")}
        </label>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-muted" />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, "lesson.searchPlaceholder")}
          autoComplete="off"
          className="h-10 w-full rounded-lg border border-line bg-surface-2 pr-3 pl-9 text-sm text-fg placeholder:text-fg-muted focus-visible:border-accent focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-accent"
        />
      </div>

      {modules.length === 0 ? (
        <p className="px-1 text-sm text-fg-muted">{t(locale, "lesson.noResults", { query: query.trim() })}</p>
      ) : (
        <ol className="flex flex-col gap-1">
          {modules.map((m) => {
            const n = data.modules.findIndex((x) => x.id === m.id) + 1;
            const open = m.live && (q !== "" || expanded.has(m.id));
            const moduleDone = m.lessons.filter((l) => isDone(m.id, l.id)).length;
            const listId = `${baseId}-${m.id}`;
            return (
              <li key={m.id}>
                {m.live ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={listId}
                    onClick={() => toggle(m.id)}
                    className={cx(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold text-fg transition-colors hover:bg-surface-2 motion-reduce:transition-none",
                      insetFocus,
                    )}
                  >
                    <ChevronDown
                      aria-hidden
                      className={cx(
                        "size-4 shrink-0 text-fg-muted transition-transform motion-reduce:transition-none",
                        !open && "-rotate-90",
                      )}
                    />
                    <span className="font-mono text-xs text-fg-muted tabular-nums">{pad(n)}</span>
                    <span className="min-w-0 flex-1 truncate">{m.title}</span>
                    <span className="font-mono text-xs font-normal text-fg-muted tabular-nums">
                      <span className="sr-only">{t(locale, "lesson.moduleDone")} </span>
                      {moduleDone}/{m.lessons.length}
                    </span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 px-2 py-2 text-sm font-semibold text-fg-muted">
                    <span aria-hidden className="size-4 shrink-0" />
                    <span className="font-mono text-xs tabular-nums">{pad(n)}</span>
                    <span className="min-w-0 flex-1 truncate">{m.title}</span>
                    <Badge variant="neutral">{t(locale, "nav.soon")}</Badge>
                  </div>
                )}

                {m.live && (
                  <ol id={listId} hidden={!open} className="mt-0.5 mb-2 ml-4 border-l border-line pl-2">
                    {m.lessons.map((l) => {
                      const current = m.id === data.currentModuleId && l.id === data.currentLessonId;
                      const lessonDone = isDone(m.id, l.id);
                      return (
                        <li key={l.id}>
                          <Link
                            href={l.href}
                            onClick={onNavigate}
                            aria-current={current ? "page" : undefined}
                            className={cx(
                              "flex items-start gap-2.5 rounded-lg px-2 py-2 text-sm leading-5 transition-colors motion-reduce:transition-none",
                              current ? "bg-accent-soft font-medium text-fg" : "text-fg-muted hover:bg-surface-2 hover:text-fg",
                              insetFocus,
                            )}
                          >
                            {lessonDone ? (
                              <CircleCheck aria-hidden className="mt-px size-4 shrink-0 text-accent" />
                            ) : (
                              <Circle
                                aria-hidden
                                className={cx("mt-px size-4 shrink-0", current ? "text-accent" : "text-line-strong")}
                              />
                            )}
                            <span className="min-w-0 flex-1">{l.title}</span>
                            {lessonDone && <span className="sr-only">({t(locale, "track.completed")})</span>}
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </nav>
  );
}

/** Desktop sidebar (lg and up): sticky under the header, collapsible to a thin rail. */
export default function LessonSidebar({ locale, data }: { locale: Locale; data: CourseNavData }) {
  const [collapsed, setCollapsed] = useState(false);
  const panelId = useId();

  return (
    <aside
      className={cx(
        "sticky top-16 hidden h-[calc(100dvh-7.5rem)] shrink-0 border-r border-line transition-[width] duration-200 motion-reduce:transition-none lg:block",
        collapsed ? "w-14" : "w-72",
      )}
    >
      <div className="flex h-full flex-col">
        <div className={cx("flex shrink-0 px-3 pt-3", collapsed ? "justify-center" : "justify-end")}>
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-controls={panelId}
            aria-label={t(locale, collapsed ? "lesson.expandSidebar" : "lesson.collapseSidebar")}
            onClick={() => setCollapsed((v) => !v)}
            className={cx(
              "inline-flex size-8 items-center justify-center rounded-md border border-line text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg motion-reduce:transition-none",
              focusRing,
            )}
          >
            {collapsed ? <PanelLeftOpen aria-hidden className="size-4" /> : <PanelLeftClose aria-hidden className="size-4" />}
          </button>
        </div>
        <div id={panelId} hidden={collapsed} className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 [scrollbar-width:thin]">
          <CourseNav locale={locale} data={data} />
        </div>
      </div>
    </aside>
  );
}
