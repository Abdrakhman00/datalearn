import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonCheck, ModuleProgress, TrackProgress } from "@/components/lesson/ProgressStatus";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Container from "@/components/ui/Container";
import IconTile from "@/components/ui/IconTile";
import { cx } from "@/components/ui/styles";
import { getTrack, getTracks, lessonPath } from "@/lib/content";
import { getLocalized, isLocale, t, type TranslationKey } from "@/lib/i18n";
import { getIcon } from "@/lib/icons";
import type { Access, Lesson, Locale, Module, Track } from "@/types/content";

export function generateStaticParams() {
  return getTracks().map((track) => ({ track: track.id }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/learn/[track]">): Promise<Metadata> {
  const { locale, track: trackId } = await params;
  const track = getTrack(trackId);
  if (!isLocale(locale) || !track) return {};
  return {
    title: getLocalized(track.title, locale),
    description: getLocalized(track.description, locale),
  };
}

const ACCESS: Record<Access, { label: TranslationKey; variant: "accent" | "outline" | "neutral" }> = {
  free: { label: "access.free", variant: "accent" },
  registered: { label: "access.registered", variant: "outline" },
  paid: { label: "access.paid", variant: "neutral" },
};

const minutesOf = (lessons: Lesson[]) => lessons.reduce((sum, l) => sum + (l.minutes ?? 0), 0);
const pad = (n: number) => String(n).padStart(2, "0");

export default async function TrackPage({ params }: PageProps<"/[locale]/learn/[track]">) {
  const { locale, track: trackId } = await params;
  const track = getTrack(trackId);
  if (!isLocale(locale) || !track) notFound();

  const lessons = track.modules.flatMap((m) =>
    m.lessons.map((l) => ({
      trackId: track.id,
      moduleId: m.id,
      lessonId: l.id,
      href: lessonPath(locale, track.id, m.id, l.id),
    })),
  );
  const totalMinutes = track.modules.reduce((sum, m) => sum + minutesOf(m.lessons), 0);
  const live = track.status === "live" && lessons.length > 0;
  const stats = [
    t(locale, "track.stats.modules", { count: track.modules.length }),
    live && t(locale, "track.stats.lessons", { count: lessons.length }),
    live && totalMinutes > 0 && t(locale, "track.stats.minutes", { count: totalMinutes }),
  ].filter(Boolean);

  return (
    <>
      <section className="hero-glow-corner border-b border-line">
        <Container size="narrow" className="py-14 sm:py-20">
          <IconTile icon={getIcon(track.icon)} color={track.color} size="lg" />
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">
            {getLocalized(track.title, locale)}
          </h1>
          <p className="mt-4 max-w-[60ch] text-lg leading-8 text-fg-muted">{getLocalized(track.description, locale)}</p>
          <p className="mt-5 font-mono text-xs tracking-wider text-fg-muted uppercase">{stats.join(" · ")}</p>

          <div className="mt-10">
            {live ? (
              <TrackProgress lessons={lessons} locale={locale} />
            ) : (
              <Card className="bg-surface-2">
                <p className="font-medium text-fg">{t(locale, "track.comingSoon")}</p>
                <p className="mt-1 text-fg-muted">{t(locale, "track.comingSoonBody")}</p>
              </Card>
            )}
          </div>
        </Container>
      </section>

      {track.modules.length > 0 && (
        <section aria-labelledby="modules-heading">
          <Container size="narrow" className="py-12 sm:py-16">
            <h2 id="modules-heading" className="font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase">
              {t(locale, "track.modules")}
            </h2>
            <ol className="mt-6 space-y-5">
              {track.modules.map((mod, i) => (
                <li key={mod.id} id={mod.id}>
                  <ModuleCard track={track} mod={mod} index={i} locale={locale} />
                </li>
              ))}
            </ol>
          </Container>
        </section>
      )}
    </>
  );
}

function ModuleCard({ track, mod, index, locale }: { track: Track; mod: Module; index: number; locale: Locale }) {
  const title = getLocalized(mod.title, locale);
  const hasLessons = mod.status === "live" && mod.lessons.length > 0;
  const free = hasLessons && mod.lessons.every((l) => l.access === "free");
  const minutes = minutesOf(mod.lessons);

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex gap-4 p-5 sm:p-6">
        <IconTile icon={getIcon(mod.icon)} color={mod.color} className={hasLessons ? undefined : "opacity-60"} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[0.7rem] font-semibold tracking-wider text-fg-muted uppercase">
            {t(locale, "track.moduleN", { n: pad(index + 1) })}
          </p>
          <h3 className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-semibold text-fg">
            {title}
            {free && <Badge variant="accent">{t(locale, "access.free")}</Badge>}
            {!hasLessons && <Badge variant="outline">{t(locale, "nav.soon")}</Badge>}
          </h3>
          <p className="mt-1 text-sm leading-6 text-fg-muted">{getLocalized(mod.shortDescription, locale)}</p>
          {hasLessons && (
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-fg-muted">
              <span>
                {t(locale, "track.stats.lessons", { count: mod.lessons.length })}
                {minutes > 0 && ` · ${t(locale, "track.stats.minutes", { count: minutes })}`}
              </span>
              <ModuleProgress trackId={track.id} moduleId={mod.id} lessonIds={mod.lessons.map((l) => l.id)} locale={locale} />
            </p>
          )}
        </div>
      </div>

      {hasLessons ? (
        <ol aria-label={t(locale, "track.lessonsHeading", { module: title })} className="divide-y divide-line border-t border-line">
          {mod.lessons.map((lesson, j) => (
            <li key={lesson.id}>
              <LessonRow
                href={lessonPath(locale, track.id, mod.id, lesson.id)}
                number={j + 1}
                lesson={lesson}
                trackId={track.id}
                moduleId={mod.id}
                locale={locale}
              />
            </li>
          ))}
        </ol>
      ) : (
        <p className="border-t border-line px-5 py-4 text-sm text-fg-muted sm:px-6">{t(locale, "track.inTheWorks")}</p>
      )}
    </Card>
  );
}

function LessonRow({
  href,
  number,
  lesson,
  trackId,
  moduleId,
  locale,
}: {
  href: string;
  number: number;
  lesson: Lesson;
  trackId: string;
  moduleId: string;
  locale: Locale;
}) {
  const access = ACCESS[lesson.access];
  return (
    <Link
      href={href}
      className={cx(
        "group grid grid-cols-[2rem_minmax(0,1fr)_1.25rem] items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2 motion-reduce:transition-none sm:px-6",
        // Inset ring: the card clips anything drawn outside the row.
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
      )}
    >
      <span aria-hidden className="font-mono text-sm text-fg-muted">
        {pad(number)}
      </span>
      <span className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <span className="font-medium text-fg transition-colors group-hover:text-accent motion-reduce:transition-none">
          {getLocalized(lesson.title, locale)}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {lesson.minutes !== undefined && (
            <span className="font-mono text-xs text-fg-muted">{t(locale, "track.lessonMinutes", { count: lesson.minutes })}</span>
          )}
          <Badge variant={access.variant}>{t(locale, access.label)}</Badge>
        </span>
      </span>
      <LessonCheck trackId={trackId} moduleId={moduleId} lessonId={lesson.id} locale={locale} />
    </Link>
  );
}
