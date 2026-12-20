import LeadForm from "@/components/home/LeadForm";
import { getLocalized } from "@/lib/i18n";
import type { LeadStep as LeadStepData, Locale } from "@/types/content";

export default function LeadStep({
  step,
  locale,
}: {
  step: LeadStepData;
  locale: Locale;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-6">
      <p className="text-lg font-semibold text-fg">
        {getLocalized(step.title, locale)}
      </p>
      <p className="mt-2 text-fg-muted">{getLocalized(step.description, locale)}</p>
      <LeadForm locale={locale} source="lesson" className="mt-5" />
    </div>
  );
}
