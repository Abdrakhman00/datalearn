import { UserRound } from "lucide-react";
import Image from "next/image";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import Section from "@/components/ui/Section";
import { cx, focusRing } from "@/components/ui/styles";
import { getAuthor } from "@/lib/content";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

export default function Author({ locale }: { locale: Locale }) {
  const author = getAuthor();
  const name = getLocalized(author.name, locale);

  return (
    <Section
      id="author"
      eyebrow={t(locale, "home.author.eyebrow")}
      title={t(locale, "home.author.title")}
      subtitle={t(locale, "home.author.subtitle")}
      containerSize="narrow"
    >
      <Card padding="lg" className="grid gap-8 sm:grid-cols-[auto_1fr]">
        {author.photo ? (
          <Image
            src={author.photo}
            alt={name}
            width={128}
            height={128}
            className="size-32 rounded-full border border-line object-cover"
          />
        ) : (
          // Placeholder until a real photo is added in content/author.ts.
          <span
            aria-hidden
            className="flex size-32 items-center justify-center rounded-full border-2 border-dashed border-line-strong bg-surface-2 text-fg-muted"
          >
            <UserRound className="size-12" />
          </span>
        )}
        <div>
          <h3 className="text-2xl font-semibold text-fg">{name}</h3>
          <p className="mt-1 font-mono text-xs font-medium tracking-wider text-accent uppercase">
            {getLocalized(author.role, locale)}
          </p>
          <div className="mt-5 space-y-4 leading-7 text-fg-muted">
            {author.story.map((p, i) => (
              <p key={i}>{getLocalized(p, locale)}</p>
            ))}
          </div>
          <ul className="mt-6 flex flex-wrap gap-2">
            {author.links.map((link) => (
              <li key={link.label}>
                {link.href ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cx(
                      "inline-flex h-8 items-center rounded-full border border-line px-3 text-sm text-fg hover:border-accent hover:text-accent",
                      focusRing,
                    )}
                  >
                    {link.label}
                  </a>
                ) : (
                  <span className="inline-flex h-8 items-center gap-2 rounded-full border border-dashed border-line-strong px-3 text-sm text-fg-muted">
                    {link.label}
                    <Badge variant="neutral">{t(locale, "nav.soon")}</Badge>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </Section>
  );
}
