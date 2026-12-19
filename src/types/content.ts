import type { Locale } from "@/lib/i18n";

// Every content string must provide a value for each supported locale.
export type LocalizedText = Record<Locale, string>;
