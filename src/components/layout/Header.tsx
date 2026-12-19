import Link from "next/link";
import { Suspense } from "react";
import LanguageSwitcher from "@/components/layout/LanguageSwitcher";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

export default function Header({ locale }: { locale: Locale }) {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href={`/${locale}`}
          className="text-lg font-semibold tracking-tight text-fg"
        >
          Data<span className="text-accent">Learn</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-fg-muted">
          <Link href={`/${locale}#tracks`} className="hover:text-fg">
            {t(locale, "nav.tracks")}
          </Link>
          {/* usePathname may suspend under Cache Components for unknown params. */}
          <Suspense fallback={null}>
            <LanguageSwitcher locale={locale} />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
