"use client";

import { useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale, LocalizedText } from "@/types/content";
import { gradeQuery, type BuilderGrade } from "@/widgets/query-builder/logic";
import QueryPipeline, { QueryControls, SqlBlock, WorkingTable, type PipelineControl } from "@/widgets/query-pipeline";
import { DATASETS, type DatasetId } from "@/widgets/query-pipeline/data";
import { buildPipelineTrace, generateSqlLines, type Query, type Table } from "@/widgets/query-pipeline/logic";

export interface QueryBuilderProps {
  locale: Locale;
  /** What the learner must produce. */
  task: LocalizedText;
  /** A reference query: the attempt must return the same result. */
  solution: Query;
  /** Where the learner starts (default: SELECT * FROM table). */
  start?: Query;
  /** Editors to offer (default: all). */
  controls?: PipelineControl[];
  hint?: LocalizedText;
  dataset?: DatasetId;
  table?: Table;
}

const ALL_CONTROLS: PipelineControl[] = ["columns", "where", "order", "limit"];
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const buttonPrimary = `rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover motion-reduce:transition-none ${focusRing}`;
const buttonSecondary = `rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none ${focusRing}`;

export default function QueryBuilder({
  locale,
  task,
  solution,
  start = { select: "*" },
  controls = ALL_CONTROLS,
  hint,
  dataset = "employees",
  table,
}: QueryBuilderProps) {
  const data = table ?? DATASETS[dataset] ?? DATASETS.employees;
  const [query, setQuery] = useState<Query>(start);
  const [grade, setGrade] = useState<BuilderGrade | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showRun, setShowRun] = useState(false);

  const sqlLines = useMemo(() => generateSqlLines(data, query), [data, query]);
  const solutionLines = useMemo(() => generateSqlLines(data, solution), [data, solution]);
  // Only needed once the learner has checked.
  const resultFrame = useMemo(
    () => (grade ? buildPipelineTrace(data, query).frames.at(-1)! : null),
    [grade, data, query],
  );
  const queryKey = sqlLines.map((l) => l.text).join(" ");

  function change(next: Query) {
    setQuery(next);
    setGrade(null); // the old verdict no longer applies
    setShowRun(false);
  }

  function check() {
    const g = gradeQuery(data, query, solution);
    setGrade(g);
    trackEvent("practice_checked", { kind: "build", correct: g.correct });
  }

  return (
    <section aria-label={t(locale, "practice.build")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, "practice.build")}</p>
        <p className="mt-2 text-lg font-medium text-fg">{getLocalized(task, locale)}</p>
      </div>

      <QueryControls table={data} query={query} controls={controls} onChange={change} locale={locale} />

      <div>
        <h4 className="mb-2 text-xs font-medium tracking-wider text-fg-muted uppercase">{t(locale, "qp.sql")}</h4>
        <SqlBlock lines={sqlLines} activeStage="result" />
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
          <SqlBlock lines={solutionLines} activeStage="result" />
        </div>
      )}

      <div aria-live="polite">{grade && <Feedback grade={grade} locale={locale} />}</div>

      {grade && resultFrame && (
        <>
          <WorkingTable table={data} frame={resultFrame} locale={locale} reserveCutLine={false} />
          <button type="button" aria-expanded={showRun} onClick={() => setShowRun((v) => !v)} className={buttonSecondary}>
            {t(locale, showRun ? "practice.hideRun" : "practice.seeRun")}
          </button>
          {showRun && <QueryPipeline key={queryKey} locale={locale} table={data} query={query} />}
        </>
      )}
    </section>
  );
}

function Feedback({ grade, locale }: { grade: BuilderGrade; locale: Locale }) {
  const lines: string[] = [];
  if (grade.correct) lines.push(t(locale, "practice.fb.correct"));
  if (grade.missingColumns.length) lines.push(t(locale, "practice.fb.columnsMissing", { columns: grade.missingColumns.join(", ") }));
  if (grade.extraColumns.length) lines.push(t(locale, "practice.fb.columnsExtra", { columns: grade.extraColumns.join(", ") }));
  if (grade.actualCount !== grade.expectedCount)
    lines.push(t(locale, "practice.fb.rowsCount", { actual: grade.actualCount, expected: grade.expectedCount }));
  if (grade.missingRows.length) lines.push(t(locale, "practice.fb.rowsMissing", { rows: grade.missingRows.join(", ") }));
  if (grade.extraRows.length) lines.push(t(locale, "practice.fb.rowsExtra", { rows: grade.extraRows.join(", ") }));
  if (grade.orderWrong) lines.push(t(locale, "practice.fb.order"));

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
