import { Check } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Section from "@/components/ui/Section";
import { cx } from "@/components/ui/styles";
import { firstLessonPath, getPricing } from "@/lib/content";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

export default function Pricing({ locale }: { locale: Locale }) {
  const { currency, plans } = getPricing();
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 });

  return (
    <Section
      id="pricing"
      eyebrow={t(locale, "home.pricing.eyebrow")}
      title={t(locale, "home.pricing.title")}
      subtitle={t(locale, "home.pricing.subtitle")}
      className="border-y border-line bg-surface/40"
    >
      <ul className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
        {plans.map((plan) => {
          const soon = plan.status === "soon";
          const href =
            plan.cta.target === "start" ? firstLessonPath(locale, "sql") : "#early-access";
          return (
            <li key={plan.id}>
              <Card padding="lg" className={cx("flex h-full flex-col", soon && "ring-1 ring-accent")}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xl font-semibold text-fg">{getLocalized(plan.name, locale)}</h3>
                  {soon && <Badge variant="accent">{t(locale, "home.pricing.comingSoon")}</Badge>}
                </div>
                <p className="mt-2 text-fg-muted">{getLocalized(plan.description, locale)}</p>

                <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-5xl font-bold tracking-tight text-fg">{money.format(plan.price)}</span>
                  {plan.regularPrice !== undefined && (
                    <span className="text-lg text-fg-muted">
                      <s aria-hidden>{money.format(plan.regularPrice)}</s>
                      <span className="sr-only">
                        {t(locale, "home.pricing.regular", { price: money.format(plan.regularPrice) })}
                      </span>
                    </span>
                  )}
                </p>
                <p className="mt-1 font-mono text-xs tracking-wider text-fg-muted uppercase">
                  {getLocalized(plan.priceNote, locale)}
                </p>

                <ul className="mt-8 flex-1 space-y-3">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex gap-3 text-fg">
                      <Check aria-hidden className="mt-0.5 size-4.5 shrink-0 text-accent" />
                      {getLocalized(f, locale)}
                    </li>
                  ))}
                </ul>

                <Button
                  href={href}
                  variant={soon ? "outline" : "primary"}
                  size="lg"
                  className="mt-8 w-full"
                  data-umami-event="cta_click"
                  data-umami-event-place={`pricing-${plan.id}`}
                >
                  {getLocalized(plan.cta.label, locale)}
                </Button>
              </Card>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
