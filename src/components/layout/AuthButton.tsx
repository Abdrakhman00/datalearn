"use client";

import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { cx, focusRing } from "@/components/ui/styles";
import { signOut, useAuth } from "@/lib/auth";
import { t } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/** Header account control: a "Sign in" link, or an initial that opens a small menu. */
export default function AuthButton({ locale }: { locale: Locale }) {
  const auth = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Same size as the signed-in button, so nothing shifts when the session loads.
  if (auth.status === "loading") return <span aria-hidden className="inline-block size-9" />;
  if (auth.status === "disabled") return null;

  if (auth.status === "signed-out") {
    const signIn = `/${locale}/sign-in`;
    const href = pathname && !pathname.endsWith("/sign-in") ? `${signIn}?next=${encodeURIComponent(pathname)}` : signIn;
    return (
      <Link href={href} className={buttonClasses({ variant: "ghost", size: "sm", className: "h-9" })}>
        <LogIn aria-hidden className="size-4" />
        <span className="sr-only sm:not-sr-only">{t(locale, "auth.signIn")}</span>
      </Link>
    );
  }

  const { user } = auth;
  const label = user.name ?? user.email ?? "";
  const initial = (label.trim()[0] ?? "?").toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t(locale, "auth.accountMenu")}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          "inline-flex size-9 items-center justify-center rounded-full border border-line bg-surface-2 text-sm font-semibold text-fg transition-colors hover:border-accent motion-reduce:transition-none",
          focusRing,
        )}
      >
        <span aria-hidden>{initial}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-card border border-line bg-surface p-2 shadow-lift">
          <p className="px-3 pt-2 text-xs font-semibold tracking-wider text-fg-muted uppercase">{t(locale, "auth.account")}</p>
          {user.name && <p className="truncate px-3 pt-1 text-sm font-medium text-fg">{user.name}</p>}
          {user.email && <p className="truncate px-3 pb-2 text-sm text-fg-muted">{user.email}</p>}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className={cx(
              "flex w-full items-center gap-2 rounded-btn px-3 py-2 text-left text-sm text-fg transition-colors hover:bg-surface-2 motion-reduce:transition-none",
              focusRing,
            )}
          >
            <LogOut aria-hidden className="size-4" />
            {t(locale, "auth.signOut")}
          </button>
        </div>
      )}
    </div>
  );
}
