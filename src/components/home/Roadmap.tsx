import { Circle, CircleCheck, CircleDot } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Section from "@/components/ui/Section";
import { getRoadmap } from "@/lib/content";
import { getLocalized, t, type TranslationKey } from "@/lib/i18n";
import type { Locale, RoadmapStatus } from "@/types/content";

const STATUS: Record<RoadmapStatus, { label: TranslationKey; icon: typeof Circle; tone: string; badge: "accent" | "outline" | "neutral" }> = {
  done: { label: "home.roadmap.done", icon: CircleCheck, tone: "text-accent", badge: "accent" },
  next: { label: "home.roadmap.next", icon: CircleDot, tone: "text-accent", badge: "outline" },
  later: { label: "home.roadmap.later", icon: Circle, tone: "text-fg-muted", badge: "neutral" },
};

export default function Roadmap({ locale }: { locale: Locale }) {
  return (
    <Section
      id="roadmap"
      eyebrow={t(locale, "home.roadmap.eyebrow")}
      title={t(locale, "home.roadmap.title")}
      subtitle={t(locale, "home.roadmap.subtitle")}
      containerSize="narrow"
    >
      <ol className="mx-auto max-w-2xl">
        {getRoadmap().map((item, i, all) => {
          const s = STATUS[item.status];
          const Icon = s.icon;
          return (
            <li key={item.id} className="relative flex gap-5 pb-10 last:pb-0">
              {i < all.length - 1 && <span aria-hidden className="absolute top-8 bottom-1 left-[0.9375rem] w-px bg-line" />}
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
                <Icon aria-hidden className={`size-4 ${s.tone}`} />
              </span>
              <div className="pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className={`text-lg font-semibold ${item.status === "later" ? "text-fg-muted" : "text-fg"}`}>
                    {getLocalized(item.title, locale)}
                  </h3>
                  <Badge variant={s.badge}>{t(locale, s.label)}</Badge>
                </div>
                <p className="mt-1.5 leading-7 text-fg-muted">{getLocalized(item.description, locale)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
