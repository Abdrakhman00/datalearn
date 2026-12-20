import type { ReactNode } from "react";
import { cx } from "@/components/ui/styles";

const SIZES = {
  narrow: "max-w-3xl",
  default: "max-w-6xl",
  wide: "max-w-7xl",
} as const;

/** Centered max-width wrapper with responsive horizontal padding. */
export default function Container({
  children,
  size = "default",
  className,
}: {
  children: ReactNode;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return <div className={cx("mx-auto w-full px-5 sm:px-8", SIZES[size], className)}>{children}</div>;
}
