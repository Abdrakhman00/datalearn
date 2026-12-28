"use client";

// Header search over lesson titles. Opens with the button or the "/" key;
// ↑ ↓ move through results, Enter opens one, Escape closes.

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Kbd from "@/components/ui/Kbd";
import { cx, focusRing } from "@/components/ui/styles";
import type { LessonSearchItem } from "@/lib/content";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

const MAX_RESULTS = 8;

const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Every word of the query must appear in the title or its track/module. Title matches rank first. */
export function searchLessons(items: LessonSearchItem[], query: string): LessonSearchItem[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const q = words.join(" ");
  return items
    .map((item, order) => {
      const title = normalize(item.title);
      const all = `${title} ${normalize(item.context)}`;
      if (!words.every((w) => all.includes(w))) return null;
      const rank = title.startsWith(q) ? 0 : title.includes(q) ? 1 : words.every((w) => title.includes(w)) ? 2 : 3;
      return { item, rank, order };
    })
    .filter((r) => r !== null)
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, MAX_RESULTS)
    .map((r) => r.item);
}

export default function SearchDialog({ locale, items }: { locale: Locale; items: LessonSearchItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const optionId = (i: number) => `${listId}-${i}`;

  const results = useMemo(() => searchLessons(items, query), [items, query]);

  const close = (returnFocus = true) => {
    setOpen(false);
    setQuery("");
    setActive(0);
    if (returnFocus) buttonRef.current?.focus();
  };

  // "/" opens search from anywhere, except while typing in a field.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.altKey || e.ctrlKey || e.metaKey || open) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onPopState = () => setOpen(false);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("popstate", onPopState);
    };
  }, [open]);

  // Keep the highlighted result in view.
  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId only depends on listId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open]);

  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      router.push(results[active].href);
      close(false);
    }
  };

  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    // Keep Tab / Shift+Tab inside the dialog.
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>("input, button"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const trimmed = query.trim();
  const status = !trimmed
    ? t(locale, "search.hint")
    : results.length === 0
      ? t(locale, "search.empty", { query: trimmed })
      : results.length === 1
        ? t(locale, "search.countOne")
        : t(locale, "search.count", { count: results.length });

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t(locale, "nav.searchLessons")}
        title={t(locale, "nav.searchLessons")}
        onClick={() => setOpen(true)}
        className={cx(
          "inline-flex size-10 items-center justify-center gap-2 rounded-btn text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg motion-reduce:transition-none md:h-9 md:w-auto md:border md:border-line md:bg-surface md:px-3",
          focusRing,
        )}
      >
        <Search aria-hidden className="size-4" />
        <span className="hidden text-sm lg:inline">{t(locale, "nav.search")}</span>
        <Kbd className="max-md:hidden">/</Kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50">
          <div aria-hidden onClick={() => close()} className="absolute inset-0 bg-canvas/70 backdrop-blur-sm" />
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={t(locale, "search.label")}
            onKeyDown={onPanelKey}
            className="relative mx-auto mt-4 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden rounded-card border border-line bg-surface shadow-lift sm:mt-24"
          >
            <div className="flex items-center gap-2 border-b border-line px-4">
              <Search aria-hidden className="size-4 shrink-0 text-fg-muted" />
              <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={results[active] ? optionId(active) : undefined}
                aria-label={t(locale, "search.label")}
                placeholder={t(locale, "search.placeholder")}
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onInputKey}
                className="h-14 min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-muted [&::-webkit-search-cancel-button]:hidden"
              />
              <button
                type="button"
                aria-label={t(locale, "search.close")}
                onClick={() => close()}
                className={cx("inline-flex size-9 shrink-0 items-center justify-center rounded-btn text-fg-muted hover:bg-surface-2 hover:text-fg", focusRing)}
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>

            {results.length > 0 && (
              <ul id={listId} role="listbox" aria-label={t(locale, "search.label")} className="min-h-0 flex-1 overflow-y-auto p-2">
                {results.map((r, i) => (
                  <li key={r.href} id={optionId(i)} role="option" aria-selected={i === active}>
                    <Link
                      href={r.href}
                      tabIndex={-1}
                      onClick={() => close(false)}
                      onMouseMove={() => setActive(i)}
                      className={cx(
                        "block rounded-lg px-3 py-2.5 transition-colors motion-reduce:transition-none",
                        i === active ? "bg-accent-soft" : "hover:bg-surface-2",
                      )}
                    >
                      <span className={cx("block font-medium", i === active ? "text-accent" : "text-fg")}>{r.title}</span>
                      <span className="mt-0.5 block font-mono text-xs text-fg-muted">{r.context}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <p aria-live="polite" className="border-t border-line px-4 py-3 text-sm text-fg-muted">
              {status}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
