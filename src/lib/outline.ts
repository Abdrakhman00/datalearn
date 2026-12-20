// Lesson outline: the "## headings" of a lesson's text steps, with stable,
// unique anchor ids. Used by the lesson page (table of contents) and by
// TextStep (the id on each heading), so both always agree. Pure, no React.

import { getLocalized } from "@/lib/i18n";
import type { Lesson, Locale } from "@/types/content";

export interface OutlineHeading {
  id: string;
  /** Plain text, inline markdown removed. */
  text: string;
  level: 1 | 2 | 3;
}

export interface LessonOutline {
  /** Headings shown in the table of contents (# and ##). */
  toc: OutlineHeading[];
  /** Heading ids per step index, in document order (all levels). */
  idsByStep: string[][];
}

const HEADING = /^(#{1,3})\s+(.*)$/;
const FENCE = /^```/;

/** Remove inline markdown markers: `code`, **bold**, *italic*. */
export function plainText(md: string): string {
  return md.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1");
}

function slugify(text: string): string {
  const slug = plainText(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "section";
}

/** Headings of one markdown body, in order (fenced code is skipped). */
export function markdownHeadings(src: string): { level: 1 | 2 | 3; text: string }[] {
  const out: { level: 1 | 2 | 3; text: string }[] = [];
  let inFence = false;
  for (const line of src.replace(/\r\n?/g, "\n").split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(HEADING);
    if (m) out.push({ level: m[1].length as 1 | 2 | 3, text: m[2] });
  }
  return out;
}

export function getLessonOutline(lesson: Lesson, locale: Locale): LessonOutline {
  const seen = new Map<string, number>();
  const toc: OutlineHeading[] = [];
  const idsByStep = lesson.steps.map((step) => {
    if (step.type !== "text") return [];
    return markdownHeadings(getLocalized(step.body, locale)).map(({ level, text }) => {
      const base = slugify(text);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      const id = n === 0 ? base : `${base}-${n + 1}`;
      if (level < 3) toc.push({ id, text: plainText(text), level });
      return id;
    });
  });
  return { toc, idsByStep };
}
