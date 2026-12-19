import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LessonSidebar from "@/components/layout/LessonSidebar";
import LessonNav from "@/components/lesson/LessonNav";
import StepRenderer from "@/components/lesson/StepRenderer";
import {
  getAdjacentLessons,
  getLesson,
  getModule,
  getTrack,
  getTracks,
  lessonPath,
  trackPath,
} from "@/lib/content";
import { getLocalized, isLocale } from "@/lib/i18n";

type Props = PageProps<"/[locale]/learn/[track]/[module]/[lesson]">;

export function generateStaticParams() {
  return getTracks().flatMap((track) =>
    track.modules.flatMap((mod) =>
      mod.lessons.map((lesson) => ({
        track: track.id,
        module: mod.id,
        lesson: lesson.id,
      })),
    ),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, track: trackId, module: moduleId, lesson: lessonId } =
    await params;
  const track = getTrack(trackId);
  const lesson = getLesson(trackId, moduleId, lessonId);
  if (!isLocale(locale) || !track || !lesson) return {};
  return {
    title: `${getLocalized(lesson.title, locale)} — ${getLocalized(track.title, locale)}`,
  };
}

export default async function LessonPage({ params }: Props) {
  const { locale, track: trackId, module: moduleId, lesson: lessonId } =
    await params;
  const track = getTrack(trackId);
  const mod = getModule(trackId, moduleId);
  const lesson = getLesson(trackId, moduleId, lessonId);
  if (!isLocale(locale) || !track || !mod || !lesson) notFound();

  const { prev, next } = getAdjacentLessons(trackId, moduleId, lessonId);
  const toHref = (r: typeof prev) =>
    r && {
      href: lessonPath(locale, r.trackId, r.moduleId, r.lesson.id),
      title: getLocalized(r.lesson.title, locale),
    };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-8 sm:px-8 md:flex-row md:gap-12 md:py-12">
      <LessonSidebar
        locale={locale}
        trackId={track.id}
        moduleId={mod.id}
        moduleTitle={getLocalized(mod.title, locale)}
        currentLessonId={lesson.id}
        lessons={mod.lessons.map((l) => ({
          id: l.id,
          title: getLocalized(l.title, locale),
          href: lessonPath(locale, track.id, mod.id, l.id),
        }))}
      />

      <article className="min-w-0 flex-1 md:max-w-2xl">
        <p className="text-sm font-medium text-accent">
          {getLocalized(track.title, locale)} · {getLocalized(mod.title, locale)}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
          {getLocalized(lesson.title, locale)}
        </h1>

        <div className="mt-10 space-y-10">
          {lesson.steps.map((step, i) => (
            <StepRenderer key={i} step={step} locale={locale} />
          ))}
        </div>

        <LessonNav
          locale={locale}
          trackId={track.id}
          moduleId={mod.id}
          lessonId={lesson.id}
          prev={toHref(prev)}
          next={toHref(next)}
          trackHref={trackPath(locale, track.id)}
        />
      </article>
    </div>
  );
}
