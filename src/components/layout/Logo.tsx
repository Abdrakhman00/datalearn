import Link from "next/link";
import { cx, focusRing } from "@/components/ui/styles";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/** Mark: two overlapping tables, the second one in the accent color. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden className={cx("size-7 shrink-0", className)}>
      <rect x="2" y="4" width="15" height="13" rx="3" strokeWidth="1.75" className="stroke-fg-muted" />
      <path d="M2 9h15M8 4v13" strokeWidth="1.75" className="stroke-fg-muted" />
      <rect x="11" y="11" width="15" height="13" rx="3" strokeWidth="1.75" className="fill-accent-soft stroke-accent" />
      <path d="M11 16h15M17 11v13" strokeWidth="1.75" className="stroke-accent" />
    </svg>
  );
}

/** Mark + wordmark, linking home. */
export default function Logo({ locale, onClick }: { locale: Locale; onClick?: () => void }) {
  return (
    <Link
      href={`/${locale}`}
      onClick={onClick}
      aria-label={t(locale, "nav.logo")}
      className={cx("inline-flex shrink-0 items-center gap-2 rounded-md", focusRing)}
    >
      <LogoMark />
      <span className="text-lg font-bold tracking-tight text-accent">DataLearn</span>
    </Link>
  );
}
