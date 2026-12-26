import { ArrowRight } from "lucide-react";
import Logo from "@/components/layout/Logo";
import Button from "@/components/ui/Button";
import { firstLessonPath } from "@/lib/content";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/**
 * Body of the 404 page. Used inside the locale layout (header and footer
 * around it) and, with `withLogo`, by the root not-found page, which has no
 * header because the URL matched no locale.
 */
export default function NotFoundView({ locale, withLogo = false }: { locale: Locale; withLogo?: boolean }) {
  return (
    <div className="hero-glow flex flex-1 flex-col items-center justify-center px-5 py-24 text-center sm:py-32">
      {withLogo && (
        <div className="mb-12">
          <Logo locale={locale} />
        </div>
      )}
      <p className="font-mono text-xs font-semibold tracking-[0.14em] text-accent uppercase">
        {t(locale, "notFound.eyebrow")}
      </p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">{t(locale, "notFound.title")}</h1>
      <p className="mt-4 max-w-md text-[1.0625rem] leading-7 text-fg-muted">{t(locale, "notFound.body")}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button href={firstLessonPath(locale, "sql")} size="lg">
          {t(locale, "notFound.course")}
          <ArrowRight aria-hidden className="size-4" />
        </Button>
        <Button href={`/${locale}`} size="lg" variant="outline">
          {t(locale, "notFound.home")}
        </Button>
      </div>
    </div>
  );
}
