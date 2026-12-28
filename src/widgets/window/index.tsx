"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import StepDock, { NARRATION_BOX, NARRATION_TEXT } from "@/widgets/_shared/StepDock";
import StepPlayer from "@/widgets/_shared/StepPlayer";
import { usePreviewLoop } from "@/widgets/_shared/usePreviewLoop";
import { CellValue } from "@/widgets/subquery";
import { DEFAULT_QUERY, TABLES, type TableId } from "@/widgets/window/data";
import {
  activeParts,
  buildPartitions,
  buildWindowTrace,
  fnColumn,
  formatCell,
  generateSqlLines,
  narrationText,
  type SqlLine,
  type SqlPart,
  type Table,
  type WindowQuery,
  type WinFrame,
} from "@/widgets/window/logic";

export interface WindowProps {
  locale: Locale;
  /** Table to read (default: "employees"). */
  dataset?: TableId;
  /** Custom table, overriding the id. */
  table?: Table;
  /** Default: each employee next to their department's average. */
  query?: WindowQuery;
  /**
   * "full" (default): interactive, with the shared StepPlayer.
   * "preview": autoplay loop with no controls, for marketing pages.
   */
  variant?: "full" | "preview";
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export default function WindowWidget({ variant = "full", dataset = "employees", table, query = DEFAULT_QUERY, locale }: WindowProps) {
  const data = table ?? TABLES[dataset] ?? TABLES.employees;
  return variant === "preview" ? <WindowPreview locale={locale} table={data} query={query} /> : <WindowFull locale={locale} table={data} query={query} />;
}

interface DataProps {
  locale: Locale;
  table: Table;
  query: WindowQuery;
}

// ---------------------------------------------------------------- full

function WindowFull({ locale, table, query }: DataProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const completedRef = useRef(false);

  const trace = useMemo(() => buildWindowTrace(table, query), [table, query]);
  const sqlLines = useMemo(() => generateSqlLines(table, query), [table, query]);
  const last = trace.frames.length - 1;
  const frame = trace.frames[Math.min(step, last)];

  useEffect(() => {
    if (step === last && !completedRef.current) {
      completedRef.current = true;
      trackEvent("query_trace_completed", { widget: "window", fn: query.functions.map((f) => f.fn).join(",") });
    }
  }, [step, last, query.functions]);

  return (
    // tabIndex -1: clicking anywhere in the widget focuses it, enabling keyboard shortcuts.
    <div ref={rootRef} tabIndex={-1} className="space-y-5 rounded-2xl border border-line p-4 outline-none sm:p-6">
      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "win.sql")}</h4>
        <SqlBlock lines={sqlLines} active={activeParts(frame.phase)} />
      </div>

      <StepDock step={step}>
        <div data-narration className={NARRATION_BOX}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, `win.phase.${frame.phase}` as TranslationKey)}</p>
            {step < last && (
              <button
                type="button"
                onClick={() => setStep(last)}
                className={`shrink-0 rounded text-xs font-medium text-fg-muted underline underline-offset-2 hover:text-accent ${focusRing}`}
              >
                {t(locale, "win.skipToResult")}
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
          baseIntervalMs={2600}
        />
      </StepDock>

      <WindowTable table={table} query={query} frame={frame} locale={locale} />

      <Legend locale={locale} filter={!!query.filter} />
    </div>
  );
}

// ---------------------------------------------------------------- preview

