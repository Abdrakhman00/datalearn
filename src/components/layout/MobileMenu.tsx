"use client";

import { ChevronDown, CircleQuestionMark, Dumbbell, GraduationCap, Map as MapIcon, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Logo from "@/components/layout/Logo";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import IconTile from "@/components/ui/IconTile";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { cx, focusRing } from "@/components/ui/styles";
import type { CatalogSection } from "@/lib/content";
import { t } from "@/lib/i18n";
import { getIcon } from "@/lib/icons";
import type { Locale } from "@/types/content";

interface Props {
  locale: Locale;
  sections: CatalogSection[];
  roadmapHref: string;
  faqHref: string;
  startHref: string;
}

const LG_QUERY = "(min-width: 64rem)";
const rowClass = cx(
  "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-fg transition-colors hover:bg-surface-2 motion-reduce:transition-none",
  focusRing,
);

/**
 * Hamburger + full-height drawer for screens below `lg`. Traps focus, locks
 * page scroll, closes on Escape, backdrop click and navigation.
 */
export default function MobileMenu({ locale, sections, roadmapHref, faqHref, startHref }: Props) {
  const [open, setOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const learnId = useId();

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    // Growing past the breakpoint hides the drawer: release the scroll lock.
    const mq = window.matchMedia(LG_QUERY);
    const onWide = () => mq.matches && setOpen(false);
    const onPopState = () => setOpen(false);
    document.addEventListener("keydown", onKeyDown);
    mq.addEventListener("change", onWide);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      mq.removeEventListener("change", onWide);
      window.removeEventListener("popstate", onPopState);
    };
  }, [open]);

  // Keep Tab / Shift+Tab inside the drawer.
  const trapFocus = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
    ).filter((el) => el.offsetParent !== null);
    if (focusable.length === 0) return;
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

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t(locale, "nav.openMenu")}
        onClick={() => setOpen(true)}
        className={cx("inline-flex size-10 items-center justify-center rounded-btn text-fg hover:bg-surface-2", focusRing)}
      >
        <Menu aria-hidden className="size-5" />
      </button>

      <div
        inert={!open}
        className={cx(
          "fixed inset-0 z-50 overflow-hidden transition-[visibility] duration-300 motion-reduce:transition-none",
          open ? "visible" : "invisible",
        )}
      >
        <div
          aria-hidden
          onClick={() => close()}
          className={cx(
            "absolute inset-0 bg-canvas/70 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none",
            open ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t(locale, "nav.menu")}
          onKeyDown={trapFocus}
          className={cx(
            "absolute inset-y-0 right-0 flex w-full max-w-sm flex-col border-l border-line bg-surface transition-transform duration-300 ease-out motion-reduce:transition-none",
            open ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
            <Logo locale={locale} onClick={() => close(false)} />
            <button
              ref={closeRef}
              type="button"
              aria-label={t(locale, "nav.closeMenu")}
              onClick={() => close()}
              className={cx("inline-flex size-10 items-center justify-center rounded-btn text-fg hover:bg-surface-2", focusRing)}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>

          <nav aria-label={t(locale, "nav.main")} className="flex-1 overflow-y-auto px-3 py-4">
            <button
              type="button"
              aria-expanded={learnOpen}
              aria-controls={learnId}
              onClick={() => setLearnOpen((v) => !v)}
              className={rowClass}
            >
              <GraduationCap aria-hidden className="size-5 text-fg-muted" />
              <span className="flex-1 text-left">{t(locale, "nav.learn")}</span>
              <ChevronDown
                aria-hidden
                className={cx("size-4 text-fg-muted transition-transform motion-reduce:transition-none", learnOpen && "rotate-180")}
              />
            </button>
            <div id={learnId} hidden={!learnOpen} className="pb-2 pl-3">
              {sections.map((section) => (
                <div key={section.id} className="mt-3">
                  <p className="px-3 font-mono text-[0.7rem] font-semibold tracking-[0.14em] text-fg-muted uppercase">
                    {section.title}
                  </p>
                  <ul className="mt-1">
                    {section.items.map((item) => (
                      <li key={item.id}>
                        {item.href ? (
                          <Link
                            href={item.href}
                            onClick={() => close(false)}
                            className={cx("flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-fg hover:bg-surface-2", focusRing)}
                          >
                            <IconTile icon={getIcon(item.icon)} color={item.color} size="sm" />
                            <span className="flex-1">{item.title}</span>
                            {item.free && <Badge variant="accent">{t(locale, "nav.free")}</Badge>}
                          </Link>
                        ) : (
                          <div aria-disabled="true" className="flex items-center gap-3 px-3 py-2 text-sm text-fg-muted">
                            <IconTile icon={getIcon(item.icon)} color={item.color} size="sm" className="opacity-45" />
                            <span className="flex-1">{item.title}</span>
                            <Badge variant="outline">{t(locale, "nav.soon")}</Badge>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div aria-disabled="true" className="flex items-center gap-3 px-3 py-3 text-base font-medium text-fg-muted">
              <Dumbbell aria-hidden className="size-5" />
              <span className="flex-1">{t(locale, "nav.practice")}</span>
              <Badge variant="outline">{t(locale, "nav.soon")}</Badge>
            </div>
            <Link href={roadmapHref} onClick={() => close(false)} className={rowClass}>
              <MapIcon aria-hidden className="size-5 text-fg-muted" />
              {t(locale, "nav.roadmap")}
            </Link>
            <Link href={faqHref} onClick={() => close(false)} className={rowClass}>
              <CircleQuestionMark aria-hidden className="size-5 text-fg-muted" />
              {t(locale, "nav.faq")}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line p-5">
            <ThemeToggle locale={locale} />
            <Button href={startHref} onClick={() => close(false)} pill>
              {t(locale, "nav.startLearning")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
