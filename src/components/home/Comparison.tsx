import { Check, Minus } from "lucide-react";
import Section from "@/components/ui/Section";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";

interface Row {
  topic: TranslationKey;
  video: TranslationKey;
  us: TranslationKey;
  better: "video" | "us";
}

// Honest: the last row goes to video.
const ROWS: Row[] = [
  { topic: "home.compare.r1.topic", video: "home.compare.r1.video", us: "home.compare.r1.us", better: "us" },
  { topic: "home.compare.r2.topic", video: "home.compare.r2.video", us: "home.compare.r2.us", better: "us" },
  { topic: "home.compare.r3.topic", video: "home.compare.r3.video", us: "home.compare.r3.us", better: "us" },
  { topic: "home.compare.r4.topic", video: "home.compare.r4.video", us: "home.compare.r4.us", better: "us" },
  { topic: "home.compare.r5.topic", video: "home.compare.r5.video", us: "home.compare.r5.us", better: "video" },
];

export default function Comparison({ locale }: { locale: Locale }) {
  return (
    <Section
      id="compare"
      eyebrow={t(locale, "home.compare.eyebrow")}
      title={t(locale, "home.compare.title")}
      subtitle={t(locale, "home.compare.subtitle")}
      className="border-y border-line bg-surface/40"
    >
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        {/* Below sm each row becomes a 2-column grid with the topic as a full-width heading. */}
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{t(locale, "home.compare.caption")}</caption>
          <thead className="bg-surface-2">
            <tr className="grid grid-cols-2 sm:table-row">
              <td className="hidden sm:table-cell" />
              <th scope="col" className="px-4 py-3 font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase sm:px-6">
                {t(locale, "home.compare.colVideo")}
              </th>
              <th scope="col" className="px-4 py-3 font-mono text-xs font-semibold tracking-wider text-accent uppercase sm:px-6">
                {t(locale, "home.compare.colUs")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ROWS.map((row) => (
              <tr key={row.topic} className="grid grid-cols-2 sm:table-row">
                <th scope="row" className="col-span-2 px-4 pt-4 font-semibold text-fg sm:w-1/4 sm:px-6 sm:py-4">
                  {t(locale, row.topic)}
                </th>
                <Cell text={t(locale, row.video)} better={row.better === "video"} locale={locale} />
                <Cell text={t(locale, row.us)} better={row.better === "us"} locale={locale} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

function Cell({ text, better, locale }: { text: string; better: boolean; locale: Locale }) {
  const Icon = better ? Check : Minus;
  return (
    <td className="px-4 py-3 align-top sm:px-6 sm:py-4">
      <span className="flex gap-2">
        <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${better ? "text-accent" : "text-fg-muted"}`} />
        <span className={better ? "text-fg" : "text-fg-muted"}>
          {text}
          {better && <span className="sr-only"> ({t(locale, "home.compare.better")})</span>}
        </span>
      </span>
    </td>
  );
}
