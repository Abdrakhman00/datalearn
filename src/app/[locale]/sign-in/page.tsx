import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import SignInForm from "@/components/auth/SignInForm";
import Container from "@/components/ui/Container";
import { privacyPath } from "@/lib/content";
import { isLocale, t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[locale]/sign-in">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: t(locale, "auth.signIn"),
    description: t(locale, "auth.metaDescription"),
    robots: { index: false },
  };
}

// Static page: the session and ?next= are read in the browser.
export default async function SignInPage({ params }: PageProps<"/[locale]/sign-in">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <Container size="narrow" className="py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <h1 className="text-3xl font-extrabold tracking-tight text-fg sm:text-4xl">{t(locale, "auth.title")}</h1>
        <p className="mt-3 text-[1.0625rem] leading-7 text-fg-muted">{t(locale, "auth.subtitle")}</p>
        <div className="mt-8">
          {/* useSearchParams reads the URL in the browser. */}
          <Suspense fallback={<p className="text-sm text-fg-muted">{t(locale, "auth.checking")}</p>}>
            <SignInForm locale={locale} privacyHref={privacyPath(locale)} />
          </Suspense>
        </div>
      </div>
    </Container>
  );
}
