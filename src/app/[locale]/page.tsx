import { notFound } from "next/navigation";
import Author from "@/components/home/Author";
import Comparison from "@/components/home/Comparison";
import EarlyAccess from "@/components/home/EarlyAccess";
import Faq from "@/components/home/Faq";
import Hero from "@/components/home/Hero";
import HowItWorks from "@/components/home/HowItWorks";
import Patterns from "@/components/home/Patterns";
import Pricing from "@/components/home/Pricing";
import Roadmap from "@/components/home/Roadmap";
import Topics from "@/components/home/Topics";
import { isLocale } from "@/lib/i18n";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <>
      <Hero locale={locale} />
      <Topics locale={locale} />
      <Patterns locale={locale} />
      <HowItWorks locale={locale} />
      <Comparison locale={locale} />
      <Roadmap locale={locale} />
      <Pricing locale={locale} />
      <Author locale={locale} />
      <EarlyAccess locale={locale} />
      <Faq locale={locale} />
    </>
  );
}
