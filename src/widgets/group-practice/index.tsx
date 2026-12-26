"use client";

import { useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t, type TranslationKey } from "@/lib/i18n";
import type { Locale, LocalizedText } from "@/types/content";
import GroupBy, { GroupControls, SqlBlock, type GroupControl } from "@/widgets/group-by";
import { DATASETS, type DatasetId } from "@/widgets/group-by/data";
import {
  aggLabel,
  computeGroupResult,
  formatCell,
  generateSqlLines,
  type Cell,
  type GroupQuery,
  type Table,
} from "@/widgets/group-by/logic";
import {
  candidateGroups,
  gradeBuild,
  gradePredict,
  membershipMatters,
  type BuildGrade,
  type CandidateAnswer,
  type GroupVerdict,
  type PredictGrade,
} from "@/widgets/group-practice/logic";

export interface GroupPracticeProps {
  locale: Locale;
  /** "predict": fill in the result of `query`. "build": write a query matching `solution`. */
  mode: "predict" | "build";
  task?: LocalizedText;
  /** predict: the query whose result the learner fills in. */
  query?: GroupQuery;
  /** build: a reference query; any attempt with the same result is correct. */
  solution?: GroupQuery;
  /** build: where the learner starts (default: no GROUP BY, COUNT(*)). */
  start?: GroupQuery;
  /** build: editors to offer (default: GROUP BY and aggregates). */
  controls?: GroupControl[];
  hint?: LocalizedText;
  dataset?: DatasetId;
  table?: Table;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const buttonPrimary = `rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover motion-reduce:transition-none ${focusRing}`;
const buttonSecondary = `rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`;

/** Group verdict marks: icon + color + text, never color alone. */
const VERDICT: Record<Exclude<GroupVerdict, "neutral">, { icon: string; label: TranslationKey; badge: string; row: string }> = {
  correct: { icon: "✓", label: "gp.v.correct", badge: "bg-matched text-on-status", row: "bg-matched-soft" },
  values: { icon: "!", label: "gp.v.values", badge: "bg-kept text-on-status", row: "bg-kept-soft" },
  missed: { icon: "!", label: "gp.v.missed", badge: "bg-kept text-on-status", row: "bg-kept-soft" },
  extra: { icon: "✗", label: "gp.v.extra", badge: "bg-skipped text-on-skipped", row: "text-fg-muted" },
};

export default function GroupPractice({ mode, dataset = "employees", table, ...props }: GroupPracticeProps) {
  const data = table ?? DATASETS[dataset] ?? DATASETS.employees;
  if (mode === "predict" && props.query) return <Predict {...props} query={props.query} table={data} />;
  if (mode === "build" && props.solution) return <Build {...props} solution={props.solution} table={data} />;
  return null;
}

function CellValue({ value }: { value: Cell }) {
  if (value === null) return <span className="font-mono text-xs font-semibold text-null">NULL</span>;
  return <>{value}</>;
}

function Header({ kind, task, locale }: { kind: TranslationKey; task?: LocalizedText; locale: Locale }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, kind)}</p>
      {task && <p className="mt-2 text-lg font-medium text-fg">{getLocalized(task, locale)}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- predict

type PredictProps = Omit<GroupPracticeProps, "mode" | "dataset" | "table" | "query"> & { query: GroupQuery; table: Table };

function Predict({ locale, task, query, table }: PredictProps) {
  const candidates = useMemo(() => candidateGroups(table, query), [table, query]);
  const choose = membershipMatters(query);
  const sqlLines = useMemo(() => generateSqlLines(table, query), [table, query]);
  const empty = (): CandidateAnswer[] => candidates.map(() => ({ included: false, values: query.aggregates.map(() => "") }));
  const [answers, setAnswers] = useState<CandidateAnswer[]>(empty);
  const [grade, setGrade] = useState<PredictGrade | null>(null);
  const [watching, setWatching] = useState(false);

  const groupLabel = (key: Cell) => (query.groupBy === null ? t(locale, "gb.wholeTable") : formatCell(key));

  function update(i: number, next: Partial<CandidateAnswer>) {
    setAnswers((prev) => prev.map((a, j) => (j === i ? { ...a, ...next } : a)));
  }

  function check() {
    const g = gradePredict(table, query, answers);
    setGrade(g);
    trackEvent("practice_checked", { kind: "group-predict", correct: g.correct });
  }

  function retry() {
    setGrade(null);
    setWatching(false);
  }

  const right = grade ? grade.groups.filter((g) => g === "correct" || g === "neutral").length : 0;

  return (
    <section aria-label={t(locale, "practice.predict")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <Header kind="practice.predict" task={task} locale={locale} />
      <SqlBlock lines={sqlLines} active={null} />
      <p className="text-sm text-fg-muted">
        {t(locale, choose ? "gp.predict.instructionsChoose" : "gp.predict.instructions")}
      </p>

      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-surface-2 text-fg-muted">
            <tr className="h-10">
              {choose && (
                <th scope="col" className="px-2 font-medium whitespace-nowrap">
                  {t(locale, "gp.inResult")}
                </th>
              )}
              <th scope="col" className="px-2 font-mono font-medium whitespace-nowrap sm:px-3">
                {query.groupBy ?? t(locale, "gp.group")}
              </th>
              {query.aggregates.map((a, ai) => (
                <th key={ai} scope="col" className="px-2 font-mono font-medium whitespace-nowrap sm:px-3">
                  {aggLabel(a)}
                </th>
              ))}
              <th scope="col" className="w-8 px-2">
                <span className="sr-only">{t(locale, "gp.statusColumn")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((c, i) => {
              const ans = answers[i];
              const verdict = grade?.groups[i];
              const mark = verdict && verdict !== "neutral" ? VERDICT[verdict] : null;
              const label = groupLabel(c.key);
              const active = !choose || ans.included;
              return (
                <tr key={i} className={`border-t border-line ${mark ? mark.row : ""}`}>
                  {choose && (
                    <td className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={ans.included}
                        disabled={!!grade}
                        onChange={(e) => update(i, { included: e.target.checked })}
                        aria-label={t(locale, "gp.include", { group: label })}
                        className={`h-4 w-4 accent-accent ${focusRing}`}
                      />
                    </td>
                  )}
                  <th scope="row" className="px-2 py-2 font-medium whitespace-nowrap text-fg sm:px-3">
                    {query.groupBy !== null && c.key === null ? <CellValue value={null} /> : label}
                  </th>
                  {query.aggregates.map((a, ai) => {
                    const v = grade?.values[i][ai];
                    const expected = grade?.expected[i]?.[ai];
                    return (
                      <td key={ai} className="px-2 py-2 align-top sm:px-3">
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={ans.values[ai]}
                          disabled={!!grade || !active}
                          onChange={(e) =>
                            update(i, { values: ans.values.map((x, k) => (k === ai ? e.target.value : x)) })
                          }
                          aria-label={t(locale, "gp.valueLabel", { agg: aggLabel(a), group: label })}
                          className={`h-9 w-24 rounded-lg border bg-surface px-2 font-mono text-sm text-fg disabled:opacity-60 ${focusRing} ${
                            v === "wrong" ? "border-kept" : v === "correct" ? "border-matched" : "border-line"
                          }`}
                        />
                        {v === "wrong" && expected !== undefined && (
                          <p className="mt-1 font-mono text-xs text-fg-muted">
                            {t(locale, "gp.answer", { value: formatCell(expected) })}
                          </p>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-2 py-2 text-right">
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
          <div className={`rounded-xl p-4 ${grade.correct ? "bg-accent-soft ring-1 ring-accent" : "bg-surface-2"}`}>
            <p className="font-semibold text-fg">
              <span aria-hidden>{grade.correct ? "✓ " : "✗ "}</span>
              {t(locale, grade.correct ? "practice.correct" : "practice.notYet")}
            </p>
            <p className="mt-1 text-sm text-fg-muted">
              {grade.correct ? t(locale, "gp.correctBody") : t(locale, "gp.summary", { right, total: candidates.length })}
            </p>
            {!grade.correct && (
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-fg-muted">
                {(Object.keys(VERDICT) as (keyof typeof VERDICT)[])
                  .filter((v) => choose || (v !== "missed" && v !== "extra"))
                  .map((v) => (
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

      {watching && <GroupBy locale={locale} table={table} query={query} />}
    </section>
  );
}

// ---------------------------------------------------------------- build

type BuildProps = Omit<GroupPracticeProps, "mode" | "dataset" | "table" | "solution"> & { solution: GroupQuery; table: Table };

const DEFAULT_START: GroupQuery = { groupBy: null, aggregates: [{ fn: "COUNT", column: "*" }] };

function Build({ locale, task, solution, start = DEFAULT_START, controls = ["groupBy", "aggregate"], hint, table }: BuildProps) {
  const [query, setQuery] = useState<GroupQuery>(start);
  const [grade, setGrade] = useState<BuildGrade | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showRun, setShowRun] = useState(false);

  const sqlLines = useMemo(() => generateSqlLines(table, query), [table, query]);
  const solutionLines = useMemo(() => generateSqlLines(table, solution), [table, solution]);
  const result = useMemo(() => (grade ? computeGroupResult(table, query) : null), [grade, table, query]);
  const queryKey = sqlLines.map((l) => l.text).join(" ");

  function change(next: GroupQuery) {
    setQuery(next);
    setGrade(null); // the old verdict no longer applies
    setShowRun(false);
  }

  function check() {
    const g = gradeBuild(table, query, solution);
    setGrade(g);
    trackEvent("practice_checked", { kind: "group-build", correct: g.correct });
  }

  return (
    <section aria-label={t(locale, "practice.build")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <Header kind="practice.build" task={task} locale={locale} />

      <GroupControls table={table} query={query} controls={controls} onChange={change} locale={locale} />

      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "gb.sql")}</h4>
        <SqlBlock lines={sqlLines} active={null} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={check} className={buttonPrimary}>
          {t(locale, "practice.runCheck")}
        </button>
        {hint && (
          <button type="button" aria-expanded={showHint} onClick={() => setShowHint((v) => !v)} className={buttonSecondary}>
            {t(locale, showHint ? "practice.hideHint" : "practice.hint")}
          </button>
        )}
        <button type="button" aria-expanded={showSolution} onClick={() => setShowSolution((v) => !v)} className={buttonSecondary}>
          {t(locale, showSolution ? "practice.hideSolution" : "practice.showSolution")}
        </button>
      </div>

      {hint && showHint && (
        <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm leading-6 text-fg">{getLocalized(hint, locale)}</p>
      )}
      {showSolution && (
        <div>
          <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "practice.solution")}</h4>
          <SqlBlock lines={solutionLines} active={null} />
        </div>
      )}

      <div aria-live="polite">{grade && <BuildFeedback grade={grade} locale={locale} />}</div>

      {grade && result && (
        <>
          <div>
            <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "practice.yourResult")}</h4>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-surface-2 text-fg-muted">
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c} scope="col" className="px-2 py-2 font-mono font-medium whitespace-nowrap sm:px-3">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, ri) => (
                    <tr key={ri} className="border-t border-line">
                      {row.map((cell, ci) => (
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
          <button type="button" aria-expanded={showRun} onClick={() => setShowRun((v) => !v)} className={buttonSecondary}>
            {t(locale, showRun ? "practice.hideRun" : "practice.seeRun")}
          </button>
          {showRun && <GroupBy key={queryKey} locale={locale} table={table} query={query} />}
        </>
      )}
    </section>
  );
}

function BuildFeedback({ grade, locale }: { grade: BuildGrade; locale: Locale }) {
  const lines: string[] = [];
  if (grade.correct) lines.push(t(locale, "practice.fb.correct"));
  if (grade.columnsWrong)
    lines.push(t(locale, "gp.fb.columns", { actual: grade.actualColumns.join(", "), expected: grade.expectedColumns.join(", ") }));
  if (!grade.columnsWrong && grade.actualCount !== grade.expectedCount)
    lines.push(t(locale, "practice.fb.rowsCount", { actual: grade.actualCount, expected: grade.expectedCount }));
  if (grade.missingRows.length) lines.push(t(locale, "practice.fb.rowsMissing", { rows: grade.missingRows.join("; ") }));
  if (grade.extraRows.length) lines.push(t(locale, "practice.fb.rowsExtra", { rows: grade.extraRows.join("; ") }));

  return (
    <div className={`rounded-xl p-4 ${grade.correct ? "bg-accent-soft ring-1 ring-accent" : "bg-surface-2"}`}>
      <p className="font-semibold text-fg">
        <span aria-hidden>{grade.correct ? "✓ " : "✗ "}</span>
        {t(locale, grade.correct ? "practice.correct" : "practice.notYet")}
      </p>
      <ul className="mt-1 space-y-1 text-sm leading-6 text-fg-muted">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
