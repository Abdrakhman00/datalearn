import type { Metadata } from "next";
import NotFoundView from "@/components/layout/NotFoundView";
import { DEFAULT_LOCALE, t } from "@/lib/i18n";

export const metadata: Metadata = { title: t(DEFAULT_LOCALE, "notFound.title") };

// Shown for URLs outside any locale (e.g. /ru or /anything). There is no
// header here, so the view shows the logo itself.
export default function RootNotFound() {
  return <NotFoundView locale={DEFAULT_LOCALE} withLogo />;
}
