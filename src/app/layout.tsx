import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { UMAMI_DOMAINS, UMAMI_SCRIPT_URL, UMAMI_WEBSITE_ID } from "@/lib/analytics";
import { DEFAULT_LOCALE } from "@/lib/i18n";
import { ANNOUNCEMENT_INIT_SCRIPT } from "@/lib/announcement";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description =
  "Data courses and practice — SQL, Python, BI and data engineering. Hard topics made simple with step-by-step visualizations.";

export const metadata: Metadata = {
  // Makes relative URLs (Open Graph image, canonical links) absolute.
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description,
  applicationName: SITE_NAME,
  // The image itself comes from app/opengraph-image.tsx.
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description },
};

// The root layout sits above [locale], so it cannot read the locale param.
// Fine while English is the only language.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Dark is the default, so the server renders class="dark".
    // suppressHydrationWarning: the theme script may change the class and
    // color-scheme on <html> before React hydrates.
    <html
      lang={DEFAULT_LOCALE}
      suppressHydrationWarning
      style={{ colorScheme: "dark" }}
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Runs before first paint so the page never flashes the wrong theme. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + ANNOUNCEMENT_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-canvas font-sans text-fg">
        {children}
        {/* Umami analytics (cookieless). Loads only when the website id is set. */}
        {UMAMI_WEBSITE_ID && (
          <Script
            src={UMAMI_SCRIPT_URL}
            data-website-id={UMAMI_WEBSITE_ID}
            data-domains={UMAMI_DOMAINS || undefined}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
