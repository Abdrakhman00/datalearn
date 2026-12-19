"use client";

import { useId, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import {
  DEFAULT_LEFT_KEY,
  DEFAULT_RIGHT_KEY,
  orders,
  users,
} from "@/widgets/join-visualizer/data";
import {
  computeJoin,
  generateSql,
  JOIN_LABELS,
  JOIN_TYPES,
  SQL_KEYWORDS,
  type Cell,
  type JoinType,
  type RowStatus,
  type Table,
} from "@/widgets/join-visualizer/logic";

export interface JoinVisualizerProps {
  locale: Locale;
  /** Override the left table (default: users). */
  left?: Table;
  /** Override the right table (default: orders). */
  right?: Table;
  leftKey?: string;
  rightKey?: string;
}

const EXPLAIN_KEY: Record<JoinType, TranslationKey> = {
  inner: "join.explain.inner",
  left: "join.explain.left",
  right: "join.explain.right",
  full: "join.explain.full",
};

const STATUS: Record<
  RowStatus,
  { icon: string; label: TranslationKey; row: string; badge: string }
> = {
  matched: {
    icon: "✓",
    label: "join.status.matched",
    row: "border-l-emerald-500 bg-emerald-50 text-emerald-950",
    badge: "bg-emerald-600 text-white",
  },
  "kept-unmatched": {
    icon: "○",
    label: "join.status.kept",
    row: "border-l-amber-500 bg-amber-50 text-amber-950",
    badge: "bg-amber-500 text-white",
  },
  excluded: {
    icon: "✕",
    label: "join.status.excluded",
    row: "border-l-zinc-200 bg-white text-zinc-400 line-through decoration-zinc-300",
    badge: "bg-zinc-200 text-zinc-500",
  },
};

export default function JoinVisualizer({
  locale,
  left = users,
  right = orders,
  leftKey = DEFAULT_LEFT_KEY,
  rightKey = DEFAULT_RIGHT_KEY,
}: JoinVisualizerProps) {
  const [type, setType] = useState<JoinType | null>(null);
  // Bumped on every click so result rows remount and replay their animation.
  const [run, setRun] = useState(0);

  const result = type ? computeJoin(left, right, leftKey, rightKey, type) : null;
  const names = { left: left.name, right: right.name };

  function select(next: JoinType) {
    setType(next);
    setRun((r) => r + 1);
    trackEvent("join_type_selected", { type: next });
  }

  return (
    <div className="space-y-6 rounded-2xl border border-zinc-200 p-4 sm:p-6">
      {/* JOIN type buttons */}
      <div
        role="group"
        aria-label={t(locale, "join.typeGroup")}
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {JOIN_TYPES.map((jt) => (
          <button
            key={jt}
            type="button"
            aria-pressed={type === jt}
            onClick={() => select(jt)}
            className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              type === jt
                ? "border-accent bg-accent text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-accent hover:text-accent"
            }`}
          >
            {JOIN_LABELS[jt]}
          </button>
        ))}
      </div>

      {/* Explanation + Venn */}
      <div className="flex items-center gap-4">
        <Venn
          type={type}
          leftLabel={left.name}
          rightLabel={right.name}
          title={
            type
              ? t(locale, "join.vennSelected", { ...names, type: JOIN_LABELS[type] })
              : t(locale, "join.venn", names)
          }
        />
        <p aria-live="polite" className="text-sm leading-6 text-zinc-700 sm:text-base">
          {type ? t(locale, EXPLAIN_KEY[type], names) : t(locale, "join.pickType")}
        </p>
      </div>

      {/* Source tables */}
      <div className="grid gap-4 md:grid-cols-2">
        <SourceTable
          table={left}
          keyColumn={leftKey}
          statuses={result?.leftStatus ?? null}
          locale={locale}
        />
        <SourceTable
          table={right}
          keyColumn={rightKey}
          statuses={result?.rightStatus ?? null}
          locale={locale}
        />
      </div>

      <Legend locale={locale} />

      {/* SQL */}
      {type && (
        <div>
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            {t(locale, "join.sql")}
          </h4>
          <SqlBlock sql={generateSql(type, { ...names, leftKey, rightKey })} />
        </div>
      )}

      {/* Result */}
      {result && (
        <div>
          <h4 className="mb-2 flex items-baseline justify-between text-xs font-medium uppercase tracking-wider text-zinc-500">
            {t(locale, "join.result")}
            <span className="normal-case tracking-normal">
              {t(locale, "join.rowsCount", { count: result.rows.length })}
            </span>
          </h4>
          <div className="overflow-x-auto rounded-lg border border-zinc-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-zinc-50 text-zinc-500">
                <tr>
                  {result.columns.map((c) => (
                    <th key={c.label} scope="col" className="whitespace-nowrap px-2 py-2 font-mono font-medium sm:px-3">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row, i) => (
                  <tr
                    key={`${run}-${i}`}
                    style={{ animationDelay: `${i * 90}ms` }}
                    className={`border-t border-zinc-100 motion-safe:animate-row-in ${
                      row.kind === "matched" ? "bg-emerald-50/60" : "bg-amber-50/60"
                    }`}
                  >
                    {row.cells.map((cell, ci) => (
                      <td key={ci} className="whitespace-nowrap px-2 py-2 sm:px-3">
                        <CellValue value={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function CellValue({ value }: { value: Cell }) {
  if (value === null) {
    return <span className="font-mono text-xs font-semibold text-red-600">NULL</span>;
  }
  return <>{value}</>;
}

function SourceTable({
  table,
  keyColumn,
  statuses,
  locale,
}: {
  table: Table;
  keyColumn: string;
  statuses: RowStatus[] | null;
  locale: Locale;
}) {
  return (
    <div className="min-w-0">
      <h4 className="mb-2 font-mono text-sm font-semibold text-zinc-900">{table.name}</h4>
      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-zinc-50 text-zinc-500">
            <tr>
              {table.columns.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-2 py-2 font-mono font-medium sm:px-3 ${c === keyColumn ? "text-accent underline decoration-dotted underline-offset-4" : ""}`}
                >
                  {c}
                  {c === keyColumn && <span className="sr-only"> ({t(locale, "join.keyColumn")})</span>}
                </th>
              ))}
              <th scope="col" className="w-8 px-2 py-2">
                <span className="sr-only">{t(locale, "join.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const status = statuses?.[i];
              const s = status ? STATUS[status] : null;
              return (
                <tr
                  key={i}
                  className={`border-t border-l-4 border-t-zinc-100 transition-colors duration-500 ${
                    s ? s.row : "border-l-transparent text-zinc-700"
                  }`}
                >
                  {table.columns.map((c) => (
                    <td key={c} className="px-2 py-2 sm:px-3">
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 py-2 text-right">
                    {s && (
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold no-underline transition-colors duration-500 ${s.badge}`}
                        title={t(locale, s.label)}
                      >
                        <span aria-hidden>{s.icon}</span>
                        <span className="sr-only">{t(locale, s.label)}</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Legend({ locale }: { locale: Locale }) {
  return (
    <ul aria-label={t(locale, "join.legend")} className="flex flex-col gap-2 text-xs text-zinc-600 sm:flex-row sm:flex-wrap sm:gap-x-5">
      {(Object.keys(STATUS) as RowStatus[]).map((status) => (
        <li key={status} className="flex items-center gap-2">
          <span
            aria-hidden
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${STATUS[status].badge}`}
          >
            {STATUS[status].icon}
          </span>
          {t(locale, STATUS[status].label)}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <span className="font-mono font-semibold text-red-600">NULL</span>
        <span>{t(locale, "join.nullMeaning")}</span>
      </li>
    </ul>
  );
}

const KEYWORD_SPLIT = new RegExp(`\\b(${SQL_KEYWORDS.join("|")})\\b`);

function SqlBlock({ sql }: { sql: string }) {
  const parts: ReactNode[] = sql.split(KEYWORD_SPLIT).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="font-semibold text-indigo-300">
        {part}
      </span>
    ) : (
      part
    ),
  );
  return (
    <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-4 text-sm leading-6 text-zinc-100">
      <code className="font-mono">{parts}</code>
    </pre>
  );
}

function Venn({
  type,
  leftLabel,
  rightLabel,
  title,
}: {
  type: JoinType | null;
  leftLabel: string;
  rightLabel: string;
  title: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const leftOnly = type === "left" || type === "full";
  const rightOnly = type === "right" || type === "full";
  const both = type !== null;
  const fill = (on: boolean) =>
    `transition-colors duration-500 ${on ? "fill-accent/80" : "fill-zinc-100"}`;

  const A = { cx: 52, cy: 42, r: 32 };
  const B = { cx: 88, cy: 42, r: 32 };

  return (
    <svg viewBox="0 0 140 96" role="img" aria-label={title} className="h-20 w-28 shrink-0 sm:h-24 sm:w-36">
      <defs>
        <clipPath id={`${id}-a`}>
          <circle {...A} />
        </clipPath>
        <mask id={`${id}-not-a`}>
          <rect width="140" height="96" fill="white" />
          <circle {...A} fill="black" />
        </mask>
        <mask id={`${id}-not-b`}>
          <rect width="140" height="96" fill="white" />
          <circle {...B} fill="black" />
        </mask>
      </defs>
      <circle {...A} mask={`url(#${id}-not-b)`} className={fill(leftOnly)} />
      <circle {...B} mask={`url(#${id}-not-a)`} className={fill(rightOnly)} />
      <circle {...B} clipPath={`url(#${id}-a)`} className={fill(both)} />
      <circle {...A} fill="none" className="stroke-zinc-400" strokeWidth="1.5" />
      <circle {...B} fill="none" className="stroke-zinc-400" strokeWidth="1.5" />
      <text x={A.cx - 12} y="90" textAnchor="middle" className="fill-zinc-600 font-mono text-[10px]">
        {leftLabel}
      </text>
      <text x={B.cx + 12} y="90" textAnchor="middle" className="fill-zinc-600 font-mono text-[10px]">
        {rightLabel}
      </text>
    </svg>
  );
}
