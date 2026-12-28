import type { ReactNode } from "react";
import { getLocalized } from "@/lib/i18n";
import type { Locale, TextStep as TextStepData } from "@/types/content";

// Minimal markdown renderer for lesson text. Supports:
//   # / ## / ### headings, paragraphs, - or * bullet lists, 1. numbered lists,
//   ```fenced code blocks```, **bold**, *italic*, `inline code`.
// It builds React elements directly (no HTML strings), so content can't inject markup.

type Block =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "code"; lang: string; code: string };

const UL_ITEM = /^\s*[-*]\s+(.*)$/;
const OL_ITEM = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const FENCE = /^```(\w*)\s*$/;

function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(FENCE);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !FENCE.test(lines[i])) code.push(lines[i++]);
      i++; // skip closing fence (or run off the end if unclosed)
      blocks.push({ kind: "code", lang: fence[1], code: code.join("\n") });
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({
        kind: "heading",
        level: heading[1].length as 1 | 2 | 3,
        text: heading[2],
      });
      i++;
      continue;
    }

    const listRe = UL_ITEM.test(line) ? UL_ITEM : OL_ITEM.test(line) ? OL_ITEM : null;
    if (listRe) {
      const items: string[] = [];
      let m: RegExpMatchArray | null;
      while (i < lines.length && (m = lines[i].match(listRe))) {
        items.push(m[1]);
        i++;
      }
      blocks.push({ kind: listRe === UL_ITEM ? "ul" : "ol", items });
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !FENCE.test(lines[i]) &&
      !HEADING.test(lines[i]) &&
      !UL_ITEM.test(lines[i]) &&
      !OL_ITEM.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ kind: "paragraph", text: para.join(" ") });
  }

  return blocks;
}

// Inline: `code` first (its content is literal), then **bold**, then *italic*.
// Bold may contain a single * (as in **COUNT(*) counts rows**), just not **.
const INLINE = /(`[^`]+`|\*\*(?:[^*]|\*(?!\*))+?\*\*|\*[^*\s][^*]*\*)/g;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) {
      return (
        <code
          key={i}
          className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.9em] text-fg"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function renderBlock(block: Block, key: number, headingId?: string): ReactNode {
  switch (block.kind) {
    case "heading": {
      const styles = {
        1: "text-2xl font-semibold",
        2: "text-xl font-semibold",
        3: "text-lg font-semibold",
      } as const;
      // Lesson pages already have an <h1>: # and ## become <h2>, ### becomes <h3>.
      const Tag = block.level === 3 ? "h3" : "h2";
      return (
        <Tag
          key={key}
          id={headingId}
          className={`${styles[block.level]} mt-8 text-fg first:mt-0`}
        >
          {renderInline(block.text)}
        </Tag>
      );
    }
    case "paragraph":
      return <p key={key}>{renderInline(block.text)}</p>;
    case "ul":
    case "ol": {
      const Tag = block.kind;
      return (
        <Tag
          key={key}
          className={`space-y-1 pl-6 ${block.kind === "ul" ? "list-disc" : "list-decimal"} marker:text-fg-muted`}
        >
          {block.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </Tag>
      );
    }
    case "code":
      return (
        <pre
          key={key}
          data-lang={block.lang || undefined}
          className="overflow-x-auto rounded-xl border border-line bg-code p-4 text-sm leading-6 text-code-fg"
        >
          <code className="font-mono">{block.code}</code>
        </pre>
      );
  }
}

export default function TextStep({
  step,
  locale,
  headingIds = [],
}: {
  step: TextStepData;
  locale: Locale;
  /** Anchor ids for this step's headings, in order (from src/lib/outline.ts). */
  headingIds?: string[];
}) {
  const blocks = parseBlocks(getLocalized(step.body, locale));
  let h = 0;
  return (
    <div className="space-y-5 text-[1.0625rem] leading-8 text-fg">
      {blocks.map((block, i) =>
        renderBlock(block, i, block.kind === "heading" ? headingIds[h++] : undefined),
      )}
    </div>
  );
}
