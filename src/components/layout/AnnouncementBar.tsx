import { Sparkles } from "lucide-react";
import Link from "next/link";
import AnnouncementDismiss from "@/components/layout/AnnouncementDismiss";
import { cx, onAccentRing } from "@/components/ui/styles";
import { lessonPath } from "@/lib/content";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/** Thin accent bar above the header. Hidden by CSS once dismissed. */
export default function AnnouncementBar({ locale }: { locale: Locale }) {
  return (
    <div data-announcement className="bg-accent text-accent-fg">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-5 py-2 sm:px-8">
        <p className="flex flex-1 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center text-sm font-medium">
          <Sparkles aria-hidden className="size-4 shrink-0" />
          <span>{t(locale, "announce.text")}</span>
          <Link
            href={lessonPath(locale, "sql", "joins", "join-basics")}
            className={cx("rounded font-semibold underline underline-offset-4", onAccentRing)}
          >
            {t(locale, "announce.cta")}
          </Link>
        </p>
        <AnnouncementDismiss label={t(locale, "announce.dismiss")} />
      </div>
    </div>
  );
}
