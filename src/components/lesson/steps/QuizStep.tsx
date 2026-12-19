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
    <div className="rounded-xl border border-dashed border-zinc-300 p-6">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {t(locale, "lesson.quizPlaceholder")}
      </p>
      <p className="mt-2 font-medium text-zinc-900">
        {getLocalized(step.question, locale)}
      </p>
    </div>
  );
}
