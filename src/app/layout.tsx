import type { Metadata } from "next";
import { DEFAULT_LOCALE } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DataLearn", template: "%s · DataLearn" },
  description: "Learn data skills by seeing them, not by watching videos.",
};

// The root layout sits above [locale], so it cannot read the locale param.
// Fine while English is the only language; see notes in [locale]/layout.tsx.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={DEFAULT_LOCALE} className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
