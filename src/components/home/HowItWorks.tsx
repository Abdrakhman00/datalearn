import Card from "@/components/ui/Card";
import Section from "@/components/ui/Section";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";

const STEPS: { title: TranslationKey; body: TranslationKey }[] = [
  { title: "home.how.step1.title", body: "home.how.step1.body" },
  { title: "home.how.step2.title", body: "home.how.step2.body" },
  { title: "home.how.step3.title", body: "home.how.step3.body" },
];

export default function HowItWorks({ locale }: { locale: Locale }) {
  return (
    <Section
      id="how-it-works"
      eyebrow={t(locale, "home.how.eyebrow")}
      title={t(locale, "home.how.title")}
      subtitle={t(locale, "home.how.subtitle")}
      containerSize="wide"
    >
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ol className="space-y-8">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-5">
              <span
                aria-hidden
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface font-mono text-sm font-semibold text-accent"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-xl font-semibold text-fg">{t(locale, step.title)}</h3>
                <p className="mt-2 leading-7 text-fg-muted">{t(locale, step.body)}</p>
              </div>
            </li>
          ))}
        </ol>
        <LessonMockup label={t(locale, "home.how.mockLabel")} />
      </div>
    </Section>
  );
}

/** Static sketch of the lesson screen. Decorative shapes only, described by its label. */
function LessonMockup({ label }: { label: string }) {
  const bar = "rounded-full bg-surface-2";
  const row = (active = false) => (
    <div className={`flex gap-2 px-2 py-1.5 ${active ? "bg-accent-soft" : ""}`}>
      <span className={`h-2 w-6 rounded-full ${active ? "bg-accent" : "bg-line-strong"}`} />
      <span className="h-2 flex-1 rounded-full bg-line" />
    </div>
  );

  return (
    <Card padding="none" className="overflow-hidden shadow-lift">
      <div role="img" aria-label={label} className="grid grid-cols-[7rem_1fr] sm:grid-cols-[9rem_1fr]">
        <div className="space-y-2 border-r border-line bg-surface-2/50 p-4">
          <span className="block h-2 w-14 rounded-full bg-line-strong" />
          {[true, false, false, false].map((on, i) => (
            <span key={i} className={`block h-6 rounded-md ${on ? "bg-accent-soft" : "bg-surface-2"}`} />
          ))}
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="space-y-2 rounded-xl bg-surface-2 p-3">
            <span className="block h-2 w-16 rounded-full bg-accent" />
            <span className="block h-2.5 w-full rounded-full bg-line-strong" />
            <span className="block h-2.5 w-4/5 rounded-full bg-line-strong" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1].map((tbl) => (
              <div key={tbl} className="overflow-hidden rounded-lg border border-line">
                <div className="h-5 bg-surface-2" />
                {row(tbl === 0)}
                {row()}
                {row(tbl === 1)}
                {row()}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {[0, 1, 2, 3].map((b) => (
              <span key={b} className={`size-6 rounded-md ${b === 2 ? "bg-accent" : "bg-surface-2"}`} />
            ))}
            <span className={`h-1.5 flex-1 ${bar} overflow-hidden`}>
              <span className="block h-full w-2/5 rounded-full bg-accent" />
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
