"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepDock, { NARRATION_BOX, NARRATION_TEXT } from "@/widgets/_shared/StepDock";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { usePreviewLoop } from "@/widgets/_shared/usePreviewLoop";
import { DEFAULT_QUERY, TABLES, type TableId } from "@/widgets/subquery/data";
import {
  activeParts,
  buildSubqueryTrace,
  generateSqlLines,
  isCorrelated,
  narrationText,
  type Cell,
  type Check,
  type InnerOutput,
  type SqFrame,
  type SqlLine,
  type SqlPart,
  type SqPhase,
  type SubqueryQuery,
  type Table,
} from "@/widgets/subquery/logic";

export interface SubqueryProps {
  locale: Locale;
  /** Outer table (default: "employees"). */
  outer?: TableId;
  /** Table the subquery reads (default: same as outer). */
  inner?: TableId;
  /** Custom tables, overriding the ids. */
  outerTable?: Table;
  innerTable?: Table;
  /** Default: salary above the average salary. */
  query?: SubqueryQuery;
  /**
   * "full" (default): interactive, with the shared StepPlayer.
   * "preview": autoplay loop with no controls, for marketing pages.
   */
  variant?: "full" | "preview";
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Truth marks: icon + color + text, never color alone. */
const TRUTH: Record<"true" | "false" | "unknown", { icon: string; label: TranslationKey; badge: string }> = {
  true: { icon: "✓", label: "sq.check.true", badge: "bg-matched text-on-status" },
  false: { icon: "✗", label: "sq.check.false", badge: "bg-skipped text-on-skipped" },
  unknown: { icon: "?", label: "sq.check.unknown", badge: "bg-kept text-on-status" },
};
const truthKey = (c: Check) => (c.result === true ? "true" : c.result === false ? "false" : "unknown");

export default function Subquery({ variant = "full", outer = "employees", inner, outerTable, innerTable, query = DEFAULT_QUERY, locale }: SubqueryProps) {
  const o = outerTable ?? TABLES[outer] ?? TABLES.employees;
  const i = innerTable ?? TABLES[inner ?? outer] ?? o;
  return variant === "preview" ? (
    <SubqueryPreview locale={locale} outer={o} inner={i} query={query} />
  ) : (
    <SubqueryFull locale={locale} outer={o} inner={i} query={query} />
  );
}

interface DataProps {
  locale: Locale;
  outer: Table;
  inner: Table;
  query: SubqueryQuery;
}

function phaseLabel(phase: SqPhase, correlated: boolean): TranslationKey {
  if (phase === "outer" && correlated) return "sq.phase.correlated";
  return `sq.phase.${phase}` as TranslationKey;
}

// ---------------------------------------------------------------- full

function SubqueryFull({ locale, outer, inner, query }: DataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);
  const correlated = isCorrelated(query);

  const trace = useMemo(() => buildSubqueryTrace(outer, inner, query), [outer, inner, query]);
  const sqlLines = useMemo(() => generateSqlLines(outer, inner, query), [outer, inner, query]);
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];

  useEffect(() => {
    if (step === last && !completedRef.current) {
      completedRef.current = true;
      trackEvent("query_trace_completed", { widget: "subquery", kind: query.kind });
    }
  }, [step, last, query.kind]);

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-line p-4 outline-none sm:p-6">
      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "sq.sql")}</h4>
        <SqlBlock lines={sqlLines} active={activeParts(frame.phase, correlated)} />
      </div>

      <StepDock step={step}>
        <div data-narration className={NARRATION_BOX}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, phaseLabel(frame.phase, correlated))}</p>
            {step < last && (
              <button
                type="button"
                onClick={() => setStep(last)}
                className={`shrink-0 rounded text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-accent ${focusRing}`}
              >
                {t(locale, "sq.skipToResult")}
              </button>
            )}
          </div>
          <p aria-live="polite" className={NARRATION_TEXT}>
            {narrationText(frame.narration, locale)}
          </p>
        </div>

        <StepPlayer
          totalSteps={trace.frames.length}
          currentStep={Math.min(step, last)}
          onStepChange={setStep}
          locale={locale}
          scopeRef={rootRef}
          baseIntervalMs={2800}
        />
      </StepDock>

      <div className="grid gap-5 lg:grid-cols-2">
        <InnerPanel table={inner} query={query} frame={frame} correlated={correlated} locale={locale} />
        <OuterPanel table={outer} query={query} frame={frame} locale={locale} />
      </div>

      <ResultTable frame={frame} columns={query.select} locale={locale} />
      <Legend locale={locale} />
    </div>
  );
}

// ---------------------------------------------------------------- preview

