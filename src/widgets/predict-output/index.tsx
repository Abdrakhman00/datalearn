"use client";

import { useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t, type TranslationKey } from "@/lib/i18n";
import type { Locale, LocalizedText } from "@/types/content";
import { gradePrediction, type PickVerdict, type PredictionGrade } from "@/widgets/predict-output/logic";
import QueryPipeline, { SqlBlock } from "@/widgets/query-pipeline";
import { DATASETS, type DatasetId } from "@/widgets/query-pipeline/data";
import { formatCell, generateSqlLines, type Cell, type Query, type Table } from "@/widgets/query-pipeline/logic";

export interface PredictOutputProps {
  locale: Locale;
  /** The query whose result the learner predicts. */
  query: Query;
  /** Optional task text shown above the query. */
  task?: LocalizedText;
  dataset?: DatasetId;
  table?: Table;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const buttonPrimary = `rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-40 motion-reduce:transition-none ${focusRing}`;
const buttonSecondary = `rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`;

/** Verdict marks: icon + color + text, never color alone. */
const VERDICT: Record<Exclude<PickVerdict, "neutral">, { icon: string; label: TranslationKey; badge: string; row: string }> = {
  correct: { icon: "✓", label: "practice.v.correct", badge: "bg-matched text-on-status", row: "bg-matched-soft" },
  missed: { icon: "!", label: "practice.v.missed", badge: "bg-kept text-on-status", row: "bg-kept-soft" },
  wrong: { icon: "✗", label: "practice.v.wrong", badge: "bg-skipped text-on-skipped", row: "text-fg-muted" },
};

export default function PredictOutput({ locale, query, task, dataset = "employees", table }: PredictOutputProps) {
  const data = table ?? DATASETS[dataset] ?? DATASETS.employees;
  const sqlLines = useMemo(() => generateSqlLines(data, query), [data, query]);
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [grade, setGrade] = useState<PredictionGrade | null>(null);
  const [watching, setWatching] = useState(false);

  function toggle(i: number) {
    if (grade) return;
    const next = new Set(picked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setPicked(next);
  }

  function check() {
    const g = gradePrediction(data, query, picked);
    setGrade(g);
    trackEvent("practice_checked", { kind: "predict", correct: g.correct });
  }

  function retry() {
    setGrade(null);
    setPicked(new Set());
    setWatching(false);
  }

  return (
    <section
      aria-label={t(locale, "practice.predict")}
      className="space-y-4 rounded-2xl border border-line p-4 sm:p-6"
    >
      <div>
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, "practice.predict")}</p>
        {task && <p className="mt-2 text-lg font-medium text-fg">{getLocalized(task, locale)}</p>}
      </div>

      <SqlBlock lines={sqlLines} activeStage="result" />

      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="text-fg-muted">{t(locale, "practice.predict.instructions")}</p>
        <p className="text-xs text-fg-muted tabular-nums">{t(locale, "practice.predict.picked", { count: picked.size })}</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr className="h-10">
              <th scope="col" className="w-10 px-2">
                <span className="sr-only">{t(locale, "practice.check")}</span>
              </th>
              {data.columns.map((c) => (
                <th key={c} scope="col" className="px-2 font-mono font-medium whitespace-nowrap sm:px-3">
                  {c}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "qp.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, i) => {
              const isPicked = picked.has(i);
              const verdict = grade ? grade.verdicts[i] : null;
              const mark = verdict && verdict !== "neutral" ? VERDICT[verdict] : null;
              const label = formatCell(row[data.labelColumn ?? data.columns[1]]);
              return (
                <tr
                  key={i}
                  onClick={(e) => {
                    // The checkbox handles its own clicks (and the keyboard).
                    if ((e.target as HTMLElement).tagName !== "INPUT") toggle(i);
                  }}
                  className={`h-10 border-t border-line transition-colors motion-reduce:transition-none ${
                    mark ? mark.row : isPicked ? "bg-accent-soft" : "hover:bg-surface-2"
                  } ${grade ? "" : "cursor-pointer"}`}
                >
                  <td className="px-2 text-center">
                    <input
                      type="checkbox"
                      checked={isPicked}
                      disabled={!!grade}
                      onChange={() => toggle(i)}
                      aria-label={t(locale, "practice.predict.include", { label })}
                      className={`h-4 w-4 accent-accent ${focusRing}`}
                    />
                  </td>
                  {data.columns.map((c) => (
                    <td key={c} className="px-2 whitespace-nowrap sm:px-3">
                      <CellValue value={row[c] ?? null} />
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
              );
            })}
          </tbody>
        </table>
      </div>

      <div aria-live="polite">
        {grade && (
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="font-semibold text-fg">{t(locale, grade.correct ? "practice.correct" : "practice.notYet")}</p>
            <p className="mt-1 text-sm text-fg-muted">
              {grade.correct
                ? t(locale, "practice.predict.correctBody")
                : t(locale, "practice.predict.summary", {
                    hits: grade.hits,
                    expected: grade.expected,
                    wrong: grade.wrong,
                    missed: grade.missed,
                  })}
            </p>
            {!grade.correct && (
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-fg-muted">
                {(Object.keys(VERDICT) as (keyof typeof VERDICT)[]).map((v) => (
                  <li key={v} className="flex items-center gap-2">
                    <span aria-hidden className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[0.7rem] font-bold ${VERDICT[v].badge}`}>
                      {VERDICT[v].icon}
                    </span>
                    {t(locale, VERDICT[v].label)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {grade ? (
          <>
            {!grade.correct && (
              <button type="button" onClick={retry} className={buttonSecondary}>
                {t(locale, "practice.retry")}
              </button>
            )}
            <button type="button" aria-expanded={watching} onClick={() => setWatching((w) => !w)} className={buttonPrimary}>
              {t(locale, watching ? "practice.hideWatch" : "practice.watch")}
            </button>
          </>
        ) : (
          <button type="button" onClick={check} className={buttonPrimary}>
            {t(locale, "practice.check")}
          </button>
        )}
      </div>

      {watching && <QueryPipeline locale={locale} table={data} query={query} />}
    </section>
  );
}

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
  return <>{value}</>;
}
