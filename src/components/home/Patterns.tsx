import { ArrowRight, CircleCheck, Clock, Puzzle, Target } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Section from "@/components/ui/Section";
import { cx, focusRing } from "@/components/ui/styles";
import { getInterviewTaskTypes, getQueryPatterns, lessonPath } from "@/lib/content";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale, PatternItem } from "@/types/content";

export default function Patterns({ locale }: { locale: Locale }) {
  return (
    <Section
      id="patterns"
      eyebrow={t(locale, "home.patterns.eyebrow")}
      title={t(locale, "home.patterns.title")}
      subtitle={t(locale, "home.patterns.subtitle")}
      className="border-y border-line bg-surface/40"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <PatternList icon={Puzzle} title={t(locale, "home.patterns.queryPatterns")} items={getQueryPatterns()} locale={locale} />
        <PatternList icon={Target} title={t(locale, "home.patterns.taskTypes")} items={getInterviewTaskTypes()} locale={locale} />
      </div>
    </Section>
  );
}

function PatternList({
  icon: Icon,
  title,
  items,
  locale,
}: {
  icon: LucideIcon;
  title: string;
  items: PatternItem[];
  locale: Locale;
}) {
  return (
    <Card padding="none">
      <h3 className="flex items-center gap-2.5 border-b border-line px-6 py-4 font-semibold text-fg">
        <Icon aria-hidden className="size-5 text-accent" />
        {title}
      </h3>
      <ul className="divide-y divide-line">
        {items.map((item) => {
          const live = item.status === "live";
          const StatusIcon = live ? CircleCheck : Clock;
          const title = getLocalized(item.title, locale);
          return (
            // The whole row is clickable: the title link stretches over it.
            <li key={item.id} className="relative flex gap-3 px-6 py-4">
              <StatusIcon aria-hidden className={`mt-0.5 size-4.5 shrink-0 ${live ? "text-accent" : "text-fg-muted"}`} />
              <div className="min-w-0 flex-1">
                {item.lesson ? (
                  <Link
                    href={lessonPath(locale, item.lesson.track, item.lesson.module, item.lesson.lesson)}
                    className={cx(
                      "group inline-flex items-center gap-1.5 rounded-sm font-medium text-fg transition-colors after:absolute after:inset-0 hover:text-accent motion-reduce:transition-none",
                      focusRing,
                    )}
                  >
                    {title}
                    <ArrowRight aria-hidden className="size-4 text-fg-muted transition-colors group-hover:text-accent motion-reduce:transition-none" />
                  </Link>
                ) : (
                  <p className={`font-medium ${live ? "text-fg" : "text-fg-muted"}`}>{title}</p>
                )}
                <p className="mt-1 text-sm leading-6 text-fg-muted">{getLocalized(item.description, locale)}</p>
              </div>
              <Badge variant={live ? "accent" : "outline"} className="h-fit shrink-0">
                {live ? t(locale, "home.patterns.available") : t(locale, "nav.soon")}
              </Badge>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
