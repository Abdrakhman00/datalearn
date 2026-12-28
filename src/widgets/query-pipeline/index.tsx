"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepDock, { NARRATION_BOX, NARRATION_TEXT } from "@/widgets/_shared/StepDock";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { usePreviewLoop } from "@/widgets/_shared/usePreviewLoop";
import { DATASETS, DEFAULT_QUERY, type DatasetId } from "@/widgets/query-pipeline/data";
import {
  buildPipelineTrace,
  columnKind,
  extendTable,
  targetSql,
  distinctValues,
  formatCell,
  generateSqlLines,
  isNullOperator,
  narrationText,
  OPERATORS,
  sqlLiteral,
  TEXT_OPERATORS,
  type Cell,
  type Combine,
  type Condition,
  type Direction,
  type Operator,
  type PipelineFrame,
  type Query,
  type RowState,
  type SqlLine,
  type Truth,
  type Stage,
  type Table,
} from "@/widgets/query-pipeline/logic";

/** Parts of the query the learner may change. */
export type PipelineControl = "columns" | "where" | "order" | "limit";

export interface QueryPipelineProps {
  locale: Locale;
  /** A named table from data.ts (default: "employees"). Ignored when `table` is set. */
  dataset?: DatasetId;
  /** A custom table, overriding `dataset`. */
  table?: Table;
  /** Starting query (default: name, salary · salary > 5000 · salary DESC · LIMIT 3). */
  query?: Query;
  /** Editors to show above the query. None = watch-only. */
  controls?: PipelineControl[];
  /**
   * "full" (default): interactive, with the shared StepPlayer.
   * "preview": autoplay loop with no controls, for marketing pages.
   */
  variant?: "full" | "preview";
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const field =
  `h-9 min-w-0 rounded-lg border border-line bg-surface px-2 font-mono text-sm text-fg transition-colors hover:border-line-strong motion-reduce:transition-none ${focusRing}`;
const fieldLabel = "mb-1 block text-xs font-medium text-fg-muted";

const STAGE_LABEL: Record<Stage, TranslationKey> = {
  from: "qp.stage.from",
  where: "qp.stage.where",
  select: "qp.stage.select",
  distinct: "qp.stage.distinct",
  order: "qp.stage.order",
  limit: "qp.stage.limit",
  result: "qp.stage.result",
};

/** Status marks: icon + color + text, never color alone. */
const STATUS_MARK: Partial<Record<RowState, { icon: string; label: TranslationKey; badge: string; row: string }>> = {
  kept: { icon: "✓", label: "qp.status.kept", badge: "bg-matched text-on-status", row: "bg-matched-soft text-fg" },
  removed: { icon: "✗", label: "qp.status.removed", badge: "bg-skipped text-on-skipped", row: "text-fg-muted" },
  cut: { icon: "✂", label: "qp.status.cut", badge: "bg-skipped text-on-skipped", row: "text-fg-muted" },
};

export default function QueryPipeline({ variant = "full", dataset = "employees", table, ...props }: QueryPipelineProps) {
  const data = table ?? DATASETS[dataset] ?? DATASETS.employees;
  return variant === "preview" ? <PipelinePreview {...props} table={data} /> : <PipelineFull {...props} table={data} />;
}

type DataProps = Omit<QueryPipelineProps, "variant" | "dataset" | "table"> & { table: Table };

// ---------------------------------------------------------------- full

function PipelineFull({ locale, table, query: initialQuery = DEFAULT_QUERY, controls = [] }: DataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState<Query>(initialQuery);
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);

