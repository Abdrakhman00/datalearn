"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cx, focusRing } from "@/components/ui/styles";
import { t, type TranslationKey } from "@/lib/i18n";
import {
  DEFAULT_THEME,
  getThemePreference,
  setStoredTheme,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme";
import type { Locale } from "@/types/content";

const OPTIONS: { value: ThemePreference; icon: LucideIcon; label: TranslationKey }[] = [
  { value: "dark", icon: Moon, label: "theme.dark" },
  { value: "light", icon: Sun, label: "theme.light" },
  { value: "system", icon: Monitor, label: "theme.system" },
];

/**
 * Dark / light / system switch. The server snapshot is the default theme, so
 * hydration never mismatches; the stored choice shows right after hydration.
 */
export default function ThemeToggle({ locale, className }: { locale: Locale; className?: string }) {
  const pref = useSyncExternalStore(subscribeTheme, getThemePreference, () => DEFAULT_THEME);

  return (
    <div
      role="group"
      aria-label={t(locale, "theme.label")}
      className={cx("inline-flex items-center gap-0.5 rounded-full border border-line bg-surface p-0.5", className)}
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => {
        const active = pref === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setStoredTheme(value)}
            aria-pressed={active}
            aria-label={t(locale, label)}
            title={t(locale, label)}
            className={cx(
              "inline-flex size-7 items-center justify-center rounded-full transition-colors motion-reduce:transition-none",
              active ? "bg-surface-2 text-fg" : "text-fg-muted hover:text-fg",
              focusRing,
            )}
          >
            <Icon aria-hidden className="size-3.5" />
          </button>
        );
      })}
    </div>
  );
}
