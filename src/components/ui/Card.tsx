import Link from "next/link";
import type { ReactNode } from "react";
import { cx, focusRing } from "@/components/ui/styles";

interface CardProps {
  children: ReactNode;
  className?: string;
  /** Render as a link; implies `interactive`. */
  href?: string;
  /** Hover: border brightens and the card lifts 2px. */
  interactive?: boolean;
  as?: "div" | "article" | "li" | "section";
  padding?: "none" | "sm" | "md" | "lg";
}

const PADDING = { none: "", sm: "p-4", md: "p-6", lg: "p-8" } as const;

export default function Card({
  children,
  className,
  href,
  interactive = Boolean(href),
  as: Tag = "div",
  padding = "md",
}: CardProps) {
  const classes = cx(
    "block rounded-card border border-line bg-surface",
    PADDING[padding],
    interactive &&
      "transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={cx(classes, focusRing)}>
        {children}
      </Link>
    );
  }
  return <Tag className={classes}>{children}</Tag>;
}