  const trace = useMemo(() => buildPipelineTrace(table, query), [table, query]);
  const sqlLines = useMemo(() => generateSqlLines(table, query), [table, query]);
  // Rows with their computed columns, for the working table.
  const view = useMemo(() => extendTable(table, query), [table, query]);
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];
  const queryKey = sqlLines.map((l) => l.text).join(" ");

  useEffect(() => {
    if (step === last && !completedRef.current) {
      completedRef.current = true;
      trackEvent("query_trace_completed", { query: queryKey });
    }
  }, [step, last, queryKey]);

  function changeQuery(next: Query, control: PipelineControl) {
    setQuery(next);
    setStep(0);
    completedRef.current = false;
    trackEvent("query_changed", { control });
  }

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-line p-4 outline-none sm:p-6">
      {controls.length > 0 && (
        <QueryControls table={table} query={query} controls={controls} onChange={changeQuery} locale={locale} />
      )}

      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "qp.sql")}</h4>
        <SqlBlock lines={sqlLines} activeStage={frame.stage} />
        <RunOrder lines={sqlLines} stage={frame.stage} distinct={!!query.distinct} locale={locale} />
      </div>

      <StepDock step={step}>
        <div data-narration className={NARRATION_BOX}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, STAGE_LABEL[frame.stage])}</p>
            {step < last && (
              <button
                type="button"
                onClick={() => setStep(last)}
                className={`shrink-0 rounded text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-accent ${focusRing}`}
              >
                {t(locale, "qp.skipToResult")}
              </button>
            )}
          </div>
          <p aria-live="polite" className={NARRATION_TEXT}>
            {narrationText(frame.narration, locale)}
          </p>
          {query.where && query.where.conditions.length > 0 && <CheckStrip frame={frame} locale={locale} />}
        </div>

        <StepPlayer
          key={queryKey}
          totalSteps={trace.frames.length}
          currentStep={Math.min(step, last)}
          onStepChange={setStep}
          locale={locale}
          scopeRef={rootRef}
          baseIntervalMs={2200}
        />
      </StepDock>

      <WorkingTable table={view} frame={frame} locale={locale} reserveCutLine={query.limit !== undefined} />

      <Legend query={query} locale={locale} />
    </div>
  );
}

// ---------------------------------------------------------------- preview

/** Autoplay loop, no controls. Pauses on hover and focus. */
function PipelinePreview({ locale, table, query = DEFAULT_QUERY }: DataProps) {
  const trace = useMemo(() => buildPipelineTrace(table, query), [table, query]);
  const sqlLines = useMemo(() => generateSqlLines(table, query), [table, query]);
  const view = useMemo(() => extendTable(table, query), [table, query]);
  const { ref, step, paused, handlers } = usePreviewLoop(trace.frames.length);
  const frame = trace.frames[step];

  return (
    <div
      ref={ref}
      {...handlers}
      // Focusable so keyboard users can pause it too (no visible controls in preview).
      tabIndex={0}
      role="group"
      aria-label={t(locale, "qp.preview.label")}
      className={`space-y-4 rounded-xl outline-none ${focusRing}`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, STAGE_LABEL[frame.stage])}</p>
        <span className="font-mono text-xs text-fg-muted">
          {paused ? t(locale, "qp.preview.paused") : `${step + 1} / ${trace.frames.length}`}
        </span>
      </div>
      <SqlBlock lines={sqlLines} activeStage={frame.stage} />
      <p className="min-h-[6.5rem] rounded-xl bg-surface-2 p-4 text-base leading-7 text-fg sm:min-h-[5rem]">
        {narrationText(frame.narration, locale)}
      </p>
      <WorkingTable table={view} frame={frame} locale={locale} reserveCutLine={query.limit !== undefined} />
    </div>
  );
}

// ---------------------------------------------------------------- controls

export function QueryControls({
  table,
  query,
  controls,
  onChange,
  locale,
}: {
  table: Table;
  query: Query;
  controls: PipelineControl[];
  onChange: (next: Query, control: PipelineControl) => void;
  locale: Locale;
}) {
  return (
    <section aria-label={t(locale, "qp.build")} className="space-y-4 rounded-xl border border-line bg-surface p-4">
      <h4 className="text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "qp.build")}</h4>
      {controls.includes("columns") && (
        <ColumnsControl table={table} query={query} onChange={(q) => onChange(q, "columns")} locale={locale} />
      )}
      {controls.includes("where") && (
        <WhereControl table={table} query={query} onChange={(q) => onChange(q, "where")} locale={locale} />
      )}
      {(controls.includes("order") || controls.includes("limit")) && (
        <div className="flex flex-wrap gap-x-6 gap-y-4">
          {controls.includes("order") && (
            <OrderControl table={table} query={query} onChange={(q) => onChange(q, "order")} locale={locale} />
          )}
          {controls.includes("limit") && (
            <LimitControl table={table} query={query} onChange={(q) => onChange(q, "limit")} locale={locale} />
          )}
        </div>
      )}
    </section>
  );
}

