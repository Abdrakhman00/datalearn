"use client";

import { CircleCheck, Database } from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t } from "@/lib/i18n";
import { saveSolvedSql, useSolvedSql } from "@/lib/progress";
import type { Locale, LocalizedText } from "@/types/content";
import { SEED_TABLES, VISIBLE_TEXT_VALUES, type SeedTableName } from "@/widgets/sql-editor/data";
import { getDb, getDbStatus, preloadDb, runSql, subscribeDbStatus, type DbStatus, type RunOutcome } from "@/widgets/sql-editor/db";
import { checkQuery, formatCell, rowText, taskKey, type CheckVerdict, type Hint, type QueryResult } from "@/widgets/sql-editor/logic";

export interface SqlEditorProps {
  locale: Locale;
  task?: LocalizedText;
  /** Tables shown in the schema panel (every table exists in the database). */
  tables?: SeedTableName[];
  /** A correct query; the learner's result is compared with its result. */
  solution: string;
  /** Initial editor text. */
  starter?: string;
  /** Does row order matter? (Only when the task asks for an order.) */
  ordered?: boolean;
  hint?: LocalizedText;
  /** Shown with the solution. */
  explanation?: LocalizedText;
  /**
   * "full" (default): editor backed by a real PostgreSQL in the browser.
   * "preview": the task and its solution, read-only, no database.
   */
  variant?: "full" | "preview";
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const buttonPrimary = `rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60 motion-reduce:transition-none ${focusRing}`;
const buttonSecondary = `rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent disabled:opacity-60 motion-reduce:transition-none ${focusRing}`;

const MAX_ROWS = 50;

const KEYWORD_SPLIT =
  /\b(WITH|SELECT|DISTINCT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|JOIN|LEFT JOIN|INNER JOIN|ON|AS|AND|OR|NOT|IN|EXISTS|IS NULL|IS NOT NULL|DESC|ASC|OVER|PARTITION BY|COUNT|SUM|AVG|MIN|MAX|ROUND)\b/;

function SqlText({ sql }: { sql: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-line bg-code py-3 text-sm leading-7 text-code-fg">
      <code className="block font-mono">
        {sql.split("\n").map((line, li) => (
          <span key={li} className="block px-4 whitespace-pre">
            {line.split(KEYWORD_SPLIT).map((part, i) =>
              i % 2 === 1 ? (
                <span key={i} className="font-semibold text-code-keyword">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </span>
        ))}
      </code>
    </pre>
  );
}

export default function SqlEditor({ variant = "full", ...props }: SqlEditorProps) {
  return variant === "preview" ? <EditorPreview {...props} /> : <EditorFull {...props} />;
}

function TaskHeader({ task, locale, solved = false }: { task?: LocalizedText; locale: Locale; solved?: boolean }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, "sqlx.kind")}</p>
        {solved && (
          <p className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-fg">
            <CircleCheck aria-hidden className="size-3.5 text-accent" />
            {t(locale, "sqlx.solved")}
          </p>
        )}
      </div>
      {task && <p className="mt-2 text-lg font-medium text-fg">{getLocalized(task, locale)}</p>}
    </div>
  );
}

function EditorPreview({ locale, task, solution }: Omit<SqlEditorProps, "variant">) {
  return (
    <section aria-label={t(locale, "sqlx.kind")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <TaskHeader task={task} locale={locale} />
      <SqlText sql={solution} />
    </section>
  );
}

// ---------------------------------------------------------------- schema

function Schema({ tables, locale }: { tables: SeedTableName[]; locale: Locale }) {
  const [open, setOpen] = useState<string | null>(null);
  const shown = SEED_TABLES.filter((s) => tables.includes(s.name as SeedTableName));
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-2">
        {shown.map((s) => (
          <li key={s.name}>
            <button
              type="button"
              aria-expanded={open === s.name}
              onClick={() => setOpen((o) => (o === s.name ? null : s.name))}
              className={`rounded-lg border px-3 py-1.5 text-left font-mono text-xs transition-colors motion-reduce:transition-none ${focusRing} ${
                open === s.name ? "border-accent bg-accent-soft text-fg" : "border-line text-fg-muted hover:border-accent"
              }`}
            >
              <span className="font-semibold text-fg">{s.name}</span> ({s.columns.map((c) => c.name).join(", ")})
            </button>
          </li>
        ))}
      </ul>
      {shown
        .filter((s) => s.name === open)
        .map((s) => (
          <div key={s.name} className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full font-mono text-xs">
              <caption className="sr-only">{t(locale, "sqlx.tableData", { name: s.name })}</caption>
              <thead className="bg-surface-2 text-fg-muted">
                <tr>
                  {s.columns.map((c) => (
                    <th key={c.name} scope="col" className="px-3 py-2 text-left font-medium whitespace-nowrap">
                      {c.name} <span className="font-normal opacity-70">{c.type.toLowerCase()}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    {s.columns.map((c) => (
                      <td key={c.name} className={`px-3 py-1.5 whitespace-nowrap ${r[c.name] === null ? "text-fg-muted italic" : "text-fg"}`}>
                        {formatCell(r[c.name])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </div>
  );
}

// ---------------------------------------------------------------- result

function ResultTable({ result, locale }: { result: QueryResult; locale: Locale }) {
  const rows = result.rows.slice(0, MAX_ROWS);
  return (
    <div className="space-y-2">
      <p className="text-xs text-fg-muted">
        {t(locale, result.rows.length === 1 ? "sqlx.rowCount.one" : "sqlx.rowCount", { count: result.rows.length })}
        {result.rows.length > MAX_ROWS && ` · ${t(locale, "sqlx.truncated", { max: MAX_ROWS })}`}
      </p>
      {result.columns.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full font-mono text-sm">
            <caption className="sr-only">{t(locale, "sqlx.result")}</caption>
            <thead className="bg-surface-2 text-fg-muted">
              <tr>
                {result.columns.map((c, i) => (
                  <th key={i} scope="col" className="px-3 py-2 text-left font-medium whitespace-nowrap">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-line">
                  {row.map((cell, j) => (
                    <td key={j} className={`px-3 py-1.5 whitespace-nowrap ${cell === null ? "text-fg-muted italic" : "text-fg"}`}>
                      {formatCell(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- feedback

function hintText(hint: Hint, locale: Locale): string {
  if (hint.kind === "gap") return t(locale, "sqlx.h.gap");
  if (hint.kind === "case") return t(locale, "sqlx.h.case", { wrote: hint.wrote, actual: hint.actual });
  if (hint.kind === "nullCompare") return t(locale, hint.negated ? "sqlx.h.notNull" : "sqlx.h.isNull");
  return t(locale, "sqlx.h.duplicates");
}

/** Up to two lines: the row count, then one specific reason. */
function feedbackLines(v: CheckVerdict, locale: Locale): string[] {
  if (v.kind === "correct") return [t(locale, "sqlx.v.correct")];
  if (v.kind === "hidden") return [t(locale, "sqlx.v.hidden")];
  if (v.kind === "noResult") return [t(locale, "sqlx.v.noResult")];
  if (v.kind === "error") return [t(locale, "sqlx.v.error"), ...(v.hint ? [hintText(v.hint, locale)] : [])];

  const count =
    v.expectedRows === v.gotRows
      ? t(locale, v.gotRows === 1 ? "sqlx.m.sameCount.one" : "sqlx.m.sameCount", { count: v.gotRows })
      : t(locale, "sqlx.m.rowCount", { expected: v.expectedRows, got: v.gotRows });
  const m = v.mismatch;
  let detail = "";
  if (m.kind === "columns") detail = t(locale, "sqlx.m.columns", { expected: m.expected, got: m.got });
  else if (v.hint) detail = hintText(v.hint, locale);
  else if (m.kind === "order") detail = t(locale, "sqlx.m.order");
  else if (m.kind === "columnOrder") detail = t(locale, "sqlx.m.columnOrder");
  else if (m.kind === "rows") {
    const parts: string[] = [];
    if (m.missing.length) parts.push(t(locale, "sqlx.m.missing", { row: rowText(m.missing[0]) }));
    if (m.extra.length) parts.push(t(locale, "sqlx.m.extra", { row: rowText(m.extra[0]) }));
    detail = parts.join(" ");
  }
  return detail ? [count, detail] : [count];
}

/** Loading / failure of the shared database, with a retry. */
function DbState({ status, locale }: { status: DbStatus; locale: Locale }) {
  if (status === "loading") {
    return (
      <p className="flex items-start gap-2 text-sm text-fg-muted">
        <Database aria-hidden className="mt-0.5 size-4 shrink-0" />
        {t(locale, "sqlx.loading")}
      </p>
    );
  }
  if (status !== "error") return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-2 p-4">
      <p className="text-sm text-fg">
        <span aria-hidden>✗ </span>
        {t(locale, "sqlx.loadError")}
      </p>
      <button type="button" onClick={() => void getDb().catch(() => {})} className={buttonSecondary}>
        {t(locale, "sqlx.retry")}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- full

const SERVER_STATUS = (): DbStatus => "idle";

function EditorFull({ locale, task, tables = [], solution, starter = "", ordered = false, hint, explanation }: Omit<SqlEditorProps, "variant">) {
  const editorId = useId();
  const key = taskKey(task?.en ?? "", solution);
  const saved = useSolvedSql(key);
  const [draft, setDraft] = useState<string | null>(null);
  // Before any edit: the query that solved the task last time, else the starter.
  const sql = draft ?? saved ?? starter;
  const dbStatus = useSyncExternalStore(subscribeDbStatus, getDbStatus, SERVER_STATUS);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [verdict, setVerdict] = useState<CheckVerdict | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);

  // Start downloading PostgreSQL once the page is idle, so the first Run is fast.
  useEffect(() => preloadDb(), []);

  /** Runs work against the database; null if the database couldn't start (DbState shows it). */
  async function withDb<T>(work: () => Promise<T>): Promise<T | null> {
    setBusy(true);
    try {
      await getDb();
      return await work();
    } catch {
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function run() {
    if (!sql.trim()) return;
    const result = await withDb(() => runSql(sql));
    if (!result) return;
    setOutcome(result);
    setVerdict(null);
    trackEvent("sql_run", { ok: result.ok });
  }

  async function check() {
    if (!sql.trim()) return;
    const checked = await withDb(() => checkQuery(runSql, sql, { solution, ordered, textValues: VISIBLE_TEXT_VALUES }));
    if (!checked) return;
    setOutcome(checked.outcome);
    setVerdict(checked.verdict);
    const correct = checked.verdict.kind === "correct";
    if (correct) saveSolvedSql(key, sql);
    trackEvent("practice_checked", { kind: "sql", correct, hidden: checked.verdict.kind === "hidden" });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void run();
    }
  }

  const correct = verdict?.kind === "correct";

  return (
    <section aria-label={t(locale, "sqlx.kind")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <TaskHeader task={task} locale={locale} solved={saved !== null} />
      {tables.length > 0 && <Schema tables={tables} locale={locale} />}

      <div className="space-y-2">
        <label htmlFor={editorId} className="block text-sm text-fg-muted">
          {t(locale, "sqlx.editorLabel")}
        </label>
        <textarea
          id={editorId}
          value={sql}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => void getDb().catch(() => {})}
          onKeyDown={onKeyDown}
          rows={Math.max(5, sql.split("\n").length + 1)}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          placeholder="SELECT ..."
          className={`block w-full resize-y rounded-xl border border-line bg-code px-4 py-3 font-mono text-sm leading-7 text-code-fg placeholder:text-fg-muted ${focusRing}`}
        />
        <p className="text-xs text-fg-muted">{t(locale, "sqlx.shortcut")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void run()} disabled={busy || !sql.trim()} className={buttonSecondary}>
          {t(locale, "sqlx.run")}
        </button>
        <button type="button" onClick={() => void check()} disabled={busy || !sql.trim()} className={buttonPrimary}>
          {t(locale, "practice.check")}
        </button>
        {hint && (
          <button type="button" aria-expanded={hintOpen} onClick={() => setHintOpen((v) => !v)} className={buttonSecondary}>
            {t(locale, hintOpen ? "practice.hideHint" : "practice.hint")}
          </button>
        )}
        <button type="button" aria-expanded={solutionOpen} onClick={() => setSolutionOpen((v) => !v)} className={buttonSecondary}>
          {t(locale, solutionOpen ? "sqlx.hideSolution" : "sqlx.showSolution")}
        </button>
      </div>

      {hintOpen && hint && <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm leading-6 text-fg">{getLocalized(hint, locale)}</p>}

      <div aria-live="polite" className="space-y-3">
        <DbState status={dbStatus} locale={locale} />

        {verdict && (
          <div className={`rounded-xl p-4 ${correct ? "bg-accent-soft ring-1 ring-accent" : "bg-surface-2"}`}>
            <p className="font-semibold text-fg">
              <span aria-hidden>{correct ? "✓ " : "✗ "}</span>
              {t(locale, correct ? "practice.correct" : "practice.notYet")}
            </p>
            {feedbackLines(verdict, locale).map((line, i) => (
              <p key={i} className="mt-1 text-sm text-fg-muted">
                {line}
              </p>
            ))}
          </div>
        )}

        {outcome && !outcome.ok && (
          <div role="alert" className="rounded-xl border border-line bg-surface-2 p-4">
            <p className="text-sm font-semibold text-fg">
              <span aria-hidden>✗ </span>
              {t(locale, "sqlx.error")}
            </p>
            <p className="mt-1 font-mono text-sm break-words text-fg-muted">{outcome.error}</p>
          </div>
        )}
        {outcome?.ok && outcome.result && <ResultTable result={outcome.result} locale={locale} />}
        {outcome?.ok && !outcome.result && <p className="text-sm text-fg-muted">{t(locale, "sqlx.noRows")}</p>}
      </div>

      {solutionOpen && (
        <div className="space-y-3 rounded-xl border border-dashed border-line-strong p-4">
          <p className="text-sm font-semibold text-fg">{t(locale, "sqlx.solution")}</p>
          <SqlText sql={solution} />
          {explanation && <p className="text-sm leading-6 text-fg-muted">{getLocalized(explanation, locale)}</p>}
          <button type="button" onClick={() => setDraft(solution)} className={buttonSecondary}>
            {t(locale, "sqlx.useSolution")}
          </button>
        </div>
      )}
    </section>
  );
}
