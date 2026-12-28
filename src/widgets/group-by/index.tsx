"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepDock, { NARRATION_BOX, NARRATION_TEXT } from "@/widgets/_shared/StepDock";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { usePreviewLoop } from "@/widgets/_shared/usePreviewLoop";
import { DATASETS, DEFAULT_QUERY, type DatasetId } from "@/widgets/group-by/data";
import {
  AGG_FNS,
  aggLabel,
  buildGroupTrace,
  formatCell,
  generateSqlLines,
  HAVING_OPS,
  isNumericColumn,
  isValidAggregate,
  narrationText,
  PHASE_CLAUSE,
  resultColumns,
  sqlLiteral,
  type AggFn,
  type Aggregate,
  type Cell,
  type FrameGroup,
  type GbFrame,
  type GbPhase,
  type GroupQuery,
  type HavingOp,
  type SqlClause,
  type SqlLine,
  type Table,
} from "@/widgets/group-by/logic";

/** Parts of the query the learner may change. */
export type GroupControl = "groupBy" | "aggregate" | "having";

export interface GroupByProps {
  locale: Locale;
  /** A named table from data.ts (default: "employees"). Ignored when `table` is set. */
  dataset?: DatasetId;
  /** A custom table, overriding `dataset`. */
  table?: Table;
  /** Starting query (default: department · COUNT(*), AVG(salary)). */
  query?: GroupQuery;
  /** Editors to show above the query. None = watch-only. */
  controls?: GroupControl[];
  /**
   * "full" (default): interactive, with the shared StepPlayer.
   * "preview": autoplay loop with no controls, for marketing pages.
   */
  variant?: "full" | "preview";
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const field = `h-9 min-w-0 rounded-lg border border-line bg-surface px-2 font-mono text-sm text-fg transition-colors hover:border-line-strong motion-reduce:transition-none ${focusRing}`;
const fieldLabel = "mb-1 block text-xs font-medium text-fg-muted";

const PHASE_LABEL: Record<GbPhase, TranslationKey> = {
  intro: "gb.phase.intro",
  where: "gb.phase.where",
  group: "gb.phase.group",
  aggregate: "gb.phase.aggregate",
  having: "gb.phase.having",
  summary: "gb.phase.summary",
};

/** HAVING verdict marks: icon + color + text, never color alone. */
const GROUP_MARK: Partial<Record<FrameGroup["state"], { icon: string; label: TranslationKey; badge: string }>> = {
  kept: { icon: "✓", label: "gb.group.kept", badge: "bg-matched text-on-status" },
  removed: { icon: "✗", label: "gb.group.removed", badge: "bg-skipped text-on-skipped" },
};

export default function GroupBy({ variant = "full", dataset = "employees", table, ...props }: GroupByProps) {
  const data = table ?? DATASETS[dataset] ?? DATASETS.employees;
  return variant === "preview" ? <GroupByPreview {...props} table={data} /> : <GroupByFull {...props} table={data} />;
}

type DataProps = Omit<GroupByProps, "variant" | "dataset" | "table"> & { table: Table };

// ---------------------------------------------------------------- full

function GroupByFull({ locale, table, query: initialQuery = DEFAULT_QUERY, controls = [] }: DataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState<GroupQuery>(initialQuery);
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);

