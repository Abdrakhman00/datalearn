import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTrack, getTracks, lessonPath } from "@/lib/content";
import { getLocalized, isLocale, t } from "@/lib/i18n";

export function generateStaticParams() {
  return getTracks().map((track) => ({ track: track.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/learn/[track]">): Promise<Metadata> {
  const { locale, track: trackId } = await params;
  const track = getTrack(trackId);
  if (!isLocale(locale) || !track) return {};
  return {
    title: getLocalized(track.title, locale),
    description: getLocalized(track.description, locale),
  };
}

export default async function TrackPage({
  params,
}: PageProps<"/[locale]/learn/[track]">) {
  const { locale, track: trackId } = await params;
  const track = getTrack(trackId);
  if (!isLocale(locale) || !track) notFound();

  const first = track.modules.find((m) => m.lessons.length > 0);

  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
      <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">
        {getLocalized(track.title, locale)}
      </h1>
      <p className="mt-4 text-lg leading-8 text-zinc-600">
        {getLocalized(track.description, locale)}
      </p>

      {track.status === "soon" || !first ? (
        <div className="mt-10 rounded-2xl bg-zinc-50 p-6 text-zinc-600">
          <span className="font-medium text-zinc-900">
            {t(locale, "track.comingSoon")}.
          </span>{" "}
          {t(locale, "track.comingSoonBody")}
        </div>
      ) : (
        <>
          <Link
            href={lessonPath(locale, track.id, first.id, first.lessons[0].id)}
            className="mt-8 inline-block rounded-lg bg-accent px-5 py-3 font-medium text-white transition hover:bg-accent-hover"
          >
            {t(locale, "track.startLearning")}
          </Link>

          <h2 className="mt-16 text-sm font-medium uppercase tracking-wider text-zinc-500">
            {t(locale, "track.modules")}
          </h2>
          <ol className="mt-6 space-y-10">
            {track.modules.map((mod, i) => (
              <li key={mod.id}>
                <h3 className="text-xl font-semibold text-zinc-900">
                  <span className="mr-2 text-zinc-400">{i + 1}.</span>
                  {getLocalized(mod.title, locale)}
                </h3>
                <ul className="mt-3 divide-y divide-zinc-100 border-y border-zinc-100">
                  {mod.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        href={lessonPath(locale, track.id, mod.id, lesson.id)}
                        className="block py-3 text-zinc-700 transition hover:text-accent"
                      >
                        {getLocalized(lesson.title, locale)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
