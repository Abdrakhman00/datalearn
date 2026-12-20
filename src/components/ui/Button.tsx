import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { cx, focusRing } from "@/components/ui/styles";

type Variant = "primary" | "secondary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

interface CommonProps {
  variant?: Variant;
  size?: Size;
  /** Fully rounded pill shape instead of the standard button radius. */
  pill?: boolean;
  className?: string;
  children: ReactNode;
}

type LinkButtonProps = CommonProps &
  Omit<ComponentProps<typeof Link>, "className" | "children"> & { href: ComponentProps<typeof Link>["href"] };

type NativeButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: undefined };

export type ButtonProps = LinkButtonProps | NativeButtonProps;

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg hover:bg-accent-hover",
  secondary: "border border-line bg-surface-2 text-fg hover:border-line-strong",
  outline: "border border-line-strong text-fg hover:border-accent hover:text-accent",
  ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-base",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  pill = false,
  className,
}: Omit<CommonProps, "children">): string {
  return cx(
    "inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-colors motion-reduce:transition-none",
    "disabled:pointer-events-none disabled:opacity-50",
    pill ? "rounded-full" : "rounded-btn",
    VARIANTS[variant],
    SIZES[size],
    focusRing,
    className,
  );
}

/** Button, or a link styled as a button when `href` is given. */
export default function Button({ variant, size, pill, className, children, ...rest }: ButtonProps) {
  const classes = buttonClasses({ variant, size, pill, className });

  if (rest.href !== undefined) {
    return (
      <Link {...(rest as Omit<LinkButtonProps, keyof CommonProps>)} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" {...(rest as Omit<NativeButtonProps, keyof CommonProps>)} className={classes}>
      {children}
    </button>
  );
}