  const trace = useMemo(() => buildGroupTrace(table, query), [table, query]);
  const sqlLines = useMemo(() => generateSqlLines(table, query), [table, query]);
  const columns = useMemo(() => resultColumns(query), [query]);
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];
  const queryKey = sqlLines.map((l) => l.text).join(" ");

  useEffect(() => {
    if (step === last && !completedRef.current) {
      completedRef.current = true;
      trackEvent("query_trace_completed", { widget: "group-by", query: queryKey });
    }
  }, [step, last, queryKey]);

  function changeQuery(next: GroupQuery, control: GroupControl) {
    setQuery(next);
    setStep(0);
    completedRef.current = false;
    trackEvent("query_changed", { widget: "group-by", control });
  }

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-line p-4 outline-none sm:p-6">
      {controls.length > 0 && (
        <GroupControls table={table} query={query} controls={controls} onChange={changeQuery} locale={locale} />
      )}

      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "gb.sql")}</h4>
        <SqlBlock lines={sqlLines} active={PHASE_CLAUSE[frame.phase]} />
      </div>

      <StepDock step={step}>
        <div data-narration className={NARRATION_BOX}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, PHASE_LABEL[frame.phase])}</p>
            {step < last && (
              <button
                type="button"
                onClick={() => setStep(last)}
                className={`shrink-0 rounded text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-accent ${focusRing}`}
              >
                {t(locale, "gb.skipToResult")}
              </button>
            )}
          </div>
          <p aria-live="polite" className={NARRATION_TEXT}>
            {narrationText(frame.narration, locale)}
          </p>
        </div>

        <StepPlayer
          key={queryKey}
          totalSteps={trace.frames.length}
          currentStep={Math.min(step, last)}
          onStepChange={setStep}
          locale={locale}
          scopeRef={rootRef}
          baseIntervalMs={2600}
        />
      </StepDock>

      <div className="grid gap-5 lg:grid-cols-2">
        <SourceTable table={table} query={query} frame={frame} locale={locale} />
        <GroupsPanel table={table} query={query} frame={frame} locale={locale} />
      </div>

      <ResultTable frame={frame} columns={columns} locale={locale} />

      <Legend locale={locale} hasWhere={!!query.where} hasHaving={!!query.having} />
    </div>
  );
}

// ---------------------------------------------------------------- preview

