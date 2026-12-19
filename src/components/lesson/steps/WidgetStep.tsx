import { t } from "@/lib/i18n";
import type { Locale, WidgetStep as WidgetStepData } from "@/types/content";
import { widgetRegistry } from "@/widgets/registry";

export default function WidgetStep({
  step,
  locale,
}: {
  step: WidgetStepData;
  locale: Locale;
}) {
  const Widget = Object.hasOwn(widgetRegistry, step.widgetId)
    ? widgetRegistry[step.widgetId]
    : undefined;

  if (!Widget) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
        <p className="font-medium">{t(locale, "lesson.unknownWidget", { id: step.widgetId })}</p>
        <p className="mt-1 text-red-700">{t(locale, "lesson.unknownWidgetHint")}</p>
      </div>
    );
  }

  return <Widget {...step.props} locale={locale} />;
}
