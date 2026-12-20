// Shared class strings and a tiny class joiner for UI primitives.

/** Visible focus ring for every interactive element. */
export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Join class names, skipping falsy values. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/** Focus ring that stays visible on an accent background. */
export const onAccentRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-fg";