/** Autoplay loop, no controls. Pauses on hover and focus. */
function WindowPreview({ locale, table, query }: DataProps) {
  const trace = useMemo(() => buildWindowTrace(table, query), [table, query]);
  const { ref, step, paused, handlers } = usePreviewLoop(trace.frames.length);
  const frame = trace.frames[step];

  return (
    <div
      ref={ref}
      {...handlers}
      // Focusable so keyboard users can pause it too (no visible controls in preview).
      tabIndex={0}
      role="group"
      aria-label={t(locale, "win.preview.label")}
      className={`space-y-4 rounded-xl outline-none ${focusRing}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, `win.phase.${frame.phase}` as TranslationKey)}</span>
        <span className="font-mono text-xs text-fg-muted">{paused ? t(locale, "win.preview.paused") : `${step + 1} / ${trace.frames.length}`}</span>
      </div>
      <p className="min-h-[6.5rem] rounded-xl bg-surface-2 p-4 text-base leading-7 text-fg sm:min-h-[5rem]">{narrationText(frame.narration, locale)}</p>
      <WindowTable table={table} query={query} frame={frame} locale={locale} />
    </div>
  );
}

// ---------------------------------------------------------------- pieces

const KEYWORD_SPLIT = /\b(WITH|WHERE|ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW|SELECT|FROM|OVER|PARTITION BY|ORDER BY|AS|DESC|ASC|ROW_NUMBER|DENSE_RANK|RANK|LAG|LEAD|COUNT|SUM|AVG|MIN|MAX)\b/;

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

function WindowTable({ table, query, frame, locale }: { table: Table; query: WindowQuery; frame: WinFrame; locale: Locale }) {
  const partitions = useMemo(() => buildPartitions(table, query), [table, query]);
  const keyColumns = [query.partitionBy, ...(query.orderBy ?? []).map((k) => k.column)].filter((c): c is string => !!c);
  const groups = frame.arranged ? partitions : [{ key: null, rowIds: table.rows.map((_, i) => i) }];
  const filtered = frame.kept.some((k) => k !== null);
  const span = query.select.length + query.functions.length + 1 + (filtered ? 1 : 0);

  return (
    <div>
      <p className="mb-2 flex justify-end font-mono text-xs text-fg-muted">
        {query.filter && frame.kept.some((k) => k !== null)
          ? t(locale, "win.rowsKept", { count: table.rows.length, kept: frame.kept.filter(Boolean).length })
          : t(locale, "win.rowsInOut", { count: table.rows.length })}
      </p>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr>
              <th scope="col" className="w-7 px-1">
                <span className="sr-only">{t(locale, "win.statusColumn")}</span>
              </th>
              {query.select.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-2 py-2 font-mono font-medium whitespace-nowrap sm:px-3 ${keyColumns.includes(c) ? "text-accent underline decoration-dotted underline-offset-4" : ""}`}
                >
                  {c}
                </th>
              ))}
              {query.functions.map((f, fi) => (
                <th key={fi} scope="col" className="border-l border-line px-2 py-2 font-mono font-semibold whitespace-nowrap text-fg sm:px-3">
                  <span className="block">{fnColumn(f)}</span>
                  <span className="block text-[0.65rem] font-normal tracking-wider text-accent uppercase">+ {t(locale, "win.newColumn")}</span>
                </th>
              ))}
              {filtered && (
                <th scope="col" className="w-8 px-2">
                  <span className="sr-only">{query.filter ? `WHERE ${query.filter.name}` : ""}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {groups.map((g, gi) => (
              <Fragment key={gi}>
                {frame.arranged && (
                  <tr className="border-t-2 border-line-strong bg-surface-2">
                    <th scope="colgroup" colSpan={span} className="px-3 py-1.5 font-mono text-xs font-semibold text-fg">
                      {query.partitionBy ? t(locale, "win.partition", { column: query.partitionBy, value: formatCell(g.key) }) : t(locale, "win.wholeTable")}
                    </th>
                  </tr>
                )}
                {g.rowIds.map((i) => {
                  const row = table.rows[i];
                  const active = frame.activeRow === i;
                  const inWindow = !active && frame.windowRows.includes(i);
                  const values = frame.values[i];
                  const kept = frame.kept[i];
                  return (
                    <tr
                      key={i}
                      className={`border-t border-line transition-colors duration-300 motion-reduce:transition-none ${
                        active
                          ? "bg-accent-soft font-medium text-fg"
                          : inWindow
                            ? "bg-surface-2 text-fg"
                            : kept === true
                              ? "bg-matched-soft text-fg"
                              : kept === false
                                ? "text-fg-muted line-through"
                                : "text-fg"
                      }`}
                    >
                      <td className="px-1 text-center text-accent">
                        {active && (
                          <>
                            <span aria-hidden>▶</span>
                            <span className="sr-only">{t(locale, "win.status.active")}</span>
                          </>
                        )}
                        {inWindow && (
                          <>
                            <span aria-hidden>●</span>
                            <span className="sr-only">{t(locale, "win.status.window")}</span>
                          </>
                        )}
                      </td>
                      {query.select.map((c) => (
                        <td key={c} className="px-2 py-1.5 whitespace-nowrap sm:px-3">
                          <CellValue value={row[c] ?? null} />
                        </td>
                      ))}
                      {query.functions.map((_, fi) => (
                        <td key={fi} className="border-l border-line px-2 py-1.5 font-mono whitespace-nowrap sm:px-3">
                          {values ? (
                            <span className={active ? "font-semibold text-accent" : "text-fg"}>
                              <CellValue value={values[fi] ?? null} />
                            </span>
                          ) : (
                            <span className="text-fg-muted">
                              <span aria-hidden>·</span>
                              <span className="sr-only">{t(locale, "win.pending")}</span>
                            </span>
                          )}
                        </td>
                      ))}
                      {filtered && (
                        <td className="px-2 text-right">
                          {kept !== null && (
                            <span
                              title={t(locale, kept ? "win.status.kept" : "win.status.removed")}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold no-underline ${
                                kept ? "bg-matched text-on-status" : "bg-skipped text-on-skipped"
                              }`}
                            >
                              <span aria-hidden>{kept ? "✓" : "✗"}</span>
                              <span className="sr-only">{t(locale, kept ? "win.status.kept" : "win.status.removed")}</span>
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Legend({ locale, filter }: { locale: Locale; filter: boolean }) {
  const item = "flex items-center gap-2";
  const dot = "inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold";
  const box = "inline-flex h-5 w-5 items-center justify-center rounded text-accent";
  return (
    <ul aria-label={t(locale, "win.legend")} className="grid gap-2 text-xs text-fg-muted sm:flex sm:flex-wrap sm:gap-x-5">
      <li className={item}>
        <span aria-hidden className={`${box} bg-accent-soft`}>
          ▶
        </span>
        {t(locale, "win.status.active")}
      </li>
      <li className={item}>
        <span aria-hidden className={`${box} bg-surface-2`}>
          ●
        </span>
        {t(locale, "win.status.window")}
      </li>
      {filter && (
        <>
          <li className={item}>
            <span aria-hidden className={`${dot} bg-matched text-on-status`}>
              ✓
            </span>
            {t(locale, "win.status.kept")}
          </li>
          <li className={item}>
            <span aria-hidden className={`${dot} bg-skipped text-on-skipped`}>
              ✗
            </span>
            {t(locale, "win.status.removed")}
          </li>
        </>
      )}
      <li className={item}>
        <span className="font-mono font-semibold text-null">NULL</span>
        {t(locale, "sq.nullMeaning")}
      </li>
    </ul>
  );
}
