import LeadStep from "@/components/lesson/steps/LeadStep";
import QuizStep from "@/components/lesson/steps/QuizStep";
import TextStep from "@/components/lesson/steps/TextStep";
import WidgetStep from "@/components/lesson/steps/WidgetStep";
import type { Locale, Step } from "@/types/content";

export default function StepRenderer({
  step,
  locale,
  headingIds,
}: {
  step: Step;
  locale: Locale;
  /** Anchor ids for a text step's headings (see src/lib/outline.ts). */
  headingIds?: string[];
}) {
  switch (step.type) {
    case "text":
      return <TextStep step={step} locale={locale} headingIds={headingIds} />;
    case "widget":
      return <WidgetStep step={step} locale={locale} />;
    case "quiz":
      return <QuizStep step={step} locale={locale} />;
    case "lead":
      return <LeadStep step={step} locale={locale} />;
    default: {
      // Adding a new Step type without a case above is a compile error here.
      const unhandled: never = step;
      return unhandled;
    }
  }
}
