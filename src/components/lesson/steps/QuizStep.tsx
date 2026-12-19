import { getLocalized, t } from "@/lib/i18n";
import type { Locale, QuizStep as QuizStepData } from "@/types/content";

// Placeholder: interactive quiz comes later.
export default function QuizStep({
  step,
  locale,
}: {
  step: QuizStepData;
  locale: Locale;
}) {
  return (
    <div className="rounded-xl border border-dashed border-line-strong p-6">
      <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">
        {t(locale, "lesson.quizPlaceholder")}
      </p>
      <p className="mt-2 font-medium text-fg">
        {getLocalized(step.question, locale)}
      </p>
    </div>
  );
}
