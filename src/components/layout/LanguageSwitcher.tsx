"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SUPPORTED_LOCALES, t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/** Swap the leading /{locale} segment, keeping the rest of the path. */
function withLocale(pathname: string, locale: Locale): string {
  const [, , ...rest] = pathname.split("/");
  return `/${[locale, ...rest].join("/")}`.replace(/\/$/, "");
}

export default function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();

  if (SUPPORTED_LOCALES.length < 2) return null;

  return (
    <div
      role="group"
      aria-label={t(locale, "nav.language")}
      className="flex gap-1"
    >
      {SUPPORTED_LOCALES.map((l) => (
        <Link
          key={l}
          href={withLocale(pathname, l)}
          aria-current={l === locale ? "true" : undefined}
          className={`rounded px-2 py-1 text-xs font-medium uppercase ${
            l === locale
              ? "bg-accent-soft text-accent"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
