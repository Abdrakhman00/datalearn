"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepDock, { NARRATION_BOX, NARRATION_TEXT } from "@/widgets/_shared/StepDock";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { usePreviewLoop } from "@/widgets/_shared/usePreviewLoop";
import { DEFAULT_LEFT_KEY, DEFAULT_RIGHT_KEY, orders, users } from "@/widgets/join-visualizer/data";
import {
  buildJoinTrace,
  formatCell,
  generateSql,
  JOIN_LABELS,
  JOIN_TYPES,
  narrationText,
  resultColumns,
  selectIndexes,
  selectList,
  SQL_KEYWORDS,
  type Aliases,
  type Cell,
  type Granularity,
  type JoinFrame,
  type JoinType,
  type SelectColumn,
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
  /**
   * "full" (default): interactive, with the shared StepPlayer.
   * "preview": autoplay loop with no controls, for marketing pages.
   */
  variant?: "full" | "preview";
  /** JOIN type shown in preview mode (default: LEFT JOIN). */
  previewType?: JoinType;
  /** JOIN types offered as buttons, in order (default: all four). */
  types?: readonly JoinType[];
  /** JOIN type selected at the start (default: the first of `types`). */
  initialType?: JoinType;
  /** Table aliases used in the SQL and column headers, e.g. { left: "u", right: "o" }. */
  aliases?: Aliases;
  /**
   * Columns in SELECT (default: SELECT *). Steps show the full joined rows;
   * the final result keeps only these columns, like the real query.
   */
  select?: SelectColumn[];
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
    badge: "bg-matched text-on-status",
    row: "bg-matched-soft text-fg",
  },
  "kept-with-null": {
    icon: "●",
    label: "join.status.kept",
    badge: "bg-kept text-on-status",
    row: "bg-kept-soft text-fg",
  },
  skipped: {
    icon: "✗",
    label: "join.status.skipped",
    badge: "bg-skipped text-on-skipped",
    row: "text-fg-muted",
  },
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function JoinVisualizer({ variant = "full", ...props }: JoinVisualizerProps) {
  return variant === "preview" ? <JoinPreview {...props} /> : <JoinFull {...props} />;
}

type DataProps = Omit<JoinVisualizerProps, "variant">;

