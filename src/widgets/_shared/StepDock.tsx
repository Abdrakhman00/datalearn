"use client";

// Holds a widget's narration box and its StepPlayer together. On phones the
// dock sticks under the site header while the student scrolls the tables
// below, so the explanation of the current step stays in view while they
// press Next. The narration box has a fixed height there, so the controls
// never jump when the text gets longer or shorter.

import { useEffect, useRef, type ReactNode } from "react";

/** The narration box (stage label + text). Scrolls inside itself on phones. */
export const NARRATION_BOX = "rounded-xl bg-surface-2 p-4 sm:p-5 max-sm:h-44 max-sm:overflow-y-auto max-sm:overscroll-contain";

/** The narration text inside the box. */
export const NARRATION_TEXT =
  "mt-2 text-base leading-7 text-fg sm:min-h-[5.5rem] sm:text-xl sm:leading-9";

export default function StepDock({ step, children }: { step: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  // A new step starts reading from the top of the box.
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[data-narration]")?.scrollTo({ top: 0 });
  }, [step]);

  return (
    <div
      ref={ref}
      className="space-y-4 max-sm:sticky max-sm:top-16 max-sm:z-20 max-sm:-mx-4 max-sm:border-b max-sm:border-line max-sm:bg-canvas max-sm:px-4 max-sm:py-3"
    >
      {children}
    </div>
  );
}
