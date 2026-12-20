import Link from "next/link";
import LeadForm from "@/components/home/LeadForm";
import Section from "@/components/ui/Section";
import { firstLessonPath } from "@/lib/content";
import { t } from "@/lib/i18n";
import { cx, focusRing } from "@/components/ui/styles";
import type { Locale } from "@/types/content";

export default function EarlyAccess({ locale }: { locale: Locale }) {
  return (
    <Section
      id="early-access"
      eyebrow={t(locale, "home.early.eyebrow")}
      title={t(locale, "home.early.title")}
      subtitle={t(locale, "home.early.subtitle")}
      containerSize="narrow"
      className="hero-glow border-y border-line"
    >
      <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-6 sm:p-8">
        <LeadForm locale={locale} source="early-access" />
      </div>
      <p className="mt-6 text-center text-sm text-fg-muted">
        {t(locale, "home.early.meanwhile")}{" "}
        <Link
          href={firstLessonPath(locale, "sql")}
          className={cx("rounded-sm font-medium text-accent underline-offset-4 hover:underline", focusRing)}
        >
          {t(locale, "home.hero.firstLesson")} →
        </Link>
      </p>
    </Section>
  );
}
