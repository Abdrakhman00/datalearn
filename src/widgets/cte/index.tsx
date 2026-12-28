"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepDock, { NARRATION_BOX, NARRATION_TEXT } from "@/widgets/_shared/StepDock";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { usePreviewLoop } from "@/widgets/_shared/usePreviewLoop";
import { DEFAULT_QUERY, TABLES, type TableId } from "@/widgets/cte/data";
import {
  activeParts,
  buildCteTable,
  buildCteTrace,
  generateSqlLines,
  narrationText,
  outerColumns,
  type Check,
  type CteFrame,
  type CteQuery,
  type SqlLine,
  type SqlPart,
  type Table,
} from "@/widgets/cte/logic";
import { CellValue, Panel } from "@/widgets/subquery";

export interface CteProps {
  locale: Locale;
  /** Table the named query reads (default: "employees"). */
  source?: TableId;
  /** Custom source table, overriding the id. */
  sourceTable?: Table;
  /** Default: average department payroll (AVG of SUM). */
  query?: CteQuery;
  /**
   * "full" (default): interactive, with the shared StepPlayer.
   * "preview": autoplay loop with no controls, for marketing pages.
   */
  variant?: "full" | "preview";
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Truth marks: icon + color + text, never color alone. */
const TRUTH: Record<"true" | "false" | "unknown", { icon: string; label: TranslationKey; badge: string }> = {
  true: { icon: "✓", label: "cte.check.true", badge: "bg-matched text-on-status" },
  false: { icon: "✗", label: "cte.check.false", badge: "bg-skipped text-on-skipped" },
  unknown: { icon: "?", label: "cte.check.unknown", badge: "bg-kept text-on-status" },
};
const truthKey = (c: Check) => (c.result === true ? "true" : c.result === false ? "false" : "unknown");

export default function Cte({ variant = "full", source = "employees", sourceTable, query = DEFAULT_QUERY, locale }: CteProps) {
  const s = sourceTable ?? TABLES[source] ?? TABLES.employees;
  return variant === "preview" ? <CtePreview locale={locale} source={s} query={query} /> : <CteFull locale={locale} source={s} query={query} />;
}

interface DataProps {
  locale: Locale;
  source: Table;
  query: CteQuery;
}

// ---------------------------------------------------------------- full

function CteFull({ locale, source, query }: DataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);

  const trace = useMemo(() => buildCteTrace(source, query), [source, query]);
  const sqlLines = useMemo(() => generateSqlLines(source, query), [source, query]);
  const cte = useMemo(() => buildCteTable(source, query), [source, query]);
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];

  useEffect(() => {
    if (step === last && !completedRef.current) {
      completedRef.current = true;
      trackEvent("query_trace_completed", { widget: "cte" });
    }
  }, [step, last]);

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-line p-4 outline-none sm:p-6">
      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "cte.sql")}</h4>
        <SqlBlock lines={sqlLines} active={activeParts(frame.phase)} />
      </div>

      <StepDock step={step}>
        <div data-narration className={NARRATION_BOX}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, `cte.phase.${frame.phase}` as TranslationKey)}</p>
            {step < last && (
              <button
                type="button"
                onClick={() => setStep(last)}
                className={`shrink-0 rounded text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-accent ${focusRing}`}
              >
                {t(locale, "cte.skipToResult")}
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
        <SourcePanel table={source} query={query} frame={frame} locale={locale} />
        <TempPanel table={cte} query={query} frame={frame} locale={locale} />
      </div>

      <ResultTable frame={frame} columns={outerColumns(query)} locale={locale} />
      <Legend locale={locale} />
    </div>
  );
}

// ---------------------------------------------------------------- preview

