import type { ReactNode } from "react";
import { cx } from "@/components/ui/styles";

/** Keyboard key hint, e.g. <Kbd>⌘K</Kbd>. */
export default function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-surface-2 px-1.5 font-mono text-[0.7rem] leading-none text-fg-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