/** Autoplay loop, no controls. Pauses on hover and focus. */
function SubqueryPreview({ locale, outer, inner, query }: DataProps) {
  const trace = useMemo(() => buildSubqueryTrace(outer, inner, query), [outer, inner, query]);
  const { ref, step, paused, handlers } = usePreviewLoop(trace.frames.length);
  const frame = trace.frames[step];
  const correlated = isCorrelated(query);

  return (
    <div
      ref={ref}
      {...handlers}
      // Focusable so keyboard users can pause it too (no visible controls in preview).
      tabIndex={0}
      role="group"
      aria-label={t(locale, "sq.preview.label")}
      className={`space-y-4 rounded-xl outline-none ${focusRing}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, phaseLabel(frame.phase, correlated))}</span>
        <span className="font-mono text-xs text-fg-muted">
          {paused ? t(locale, "sq.preview.paused") : `${step + 1} / ${trace.frames.length}`}
        </span>
      </div>
      <p className="min-h-[6.5rem] rounded-xl bg-surface-2 p-4 text-base leading-7 text-fg sm:min-h-[5rem]">
        {narrationText(frame.narration, locale)}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <InnerPanel table={inner} query={query} frame={frame} correlated={correlated} locale={locale} />
        <OuterPanel table={outer} query={query} frame={frame} locale={locale} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pieces

const KEYWORD_SPLIT = /\b(SELECT|FROM|WHERE|NOT IN|NOT EXISTS|EXISTS|IN|AND|OR|COUNT|SUM|AVG|MIN|MAX|IS NOT NULL|IS NULL)\b/;

function SqlBlock({ lines, active }: { lines: SqlLine[]; active: SqlPart[] }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-code py-3 text-sm leading-7 text-code-fg">
      <code className="block font-mono">
        {lines.map((line, li) => {
          const on = active.includes(line.part);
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
              key={li}
              aria-current={on ? "step" : undefined}
              className={`block border-l-2 px-4 whitespace-pre transition-colors duration-300 motion-reduce:transition-none ${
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

export function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
  return <>{value}</>;
}

export function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-line p-3 sm:p-4">
      <h4 className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-mono text-sm font-semibold text-fg">{title}</span>
        {note && <span className="text-xs text-fg-muted">{note}</span>}
      </h4>
      {children}
    </section>
  );
}

function InnerOutputView({ output, locale }: { output: InnerOutput | null; locale: Locale }) {
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">
      <span className="text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "sq.innerResult")}</span>
      {!output && <span className="text-fg-muted italic">{t(locale, "sq.innerPending")}</span>}
      {output?.kind === "value" && (
        <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono font-semibold text-fg">
          <CellValue value={output.value} />
        </span>
      )}
      {output?.kind === "list" && (
        <span className="flex flex-wrap items-center gap-1 font-mono">
          <span aria-hidden className="text-fg-muted">(</span>
          {output.values.map((v, i) => (
            <span key={i} className="rounded bg-accent-soft px-1.5 py-0.5 text-xs font-semibold text-fg">
              <CellValue value={v} />
            </span>
          ))}
          <span aria-hidden className="text-fg-muted">)</span>
        </span>
      )}
      {output?.kind === "count" && (
        <span className="rounded-md bg-accent-soft px-2 py-0.5 font-mono text-xs font-semibold text-fg">
          {output.count === 1 ? t(locale, "sq.innerRow") : t(locale, "sq.innerRows", { count: output.count })}
        </span>
      )}
    </div>
  );
}

/** The inner column(s) that matter: the aggregated/returned column and the correlation column. */
function innerKeyColumns(q: SubqueryQuery): string[] {
  return [q.inner.agg?.column, q.inner.column, q.inner.correlate?.innerColumn].filter((c): c is string => !!c && c !== "*");
}

