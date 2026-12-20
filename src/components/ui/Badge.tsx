import type { ReactNode } from "react";
import { cx } from "@/components/ui/styles";

type Variant = "accent" | "solid" | "neutral" | "outline";

const VARIANTS: Record<Variant, string> = {
  /** Tinted accent, e.g. "FREE". */
  accent: "bg-accent-soft text-accent",
  /** Solid accent, for small tags on top of buttons. */
  solid: "bg-accent text-accent-fg",
  /** Muted, e.g. "Soon". */
  neutral: "bg-surface-2 text-fg-muted",
  outline: "border border-line text-fg-muted",
};

/** Small monospace uppercase label. */
export default function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: ReactNode;
  variant?: Variant;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[0.65rem] leading-4 font-semibold tracking-wider uppercase",
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
