import { ArrowRight } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import IconTile from "@/components/ui/IconTile";
import Section from "@/components/ui/Section";
import { getCatalog, type CatalogItem } from "@/lib/content";
import { t } from "@/lib/i18n";
import { getIcon } from "@/lib/icons";
import type { Locale } from "@/types/content";

export default function Topics({ locale }: { locale: Locale }) {
  const sections = getCatalog(locale);

  return (
    <Section
      id="topics"
      eyebrow={t(locale, "home.topics.eyebrow")}
      title={t(locale, "home.topics.title")}
      subtitle={t(locale, "home.topics.subtitle")}
      containerSize="wide"
    >
      <div className="space-y-14">
        {sections.map((section) => (
          <div key={section.id}>
            <h3 className="flex items-center gap-3 border-b border-line pb-3 font-mono text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase">
              <IconTile icon={getIcon(section.icon)} color={section.color} size="sm" />
              {section.title}
            </h3>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.items.map((item) => (
                <li key={item.id} className="h-full">
                  <TopicCard item={item} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

function TopicCard({ item, locale }: { item: CatalogItem; locale: Locale }) {
  const live = item.href !== null;
  const meta = !live
    ? t(locale, "home.topics.inTheWorks")
    : item.lessonCount === 1
      ? t(locale, "home.topics.lessonOne")
      : t(locale, "home.topics.lessons", { count: item.lessonCount });

  const body = (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <IconTile icon={getIcon(item.icon)} color={item.color} size="lg" className={live ? undefined : "opacity-45"} />
        {item.free && <Badge variant="accent">{t(locale, "nav.free")}</Badge>}
        {!live && <Badge variant="outline">{t(locale, "nav.soon")}</Badge>}
      </div>
      <h4 className={`mt-5 text-lg font-semibold ${live ? "text-fg" : "text-fg-muted"}`}>{item.title}</h4>
      <p className="mt-2 flex-1 text-sm leading-6 text-fg-muted">{item.description}</p>
      <p className={`mt-5 flex items-center gap-1.5 font-mono text-xs ${live ? "text-accent" : "text-fg-muted"}`}>
        {meta}
        {live && <ArrowRight aria-hidden className="size-3.5" />}
      </p>
    </div>
  );

  return live ? (
    <Card href={item.href!} className="h-full">
      {body}
    </Card>
  ) : (
    <Card className="h-full">{body}</Card>
  );
}
