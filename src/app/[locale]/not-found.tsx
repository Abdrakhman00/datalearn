import NotFoundView from "@/components/layout/NotFoundView";
import { DEFAULT_LOCALE } from "@/lib/i18n";

// Shown when a page under a valid locale calls notFound() (unknown track,
// module or lesson). Renders inside the locale layout, so the header and footer
// stay. not-found receives no params; English is the only locale for now.
export default function LocaleNotFound() {
  return <NotFoundView locale={DEFAULT_LOCALE} />;
}
