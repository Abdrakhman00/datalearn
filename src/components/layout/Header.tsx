import { CircleQuestionMark, Dumbbell, Map as MapIcon, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import AuthButton from "@/components/layout/AuthButton";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import LearnMenu from "@/components/layout/LearnMenu";
import Logo from "@/components/layout/Logo";
import MobileMenu from "@/components/layout/MobileMenu";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Kbd from "@/components/ui/Kbd";
import ThemeToggle from "@/components/ui/ThemeToggle";
import Tooltip from "@/components/ui/Tooltip";
import { cx, focusRing } from "@/components/ui/styles";
import { getCatalog, trackPath } from "@/lib/content";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

const navItem = cx(
  "inline-flex h-9 items-center gap-1.5 rounded-btn px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg motion-reduce:transition-none",
  focusRing,
);

export default function Header({ locale }: { locale: Locale }) {
  const sections = getCatalog(locale);
  const home = `/${locale}`;
  const roadmapHref = `${home}#roadmap`;
  const faqHref = `${home}#faq`;
  const startHref = trackPath(locale, "sql");

  return (
    <header className="sticky top-0 z-40">
      {/* The mega menu panel positions against this header. Blur sits on a
          background layer: on the header itself it would trap the fixed mobile drawer. */}
      <div aria-hidden className="absolute inset-0 -z-10 border-b border-line bg-canvas/85 backdrop-blur-md" />
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-5 sm:px-8 lg:gap-8">
        <Logo locale={locale} />

        <nav aria-label={t(locale, "nav.main")} className="hidden items-center gap-1 lg:flex">
          <LearnMenu
            locale={locale}
            sections={sections}
            allTopicsHref={startHref}
            roadmapHref={roadmapHref}
            triggerClassName={navItem}
          />
          <span aria-disabled="true" className="inline-flex h-9 items-center gap-1.5 px-3 text-sm font-medium text-fg-muted">
            <Dumbbell aria-hidden className="size-4" />
            {t(locale, "nav.practice")}
            <Badge variant="outline">{t(locale, "nav.soon")}</Badge>
          </span>
          <Link href={roadmapHref} className={navItem}>
            <MapIcon aria-hidden className="size-4" />
            {t(locale, "nav.roadmap")}
          </Link>
          <Link href={faqHref} className={navItem}>
            <CircleQuestionMark aria-hidden className="size-4" />
            {t(locale, "nav.faq")}
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Tooltip content={t(locale, "nav.searchSoon")}>
            <button
              type="button"
              aria-disabled="true"
              aria-label={t(locale, "nav.search")}
              className={cx(
                "hidden h-9 cursor-not-allowed items-center gap-2 rounded-btn border border-line bg-surface px-3 text-sm text-fg-muted md:inline-flex",
                focusRing,
              )}
            >
              <Search aria-hidden className="size-4" />
              <Kbd>/</Kbd>
            </button>
          </Tooltip>
          <ThemeToggle locale={locale} className="hidden lg:inline-flex" />
          {/* usePathname may suspend under Cache Components for unknown params. */}
          <Suspense fallback={null}>
            <LanguageSwitcher locale={locale} />
          </Suspense>
          <Suspense fallback={<span aria-hidden className="inline-block size-9" />}>
            <AuthButton locale={locale} />
          </Suspense>
          <Button href={startHref} pill size="sm" className="hidden sm:inline-flex">
            {t(locale, "nav.startLearning")}
          </Button>
          <MobileMenu
            locale={locale}
            sections={sections}
            roadmapHref={roadmapHref}
            faqHref={faqHref}
            startHref={startHref}
          />
        </div>
      </div>
    </header>
  );
}