function InnerPanel({
  table,
  query,
  frame,
  correlated,
  locale,
}: {
  table: Table;
  query: SubqueryQuery;
  frame: SqFrame;
  correlated: boolean;
  locale: Locale;
}) {
  const keys = innerKeyColumns(query);
  return (
    <Panel title={`${t(locale, "sq.inner")}: ${table.name}`} note={t(locale, correlated ? "sq.innerEach" : "sq.innerOnce")}>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr>
              {table.columns.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-2 py-2 font-mono font-medium sm:px-3 ${keys.includes(c) ? "text-accent underline decoration-dotted underline-offset-4" : ""}`}
                >
                  {c}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "sq.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const state = frame.innerState[i];
              return (
                <tr
                  key={i}
                  className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                    state === "used" ? "bg-accent-soft text-fg" : state === "skipped" ? "text-fg-muted line-through" : "text-fg"
                  }`}
                >
                  {table.columns.map((c) => (
                    <td key={c} className="px-2 py-1.5 sm:px-3">
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 text-right text-accent">
                    {state === "used" && (
                      <>
                        <span aria-hidden>●</span>
                        <span className="sr-only">{t(locale, "sq.status.used")}</span>
                      </>
                    )}
                    {state === "skipped" && <span className="sr-only">{t(locale, "sq.status.skipped")}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <InnerOutputView output={frame.innerOutput} locale={locale} />
    </Panel>
  );
}

function OuterPanel({ table, query, frame, locale }: { table: Table; query: SubqueryQuery; frame: SqFrame; locale: Locale }) {
  const keys = [query.column, query.inner.correlate?.outerColumn].filter((c): c is string => !!c);
  const check = frame.check;
  return (
    <Panel title={`${t(locale, "sq.outer")}: ${table.name}`}>
      <div className="flex min-h-9 items-center">
        {check && (
          <span className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 font-mono text-xs sm:text-sm">
            <span className="text-fg">{check.text}</span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${TRUTH[truthKey(check)].badge}`}>
              <span aria-hidden>{TRUTH[truthKey(check)].icon}</span>
              {t(locale, TRUTH[truthKey(check)].label)}
            </span>
          </span>
        )}
      </div>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr>
              <th scope="col" className="w-6 px-1" />
              {table.columns.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-2 py-2 font-mono font-medium sm:px-3 ${keys.includes(c) ? "text-accent underline decoration-dotted underline-offset-4" : ""}`}
                >
                  {c}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "sq.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const state = frame.outerState[i];
              const active = frame.activeOuter === i;
              return (
                <tr
                  key={i}
                  className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                    active ? "bg-accent-soft text-fg" : state === "kept" ? "bg-matched-soft text-fg" : state === "removed" ? "text-fg-muted" : "text-fg"
                  }`}
                >
                  <td className="px-1 text-center text-accent">
                    {active && (
                      <>
                        <span aria-hidden>▶</span>
                        <span className="sr-only">{t(locale, "sq.status.active")}</span>
                      </>
                    )}
                  </td>
                  {table.columns.map((c) => (
                    <td key={c} className="px-2 py-1.5 sm:px-3">
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 text-right">
                    {state !== "waiting" && (
                      <span
                        title={t(locale, state === "kept" ? "sq.status.kept" : "sq.status.removed")}
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${
                          state === "kept" ? "bg-matched text-on-status" : "bg-skipped text-on-skipped"
                        }`}
                      >
                        <span aria-hidden>{state === "kept" ? "✓" : "✗"}</span>
                        <span className="sr-only">{t(locale, state === "kept" ? "sq.status.kept" : "sq.status.removed")}</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ResultTable({ frame, columns, locale }: { frame: SqFrame; columns: string[]; locale: Locale }) {
  return (
    <div>
      <h4 className="mb-2 flex items-baseline justify-between text-xs font-medium tracking-wider text-fg-muted uppercase">
        {t(locale, "sq.result")}
        <span className="tracking-normal normal-case">{t(locale, "sq.rowsCount", { count: frame.resultRows.length })}</span>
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
                  {t(locale, "sq.resultEmpty")}
                </td>
              </tr>
            )}
            {frame.resultRows.map((row) => (
              <tr key={row.rowId} className={`border-t border-line ${row.isNew ? "motion-safe:animate-row-new" : ""}`}>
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

function Legend({ locale }: { locale: Locale }) {
  const item = "flex items-center gap-2";
  const dot = "inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold";
  return (
    <ul aria-label={t(locale, "sq.legend")} className="grid gap-2 text-xs text-fg-muted sm:flex sm:flex-wrap sm:gap-x-5">
      <li className={item}>
        <span aria-hidden className="inline-flex h-5 w-5 items-center justify-center rounded bg-accent-soft text-accent">
          ▶
        </span>
        {t(locale, "sq.status.active")}
      </li>
      <li className={item}>
        <span aria-hidden className="inline-flex h-5 w-5 items-center justify-center rounded bg-accent-soft text-accent">
          ●
        </span>
        {t(locale, "sq.status.used")}
      </li>
      <li className={item}>
        <span aria-hidden className={`${dot} bg-matched text-on-status`}>
          ✓
        </span>
        {t(locale, "sq.status.kept")}
      </li>
      <li className={item}>
        <span aria-hidden className={`${dot} bg-skipped text-on-skipped`}>
          ✗
        </span>
        {t(locale, "sq.status.removed")}
      </li>
      <li className={item}>
        <span aria-hidden className={`${dot} bg-kept text-on-status`}>
          ?
        </span>
        {t(locale, "sq.check.unknown")} (NULL)
      </li>
      <li className={item}>
        <span className="font-mono font-semibold text-null">NULL</span>
        {t(locale, "sq.nullMeaning")}
      </li>
    </ul>
  );
}

