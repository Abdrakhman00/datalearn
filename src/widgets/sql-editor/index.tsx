"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { trackEvent } from "@/lib/analytics";
import { getLocalized, t } from "@/lib/i18n";
import type { Locale, LocalizedText } from "@/types/content";
import { SEED_TABLES, type SeedTableName } from "@/widgets/sql-editor/data";
import { getDb, runSql, type RunOutcome } from "@/widgets/sql-editor/db";
import { compareResults, formatCell, rowText, type Comparison, type QueryResult } from "@/widgets/sql-editor/logic";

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

function TaskHeader({ task, locale }: { task?: LocalizedText; locale: Locale }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wider text-accent uppercase">{t(locale, "sqlx.kind")}</p>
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

function mismatchText(c: Comparison, locale: Locale): string {
  const m = c.mismatch;
  if (!m) return "";
  if (m.kind === "columns") return t(locale, "sqlx.m.columns", { expected: m.expected, got: m.got });
  if (m.kind === "rowCount") return t(locale, "sqlx.m.rowCount", { expected: m.expected, got: m.got });
  if (m.kind === "order") return t(locale, "sqlx.m.order");
  if (m.kind === "columnOrder") return t(locale, "sqlx.m.columnOrder");
  const parts: string[] = [];
  if (m.missing.length) parts.push(t(locale, "sqlx.m.missing", { row: rowText(m.missing[0]) }));
  if (m.extra.length) parts.push(t(locale, "sqlx.m.extra", { row: rowText(m.extra[0]) }));
  return parts.join(" ");
}

// ---------------------------------------------------------------- full

type Status = "idle" | "loading" | "running";

type Verdict = { kind: "checked"; comparison: Comparison } | { kind: "noResult" } | { kind: "error" };

function EditorFull({ locale, task, tables = [], solution, starter = "", ordered = false, hint, explanation }: Omit<SqlEditorProps, "variant">) {
  const editorId = useId();
  const [sql, setSql] = useState(starter);
  const [status, setStatus] = useState<Status>("idle");
  const [ready, setReady] = useState(false);
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);

  function warmUp() {
    getDb().then(
      () => setReady(true),
      () => {},
    );
  }

  async function withDb<T>(work: () => Promise<T>): Promise<T | null> {
    setLoadError(false);
    setStatus(ready ? "running" : "loading");
    try {
      await getDb();
      setReady(true);
      setStatus("running");
      return await work();
    } catch {
      setLoadError(true);
      return null;
    } finally {
      setStatus("idle");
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
    const both = await withDb(async () => ({ mine: await runSql(sql), expected: await runSql(solution) }));
    if (!both) return;
    const { mine, expected } = both;
    setOutcome(mine);
    let v: Verdict;
    if (!mine.ok) v = { kind: "error" };
    else if (!mine.result || !expected.ok || !expected.result) v = { kind: "noResult" };
    else v = { kind: "checked", comparison: compareResults(expected.result, mine.result, ordered) };
    setVerdict(v);
    trackEvent("practice_checked", { kind: "sql", correct: v.kind === "checked" && v.comparison.correct });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void run();
    }
  }

  const busy = status !== "idle";
  const correct = verdict?.kind === "checked" && verdict.comparison.correct;

  return (
    <section aria-label={t(locale, "sqlx.kind")} className="space-y-4 rounded-2xl border border-line p-4 sm:p-6">
      <TaskHeader task={task} locale={locale} />
      {tables.length > 0 && <Schema tables={tables} locale={locale} />}

      <div className="space-y-2">
        <label htmlFor={editorId} className="block text-sm text-fg-muted">
          {t(locale, "sqlx.editorLabel")}
        </label>
        <textarea
          id={editorId}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onFocus={warmUp}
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
        {status === "loading" && <p className="text-sm text-fg-muted">{t(locale, "sqlx.loading")}</p>}
        {loadError && (
          <p role="alert" className="rounded-xl bg-surface-2 p-4 text-sm text-fg">
            <span aria-hidden>✗ </span>
            {t(locale, "sqlx.loadError")}
          </p>
        )}

        {verdict && (
          <div className={`rounded-xl p-4 ${correct ? "bg-accent-soft ring-1 ring-accent" : "bg-surface-2"}`}>
            <p className="font-semibold text-fg">
              <span aria-hidden>{correct ? "✓ " : "✗ "}</span>
              {t(locale, correct ? "practice.correct" : "practice.notYet")}
            </p>
            <p className="mt-1 text-sm text-fg-muted">
              {verdict.kind === "error"
                ? t(locale, "sqlx.v.error")
                : verdict.kind === "noResult"
                  ? t(locale, "sqlx.v.noResult")
                  : correct
                    ? t(locale, "sqlx.v.correct")
                    : mismatchText(verdict.comparison, locale)}
            </p>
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
          <button type="button" onClick={() => setSql(solution)} className={buttonSecondary}>
            {t(locale, "sqlx.useSolution")}
          </button>
        </div>
      )}
    </section>
  );
}
