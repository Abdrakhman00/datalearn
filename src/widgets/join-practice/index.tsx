"use client";

// Predict a JOIN result: the learner ticks every row they expect, presses
// Check, sees a verdict per row, and can watch the JOIN run step by step.

import { useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t, type TranslationKey } from "@/lib/i18n";
import type { Locale, LocalizedText } from "@/types/content";
import { JOIN_DATASETS, type JoinDatasetId } from "@/widgets/join-practice/data";
import {
  candidateRows,
  gradeJoinPrediction,
  rowKey,
  taskSql,
  type JoinPredictionGrade,
  type PickVerdict,
} from "@/widgets/join-practice/logic";
import JoinVisualizer, { SqlBlock } from "@/widgets/join-visualizer";
import {
  formatCell,
  resultColumns,
  type Cell,
  type JoinResultRow,
  type JoinType,
  type Side,
  type Table,
} from "@/widgets/join-visualizer/logic";

export interface JoinPracticeProps {
  locale: Locale;
  /** JOIN type of the query to predict. */
  type: JoinType;
  /** Adds WHERE <table>.id IS NULL for that side ("find rows with no match"). */
  whereNull?: Side;
  /** Optional task text shown above the query. */
  task?: LocalizedText;
  dataset?: JoinDatasetId;
  /** Override the dataset's tables and keys. */
  left?: Table;
  right?: Table;
  leftKey?: string;
  rightKey?: string;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const buttonPrimary = `rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover motion-reduce:transition-none ${focusRing}`;
const buttonSecondary = `rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`;

/** Verdict marks: icon + color + text, never color alone. */
const VERDICT: Record<Exclude<PickVerdict, "neutral">, { icon: string; label: TranslationKey; badge: string; row: string }> = {
  correct: { icon: "✓", label: "practice.v.correct", badge: "bg-matched text-on-status", row: "bg-matched-soft" },
  missed: { icon: "!", label: "practice.v.missed", badge: "bg-kept text-on-status", row: "bg-kept-soft" },
  wrong: { icon: "✗", label: "practice.v.wrong", badge: "bg-skipped text-on-skipped", row: "text-fg-muted" },
};

export default function JoinPractice({
  locale,
  type,
  whereNull,
  task,
  dataset = "users-orders",
  ...overrides
}: JoinPracticeProps) {
  const base = JOIN_DATASETS[dataset] ?? JOIN_DATASETS["users-orders"];
  const left = overrides.left ?? base.left;
  const right = overrides.right ?? base.right;
  const leftKey = overrides.leftKey ?? base.leftKey;
  const rightKey = overrides.rightKey ?? base.rightKey;

  const joinTask = useMemo(() => ({ type, whereNull }), [type, whereNull]);
  const sql = useMemo(() => taskSql(left, right, leftKey, rightKey, joinTask), [left, right, leftKey, rightKey, joinTask]);
  const candidates = useMemo(() => candidateRows(left, right, leftKey, rightKey), [left, right, leftKey, rightKey]);
  const columns = useMemo(() => resultColumns(left, right), [left, right]);

  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [grade, setGrade] = useState<JoinPredictionGrade | null>(null);
  const [watching, setWatching] = useState(false);

  function toggle(key: string) {
    if (grade) return;
    const next = new Set(picked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setPicked(next);
  }

  function check() {
    const g = gradeJoinPrediction(left, right, leftKey, rightKey, joinTask, picked);
    setGrade(g);
    trackEvent("practice_checked", { kind: "join", type, correct: g.correct });
  }

  function retry() {
    setGrade(null);
    setPicked(new Set());
    setWatching(false);
  }

  const rowLabel = (r: JoinResultRow) => {
    const l = r.leftRowId === null ? "NULL" : labelOf(left, r.leftRowId);
    const rr = r.rightRowId === null ? "NULL" : labelOf(right, r.rightRowId);
    return `${l} + ${rr}`;
  };
  const filteredTable = whereNull === "left" ? left : right;

  return (
    <section aria-label={t(locale, "jp.title")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, "jp.title")}</p>
        {task && <p className="mt-2 text-lg font-medium text-fg">{getLocalized(task, locale)}</p>}
      </div>

      <SqlBlock sql={sql} />

      <div className="grid gap-3 sm:grid-cols-2">
        <SourceTable table={left} highlight={leftKey} />
        <SourceTable table={right} highlight={rightKey} />
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="text-fg-muted">{t(locale, "jp.instructions")}</p>
        <p className="text-xs text-fg-muted tabular-nums">{t(locale, "practice.predict.picked", { count: picked.size })}</p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <caption className="sr-only">{t(locale, "jp.candidates")}</caption>
          <thead className="bg-surface-2 text-fg-muted">
            <tr className="h-10">
              <th scope="col" className="w-10 px-2">
                <span className="sr-only">{t(locale, "practice.check")}</span>
              </th>
              {columns.map((c, i) => (
                <th
                  key={c}
                  scope="col"
                  className={`px-2 font-mono font-medium whitespace-nowrap sm:px-3 ${i === left.columns.length ? "border-l border-line" : ""}`}
                >
                  {c}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "qp.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((r, i) => {
              const key = rowKey(r);
              const isPicked = picked.has(key);
              const verdict = grade ? grade.verdicts[i] : null;
              const mark = verdict && verdict !== "neutral" ? VERDICT[verdict] : null;
              return (
                <tr
                  key={key}
                  onClick={(e) => {
                    // The checkbox handles its own clicks (and the keyboard).
                    if ((e.target as HTMLElement).tagName !== "INPUT") toggle(key);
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
                      onChange={() => toggle(key)}
                      aria-label={t(locale, "jp.include", { label: rowLabel(r) })}
                      className={`h-4 w-4 accent-accent ${focusRing}`}
                    />
                  </td>
                  {r.cells.map((cell, ci) => (
                    <td
                      key={ci}
                      className={`px-2 whitespace-nowrap sm:px-3 ${ci === left.columns.length ? "border-l border-line" : ""}`}
                    >
                      <CellValue value={cell} />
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

      {watching && (
        <div className="space-y-3">
          {whereNull && (
            <p className="rounded-lg bg-surface-2 px-4 py-3 text-sm text-fg">
              {t(locale, "jp.whereNote", {
                column: `${filteredTable.name}.${filteredTable.idColumn ?? filteredTable.columns[0]}`,
              })}
            </p>
          )}
          <JoinVisualizer
            locale={locale}
            left={left}
            right={right}
            leftKey={leftKey}
            rightKey={rightKey}
            types={[type]}
          />
        </div>
      )}
    </section>
  );
}

function labelOf(table: Table, rowId: number): string {
  const col = table.labelColumn ?? table.columns[1] ?? table.columns[0];
  return formatCell(table.rows[rowId][col]);
}

function SourceTable({ table, highlight }: { table: Table; highlight: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-left text-xs">
        <caption className="bg-surface-2 px-3 py-1.5 text-left font-mono text-xs font-semibold text-fg">{table.name}</caption>
        <thead className="text-fg-muted">
          <tr className="h-8 border-t border-line">
            {table.columns.map((c) => (
              <th key={c} scope="col" className={`px-3 font-mono font-medium whitespace-nowrap ${c === highlight ? "text-accent" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i} className="h-8 border-t border-line">
              {table.columns.map((c) => (
                <td key={c} className="px-3 whitespace-nowrap text-fg">
                  <CellValue value={row[c] ?? null} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
  return <>{value}</>;
}