/** Autoplay loop, no controls. Pauses on hover and focus. */
function CtePreview({ locale, source, query }: DataProps) {
  const trace = useMemo(() => buildCteTrace(source, query), [source, query]);
  const cte = useMemo(() => buildCteTable(source, query), [source, query]);
  const { ref, step, paused, handlers } = usePreviewLoop(trace.frames.length);
  const frame = trace.frames[step];

  return (
    <div
      ref={ref}
      {...handlers}
      // Focusable so keyboard users can pause it too (no visible controls in preview).
      tabIndex={0}
      role="group"
      aria-label={t(locale, "cte.preview.label")}
      className={`space-y-4 rounded-xl outline-none ${focusRing}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, `cte.phase.${frame.phase}` as TranslationKey)}</span>
        <span className="font-mono text-xs text-fg-muted">{paused ? t(locale, "cte.preview.paused") : `${step + 1} / ${trace.frames.length}`}</span>
      </div>
      <p className="min-h-[6.5rem] rounded-xl bg-surface-2 p-4 text-base leading-7 text-fg sm:min-h-[5rem]">{narrationText(frame.narration, locale)}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <SourcePanel table={source} query={query} frame={frame} locale={locale} />
        <TempPanel table={cte} query={query} frame={frame} locale={locale} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pieces

const KEYWORD_SPLIT = /\b(WITH|SELECT|FROM|WHERE|GROUP BY|AS|AND|OR|COUNT|SUM|AVG|MIN|MAX|IS NOT NULL|IS NULL)\b/;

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

function headerClass(on: boolean): string {
  return `px-2 py-2 font-mono font-medium sm:px-3 ${on ? "text-accent underline decoration-dotted underline-offset-4" : ""}`;
}

function SourcePanel({ table, query, frame, locale }: { table: Table; query: CteQuery; frame: CteFrame; locale: Locale }) {
  const keys = [query.body.groupBy, ...query.body.aggregates.map((a) => a.column)].filter((c): c is string => !!c && c !== "*");
  return (
    <Panel title={`${t(locale, "cte.source")}: ${table.name}`}>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr>
              {table.columns.map((c) => (
                <th key={c} scope="col" className={headerClass(keys.includes(c))}>
                  {c}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "cte.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => {
              const state = frame.sourceState[i];
              return (
                <tr
                  key={i}
                  className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                    state === "active"
                      ? "bg-accent-soft text-fg"
                      : state === "skipped"
                        ? "text-fg-muted line-through"
                        : state === "done" || frame.phase === "outer" || frame.phase === "summary"
                          ? "text-fg-muted"
                          : "text-fg"
                  }`}
                >
                  {table.columns.map((c) => (
                    <td key={c} className="px-2 py-1.5 sm:px-3">
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 text-right text-accent">
                    {state === "active" && (
                      <>
                        <span aria-hidden>●</span>
                        <span className="sr-only">{t(locale, "cte.status.group")}</span>
                      </>
                    )}
                    {state === "skipped" && <span className="sr-only">{t(locale, "cte.status.skipped")}</span>}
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

function TempPanel({ table, query, frame, locale }: { table: Table; query: CteQuery; frame: CteFrame; locale: Locale }) {
  const keys = [query.outer.aggregate?.column, ...(query.outer.where?.conditions.map((c) => c.column) ?? [])].filter(
    (c): c is string => !!c && c !== "*",
  );
  const check = frame.check;
  const rows = table.rows.slice(0, frame.builtRows);
  const building = frame.phase === "build";
  return (
    <Panel title={`${t(locale, "cte.temp")}: ${table.name}`} note={t(locale, "cte.tempNote")}>
      {(frame.phase === "outer" || frame.phase === "summary") && query.outer.where && (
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
      )}
      <div className="overflow-x-auto rounded-lg border border-dashed border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr>
              <th scope="col" className="w-6 px-1" />
              {table.columns.map((c) => (
                <th key={c} scope="col" className={headerClass(keys.includes(c))}>
                  {c}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "cte.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={table.columns.length + 2} className="px-3 py-4 text-center text-fg-muted">
                  {t(locale, "cte.tempEmpty")}
                </td>
              </tr>
            )}
            {rows.map((row, i) => {
              const state = frame.cteState[i];
              const active = frame.activeRow === i;
              const isNew = building && active;
              return (
                <tr
                  key={i}
                  className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${isNew ? "motion-safe:animate-row-new" : ""} ${
                    active
                      ? "bg-accent-soft text-fg"
                      : state === "kept" || state === "used"
                        ? "bg-matched-soft text-fg"
                        : state === "removed"
                          ? "text-fg-muted"
                          : "text-fg"
                  }`}
                >
                  <td className="px-1 text-center text-accent">
                    {active && !building && (
                      <>
                        <span aria-hidden>▶</span>
                        <span className="sr-only">{t(locale, "cte.status.active")}</span>
                      </>
                    )}
                  </td>
                  {table.columns.map((c) => (
                    <td key={c} className="px-2 py-1.5 sm:px-3">
                      <CellValue value={row[c] ?? null} />
                    </td>
                  ))}
                  <td className="px-2 text-right">
                    {state === "used" && (
                      <>
                        <span aria-hidden className="text-accent">
                          ●
                        </span>
                        <span className="sr-only">{t(locale, "cte.status.used")}</span>
                      </>
                    )}
                    {(state === "kept" || state === "removed") && (
                      <span
                        title={t(locale, state === "kept" ? "cte.status.kept" : "cte.status.removed")}
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${
                          state === "kept" ? "bg-matched text-on-status" : "bg-skipped text-on-skipped"
                        }`}
                      >
                        <span aria-hidden>{state === "kept" ? "✓" : "✗"}</span>
                        <span className="sr-only">{t(locale, state === "kept" ? "cte.status.kept" : "cte.status.removed")}</span>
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

function ResultTable({ frame, columns, locale }: { frame: CteFrame; columns: string[]; locale: Locale }) {
  return (
    <div>
      <h4 className="mb-2 flex items-baseline justify-between text-xs font-medium tracking-wider text-fg-muted uppercase">
        {t(locale, "cte.result")}
        <span className="tracking-normal normal-case">{t(locale, "cte.rowsCount", { count: frame.resultRows.length })}</span>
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
                  {t(locale, "cte.resultEmpty")}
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
  const box = "inline-flex h-5 w-5 items-center justify-center rounded bg-accent-soft text-accent";
  const dot = "inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold";
  return (
    <ul aria-label={t(locale, "cte.legend")} className="grid gap-2 text-xs text-fg-muted sm:flex sm:flex-wrap sm:gap-x-5">
      <li className={item}>
        <span aria-hidden className={box}>
          ●
        </span>
        {t(locale, "cte.status.group")}
      </li>
      <li className={item}>
        <span aria-hidden className={box}>
          ▶
        </span>
        {t(locale, "cte.status.active")}
      </li>
      <li className={item}>
        <span aria-hidden className={`${dot} bg-matched text-on-status`}>
          ✓
        </span>
        {t(locale, "cte.status.kept")}
      </li>
      <li className={item}>
        <span aria-hidden className={`${dot} bg-skipped text-on-skipped`}>
          ✗
        </span>
        {t(locale, "cte.status.removed")}
      </li>
    </ul>
  );
}
