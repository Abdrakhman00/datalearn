"use client";

import { ArrowRight, ChevronDown, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import IconTile from "@/components/ui/IconTile";
import { cx, focusRing } from "@/components/ui/styles";
import type { CatalogItem, CatalogSection } from "@/lib/content";
import { t } from "@/lib/i18n";
import { getIcon } from "@/lib/icons";
import type { Locale } from "@/types/content";

const OPEN_DELAY = 150; // hover intent
const CLOSE_DELAY = 200; // time to cross the gap between trigger and panel

interface Props {
  locale: Locale;
  sections: CatalogSection[];
  allTopicsHref: string;
  roadmapHref: string;
  /** Nav item classes shared with the other header links. */
  triggerClassName: string;
}

/**
 * "Learn" mega menu (disclosure pattern). Opens on click, or on mouse hover
 * after a short delay. Closes on Escape, outside click, focus leaving it, and
 * when one of its links is followed.
 */
export default function LearnMenu({ locale, sections, allTopicsHref, roadmapHref, triggerClassName }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const openedByHover = useRef(false);
  const focusFirstOnOpen = useRef(false);
  const panelId = useId();

  const clearTimer = () => window.clearTimeout(timer.current);

  const close = useCallback((returnFocus: boolean) => {
    window.clearTimeout(timer.current);
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  // While open: outside click, Escape and back/forward navigation close it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close(rootRef.current?.contains(document.activeElement) ?? false);
    };
    const onPopState = () => close(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("popstate", onPopState);
    };
  }, [open, close]);

  // Keyboard open (ArrowDown) moves focus to the first item.
  useEffect(() => {
    if (open && focusFirstOnOpen.current) {
      focusFirstOnOpen.current = false;
      panelRef.current?.querySelector<HTMLElement>("a[href]")?.focus();
    }
  }, [open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimer();
    if (!open) {
      timer.current = window.setTimeout(() => {
        openedByHover.current = true;
        setOpen(true);
      }, OPEN_DELAY);
    }
  };

  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimer();
    timer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY);
  };

  const onTriggerClick = () => {
    clearTimer();
    // A click right after hover-open keeps it open instead of toggling it shut.
    if (open && openedByHover.current) {
      openedByHover.current = false;
      return;
    }
    openedByHover.current = false;
    setOpen((v) => !v);
  };

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown") return;
    e.preventDefault();
    openedByHover.current = false;
    if (open) {
      panelRef.current?.querySelector<HTMLElement>("a[href]")?.focus();
    } else {
      focusFirstOnOpen.current = true;
      setOpen(true);
    }
  };

  // Arrow keys move between the links in the panel.
  const onPanelKeyDown = (e: KeyboardEvent) => {
    const keys = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(e.key) || !panelRef.current) return;
    const links = Array.from(panelRef.current.querySelectorAll<HTMLElement>("a[href]"));
    if (links.length === 0) return;
    e.preventDefault();
    const i = links.indexOf(document.activeElement as HTMLElement);
    let next = 0;
    if (e.key === "End") next = links.length - 1;
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") next = i < 0 ? 0 : (i + 1) % links.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = i <= 0 ? links.length - 1 : i - 1;
    links[next].focus();
  };

  return (
    <div
      ref={rootRef}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node | null)) close(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
        className={cx(triggerClassName, open && "bg-surface-2 text-fg")}
      >
        <GraduationCap aria-hidden className="size-4" />
        {t(locale, "nav.learn")}
        <ChevronDown
          aria-hidden
          className={cx("size-3.5 transition-transform motion-reduce:transition-none", open && "rotate-180")}
        />
      </button>

      {/* Positioned against the sticky header, centered on the page. */}
      <div
        id={panelId}
        ref={panelRef}
        onKeyDown={onPanelKeyDown}
        className={cx(
          "pointer-events-none absolute inset-x-0 top-full z-50 px-4 pt-2",
          "transition-[opacity,translate,visibility] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
        )}
      >
        <div className="pointer-events-auto mx-auto max-w-[1100px] overflow-hidden rounded-card border border-line bg-surface shadow-lift">
          <div className="grid gap-8 p-6 lg:grid-cols-3">
            {sections.map((section) => (
              <section key={section.id} aria-labelledby={`${panelId}-${section.id}`}>
                <div className="flex items-center gap-3 border-b border-line pb-3">
                  <IconTile icon={getIcon(section.icon)} color={section.color} size="sm" />
                  <h2
                    id={`${panelId}-${section.id}`}
                    className="font-mono text-xs font-semibold tracking-[0.14em] text-fg-muted uppercase"
                  >
                    {section.title}
                  </h2>
                </div>
                <ul className="mt-3 space-y-1">
                  {section.items.map((item) => (
                    <li key={item.id}>
                      <MenuItem item={item} locale={locale} onNavigate={() => close(false)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <div className="flex flex-col gap-3 border-t border-line bg-surface-2/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-fg-muted">
              {t(locale, "mega.more")}{" "}
              <Link
                href={roadmapHref}
                onClick={() => close(false)}
                className={cx("rounded text-fg underline underline-offset-4 hover:text-accent", focusRing)}
              >
                {t(locale, "mega.roadmapLink")}
              </Link>
              .
            </p>
            <Button href={allTopicsHref} onClick={() => close(false)} variant="secondary" size="sm" className="self-start sm:self-auto">
              {t(locale, "mega.viewAll")}
              <ArrowRight aria-hidden className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuItem({ item, locale, onNavigate }: { item: CatalogItem; locale: Locale; onNavigate: () => void }) {
  const Icon = getIcon(item.icon);

  if (item.href === null) {
    // Not live yet: dimmed, not focusable, labelled "Soon" (not color alone).
    return (
      <div aria-disabled="true" className="flex items-center gap-3 rounded-xl p-2.5">
        <IconTile icon={Icon} color={item.color} className="opacity-45" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-sm font-medium text-fg-muted">
            {item.title}
            <Badge variant="outline">{t(locale, "nav.soon")}</Badge>
          </span>
          <span className="block truncate text-xs text-fg-muted">{item.description}</span>
        </span>
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cx(
        "group/item flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 motion-reduce:transition-none",
        focusRing,
      )}
    >
      <IconTile icon={Icon} color={item.color} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-medium text-fg transition-colors group-hover/item:text-accent group-focus-visible/item:text-accent">
          {item.title}
          {item.free && <Badge variant="accent">{t(locale, "nav.free")}</Badge>}
        </span>
        <span className="block truncate text-xs text-fg-muted">{item.description}</span>
      </span>
      <ArrowRight
        aria-hidden
        className="size-4 shrink-0 -translate-x-1 text-accent opacity-0 transition group-hover/item:translate-x-0 group-hover/item:opacity-100 group-focus-visible/item:translate-x-0 group-focus-visible/item:opacity-100 motion-reduce:transition-none"
      />
    </Link>
  );
}