/** Autoplay loop, no controls. Pauses on hover and focus. */
function GroupByPreview({ locale, table, query = DEFAULT_QUERY }: DataProps) {
  const trace = useMemo(() => buildGroupTrace(table, query), [table, query]);
  const columns = useMemo(() => resultColumns(query), [query]);
  const { ref, step, paused, handlers } = usePreviewLoop(trace.frames.length);
  const frame = trace.frames[step];

  return (
    <div
      ref={ref}
      {...handlers}
      // Focusable so keyboard users can pause it too (no visible controls in preview).
      tabIndex={0}
      role="group"
      aria-label={t(locale, "gb.preview.label")}
      className={`space-y-4 rounded-xl outline-none ${focusRing}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, PHASE_LABEL[frame.phase])}</span>
        <span className="font-mono text-xs text-fg-muted">
          {paused ? t(locale, "gb.preview.paused") : `${step + 1} / ${trace.frames.length}`}
        </span>
      </div>
      <p className="min-h-[6.5rem] rounded-xl bg-surface-2 p-4 text-base leading-7 text-fg sm:min-h-[5rem]">
        {narrationText(frame.narration, locale)}
      </p>
      <GroupsPanel table={table} query={query} frame={frame} locale={locale} />
      <ResultTable frame={frame} columns={columns} locale={locale} />
    </div>
  );
}

// ---------------------------------------------------------------- controls

export interface ControlProps {
  table: Table;
  query: GroupQuery;
  onChange: (next: GroupQuery, control: GroupControl) => void;
  locale: Locale;
}

export function GroupControls({ controls, ...props }: ControlProps & { controls: GroupControl[] }) {
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-4 rounded-xl border border-dashed border-line-strong p-4">
      {controls.includes("groupBy") && <GroupByControl {...props} />}
      {controls.includes("aggregate") &&
        props.query.aggregates.map((_, i) => <AggregateControl key={i} index={i} {...props} />)}
      {controls.includes("having") && props.query.having && <HavingControl {...props} />}
    </div>
  );
}

// Not a valid column name, so it can never clash with a real column.
const NO_GROUP = "(none)";

function GroupByControl({ table, query, onChange, locale }: ControlProps) {
  const id = useId();
  // Text columns other than the label column (grouping by name gives 1-row groups).
  const options = table.columns.filter((c) => !isNumericColumn(table, c) && c !== table.labelColumn);
  return (
    <div>
      <label htmlFor={id} className={fieldLabel}>
        {t(locale, "gb.control.groupBy")}
      </label>
      <select
        id={id}
        value={query.groupBy ?? NO_GROUP}
        onChange={(e) => onChange({ ...query, groupBy: e.target.value === NO_GROUP ? null : e.target.value }, "groupBy")}
        className={field}
      >
        <option value={NO_GROUP}>{t(locale, "gb.control.none")}</option>
        {options.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
    </div>
  );
}

/** First valid column for a function: "*" for COUNT, else the first numeric column. */
function defaultColumn(table: Table, fn: AggFn): string {
  if (fn === "COUNT") return "*";
  return table.columns.find((c) => c !== "id" && isNumericColumn(table, c)) ?? table.columns[0];
}

function AggregateControl({ table, query, onChange, locale, index }: ControlProps & { index: number }) {
  const agg = query.aggregates[index];
  const uid = useId();
  const fnId = `${uid}-fn`;
  const colId = `${uid}-col`;
  const columnOptions = ["*", ...table.columns.filter((c) => c !== "id")].filter((c) =>
    isValidAggregate(table, { fn: agg.fn, column: c }),
  );

  function update(next: Aggregate) {
    const aggregates = query.aggregates.map((a, i) => (i === index ? next : a));
    onChange({ ...query, aggregates }, "aggregate");
  }

  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabel}>{t(locale, "gb.control.aggregate", { n: index + 1 })}</legend>
      <div className="flex items-center gap-1 font-mono text-sm text-fg">
        <label htmlFor={fnId} className="sr-only">
          {t(locale, "gb.control.fn")}
        </label>
        <select
          id={fnId}
          value={agg.fn}
          onChange={(e) => {
            const fn = e.target.value as AggFn;
            const column = isValidAggregate(table, { fn, column: agg.column }) ? agg.column : defaultColumn(table, fn);
            update({ fn, column });
          }}
          className={field}
        >
          {AGG_FNS.map((fn) => (
            <option key={fn} value={fn}>
              {fn}
            </option>
          ))}
        </select>
        <span aria-hidden>(</span>
        <label htmlFor={colId} className="sr-only">
          {t(locale, "gb.control.column")}
        </label>
        <select id={colId} value={agg.column} onChange={(e) => update({ ...agg, column: e.target.value })} className={field}>
          {columnOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <span aria-hidden>)</span>
      </div>
    </fieldset>
  );
}

function HavingControl({ query, onChange, locale }: ControlProps) {
  const having = query.having!;
  const uid = useId();
  return (
    <fieldset className="min-w-0">
      <legend className={fieldLabel}>{t(locale, "gb.control.having")}</legend>
      <div className="flex items-center gap-2 font-mono text-sm text-fg">
        <span>{aggLabel(having.agg)}</span>
        <label htmlFor={`${uid}-op`} className="sr-only">
          {t(locale, "gb.control.op")}
        </label>
        <select
          id={`${uid}-op`}
          value={having.op}
          onChange={(e) => onChange({ ...query, having: { ...having, op: e.target.value as HavingOp } }, "having")}
          className={field}
        >
          {HAVING_OPS.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
        <label htmlFor={`${uid}-value`} className="sr-only">
          {t(locale, "gb.control.value")}
        </label>
        <input
          id={`${uid}-value`}
          type="number"
          inputMode="decimal"
          value={having.value}
          onChange={(e) => {
            const value = Number(e.target.value);
            if (Number.isFinite(value)) onChange({ ...query, having: { ...having, value } }, "having");
          }}
          className={`${field} w-24`}
        />
      </div>
    </fieldset>
  );
}

// ---------------------------------------------------------------- pieces

const KEYWORD_SPLIT =
  /\b(SELECT|FROM|LEFT JOIN|INNER JOIN|JOIN|ON|WHERE|GROUP BY|HAVING|AND|OR|COUNT|SUM|AVG|MIN|MAX|IS NOT NULL|IS NULL)\b/;

export function SqlBlock({ lines, active }: { lines: SqlLine[]; active: SqlClause | null }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-code py-3 text-sm leading-7 text-code-fg">
      <code className="block font-mono">
        {lines.map((line) => {
          const on = line.clause === active;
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
              key={line.clause}
              aria-current={on ? "step" : undefined}
              className={`block border-l-2 px-4 transition-colors duration-300 motion-reduce:transition-none ${
                on ? "border-accent bg-accent-soft" : "border-transparent"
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

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
  return <>{value}</>;
}

/** Group heading as SQL: department = 'Sales', city IS NULL, or "All rows". */
function groupTitle(query: GroupQuery, key: Cell, locale: Locale): string {
  if (query.groupBy === null) return t(locale, "gb.wholeTable");
  return key === null ? `${query.groupBy} IS NULL` : `${query.groupBy} = ${sqlLiteral(key)}`;
}

function SourceTable({ table, query, frame, locale }: { table: Table; query: GroupQuery; frame: GbFrame; locale: Locale }) {
  return (
    <div className="min-w-0">
      <h4 className="mb-2 font-mono text-sm font-semibold text-fg">{t(locale, "gb.source", { table: table.name })}</h4>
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
                    c === query.groupBy ? "text-accent underline decoration-dotted underline-offset-4" : ""
                  }`}
                >
                  {c}
                  {c === query.groupBy && <span className="sr-only"> ({t(locale, "gb.groupColumn")})</span>}
                </th>
              ))}
              <th scope="col" className="px-2">
                <span className="sr-only">{t(locale, "gb.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const state = frame.rowState[i];
              const isActive = frame.activeRow === i;
              const gi = frame.rowGroup[i];
              return (
                <tr
                  key={i}
                  className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                    isActive ? "bg-accent-soft text-fg" : state === "waiting" ? "text-fg" : "text-fg-muted"
                  }`}
                >
                  <td className="px-1 text-center text-accent">
                    {isActive && (
                      <>
                        <span aria-hidden>▶</span>
                        <span className="sr-only">{t(locale, "gb.status.active")}</span>
                      </>
                    )}
                  </td>
                  {table.columns.map((c) => (
                    <td key={c} className={`px-2 py-2 sm:px-3 ${state === "removed" ? "line-through" : ""}`}>
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 py-2 text-right whitespace-nowrap">
                    {state === "removed" && (
                      <span
                        title={t(locale, "gb.status.removed")}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-skipped text-[0.7rem] font-bold text-on-skipped"
                      >
                        <span aria-hidden>✗</span>
                        <span className="sr-only">{t(locale, "gb.status.removed")}</span>
                      </span>
                    )}
                    {state === "grouped" && gi !== null && (
                      <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.7rem] text-fg">
                        <span className="sr-only">{t(locale, "gb.status.grouped")}: </span>
                        <span aria-hidden>→ </span>
                        {query.groupBy === null ? t(locale, "gb.wholeTable") : formatCell(frame.groups[gi].key)}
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

function GroupsPanel({ table, query, frame, locale }: { table: Table; query: GroupQuery; frame: GbFrame; locale: Locale }) {
  const label = table.labelColumn ?? table.columns[1] ?? table.columns[0];
  // Values shown next to each member: the columns being aggregated.
  const valueColumns = [...new Set(query.aggregates.map((a) => a.column))].filter((c) => c !== "*" && c !== label);

  return (
    <div className="min-w-0">
      <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "gb.groups")}</h4>
      {frame.groups.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-fg-muted">
          {t(locale, "gb.groupsEmpty")}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {frame.groups.map((g, gi) => {
            const active = frame.activeGroup === gi;
            const mark = GROUP_MARK[g.state];
            const size = g.rowIds.length;
            return (
              <li
                key={gi}
                aria-current={active ? "true" : undefined}
                className={`min-w-0 rounded-xl border bg-surface p-3 transition-colors duration-300 motion-reduce:transition-none ${
                  active ? "border-accent ring-1 ring-accent" : "border-line"
                } ${g.state === "removed" ? "opacity-60" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-mono text-xs font-semibold break-words text-fg sm:text-sm">
                    {active && <span className="sr-only">{t(locale, "gb.activeGroup")}: </span>}
                    {groupTitle(query, g.key, locale)}
                  </p>
                  <span className="shrink-0 font-mono text-xs text-fg-muted">
                    {size === 1 ? t(locale, "gb.groupRow") : t(locale, "gb.groupRows", { count: size })}
                  </span>
                </div>

                <ul className="mt-2 space-y-0.5 text-xs text-fg-muted sm:text-sm">
                  {g.rowIds.map((ri) => (
                    <li key={ri} className={`flex justify-between gap-2 ${frame.activeRow === ri ? "font-semibold text-accent" : ""}`}>
                      <span className="truncate">{formatCell(table.rows[ri][label])}</span>
                      {valueColumns.length > 0 && (
                        <span className="shrink-0 font-mono">
                          {valueColumns.map((c, ci) => (
                            <span key={c}>
                              {ci > 0 && " · "}
                              <CellValue value={table.rows[ri][c] ?? null} />
                            </span>
                          ))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>

                {g.values && (
                  <div className="mt-3 space-y-1 rounded-lg bg-accent-soft px-2.5 py-2 font-mono text-xs text-fg sm:text-sm">
                    {query.aggregates.map((a, ai) => (
                      <p key={ai} className="flex justify-between gap-2">
                        <span className="text-fg-muted">{aggLabel(a)}</span>
                        <span className="font-semibold">
                          <CellValue value={g.values![ai]} />
                        </span>
                      </p>
                    ))}
                  </div>
                )}

                {mark && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-fg">
                    <span
                      aria-hidden
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${mark.badge}`}
                    >
                      {mark.icon}
                    </span>
                    {t(locale, mark.label)}
                    {query.having && g.havingValue !== null && (
                      <span className="font-mono text-fg-muted">
                        ({aggLabel(query.having.agg)} = {formatCell(g.havingValue)})
                      </span>
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ResultTable({ frame, columns, locale }: { frame: GbFrame; columns: string[]; locale: Locale }) {
  return (
    <div>
      <h4 className="mb-2 flex items-baseline justify-between text-xs font-medium tracking-wider text-fg-muted uppercase">
        {t(locale, "gb.result")}
        <span className="tracking-normal normal-case">{t(locale, "gb.resultRows", { count: frame.resultRows.length })}</span>
      </h4>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col" className="px-2 py-2 font-mono font-medium whitespace-nowrap sm:px-3">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {frame.resultRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-3 py-4 text-center text-fg-muted">
                  {t(locale, "gb.resultEmpty")}
                </td>
              </tr>
            )}
            {frame.resultRows.map((row) => (
              <tr key={row.groupIndex} className={`border-t border-line ${row.isNew ? "motion-safe:animate-row-new" : ""}`}>
                {row.cells.map((cell, ci) => (
                  <td key={ci} className="px-2 py-2 whitespace-nowrap sm:px-3">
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

function Legend({ locale, hasWhere, hasHaving }: { locale: Locale; hasWhere: boolean; hasHaving: boolean }) {
  const item = "flex items-center gap-2";
  const dot = "inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold";
  return (
    <ul aria-label={t(locale, "gb.legend")} className="grid gap-2 text-xs text-fg-muted sm:flex sm:flex-wrap sm:gap-x-5">
      <li className={item}>
        <span aria-hidden className="inline-flex h-5 w-5 items-center justify-center rounded bg-accent-soft text-accent">
          ▶
        </span>
        {t(locale, "gb.status.active")}
      </li>
      <li className={item}>
        <span aria-hidden className="inline-block h-5 w-5 rounded border-2 border-accent" />
        {t(locale, "gb.activeGroup")}
      </li>
      {hasWhere && (
        <li className={item}>
          <span aria-hidden className={`${dot} bg-skipped text-on-skipped`}>
            ✗
          </span>
          {t(locale, "gb.status.removed")}
        </li>
      )}
      {hasHaving && (
        <>
          <li className={item}>
            <span aria-hidden className={`${dot} bg-matched text-on-status`}>
              ✓
            </span>
            {t(locale, "gb.group.kept")}
          </li>
          <li className={item}>
            <span aria-hidden className={`${dot} bg-skipped text-on-skipped`}>
              ✗
            </span>
            {t(locale, "gb.group.removed")}
          </li>
        </>
      )}
      <li className={item}>
        <span className="font-mono font-semibold text-null">NULL</span>
        {t(locale, "gb.nullMeaning")}
      </li>
    </ul>
  );
}
