import Accordion from "@/components/ui/Accordion";
import Section from "@/components/ui/Section";
import { getFaq } from "@/lib/content";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

export default function Faq({ locale }: { locale: Locale }) {
  const items = getFaq().map((item) => ({
    id: item.id,
    title: getLocalized(item.question, locale),
    content: <p>{getLocalized(item.answer, locale)}</p>,
  }));

  return (
    <Section
      id="faq"
      eyebrow={t(locale, "home.faq.eyebrow")}
      title={t(locale, "home.faq.title")}
      subtitle={t(locale, "home.faq.subtitle")}
      containerSize="narrow"
    >
      <Accordion items={items} exclusive name="faq" />
    </Section>
  );
}
