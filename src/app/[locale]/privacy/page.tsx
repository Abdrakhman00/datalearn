import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TextStep from "@/components/lesson/steps/TextStep";
import Container from "@/components/ui/Container";
import { cx, focusRing } from "@/components/ui/styles";
import { getPrivacyPolicy } from "@/lib/content";
import { getLocalized, isLocale, t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const policy = getPrivacyPolicy();
  return {
    title: getLocalized(policy.title, locale),
    description: getLocalized(policy.summary, locale),
  };
}

const tocLink = cx("rounded-sm text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none", focusRing);

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const policy = getPrivacyPolicy();

  // Fixed ISO date + UTC: the same text on the server and in the browser.
  const updated = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${policy.updated}T00:00:00Z`),
  );
  const sections = [
    ...policy.sections.map((s) => ({ id: s.id, title: getLocalized(s.title, locale), body: s.body })),
    { id: "contact", title: t(locale, "privacy.contact"), body: null },
  ];

  return (
    <Container size="narrow" className="py-14 sm:py-20">
      <header className="border-b border-line pb-8">
        <p className="font-mono text-xs font-semibold tracking-[0.14em] text-accent uppercase">{t(locale, "privacy.eyebrow")}</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-fg sm:text-5xl">{getLocalized(policy.title, locale)}</h1>
        <p className="mt-4 font-mono text-xs text-fg-muted">
          {t(locale, "privacy.updated")} <time dateTime={policy.updated}>{updated}</time>
        </p>
        <p className="mt-6 rounded-card border border-line bg-surface p-5 text-[1.0625rem] leading-8 text-fg">
          {getLocalized(policy.summary, locale)}
        </p>
      </header>

      <nav aria-labelledby="privacy-toc" className="mt-8">
        <h2 id="privacy-toc" className="font-mono text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase">
          {t(locale, "lesson.onThisPage")}
        </h2>
        <ol className="mt-3 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
          {sections.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className={tocLink}>
                <span className="mr-2 font-mono text-xs tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-12 space-y-12">
        {sections.map((s, i) => (
          <section key={s.id} aria-labelledby={s.id} className="max-w-[70ch]">
            <h2 id={s.id} className="text-2xl font-bold tracking-tight text-fg">
              <span className="mr-3 font-mono text-base text-fg-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              {s.title}
            </h2>
            <div className="mt-4">
              {s.body !== null ? (
                <TextStep step={{ type: "text", body: s.body }} locale={locale} />
              ) : (
                <div className="space-y-3 text-[1.0625rem] leading-8 text-fg">
                  <p>{t(locale, "privacy.contactBody")}</p>
                  {policy.operator && <p className="text-fg-muted">{getLocalized(policy.operator, locale)}</p>}
                  {policy.contactEmail ? (
                    <p>
                      <a
                        href={`mailto:${policy.contactEmail}`}
                        className={cx("rounded-sm font-medium text-accent underline underline-offset-4", focusRing)}
                      >
                        {policy.contactEmail}
                      </a>
                    </p>
                  ) : (
                    <p className="text-fg-muted">{t(locale, "privacy.contactSoon")}</p>
                  )}
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </Container>
  );
}
