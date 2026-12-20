import type { ReactNode } from "react";
import Container from "@/components/ui/Container";
import { cx } from "@/components/ui/styles";

interface SectionProps {
  /** Anchor id (also used to label the section for screen readers). */
  id?: string;
  /** Small monospace label above the title. */
  eyebrow?: ReactNode;
  /** Wrap key words in <span className="text-accent"> to highlight them. */
  title?: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  containerSize?: "narrow" | "default" | "wide";
  className?: string;
}

/** Page section with a centered eyebrow / title / subtitle and consistent vertical rhythm. */
export default function Section({
  id,
  eyebrow,
  title,
  subtitle,
  children,
  containerSize = "default",
  className,
}: SectionProps) {
  const titleId = id && title ? `${id}-title` : undefined;
  const hasHeader = Boolean(eyebrow || title || subtitle);

  return (
    <section id={id} aria-labelledby={titleId} className={cx("scroll-mt-24 py-20 sm:py-28", className)}>
      <Container size={containerSize}>
        {hasHeader && (
          <header className="mx-auto max-w-2xl text-center">
            {eyebrow && (
              <p className="font-mono text-xs font-medium tracking-[0.2em] text-accent uppercase">{eyebrow}</p>
            )}
            {title && (
              <h2 id={titleId} className="mt-3 text-section font-bold text-fg">
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-4 text-lg leading-8 text-fg-muted">{subtitle}</p>}
          </header>
        )}
        {children && <div className={hasHeader ? "mt-12 sm:mt-16" : undefined}>{children}</div>}
      </Container>
    </section>
  );
}
