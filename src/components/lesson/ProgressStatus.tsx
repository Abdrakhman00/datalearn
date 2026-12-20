"use client";

// Small progress pieces for server-rendered pages. They read progress from
// localStorage via useCompletedLessons(): the server (and first client render)
// shows "nothing completed", real progress appears right after hydration.
// Parents pass plain ids and hrefs — never import content.ts here.

import { Circle, CircleCheck } from "lucide-react";
import Button from "@/components/ui/Button";
import { t } from "@/lib/i18n";
import { lessonKey, useCompletedLessons } from "@/lib/progress";
import type { Locale } from "@/types/content";

export interface ProgressLesson {
  trackId: string;
  moduleId: string;
  lessonId: string;
  href: string;
}

const keyOf = (l: Omit<ProgressLesson, "href">) => lessonKey(l.trackId, l.moduleId, l.lessonId);

/** Progress bar + Start / Continue button for a whole track. */
export function TrackProgress({ lessons, locale }: { lessons: ProgressLesson[]; locale: Locale }) {
  const completed = useCompletedLessons();
  const total = lessons.length;
  const done = lessons.filter((l) => completed.includes(keyOf(l))).length;
  const nextLesson = lessons.find((l) => !completed.includes(keyOf(l)));
  const percent = total ? Math.round((done / total) * 100) : 0;
  const label =
    done === 0 ? "track.startLearning" : nextLesson ? "track.continue" : "track.allDone";

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span id="track-progress-label" className="font-medium text-fg">
            {t(locale, "track.progress")}
          </span>
          <span className="font-mono text-xs text-fg-muted tabular-nums">
            {t(locale, "track.progressText", { done, total })}
          </span>
        </div>
        <div
          role="progressbar"
          aria-labelledby="track-progress-label"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-valuetext={t(locale, "track.progressText", { done, total })}
          className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
      {total > 0 && (
        <Button href={(nextLesson ?? lessons[0]).href} size="lg" className="sm:min-w-52">
          {t(locale, label)}
        </Button>
      )}
    </div>
  );
}

/** "2 of 6 completed" for one module. */
export function ModuleProgress({
  trackId,
  moduleId,
  lessonIds,
  locale,
}: {
  trackId: string;
  moduleId: string;
  lessonIds: string[];
  locale: Locale;
}) {
  const completed = useCompletedLessons();
  const done = lessonIds.filter((lessonId) => completed.includes(lessonKey(trackId, moduleId, lessonId))).length;
  return (
    <span className="font-mono text-xs text-fg-muted tabular-nums">
      {t(locale, "track.moduleProgress", { done, total: lessonIds.length })}
    </span>
  );
}

/** Check mark for one lesson; the empty circle keeps the same size (no shift). */
export function LessonCheck({ locale, ...ids }: Omit<ProgressLesson, "href"> & { locale: Locale }) {
  const done = useCompletedLessons().includes(keyOf(ids));
  return done ? (
    <span className="text-accent">
      <CircleCheck aria-hidden className="size-5" />
      <span className="sr-only">{t(locale, "track.completed")}</span>
    </span>
  ) : (
    <span className="text-line-strong">
      <Circle aria-hidden className="size-5" />
      <span className="sr-only">{t(locale, "track.notCompleted")}</span>
    </span>
  );
}

/** "Lesson 2 of 6" with one segment per lesson of the module (done, current, todo). */
export function ModuleLessonProgress({
  trackId,
  moduleId,
  lessonIds,
  currentLessonId,
  locale,
}: {
  trackId: string;
  moduleId: string;
  lessonIds: string[];
  currentLessonId: string;
  locale: Locale;
}) {
  const completed = useCompletedLessons();
  const index = lessonIds.indexOf(currentLessonId);
  const done = lessonIds.filter((id) => completed.includes(lessonKey(trackId, moduleId, id))).length;
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs text-fg-muted tabular-nums">
        {t(locale, "lesson.lessonOf", { n: index + 1, total: lessonIds.length })}
      </span>
      <span aria-hidden className="flex gap-1">
        {lessonIds.map((id, i) => {
          const isDone = completed.includes(lessonKey(trackId, moduleId, id));
          return (
            <span
              key={id}
              className={
                isDone
                  ? "h-1.5 w-5 rounded-full bg-accent"
                  : i === index
                    ? "h-1.5 w-5 rounded-full bg-accent/40"
                    : "h-1.5 w-5 rounded-full bg-surface-2"
              }
            />
          );
        })}
      </span>
      <span className="sr-only">{t(locale, "track.moduleProgress", { done, total: lessonIds.length })}</span>
    </div>
  );
}
