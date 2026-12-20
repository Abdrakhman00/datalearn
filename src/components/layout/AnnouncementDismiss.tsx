"use client";

import { X } from "lucide-react";
import { cx, onAccentRing } from "@/components/ui/styles";
import { dismissAnnouncement } from "@/lib/announcement";

export default function AnnouncementDismiss({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={dismissAnnouncement}
      aria-label={label}
      className={cx("inline-flex size-7 shrink-0 items-center justify-center rounded-md hover:bg-accent-hover", onAccentRing)}
    >
      <X aria-hidden className="size-4" />
    </button>
  );
}
