import Link from "next/link";
import { notFound } from "next/navigation";
import { getTracks, trackPath } from "@/lib/content";
import { getLocalized, isLocale, t } from "@/lib/i18n";
import type { Locale, Track } from "@/types/content";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8">
      <section className="py-16 sm:py-24">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-zinc-900 sm:text-5xl">
          {t(locale, "home.heroTitle")}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
          {t(locale, "home.heroSubtitle")}
        </p>
      </section>

      <section id="tracks" className="pb-24">
        <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-500">
          {t(locale, "home.tracksHeading")}
        </h2>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {getTracks().map((track) => (
            <li key={track.id}>
              <TrackCard track={track} locale={locale} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function TrackCard({ track, locale }: { track: Track; locale: Locale }) {
  const lessonCount = track.modules.reduce((n, m) => n + m.lessons.length, 0);
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl font-semibold text-zinc-900">
          {getLocalized(track.title, locale)}
        </h3>
        {track.status === "soon" && (
          <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-500">
            {t(locale, "track.comingSoon")}
          </span>
        )}
      </div>
      <p className="mt-3 leading-7 text-zinc-600">
        {getLocalized(track.description, locale)}
      </p>
      {track.status === "live" && (
        <p className="mt-6 text-sm font-medium text-accent">
          {t(locale, "track.lessonsCount", { count: lessonCount })} →
        </p>
      )}
    </>
  );

  const base = "block h-full rounded-2xl border p-6 transition";

  if (track.status === "soon") {
    return (
      <div
        aria-disabled="true"
        className={`${base} cursor-not-allowed border-zinc-100 bg-zinc-50 opacity-60`}
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      href={trackPath(locale, track.id)}
      className={`${base} border-zinc-200 hover:border-accent hover:shadow-sm focus-visible:outline-2 focus-visible:outline-accent`}
    >
      {body}
    </Link>
  );
}
