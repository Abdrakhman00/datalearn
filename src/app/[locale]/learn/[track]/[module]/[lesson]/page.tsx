import { ChevronRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LessonSidebar, { type CourseNavData } from "@/components/layout/LessonSidebar";
import LessonBar from "@/components/lesson/LessonBar";
import LessonGate from "@/components/lesson/LessonGate";
import LessonNav from "@/components/lesson/LessonNav";
import LessonToc from "@/components/lesson/LessonToc";
import { ModuleLessonProgress } from "@/components/lesson/ProgressStatus";
import StepRenderer from "@/components/lesson/StepRenderer";
import Badge from "@/components/ui/Badge";
import { cx, focusRing } from "@/components/ui/styles";
import {
  getAdjacentLessons,
  getLessonAccess,
  getLesson,
  getModule,
  getTrack,
  getTracks,
  lessonPath,
  trackPath,
} from "@/lib/content";
import { getLocalized, isLocale, t, type TranslationKey } from "@/lib/i18n";
import { getLessonOutline } from "@/lib/outline";
import { OG_IMAGE, SITE_NAME } from "@/lib/site";
import type { Access, Step } from "@/types/content";

type Props = PageProps<"/[locale]/learn/[track]/[module]/[lesson]">;

const ARTICLE_ID = "lesson-article";
/** How many steps of a locked lesson are shown before the unlock card. */
const INTRO_STEPS = 1;

const ACCESS: Record<Access, { label: TranslationKey; variant: "accent" | "outline" | "neutral" }> = {
  open: { label: "access.free", variant: "accent" },
  email: { label: "access.email", variant: "outline" },
};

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
  // Metadata merges shallowly: openGraph and twitter here replace the root
  // layout ones, so they are written out in full.
  const title = `${getLocalized(lesson.title, locale)} — ${getLocalized(track.title, locale)} · ${SITE_NAME}`;
  const description = getLocalized(lesson.description, locale);
  const url = lessonPath(locale, trackId, moduleId, lessonId);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title,
      description,
      url,
      locale: "en_US",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE] },
  };
}

const crumbLink = cx("rounded-sm transition-colors hover:text-fg motion-reduce:transition-none", focusRing);

export default async function LessonPage({ params }: Props) {
  const { locale, track: trackId, module: moduleId, lesson: lessonId } =
    await params;
  const track = getTrack(trackId);
  const mod = getModule(trackId, moduleId);
  const lesson = getLesson(trackId, moduleId, lessonId);
  if (!isLocale(locale) || !track || !mod || !lesson) notFound();

  const trackHref = trackPath(locale, track.id);
  const { prev, next } = getAdjacentLessons(trackId, moduleId, lessonId);
  const toHref = (r: typeof prev) =>
    r && {
      href: lessonPath(locale, r.trackId, r.moduleId, r.lesson.id),
      title: getLocalized(r.lesson.title, locale),
    };

  const nav: CourseNavData = {
    trackId: track.id,
    trackTitle: getLocalized(track.title, locale),
    trackHref,
    currentModuleId: mod.id,
    currentLessonId: lesson.id,
    modules: track.modules.map((m) => ({
      id: m.id,
      title: getLocalized(m.title, locale),
      live: m.status === "live" && m.lessons.length > 0,
      lessons: m.lessons.map((l) => ({
        id: l.id,
        title: getLocalized(l.title, locale),
        href: lessonPath(locale, track.id, m.id, l.id),
      })),
    })),
  };
  // Same format as lessonKey() in src/lib/progress.ts, which is client-only.
  const tocLessons = nav.modules.flatMap((m) =>
    m.lessons.map((l) => ({ key: `${track.id}/${m.id}/${l.id}`, href: l.href, title: l.title })),
  );
  const outline = getLessonOutline(lesson, locale);
  const lessonAccess = getLessonAccess(track.id, mod.id, lesson.id);
  const access = ACCESS[lessonAccess];
  // Locked lessons show the introduction, then the unlock card (LessonGate).
  const locked = lessonAccess === "email";
  const renderStep = (step: Step, i: number) => (
    // Text and quizzes stay readable (~70ch); widgets use the full column.
    <div key={i} className={step.type === "widget" ? undefined : "max-w-[70ch]"}>
      <StepRenderer step={step} locale={locale} headingIds={outline.idsByStep[i]} />
    </div>
  );

  return (
    <div className="relative">
      <div className="mx-auto flex max-w-[100rem]">
        <LessonSidebar locale={locale} data={nav} />

        <article id={ARTICLE_ID} className="min-w-0 flex-1 px-5 pt-6 pb-12 sm:px-8 md:pt-10 lg:px-12">
          <div className="mx-auto max-w-4xl">
            <nav aria-label={t(locale, "lesson.breadcrumb")}>
              <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-fg-muted">
                <li>
                  <Link href={`/${locale}#topics`} className={crumbLink}>
                    {t(locale, "lesson.learn")}
                  </Link>
                </li>
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li>
                  <Link href={trackHref} className={crumbLink}>
                    {getLocalized(track.title, locale)}
                  </Link>
                </li>
                <li aria-hidden>
                  <ChevronRight className="size-3.5" />
                </li>
                <li>
                  <Link href={`${trackHref}#${mod.id}`} className={crumbLink}>
                    {getLocalized(mod.title, locale)}
                  </Link>
                </li>
                <li aria-hidden className="hidden sm:block">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="hidden max-w-[24ch] truncate text-fg sm:block">
                  {getLocalized(lesson.title, locale)}
                </li>
              </ol>
            </nav>

            <header className="mt-6 border-b border-line pb-6">
              <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl lg:text-[2.75rem] lg:leading-tight">
                {getLocalized(lesson.title, locale)}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                <ModuleLessonProgress
                  trackId={track.id}
                  moduleId={mod.id}
                  lessonIds={mod.lessons.map((l) => l.id)}
                  currentLessonId={lesson.id}
                  locale={locale}
                />
                {lesson.minutes ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-fg-muted">
                    <Clock aria-hidden className="size-3.5" />
                    {t(locale, "track.lessonMinutes", { count: lesson.minutes })}
                  </span>
                ) : null}
                <Badge variant={access.variant}>{t(locale, access.label)}</Badge>
              </div>
            </header>

            <div className="mt-10 space-y-12">
              {lesson.steps.slice(0, locked ? INTRO_STEPS : undefined).map((step, i) => renderStep(step, i))}
              {locked && (
                <LessonGate locale={locale} lessonKey={`${track.id}/${mod.id}/${lesson.id}`}>
                  {lesson.steps.slice(INTRO_STEPS).map((step, i) => renderStep(step, i + INTRO_STEPS))}
                </LessonGate>
              )}
            </div>

            <LessonNav
              locale={locale}
              trackId={track.id}
              moduleId={mod.id}
              lessonId={lesson.id}
              prev={toHref(prev)}
              next={toHref(next)}
              trackHref={trackHref}
            />
          </div>
        </article>

        <aside className="sticky top-16 hidden h-[calc(100dvh-7.5rem)] w-64 shrink-0 overflow-y-auto py-10 pr-5 [scrollbar-width:thin] xl:block">
          <LessonToc
            locale={locale}
            items={outline.toc.map(({ id, text }) => ({ id, text }))}
            articleId={ARTICLE_ID}
            minutes={lesson.minutes}
            lessons={tocLessons}
            currentKey={`${track.id}/${mod.id}/${lesson.id}`}
          />
        </aside>
      </div>

      <LessonBar locale={locale} nav={nav} prev={toHref(prev)} next={toHref(next)} />
    </div>
  );
}
