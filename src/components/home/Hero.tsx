import { BadgeCheck, Merge } from "lucide-react";
import type { ReactNode } from "react";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { firstLessonPath, getMarqueeKeywords } from "@/lib/content";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import JoinVisualizer from "@/widgets/join-visualizer";

/** Key phrase in the subheadline: main text color with a 2px accent underline. */
function Em({ children }: { children: ReactNode }) {
  return (
    <span className="font-medium text-fg underline decoration-accent decoration-2 underline-offset-[6px]">
      {children}
    </span>
  );
}

export default function Hero({ locale }: { locale: Locale }) {
  const keywords = getMarqueeKeywords();

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden className="hero-glow-corner pointer-events-none absolute inset-0" />
      <Container size="wide" className="relative pt-14 pb-20 text-center sm:pt-24 sm:pb-28">
        <h1 id="hero-title" className="text-display font-extrabold text-fg">
          {t(locale, "home.hero.before")}{" "}
          <span className="inline-block rounded-[10px] bg-accent px-[0.16em] pb-[0.06em] text-accent-fg">
            {t(locale, "home.hero.highlight")}
          </span>{" "}
          {t(locale, "home.hero.after")}
          <br />
          {t(locale, "home.hero.line2")}
        </h1>

        <p className="mx-auto mt-8 max-w-3xl text-lg leading-8 text-fg-muted sm:text-[1.375rem] sm:leading-10">
          {t(locale, "home.hero.sub1")} <Em>{t(locale, "home.hero.subEm1")}</Em> {t(locale, "home.hero.sub2")}{" "}
          <Em>{t(locale, "home.hero.subEm2")}</Em>
          {t(locale, "home.hero.sub3")}
        </p>

        <p className="mt-6 inline-flex items-center gap-2 text-sm text-fg-muted">
          <BadgeCheck aria-hidden className="size-4 shrink-0 text-accent" />
          {t(locale, "home.hero.trust")}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <span className="w-full text-sm font-medium text-fg sm:w-auto">{t(locale, "home.hero.startWith")}</span>
          <Button
            href={firstLessonPath(locale, "sql")}
            size="lg"
            className="relative"
            data-umami-event="cta_click"
            data-umami-event-place="hero-start"
          >
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-fg px-2 py-0.5 font-mono text-[0.6rem] leading-4 font-bold tracking-wider text-canvas uppercase">
              {t(locale, "nav.free")}
            </span>
            <Merge aria-hidden className="size-4" />
            {t(locale, "home.hero.firstLesson")}
          </Button>
          <Button href="#topics" variant="secondary" size="lg">
            {t(locale, "home.hero.browse")}
          </Button>
          <span aria-hidden className="mx-1 hidden h-8 w-px bg-line sm:block" />
          <Button
            href="#early-access"
            variant="outline"
            size="lg"
            data-umami-event="cta_click"
            data-umami-event-place="hero-early-access"
          >
            {t(locale, "home.hero.earlyAccess")}
          </Button>
        </div>

        {/* Keyword marquee: list rendered twice for a seamless loop; static with reduced motion. */}
        <div className="group fade-x mt-14 overflow-hidden motion-reduce:mask-none">
          <ul
            aria-label={t(locale, "home.hero.keywords")}
            className="flex w-max animate-marquee gap-3 group-hover:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:animate-none motion-reduce:flex-wrap motion-reduce:justify-center"
          >
            {[...keywords, ...keywords].map((kw, i) => (
              <li
                key={i}
                aria-hidden={i >= keywords.length || undefined}
                className="rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-sm whitespace-nowrap text-fg-muted motion-reduce:[&[aria-hidden]]:hidden"
              >
                {kw}
              </li>
            ))}
          </ul>
        </div>

        {/* App-window frame around the live widget in preview mode. */}
        <div className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-card border border-line bg-surface text-left shadow-lift">
          <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-4 py-3">
            <span aria-hidden className="flex w-14 gap-1.5">
              <span className="size-3 rounded-full bg-line-strong" />
              <span className="size-3 rounded-full bg-line-strong" />
              <span className="size-3 rounded-full bg-line-strong" />
            </span>
            <span className="flex-1 text-center font-mono text-xs text-fg-muted">
              {t(locale, "home.hero.windowTitle")}
            </span>
            <span aria-hidden className="w-14" />
          </div>
          <div className="p-4 sm:p-6">
            <JoinVisualizer locale={locale} variant="preview" previewType="left" />
          </div>
        </div>
      </Container>
    </section>
  );
}
