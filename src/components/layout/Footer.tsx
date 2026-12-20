import Link from "next/link";
import Logo from "@/components/layout/Logo";
import Badge from "@/components/ui/Badge";
import { cx, focusRing } from "@/components/ui/styles";
import { getCatalog, privacyPath } from "@/lib/content";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

// Under Cache Components the current time must come from a cached function.
async function getYear(): Promise<number> {
  "use cache";
  return new Date().getFullYear();
}

const linkClass = cx("rounded text-sm text-fg-muted transition-colors hover:text-fg motion-reduce:transition-none", focusRing);
const headingClass = "font-mono text-xs font-semibold tracking-[0.14em] text-fg uppercase";

export default async function Footer({ locale }: { locale: Locale }) {
  const sections = getCatalog(locale);
  const year = await getYear();
  const home = `/${locale}`;

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo locale={locale} />
            <p className="mt-4 max-w-xs text-sm leading-6 text-fg-muted">{t(locale, "footer.tagline")}</p>
          </div>

          {sections.map((section) => (
            <nav key={section.id} aria-labelledby={`footer-${section.id}`}>
              <h2 id={`footer-${section.id}`} className={headingClass}>
                {section.title}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {section.items.map((item) => (
                  <li key={item.id}>
                    {item.href ? (
                      <Link href={item.href} className={linkClass}>
                        {item.title}
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-sm text-fg-muted">
                        {item.title}
                        <Badge variant="outline">{t(locale, "nav.soon")}</Badge>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <nav aria-labelledby="footer-resources">
            <h2 id="footer-resources" className={headingClass}>
              {t(locale, "footer.resources")}
            </h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link href={`${home}#roadmap`} className={linkClass}>
                  {t(locale, "nav.roadmap")}
                </Link>
              </li>
              <li>
                <Link href={`${home}#faq`} className={linkClass}>
                  {t(locale, "nav.faq")}
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className={headingClass}>{t(locale, "footer.contact")}</h2>
            <p className="mt-4 text-sm text-fg-muted">{t(locale, "footer.contactSoon")}</p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-sm text-fg-muted">{t(locale, "footer.copyright", { year: String(year) })}</p>
          <Link href={privacyPath(locale)} className={linkClass}>
            {t(locale, "footer.privacy")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