interface ControlProps {
  table: Table;
  query: Query;
  onChange: (next: Query) => void;
  locale: Locale;
}

function chipClass(on: boolean): string {
  return `rounded-lg border px-3 py-1.5 font-mono text-sm transition-colors motion-reduce:transition-none ${focusRing} ${
    on ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-fg hover:border-accent hover:text-accent"
  }`;
}

function ColumnsControl({ table, query, onChange, locale }: ControlProps) {
  const star = query.select === "*";
  const chosen = star ? [] : (query.select as string[]);

  function toggle(column: string) {
    const next = chosen.includes(column) ? chosen.filter((c) => c !== column) : [...chosen, column];
    // Keep table order so the result reads naturally; nothing chosen = *.
    const ordered = table.columns.filter((c) => next.includes(c));
    onChange({ ...query, select: ordered.length ? ordered : "*" });
  }

  return (
    <div role="group" aria-label={t(locale, "qp.columns")}>
      <span className={fieldLabel} aria-hidden>
        SELECT
      </span>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={star} onClick={() => onChange({ ...query, select: "*" })} className={chipClass(star)}>
          {t(locale, "qp.allColumns")}
        </button>
        {table.columns.map((c) => (
          <button key={c} type="button" aria-pressed={chosen.includes(c)} onClick={() => toggle(c)} className={chipClass(chosen.includes(c))}>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

function defaultCondition(table: Table, column: string): Condition {
  const values = distinctValues(table, column);
  if (columnKind(table, column) === "number") {
    const nums = (values as number[]).slice().sort((a, b) => a - b);
    return { column, op: ">", value: nums[Math.floor(nums.length / 2)] ?? 0 };
  }
  return { column, op: "=", value: String(values[0] ?? "") };
}

function WhereControl({ table, query, onChange, locale }: ControlProps) {
  const conditions = query.where?.conditions ?? [];
  const combine: Combine = query.where?.combine ?? "AND";

  const set = (next: Condition[], nextCombine: Combine = combine) =>
    onChange({ ...query, where: next.length ? { conditions: next, combine: nextCombine } : undefined });

  function update(i: number, patch: Partial<Condition>) {
    set(conditions.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  }

  function changeColumn(i: number, column: string) {
    const next = defaultCondition(table, column);
    const keepOp = columnKind(table, column) === "number" || TEXT_OPERATORS.includes(conditions[i].op);
    update(i, { column, value: next.value, op: keepOp ? conditions[i].op : next.op });
  }

  function changeOp(i: number, op: Operator) {
    const c = conditions[i];
    // Coming back from IS NULL: give the value field something sensible again.
    const needsValue = !isNullOperator(op) && isNullOperator(c.op);
    update(i, needsValue ? { op, value: defaultCondition(table, c.column).value } : { op });
  }

  function add() {
    const used = new Set(conditions.map((c) => c.column));
    const column = table.columns.find((c) => !used.has(c) && c !== table.columns[0]) ?? table.columns[0];
    set([...conditions, defaultCondition(table, column)]);
  }

  return (
    <fieldset className="space-y-3">
      <legend className={fieldLabel}>{t(locale, "qp.where")}</legend>
      {conditions.map((c, i) => {
        const kind = columnKind(table, c.column);
        const ops = kind === "number" ? OPERATORS : TEXT_OPERATORS;
        const n = i + 1;
        return (
          <div key={i} className="space-y-3">
            {i > 0 && (
              <div role="group" aria-label={t(locale, "qp.combine")} className="inline-flex rounded-lg bg-surface-2 p-1">
                {(["AND", "OR"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={combine === v}
                    onClick={() => set(conditions, v)}
                    className={`rounded-md px-3 py-1 font-mono text-xs font-semibold transition-colors motion-reduce:transition-none ${focusRing} ${
                      combine === v ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            )}
            <div role="group" aria-label={t(locale, "qp.conditionN", { n })} className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_auto] items-end gap-2">
              <label className="min-w-0">
                <span className={fieldLabel}>{t(locale, "qp.column")}</span>
                <select value={c.column} onChange={(e) => changeColumn(i, e.target.value)} className={`${field} w-full`}>
                  {table.columns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className={fieldLabel}>{t(locale, "qp.operator")}</span>
                <select value={c.op} onChange={(e) => changeOp(i, e.target.value as Operator)} className={`${field} w-full`}>
                  {ops.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className={fieldLabel}>{t(locale, "qp.value")}</span>
                {isNullOperator(c.op) ? (
                  <input disabled value="—" aria-label={t(locale, "qp.noValue")} className={`${field} w-full opacity-50`} />
                ) : kind === "number" ? (
                  <NumberInput key={`${i}-${c.column}`} value={c.value} onChange={(v) => update(i, { value: v })} />
                ) : (
                  <select
                    value={c.value === null ? NULL_OPTION : String(c.value)}
                    onChange={(e) => update(i, { value: e.target.value === NULL_OPTION ? null : e.target.value })}
                    className={`${field} w-full`}
                  >
                    {/* Lets learners try the classic `= NULL` mistake themselves. */}
                    <option value={NULL_OPTION}>NULL</option>
                    {distinctValues(table, c.column).map((v) => (
                      <option key={String(v)} value={String(v)}>
                        {sqlLiteral(v)}
                      </option>
                    ))}
                  </select>
                )}
              </label>
              <button
                type="button"
                onClick={() => set(conditions.filter((_, j) => j !== i))}
                className={`h-9 w-9 rounded-lg border border-line text-fg-muted transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`}
                title={t(locale, "qp.removeCondition", { n })}
              >
                <span aria-hidden>×</span>
                <span className="sr-only">{t(locale, "qp.removeCondition", { n })}</span>
              </button>
            </div>
          </div>
        );
      })}
      {conditions.length < 2 && (
        <button
          type="button"
          onClick={add}
          className={`rounded-lg border border-dashed border-line-strong px-3 py-1.5 text-sm text-fg-muted transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`}
        >
          + {t(locale, "qp.addCondition")}
        </button>
      )}
    </fieldset>
  );
}

/** Lets the field be empty or half-typed without breaking the query. */
function NumberInput({ value, onChange }: { value: Condition["value"]; onChange: (v: number) => void }) {
  const [text, setText] = useState(value === null ? "" : String(value));
  return (
    <input
      type="number"
      inputMode="numeric"
      step={100}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value);
        if (e.target.value.trim() !== "" && Number.isFinite(n)) onChange(n);
      }}
      className={`${field} w-full`}
    />
  );
}

function OrderControl({ table, query, onChange, locale }: ControlProps) {
  const key = query.orderBy?.[0];
  const setDir = (dir: Direction) => key && onChange({ ...query, orderBy: [{ column: key.column, dir }] });

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label>
        <span className={fieldLabel}>{t(locale, "qp.orderBy")}</span>
        <select
          value={key?.column ?? ""}
          onChange={(e) =>
            onChange({
              ...query,
              orderBy: e.target.value ? [{ column: e.target.value, dir: key?.dir ?? "ASC" }] : undefined,
            })
          }
          className={field}
        >
          <option value="">{t(locale, "qp.noOrder")}</option>
          {table.columns.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label={t(locale, "qp.direction")} className="inline-flex h-9 rounded-lg bg-surface-2 p-1">
        {(["ASC", "DESC"] as const).map((d) => (
          <button
            key={d}
            type="button"
            disabled={!key}
            aria-pressed={key?.dir === d}
            onClick={() => setDir(d)}
            className={`rounded-md px-3 font-mono text-xs font-semibold transition-colors disabled:opacity-40 motion-reduce:transition-none ${focusRing} ${
              key?.dir === d ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg"
            }`}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

function LimitControl({ table, query, onChange, locale }: ControlProps) {
  return (
    <label>
      <span className={fieldLabel}>{t(locale, "qp.limit")}</span>
      <select
        value={query.limit ?? ""}
        onChange={(e) => onChange({ ...query, limit: e.target.value ? Number(e.target.value) : undefined })}
        className={field}
      >
        <option value="">{t(locale, "qp.noLimit")}</option>
        {table.rows.map((_, i) => (
          <option key={i} value={i + 1}>
            {i + 1}
          </option>
        ))}
      </select>
    </label>
  );
}

// ---------------------------------------------------------------- pieces

const NULL_OPTION = "\u0000null";

const KEYWORD_SPLIT =
  /\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|ORDER BY|ASC|DESC|LIMIT|IS NOT NULL|IS NULL|AS|IN|BETWEEN|LIKE|CASE|WHEN|THEN|ELSE|END|ROUND|COALESCE)\b/;

const RUN_ORDER: Exclude<Stage, "result">[] = ["from", "where", "select", "distinct", "order", "limit"];
const CLAUSE: Record<Exclude<Stage, "result">, string> = {
  from: "FROM",
  where: "WHERE",
  select: "SELECT",
  distinct: "DISTINCT",
  order: "ORDER BY",
  limit: "LIMIT",
};

/** The clauses of this query in the order the database runs them. */
function RunOrder({ lines, stage, distinct, locale }: { lines: SqlLine[]; stage: Stage; distinct: boolean; locale: Locale }) {
  // DISTINCT sits on the SELECT line but runs as its own step, right after SELECT.
  const present = RUN_ORDER.filter((s) => lines.some((l) => l.stage === s) || (s === "distinct" && distinct));
  const current = stage === "result" ? present.length : present.indexOf(stage as Exclude<Stage, "result">);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2">
      <span className="text-xs font-medium text-fg-muted">{t(locale, "qp.runOrder")}:</span>
      <ol className="flex flex-wrap items-center gap-1.5">
        {present.map((s, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={s} className="flex items-center gap-1.5">
              {i > 0 && (
                <span aria-hidden className="text-xs text-fg-muted">
                  →
                </span>
              )}
              <span
                aria-current={active ? "step" : undefined}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold transition-colors duration-300 motion-reduce:transition-none ${
                  active ? "bg-accent text-accent-fg" : done ? "bg-accent-soft text-accent" : "bg-surface-2 text-fg-muted"
                }`}
              >
                <span aria-hidden>{done ? "✓" : i + 1}</span>
                {CLAUSE[s]}
                {done && <span className="sr-only"> ({t(locale, "qp.runOrder.done")})</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function SqlBlock({ lines, activeStage }: { lines: SqlLine[]; activeStage: Stage }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-code py-3 text-sm leading-7 text-code-fg">
      <code className="block font-mono">
        {lines.map((line) => {
          const active = line.stage === activeStage || (activeStage === "distinct" && line.stage === "select");
          const parts: ReactNode[] = line.text.split(KEYWORD_SPLIT).map((part, i) =>
            i % 2 === 1 ? (
              <span key={i} className="font-semibold text-code-keyword">
                {part}
              </span>
            ) : (
              part
            ),
          );
          return (
            <span
              key={line.stage}
              aria-current={active ? "step" : undefined}
              className={`block border-l-2 px-4 transition-colors duration-300 motion-reduce:transition-none ${
                active ? "border-accent bg-accent-soft" : "border-transparent"
              }`}
            >
              {parts}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

/** The current row's WHERE check: "6200 > 5000 ✓". Space is reserved to avoid jumps. */
function Chip({ result, locale, children }: { result: Truth; locale: Locale; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-semibold whitespace-nowrap ${
        result === true ? "bg-matched text-on-status" : result === false ? "bg-skipped text-on-skipped" : "border border-line-strong text-null"
      }`}
    >
      {children}
      <span aria-hidden>{result === true ? "✓" : result === false ? "✗" : "?"}</span>
      <span className="sr-only">: {t(locale, result === true ? "qp.word.yes" : result === false ? "qp.word.no" : "qp.check.unknown")}</span>
    </span>
  );
}

const combineLabel = "font-mono text-xs font-semibold text-fg-muted";

/** The current row's WHERE check: "6200 > 5000 ✓". Space is reserved to avoid jumps. */
function CheckStrip({ frame, locale }: { frame: PipelineFrame; locale: Locale }) {
  const c = frame.check;
  const part = (i: number) => {
    const p = c!.parts[i];
    return (
      <Chip key={i} result={p.result} locale={locale}>
        {formatCell(p.left)} {p.op}
        {!isNullOperator(p.op) && ` ${targetSql(p.op, p.right, p.values)}`}
      </Chip>
    );
  };
  // Top-level items: single parts, or a group (brackets / AND before OR) shown as one box.
  const items: number[][] = [];
  if (c) {
    const grouped = new Set((c.groups ?? []).flatMap((g) => g.parts));
    c.parts.forEach((_, i) => {
      const g = c.groups?.find((x) => x.parts[0] === i);
      if (g) items.push(g.parts);
      else if (!grouped.has(i)) items.push([i]);
    });
  }
  return (
    <div aria-label={t(locale, "qp.check")} role="group" className="mt-3 flex min-h-[4.5rem] flex-wrap content-start items-center gap-2 sm:min-h-9">
      {c &&
        items.map((item, k) => {
          const g = item.length > 1 ? c.groups?.find((x) => x.parts[0] === item[0]) : undefined;
          return (
            <span key={k} className="contents">
              {k > 0 && <span className={combineLabel}>{c.combine}</span>}
              {g ? (
                <span className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-dashed border-line-strong px-2 py-1">
                  {c.parens && <span aria-hidden className={combineLabel}>(</span>}
                  {g.parts.map((i, j) => (
                    <span key={i} className="contents">
                      {j > 0 && <span className={combineLabel}>{g.combine}</span>}
                      {part(i)}
                    </span>
                  ))}
                  {c.parens && <span aria-hidden className={combineLabel}>)</span>}
                  <span className="font-mono text-xs font-semibold text-fg">
                    = <span aria-hidden>{g.result === true ? "✓" : g.result === false ? "✗" : "?"}</span>
                    <span className="sr-only">{t(locale, g.result === true ? "qp.word.yes" : g.result === false ? "qp.word.no" : "qp.check.unknown")}</span>
                  </span>
                </span>
              ) : (
                part(item[0])
              )}
            </span>
          );
        })}
    </div>
  );
}

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
  return <>{value}</>;
}

export function WorkingTable({
  table,
  frame,
  locale,
  reserveCutLine,
}: {
  table: Table;
  frame: PipelineFrame;
  locale: Locale;
  reserveCutLine: boolean;
}) {
  const visible = frame.rows.filter((r) => r.state !== "removed" && r.state !== "cut").length;
  const activeId = frame.activeRow ?? frame.check?.rowId ?? frame.rows.find((r) => r.state === "active")?.id ?? null;
  const sortDir = new Map(frame.sortKeys.map((k) => [k.column, k.dir]));
  const colCount = frame.columns.length + 2;
  // Reserve room for every source row (+ the LIMIT line) so the page never jumps.
  const minHeight = `calc(2.5rem + ${table.rows.length} * 2.5rem${reserveCutLine ? " + 2rem" : ""})`;

  return (
    <div>
      <h4 className="mb-2 flex items-baseline justify-between gap-3 text-xs font-medium tracking-wider text-fg-muted uppercase">
        <span className={frame.stage === "result" ? "text-accent" : "font-mono normal-case tracking-normal text-sm text-fg"}>
          {frame.stage === "result" ? t(locale, "qp.result") : table.name}
        </span>
        <span className="normal-case tracking-normal">{t(locale, "qp.rowsCount", { count: visible })}</span>
      </h4>
      <div className="overflow-x-auto rounded-lg border border-line" style={{ minHeight }}>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr className="h-10">
              <th scope="col" className="w-8 px-1">
                <span className="sr-only">#</span>
              </th>
              {frame.columns.map((c) => {
                const dropped = frame.droppedColumns.includes(c);
                const dir = sortDir.get(c);
                return (
                  <th
                    key={c}
                    scope="col"
                    className={`px-2 font-mono font-medium whitespace-nowrap transition-colors duration-300 motion-reduce:transition-none sm:px-3 ${
                      dropped ? "text-fg-muted/50 line-through" : dir ? "text-accent" : ""
                    }`}
                  >
                    {c}
                    {dir && <span aria-hidden> {dir === "ASC" ? "▲" : "▼"}</span>}
                    {dir && <span className="sr-only"> ({t(locale, dir === "ASC" ? "qp.sortedAsc" : "qp.sortedDesc")})</span>}
                    {dropped && <span className="sr-only"> ({t(locale, "qp.notSelected")})</span>}
                  </th>
                );
              })}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "qp.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {frame.rows.length === 0 && (
              <tr className="h-10 border-t border-line">
                <td colSpan={colCount} className="px-3 text-center text-fg-muted">
                  {t(locale, "qp.resultEmpty")}
                </td>
              </tr>
            )}
            {frame.rows.map((r, i) => {
              const row = table.rows[r.id];
              const mark = STATUS_MARK[r.state];
              const isActive = r.id === activeId;
              return (
                <RowWithCut key={r.id} cutBefore={frame.cutAfter !== null && i === frame.cutAfter} colCount={colCount} locale={locale} limit={frame.cutAfter}>
                  <tr
                    className={`h-10 border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                      // Removed/cut rows stay muted even when active; otherwise the pointer wins.
                      mark && r.state !== "kept" ? mark.row : isActive ? "bg-accent-soft text-fg" : (mark?.row ?? "text-fg")
                    } ${isActive ? "outline-2 -outline-offset-2 outline-accent" : ""}`}
                  >
                    <td className="px-1 text-center font-mono text-xs">
                      {isActive && (
                        <>
                          <span aria-hidden className="text-accent">
                            ▶
                          </span>
                          <span className="sr-only">{t(locale, "qp.status.active")}</span>
                        </>
                      )}
                      {r.rank !== null && (
                        <span className={isActive ? "ml-0.5 font-semibold text-accent" : "text-fg-muted"}>
                          <span aria-hidden>{r.rank}</span>
                          <span className="sr-only">{t(locale, "qp.position", { n: r.rank })}</span>
                        </span>
                      )}
                    </td>
                    {frame.columns.map((c) => (
                      <td
                        key={c}
                        className={`px-2 whitespace-nowrap sm:px-3 ${frame.droppedColumns.includes(c) ? "text-fg-muted/50" : ""} ${
                          r.state === "cut" ? "line-through" : ""
                        }`}
                      >
                        {frame.pending?.columns.includes(c) && frame.pending.rowIds.includes(r.id) ? (
                          <span className="text-fg-muted">
                            <span aria-hidden>…</span>
                            <span className="sr-only">{t(locale, "qp.notComputed")}</span>
                          </span>
                        ) : (
                          <CellValue value={row[c] ?? null} />
                        )}
                      </td>
                    ))}
                    <td className="px-2 text-right">
                      {mark && (
                        <span
                          title={t(locale, mark.label)}
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${mark.badge}`}
                        >
                          <span aria-hidden>{mark.icon}</span>
                          <span className="sr-only">{t(locale, mark.label)}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                </RowWithCut>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Draws the dashed LIMIT line above the first cut row. */
function RowWithCut({
  cutBefore,
  colCount,
  limit,
  locale,
  children,
}: {
  cutBefore: boolean;
  colCount: number;
  limit: number | null;
  locale: Locale;
  children: ReactNode;
}) {
  if (!cutBefore) return children;
  return (
    <>
      <tr aria-hidden className="h-8">
        <td colSpan={colCount} className="border-t-2 border-dashed border-accent px-3 font-mono text-xs font-semibold text-accent">
          ✂ {t(locale, "qp.cutLine", { limit: limit ?? 0 })}
        </td>
      </tr>
      {children}
    </>
  );
}

function Legend({ query, locale }: { query: Query; locale: Locale }) {
  const item = "flex items-center gap-2";
  const hasWhere = !!query.where?.conditions.length || !!query.distinct;
  const marks: RowState[] = [...(hasWhere ? (["kept", "removed"] as const) : []), ...(query.limit !== undefined ? (["cut"] as const) : [])];
  return (
    <ul aria-label={t(locale, "qp.legend")} className="grid gap-2 text-xs text-fg-muted sm:flex sm:flex-wrap sm:gap-x-5">
      {(hasWhere || query.orderBy?.length) && (
        <li className={item}>
          <span aria-hidden className="inline-flex h-5 w-5 items-center justify-center rounded border-2 border-accent bg-accent-soft text-[0.6rem] text-accent">
            ▶
          </span>
          {t(locale, "qp.status.active")}
        </li>
      )}
      {marks.map((s) => {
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
      {!!query.orderBy?.length && (
        <li className={item}>
          <span aria-hidden className="inline-flex h-5 w-5 items-center justify-center font-mono text-fg-muted">
            1
          </span>
          {t(locale, "qp.legend.rank")}
        </li>
      )}
      {query.select !== "*" && (
        <li className={item}>
          <span aria-hidden className="font-mono text-fg-muted/50 line-through">
            col
          </span>
          {t(locale, "qp.legend.dropped")}
        </li>
      )}
    </ul>
  );
}
