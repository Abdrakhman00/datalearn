import type { LucideIcon } from "lucide-react";
import { cx } from "@/components/ui/styles";
import type { TopicColor } from "@/types/content";

// Full class names so Tailwind can see them (no dynamic `bg-topic-${color}`).
const BG: Record<TopicColor, string> = {
  blue: "bg-topic-blue",
  indigo: "bg-topic-indigo",
  violet: "bg-topic-violet",
  cyan: "bg-topic-cyan",
  sky: "bg-topic-sky",
  fuchsia: "bg-topic-fuchsia",
};

const SIZES = {
  sm: { tile: "size-7 rounded-lg", icon: "size-3.5" },
  md: { tile: "size-9 rounded-[10px]", icon: "size-4.5" },
  lg: { tile: "size-12 rounded-xl", icon: "size-6" },
} as const;

/** Rounded-square tile in a topic color with a white icon. Decorative. */
export default function IconTile({
  icon: Icon,
  color,
  size = "md",
  className,
}: {
  icon: LucideIcon;
  color: TopicColor;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const s = SIZES[size];
  return (
    <span aria-hidden className={cx("inline-flex shrink-0 items-center justify-center text-on-topic", BG[color], s.tile, className)}>
      <Icon className={s.icon} strokeWidth={2} />
    </span>
  );
}
