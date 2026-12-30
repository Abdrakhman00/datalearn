import { openLessons } from "@content/access";
import { author } from "@content/author";
import { categories } from "@content/catalog";
import { faq } from "@content/faq";
import { privacyPolicy } from "@content/privacy";
import { currency, plans } from "@content/pricing";
import { marqueeKeywords } from "@content/sql/keywords";
import { interviewTaskTypes, queryPatterns } from "@content/sql/patterns";
import { roadmap } from "@content/sql/roadmap";
import { tracks } from "@content/index";
import { getLocalized } from "@/lib/i18n";
import type { IconName } from "@/lib/icons";
import type {
  Access,
  Author,
  CategoryId,
  FaqItem,
  LegalDoc,
  PatternItem,
  PricingPlan,
  RoadmapItem,
  Lesson,
  Locale,
  Module,
  Status,
  TopicColor,
  Track,
} from "@/types/content";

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

/** Whether a lesson is open to everyone or unlocked with an email (content/access.ts). */
export function getLessonAccess(trackId: string, moduleId: string, lessonId: string): Access {
  const key = `${trackId}/${moduleId}/${lessonId}`;
  return openLessons.some((p) => p === key || (p.endsWith("/*") && key.startsWith(p.slice(0, -1)))) ? "open" : "email";
}

/** First lesson of a track (its first module that has lessons), or the track page. */
export function firstLessonPath(locale: Locale, trackId: string): string {
  const track = getTrack(trackId);
  const mod = track?.modules.find((m) => m.lessons.length > 0);
  return mod ? lessonPath(locale, trackId, mod.id, mod.lessons[0].id) : trackPath(locale, trackId);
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

/** One entry in the catalog menu: a module of a track, or a whole track. */
export interface CatalogItem {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  color: TopicColor;
  status: Status;
  /** Null while the item is not live yet. */
  href: string | null;
  /** Every lesson is free. */
  free: boolean;
  lessonCount: number;
}

export interface LessonSearchItem {
  href: string;
  title: string;
  /** "Track · Module", shown under the title and searched too. */
  context: string;
}

/** Every lesson of every live module, in course order, for header search. */
export function getLessonSearchIndex(locale: Locale): LessonSearchItem[] {
  return tracks.flatMap((track) =>
    track.modules
      .filter((m) => m.status === "live")
      .flatMap((m) =>
        m.lessons.map((l) => ({
          href: lessonPath(locale, track.id, m.id, l.id),
          title: getLocalized(l.title, locale),
          context: `${getLocalized(track.title, locale)} · ${getLocalized(m.title, locale)}`,
        })),
      ),
  );
}

export interface CatalogSection {
  id: CategoryId;
  title: string;
  icon: IconName;
  color: TopicColor;
  items: CatalogItem[];
}

/**
 * The catalog for menus and the home page, localized. A track with modules is
 * listed module by module; a track without modules is listed as one item.
 */
export function getCatalog(locale: Locale): CatalogSection[] {
  return categories.map((category) => ({
    id: category.id,
    title: getLocalized(category.title, locale),
    icon: category.icon,
    color: category.color,
    items: tracks
      .filter((track) => track.category === category.id)
      .flatMap((track): CatalogItem[] => {
        if (track.modules.length === 0) {
          return [
            {
              id: track.id,
              title: getLocalized(track.title, locale),
              description: getLocalized(track.shortDescription, locale),
              icon: track.icon,
              color: track.color,
              status: track.status,
              href: track.status === "live" ? trackPath(locale, track.id) : null,
              free: false,
              lessonCount: 0,
            },
          ];
        }
        return track.modules.map((m) => {
          const live = track.status === "live" && m.status === "live" && m.lessons.length > 0;
          return {
            id: `${track.id}/${m.id}`,
            title: getLocalized(m.title, locale),
            description: getLocalized(m.shortDescription, locale),
            icon: m.icon,
            color: m.color,
            status: live ? "live" : "soon",
            href: live ? `${trackPath(locale, track.id)}#${m.id}` : null,
            // Every lesson is free; some just ask for an email first.
            free: m.lessons.length > 0,
            lessonCount: m.lessons.length,
          };
        });
      }),
  }));
}

// ------------------------------------------------------------ landing lists

export function getQueryPatterns(): PatternItem[] {
  return queryPatterns;
}

export function getInterviewTaskTypes(): PatternItem[] {
  return interviewTaskTypes;
}

export function getRoadmap(): RoadmapItem[] {
  return roadmap;
}

export function getFaq(): FaqItem[] {
  return faq;
}

export function getPricing(): { currency: string; plans: PricingPlan[] } {
  return { currency, plans };
}

export function getPrivacyPolicy(): LegalDoc {
  return privacyPolicy;
}

export function privacyPath(locale: Locale): string {
  return `/${locale}/privacy`;
}

/** Null while the author block is hidden. */
export function getAuthor(): Author | null {
  return author;
}

export function getMarqueeKeywords(): string[] {
  return marqueeKeywords;
}
