"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { DEFAULT_LEFT_KEY, DEFAULT_RIGHT_KEY, orders, users } from "@/widgets/join-visualizer/data";
import {
  buildJoinTrace,
  formatCell,
  generateSql,
  JOIN_LABELS,
  JOIN_TYPES,
  narrationText,
  resultColumns,
  SQL_KEYWORDS,
  type Cell,
  type Granularity,
  type JoinFrame,
  type JoinType,
  type Side,
  type SourceRowStatus,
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

const GRANULARITIES: { value: Granularity; label: TranslationKey; intervalMs: number }[] = [
  { value: "row", label: "join.granularity.row", intervalMs: 3200 },
  { value: "comparison", label: "join.granularity.comparison", intervalMs: 1800 },
];

/** Status marks: icon + color + text, never color alone. */
const STATUS_MARK: Partial<
  Record<SourceRowStatus, { icon: string; label: TranslationKey; badge: string; row: string }>
> = {
  matched: {
    icon: "✓",
    label: "join.status.matched",
    badge: "bg-emerald-600 text-white",
    row: "bg-emerald-50 text-emerald-950",
  },
  "kept-with-null": {
    icon: "●",
    label: "join.status.kept",
    badge: "bg-amber-500 text-white",
    row: "bg-amber-50 text-amber-950",
  },
  skipped: {
    icon: "✗",
    label: "join.status.skipped",
    badge: "bg-zinc-200 text-zinc-500",
    row: "text-zinc-400 opacity-60",
  },
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function JoinVisualizer({
  locale,
  left = users,
  right = orders,
  leftKey = DEFAULT_LEFT_KEY,
  rightKey = DEFAULT_RIGHT_KEY,
}: JoinVisualizerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [type, setType] = useState<JoinType>("inner");
  const [granularity, setGranularity] = useState<Granularity>("row");
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);

  const trace = useMemo(
    () => buildJoinTrace(left, right, leftKey, rightKey, type, granularity),
    [left, right, leftKey, rightKey, type, granularity],
  );
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];
  const columns = useMemo(() => resultColumns(left, right), [left, right]);

  // Fire once per run when the user reaches the final step.
  useEffect(() => {
    if (step === last && !completedRef.current) {
      completedRef.current = true;
      trackEvent("join_trace_completed", { type, granularity });
    }
  }, [step, last, type, granularity]);

  function selectType(next: JoinType) {
    setType(next);
    setStep(0);
    completedRef.current = false;
    trackEvent("join_type_selected", { type: next });
  }

  function selectGranularity(next: Granularity) {
    setGranularity(next);
    setStep(0);
    completedRef.current = false;
  }

  const phaseLabel = {
    intro: t(locale, "join.phase.intro"),
    scan: t(locale, "join.phase.scan", { table: frame.driver === "left" ? left.name : right.name }),
    "second-pass": t(locale, "join.phase.secondPass", { table: right.name }),
    summary: t(locale, "join.phase.summary"),
  }[frame.phase];

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-zinc-200 p-4 outline-none sm:p-6">
      {/* 1–2. JOIN type + granularity */}
      <div className="space-y-3">
        <div role="group" aria-label={t(locale, "join.typeGroup")} className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {JOIN_TYPES.map((jt) => (
            <button
              key={jt}
              type="button"
              aria-pressed={type === jt}
              onClick={() => selectType(jt)}
              className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors motion-reduce:transition-none sm:text-sm ${focusRing} ${
                type === jt
                  ? "border-accent bg-accent text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-accent hover:text-accent"
              }`}
            >
              {JOIN_LABELS[jt]}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t(locale, "join.granularity")} className="inline-flex rounded-lg bg-zinc-100 p-1">
          {GRANULARITIES.map((g) => (
            <button
              key={g.value}
              type="button"
              aria-pressed={granularity === g.value}
              onClick={() => selectGranularity(g.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none sm:text-sm ${focusRing} ${
                granularity === g.value ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              {t(locale, g.label)}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Narration: the most important element */}
      <div className="rounded-xl bg-zinc-50 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">{phaseLabel}</p>
          {step < last && (
            <button
              type="button"
              onClick={() => setStep(last)}
              className={`shrink-0 rounded text-xs font-medium text-zinc-500 underline underline-offset-2 hover:text-accent ${focusRing}`}
            >
              {t(locale, "join.skipToResult")}
            </button>
          )}
        </div>
        <p aria-live="polite" className="mt-2 min-h-[8rem] text-lg leading-8 text-zinc-900 sm:min-h-[5.5rem] sm:text-xl sm:leading-9">
          {narrationText(frame.narration, locale)}
        </p>
      </div>

      {/* 4. Source tables with the comparison between them */}
      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]">
        <SourceTable side="left" table={left} keyColumn={leftKey} frame={frame} locale={locale} />
        <ComparisonBadge frame={frame} locale={locale} />
        <SourceTable side="right" table={right} keyColumn={rightKey} frame={frame} locale={locale} />
      </div>

      {/* 6. Player */}
      <StepPlayer
        key={`${type}-${granularity}`}
        totalSteps={trace.frames.length}
        currentStep={Math.min(step, last)}
        onStepChange={setStep}
        locale={locale}
        scopeRef={rootRef}
        baseIntervalMs={GRANULARITIES.find((g) => g.value === granularity)!.intervalMs}
      />

      {/* 5. Result, built up live */}
      <div>
        <h4 className="mb-2 flex items-baseline justify-between text-xs font-medium uppercase tracking-wider text-zinc-500">
          {t(locale, "join.result")}
          <span className="normal-case tracking-normal">
            {t(locale, "join.rowsCount", { count: frame.resultRows.length })}
          </span>
        </h4>
        <div className="overflow-x-auto rounded-lg border border-zinc-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                {columns.map((c) => (
                  <th key={c} scope="col" className="whitespace-nowrap px-2 py-2 font-mono font-medium sm:px-3">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {frame.resultRows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="px-3 py-4 text-center text-zinc-400">
                    {t(locale, "join.resultEmpty")}
                  </td>
                </tr>
              )}
              {frame.resultRows.map((row) => (
                <tr
                  key={`${row.leftRowId ?? "null"}-${row.rightRowId ?? "null"}`}
                  className={`border-t border-zinc-100 ${row.isNew ? "motion-safe:animate-row-new" : ""}`}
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

      {/* 9. Legend */}
      <Legend locale={locale} />

      {/* 7. SQL + Venn */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">{t(locale, "join.sql")}</h4>
          <SqlBlock sql={generateSql(type, { left: left.name, right: right.name, leftKey, rightKey })} />
        </div>
        <Venn
          type={type}
          leftLabel={left.name}
          rightLabel={right.name}
          title={t(locale, "join.venn", { left: left.name, right: right.name, type: JOIN_LABELS[type] })}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pieces

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-red-600">NULL</span>;
  return <>{value}</>;
}

function SourceTable({
  side,
  table,
  keyColumn,
  frame,
  locale,
}: {
  side: Side;
  table: Table;
  keyColumn: string;
  frame: JoinFrame;
  locale: Locale;
}) {
  const statuses = side === "left" ? frame.leftStatus : frame.rightStatus;
  const activeId = side === "left" ? frame.activeLeftRowId : frame.activeRightRowId;
  const isDriver = frame.driver === side;

  return (
    <div className="min-w-0">
      <h4 className="mb-2 font-mono text-sm font-semibold text-zinc-900">{table.name}</h4>
      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-zinc-50 text-zinc-500">
            <tr>
              <th scope="col" className="w-6 px-1" />
              {table.columns.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-2 py-2 font-mono font-medium sm:px-3 ${
                    c === keyColumn ? "text-accent underline decoration-dotted underline-offset-4" : ""
                  }`}
                >
                  {c}
                  {c === keyColumn && <span className="sr-only"> ({t(locale, "join.keyColumn")})</span>}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "join.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const status = statuses[i];
              const mark = STATUS_MARK[status];
              const isActive = isDriver && activeId === i;
              const isCompared = !isDriver && activeId === i;
              return (
                <tr
                  key={i}
                  className={`border-t border-zinc-100 transition-colors duration-300 motion-reduce:transition-none ${
                    isActive ? "bg-accent-soft text-zinc-900" : (mark?.row ?? "text-zinc-800")
                  } ${isCompared ? "outline-2 -outline-offset-2 outline-accent" : ""}`}
                >
                  <td className="px-1 text-center text-accent">
                    {isActive && (
                      <>
                        <span aria-hidden>▶</span>
                        <span className="sr-only">{t(locale, "join.status.active")}</span>
                      </>
                    )}
                    {isCompared && <span className="sr-only">{t(locale, "join.status.compared")}</span>}
                  </td>
                  {table.columns.map((c) => (
                    <td key={c} className="px-2 py-2 sm:px-3">
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 py-2 text-right">
                    {mark && (
                      <span
                        title={t(locale, mark.label)}
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold transition-colors duration-300 motion-reduce:transition-none ${mark.badge}`}
                      >
                        <span aria-hidden>{mark.icon}</span>
                        <span className="sr-only">{t(locale, mark.label)}</span>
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

function ComparisonBadge({ frame, locale }: { frame: JoinFrame; locale: Locale }) {
  const c = frame.comparison;
  return (
    // Fixed height on mobile so the tables don't jump when the badge appears.
    <div className="flex h-10 items-center justify-center md:h-auto">
      {c && (
        <span
          className={`rounded-full px-3 py-1.5 font-mono text-sm font-semibold whitespace-nowrap ${
            c.isMatch ? "bg-emerald-600 text-white" : "bg-zinc-200 text-zinc-600"
          }`}
        >
          {formatCell(c.leftValue)} = {formatCell(c.rightValue)} <span aria-hidden>{c.isMatch ? "✓" : "✗"}</span>
          <span className="sr-only">: {t(locale, c.isMatch ? "join.match" : "join.noMatch")}</span>
        </span>
      )}
    </div>
  );
}

function Legend({ locale }: { locale: Locale }) {
  const item = "flex items-center gap-2";
  return (
    <ul aria-label={t(locale, "join.legend")} className="grid gap-2 text-xs text-zinc-600 sm:flex sm:flex-wrap sm:gap-x-5">
      <li className={item}>
        <span aria-hidden className="inline-flex h-5 w-5 items-center justify-center rounded bg-accent-soft text-accent">▶</span>
        {t(locale, "join.status.active")}
      </li>
      <li className={item}>
        <span aria-hidden className="inline-block h-5 w-5 rounded border-2 border-accent" />
        {t(locale, "join.status.compared")}
      </li>
      {(["matched", "kept-with-null", "skipped"] as const).map((s) => {
        const mark = STATUS_MARK[s]!;
        return (
          <li key={s} className={item}>
            <span aria-hidden className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${mark.badge}`}>
              {mark.icon}
            </span>
            {t(locale, mark.label)}
          </li>
        );
      })}
      <li className={item}>
        <span className="font-mono font-semibold text-red-600">NULL</span>
        {t(locale, "join.nullMeaning")}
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
  type: JoinType;
  leftLabel: string;
  rightLabel: string;
  title: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const fill = (on: boolean) =>
    `transition-colors duration-500 motion-reduce:transition-none ${on ? "fill-accent/80" : "fill-zinc-100"}`;
  const A = { cx: 52, cy: 42, r: 32 };
  const B = { cx: 88, cy: 42, r: 32 };

  return (
    <svg viewBox="0 0 140 96" role="img" aria-label={title} className="mx-auto h-24 w-36 shrink-0">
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
      <circle {...A} mask={`url(#${id}-not-b)`} className={fill(type === "left" || type === "full")} />
      <circle {...B} mask={`url(#${id}-not-a)`} className={fill(type === "right" || type === "full")} />
      <circle {...B} clipPath={`url(#${id}-a)`} className={fill(true)} />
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