function JoinFull({
  locale,
  left = users,
  right = orders,
  leftKey = DEFAULT_LEFT_KEY,
  rightKey = DEFAULT_RIGHT_KEY,
  types = JOIN_TYPES,
  initialType,
  aliases,
  select,
}: DataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [type, setType] = useState<JoinType>(initialType ?? types[0] ?? "inner");
  const [granularity, setGranularity] = useState<Granularity>("row");
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);

  const trace = useMemo(
    () => buildJoinTrace(left, right, leftKey, rightKey, type, granularity),
    [left, right, leftKey, rightKey, type, granularity],
  );
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];
  const columns = useMemo(() => resultColumns(left, right, aliases), [left, right, aliases]);
  const selected = useMemo(
    () => (select?.length ? { list: selectList(left, right, select, aliases), idx: selectIndexes(left, right, select), names: select.map((s) => s.column) } : null),
    [left, right, select, aliases],
  );
  const isFinal = frame.phase === "summary";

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

  const phaseLabel = phaseText(frame, locale, left, right);

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-line p-4 outline-none sm:p-6">
      {/* 1–2. JOIN type + granularity */}
      <div className="space-y-3">
        <div role="group" aria-label={t(locale, "join.typeGroup")} className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {types.map((jt) => (
            <button
              key={jt}
              type="button"
              aria-pressed={type === jt}
              onClick={() => selectType(jt)}
              className={`rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors motion-reduce:transition-none sm:text-sm ${focusRing} ${
                type === jt
                  ? "border-accent bg-accent text-accent-fg"
                  : "border-line bg-surface text-fg hover:border-accent hover:text-accent"
              }`}
            >
              {JOIN_LABELS[jt]}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t(locale, "join.granularity")} className="inline-flex rounded-lg bg-surface-2 p-1">
          {GRANULARITIES.map((g) => (
            <button
              key={g.value}
              type="button"
              aria-pressed={granularity === g.value}
              onClick={() => selectGranularity(g.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none sm:text-sm ${focusRing} ${
                granularity === g.value ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg"
              }`}
            >
              {t(locale, g.label)}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Narration: the most important element */}
      <StepDock step={step}>
        <div data-narration className={NARRATION_BOX}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">{phaseLabel}</p>
            {step < last && (
              <button
                type="button"
                onClick={() => setStep(last)}
                className={`shrink-0 rounded text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-accent ${focusRing}`}
              >
                {t(locale, "join.skipToResult")}
              </button>
            )}
          </div>
          <p aria-live="polite" className={NARRATION_TEXT}>
            {narrationText(frame.narration, locale)}
          </p>
        </div>

        <StepPlayer
          key={`${type}-${granularity}`}
          totalSteps={trace.frames.length}
          currentStep={Math.min(step, last)}
          onStepChange={setStep}
          locale={locale}
          scopeRef={rootRef}
          baseIntervalMs={GRANULARITIES.find((g) => g.value === granularity)!.intervalMs}
        />
      </StepDock>

      {/* 4. Source tables with the comparison between them */}
      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]">
        <SourceTable side="left" table={left} keyColumn={leftKey} frame={frame} locale={locale} />
        <ComparisonBadge frame={frame} locale={locale} />
        <SourceTable side="right" table={right} keyColumn={rightKey} frame={frame} locale={locale} />
      </div>

      {/* 5. Result, built up live */}
      <ResultTable
        frame={frame}
        columns={selected && isFinal ? selected.names : columns}
        project={selected && isFinal ? selected.idx : undefined}
        note={selected ? t(locale, isFinal ? "join.selectApplied" : "join.selectLater", { columns: selected.list }) : undefined}
        locale={locale}
      />

      {/* 9. Legend */}
      <Legend locale={locale} />

      {/* 7. SQL + Venn */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h4 className="mb-2 text-xs font-medium uppercase tracking-wider text-fg-muted">{t(locale, "join.sql")}</h4>
          <SqlBlock sql={generateSql(type, { left: left.name, right: right.name, leftKey, rightKey, aliases, select: selected?.list })} />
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

// ---------------------------------------------------------------- preview

/** Autoplay loop, no controls. Pauses on hover and focus. */
function JoinPreview({
  locale,
  left = users,
  right = orders,
  leftKey = DEFAULT_LEFT_KEY,
  rightKey = DEFAULT_RIGHT_KEY,
  previewType = "left",
}: DataProps) {
  const trace = useMemo(
    () => buildJoinTrace(left, right, leftKey, rightKey, previewType, "row"),
    [left, right, leftKey, rightKey, previewType],
  );
  const columns = useMemo(() => resultColumns(left, right), [left, right]);
  const { ref, step, paused, handlers } = usePreviewLoop(trace.frames.length);
  const frame = trace.frames[step];
  // Reserve room for the final result so the page below never shifts.
  const finalRows = trace.frames[trace.frames.length - 1].resultRows.length;

  return (
    <div
      ref={ref}
      {...handlers}
      // Focusable so keyboard users can pause it too (no visible controls in preview).
      tabIndex={0}
      role="group"
      aria-label={t(locale, "join.preview.label", { type: JOIN_LABELS[previewType] })}
      className={`space-y-4 rounded-xl outline-none ${focusRing}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2">
          <span className="rounded-md bg-accent px-2 py-1 font-mono text-xs font-semibold text-accent-fg">
            {JOIN_LABELS[previewType]}
          </span>
          <span className="text-xs font-semibold tracking-wider text-accent uppercase">
            {phaseText(frame, locale, left, right)}
          </span>
        </p>
        <span className="font-mono text-xs text-fg-muted">
          {paused ? t(locale, "join.preview.paused") : `${step + 1} / ${trace.frames.length}`}
        </span>
      </div>

      <p className="min-h-[6.5rem] rounded-xl bg-surface-2 p-4 text-base leading-7 text-fg sm:min-h-[5rem]">
        {narrationText(frame.narration, locale)}
      </p>

      <div className="grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]">
        <SourceTable side="left" table={left} keyColumn={leftKey} frame={frame} locale={locale} />
        <ComparisonBadge frame={frame} locale={locale} />
        <SourceTable side="right" table={right} keyColumn={rightKey} frame={frame} locale={locale} />
      </div>

      <ResultTable frame={frame} columns={columns} locale={locale} minRows={finalRows} />
    </div>
  );
}

// ---------------------------------------------------------------- pieces

function phaseText(frame: JoinFrame, locale: Locale, left: Table, right: Table): string {
  switch (frame.phase) {
    case "intro":
      return t(locale, "join.phase.intro");
    case "scan":
      return t(locale, "join.phase.scan", { table: frame.driver === "left" ? left.name : right.name });
    case "second-pass":
      return t(locale, "join.phase.secondPass", { table: right.name });
    case "summary":
      return t(locale, "join.phase.summary");
  }
}

function ResultTable({
  frame,
  columns,
  locale,
  minRows = 0,
  project,
  note,
}: {
  frame: JoinFrame;
  columns: string[];
  locale: Locale;
  /** Keep space for this many rows (2.5rem each) to avoid layout shift. */
  minRows?: number;
  /** Show only these cell positions (the SELECT columns). */
  project?: number[];
  /** One line under the heading, e.g. what SELECT keeps. */
  note?: string;
}) {
  return (
    <div>
      <h4 className="mb-2 flex items-baseline justify-between text-xs font-medium uppercase tracking-wider text-fg-muted">
        {t(locale, "join.result")}
        <span className="normal-case tracking-normal">
          {t(locale, "join.rowsCount", { count: frame.resultRows.length })}
        </span>
      </h4>
      {note && <p className="mb-2 text-xs text-fg-muted">{note}</p>}
      <div
        className="overflow-x-auto rounded-lg border border-line"
        style={minRows ? { minHeight: `calc(2.25rem + ${minRows} * 2.5rem)` } : undefined}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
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
                <td colSpan={columns.length} className="px-3 py-4 text-center text-fg-muted">
                  {t(locale, "join.resultEmpty")}
                </td>
              </tr>
            )}
            {frame.resultRows.map((row) => (
              <tr
                key={`${row.leftRowId ?? "null"}-${row.rightRowId ?? "null"}`}
                className={`border-t border-line ${row.isNew ? "motion-safe:animate-row-new" : ""}`}
              >
                {(project ? project.map((i) => row.cells[i] ?? null) : row.cells).map((cell, ci) => (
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
  );
}

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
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
      <h4 className="mb-2 font-mono text-sm font-semibold text-fg">{table.name}</h4>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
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
                  className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                    isActive ? "bg-accent-soft text-fg" : (mark?.row ?? "text-fg")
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
            c.isMatch ? "bg-matched text-on-status" : "bg-skipped text-on-skipped"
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
    <ul aria-label={t(locale, "join.legend")} className="grid gap-2 text-xs text-fg-muted sm:flex sm:flex-wrap sm:gap-x-5">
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
        <span className="font-mono font-semibold text-null">NULL</span>
        {t(locale, "join.nullMeaning")}
      </li>
    </ul>
  );
}

const KEYWORD_SPLIT = new RegExp(`\\b(${SQL_KEYWORDS.join("|")})\\b`);

export function SqlBlock({ sql }: { sql: string }) {
  const parts: ReactNode[] = sql.split(KEYWORD_SPLIT).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="font-semibold text-code-keyword">
        {part}
      </span>
    ) : (
      part
    ),
  );
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-code p-4 text-sm leading-6 text-code-fg">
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
    `transition-colors duration-500 motion-reduce:transition-none ${on ? "fill-accent/80" : "fill-surface-2"}`;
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
      <circle {...A} fill="none" className="stroke-line-strong" strokeWidth="1.5" />
      <circle {...B} fill="none" className="stroke-line-strong" strokeWidth="1.5" />
      <text x={A.cx - 12} y="90" textAnchor="middle" className="fill-fg-muted font-mono text-[10px]">
        {leftLabel}
      </text>
      <text x={B.cx + 12} y="90" textAnchor="middle" className="fill-fg-muted font-mono text-[10px]">
        {rightLabel}
      </text>
    </svg>
  );
}
