import { getLocalized, t } from "@/lib/i18n";
import type { LeadStep as LeadStepData, Locale } from "@/types/content";

// Placeholder: sign-up form comes later.
export default function LeadStep({
  step,
  locale,
}: {
  step: LeadStepData;
  locale: Locale;
}) {
  return (
    <div className="rounded-xl bg-accent-soft p-6">
      <p className="text-lg font-semibold text-zinc-900">
        {getLocalized(step.title, locale)}
      </p>
      <p className="mt-2 text-zinc-700">{getLocalized(step.description, locale)}</p>
      <p className="mt-4 text-xs font-medium uppercase tracking-wider text-accent">
        {t(locale, "lesson.leadPlaceholder")}
      </p>
    </div>
  );
}
