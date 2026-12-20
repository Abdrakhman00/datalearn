import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import { cx } from "@/components/ui/styles";

/**
 * CSS-only tooltip shown on hover and keyboard focus. The child must be a
 * single focusable element; it gets aria-describedby pointing at the tooltip.
 */
export default function Tooltip({
  content,
  children,
  side = "bottom",
}: {
  content: ReactNode;
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: "top" | "bottom";
}) {
  const id = useId();
  const trigger = isValidElement(children) ? cloneElement(children, { "aria-describedby": id }) : children;

  return (
    <span className="group/tooltip relative inline-flex">
      {trigger}
      <span
        role="tooltip"
        id={id}
        className={cx(
          "pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 rounded-md border border-line bg-surface-2 px-2 py-1 text-xs whitespace-nowrap text-fg opacity-0 shadow-lift transition-opacity duration-150 motion-reduce:transition-none",
          "group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100",
          side === "bottom" ? "top-full mt-2" : "bottom-full mb-2",
        )}
      >
        {content}
      </span>
    </span>
  );
}
