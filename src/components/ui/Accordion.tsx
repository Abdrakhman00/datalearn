import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/components/ui/styles";

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
}

/**
 * Accordion built on native <details>/<summary>: keyboard and screen-reader
 * support for free, works without JavaScript. With `exclusive`, opening one
 * item closes the others.
 */
export default function Accordion({
  items,
  exclusive = false,
  name = "accordion",
  className,
}: {
  items: AccordionItem[];
  exclusive?: boolean;
  /** Group name for `exclusive` (must be unique per page). */
  name?: string;
  className?: string;
}) {
  return (
    <div className={cx("divide-y divide-line overflow-hidden rounded-card border border-line bg-surface", className)}>
      {items.map((item) => (
        <details key={item.id} name={exclusive ? name : undefined} className="group">
          <summary
            className={cx(
              "flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-medium text-fg transition-colors hover:text-accent motion-reduce:transition-none sm:px-6",
              "[&::-webkit-details-marker]:hidden",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            )}
          >
            {item.title}
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 text-fg-muted transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <div className="px-5 pb-5 leading-7 text-fg-muted sm:px-6">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
