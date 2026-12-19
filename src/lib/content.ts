import { tracks } from "@content/index";
import type { Lesson, Locale, Module, Track } from "@/types/content";

export function trackPath(locale: Locale, trackId: string): string {
  return `/${locale}/learn/${trackId}`;
}

export function lessonPath(
  locale: Locale,
  trackId: string,
  moduleId: string,
  lessonId: string,
): string {
  return `/${locale}/learn/${trackId}/${moduleId}/${lessonId}`;
}

export interface LessonRef {
  trackId: string;
  moduleId: string;
  lesson: Lesson;
}

export interface AdjacentLessons {
  prev: LessonRef | null;
  next: LessonRef | null;
}

export function getTracks(): Track[] {
  return tracks;
}

export function getTrack(id: string): Track | undefined {
  return tracks.find((t) => t.id === id);
}

export function getModule(trackId: string, moduleId: string): Module | undefined {
  return getTrack(trackId)?.modules.find((m) => m.id === moduleId);
}

export function getLesson(
  trackId: string,
  moduleId: string,
  lessonId: string,
): Lesson | undefined {
  return getModule(trackId, moduleId)?.lessons.find((l) => l.id === lessonId);
}

/** Previous/next lesson within a track, crossing module boundaries. */
export function getAdjacentLessons(
  trackId: string,
  moduleId: string,
  lessonId: string,
): AdjacentLessons {
  const track = getTrack(trackId);
  if (!track) return { prev: null, next: null };

  const flat: LessonRef[] = track.modules.flatMap((m) =>
    m.lessons.map((lesson) => ({ trackId, moduleId: m.id, lesson })),
  );
  const i = flat.findIndex(
    (r) => r.moduleId === moduleId && r.lesson.id === lessonId,
  );
  if (i === -1) return { prev: null, next: null };

  return { prev: flat[i - 1] ?? null, next: flat[i + 1] ?? null };
}
