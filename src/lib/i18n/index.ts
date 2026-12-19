import type { Locale, LocalizedText } from "@/types/content";
import en, { type Dictionary, type TranslationKey } from "./en";

// Single source of truth for supported locales.
// To add a language, append it here (e.g. "ru") and add its dictionary file.
export const SUPPORTED_LOCALES = ["en"] as const;

export const DEFAULT_LOCALE: Locale = "en";

export type { TranslationKey };

const dictionaries: Record<Locale, Dictionary> = { en };

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Translate a UI string. `{name}` placeholders are filled from `vars`. */
export function t(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>,
): string {
  const template = dictionaries[locale][key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** Pick the value for `locale` from a content string. */
export function getLocalized(text: LocalizedText, locale: Locale): string {
  return text[locale] ?? text[DEFAULT_LOCALE];
}
