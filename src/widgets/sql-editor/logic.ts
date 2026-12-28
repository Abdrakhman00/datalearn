// Pure result handling for the SQL editor. No React, no database.
//
// A learner's query is right when it returns the same result as the task's
// solution, run on the same database:
// - the same number of columns, compared by position (names don't matter);
// - the same rows, ignoring order — unless the task asks for an order;
// - numbers equal to 2 decimal places, so AVG(...) and ROUND(AVG(...), 2) both pass.
//
// Check compares the results twice: on the visible tables, then on a hidden
// copy with other rows (see data.ts). checkQuery() gets the database as a
// function, so it can be tested without a browser.

export type Cell = string | number | boolean | null;

export interface QueryResult {
  columns: string[];
  rows: Cell[][];
}

export interface Field {
  name: string;
  dataTypeID: number;
}

// PostgreSQL type ids that hold numbers: int2, int4, int8, float4, float8, numeric.
const NUMERIC_TYPES = new Set([21, 23, 20, 700, 701, 1700]);

/** One value as PGlite returns it → a plain cell (numeric strings become numbers). */
export function normalizeValue(value: unknown, typeId: number): Cell {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return Number(value);
  if (NUMERIC_TYPES.has(typeId)) {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function normalizeResult(fields: Field[], rows: unknown[][]): QueryResult {
  return {
    columns: fields.map((f) => f.name),
    rows: rows.map((row) => fields.map((f, i) => normalizeValue(row[i], f.dataTypeID))),
  };
}

export function formatCell(value: Cell): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
  return String(value);
}

function cellKey(value: Cell): string {
  if (value === null) return "\u0000null";
  if (typeof value === "number") return `n:${(Math.round(value * 100) / 100).toFixed(2)}`;
  return `s:${String(value)}`;
}

const rowKey = (row: Cell[]) => row.map(cellKey).join("\u0001");

export type Mismatch =
  | { kind: "columns"; expected: number; got: number }
  | { kind: "rowCount"; expected: number; got: number }
  | { kind: "rows"; missing: Cell[][]; extra: Cell[][] }
  /** The right values, but the columns come in another order. */
  | { kind: "columnOrder" }
  | { kind: "order" };

export interface Comparison {
  correct: boolean;
  mismatch?: Mismatch;
}

/** Rows in `a` that `b` doesn't have (duplicates counted). */
function difference(a: Cell[][], b: Cell[][]): Cell[][] {
  const left = b.map(rowKey);
  return a.filter((row) => {
    const i = left.indexOf(rowKey(row));
    if (i === -1) return true;
    left.splice(i, 1);
    return false;
  });
}

export function compareResults(expected: QueryResult, got: QueryResult, ordered = false): Comparison {
  if (expected.columns.length !== got.columns.length) {
    return { correct: false, mismatch: { kind: "columns", expected: expected.columns.length, got: got.columns.length } };
  }
  const missing = difference(expected.rows, got.rows);
  const extra = difference(got.rows, expected.rows);
  if (missing.length || extra.length) {
    const sortedKey = (row: Cell[]) => row.map(cellKey).sort().join("\u0001");
    const sameBag = (rows: Cell[][]) => rows.map(sortedKey).sort().join("\u0002");
    if (expected.rows.length === got.rows.length && sameBag(expected.rows) === sameBag(got.rows)) {
      return { correct: false, mismatch: { kind: "columnOrder" } };
    }
    if (expected.rows.length !== got.rows.length && (!missing.length || !extra.length)) {
      return { correct: false, mismatch: { kind: "rowCount", expected: expected.rows.length, got: got.rows.length } };
    }
    return { correct: false, mismatch: { kind: "rows", missing, extra } };
  }
  if (ordered && expected.rows.some((row, i) => rowKey(row) !== rowKey(got.rows[i]))) {
    return { correct: false, mismatch: { kind: "order" } };
  }
  return { correct: true };
}

export function rowText(row: Cell[]): string {
  return row.map(formatCell).join(" · ");
}

// ---------------------------------------------------------------- SQL text

/** The SQL split into code (comments removed) and its 'string literals'. */
export function scanSql(sql: string): { code: string; literals: string[] } {
  let code = "";
  const literals: string[] = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (c === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
    } else if (c === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end === -1 ? sql.length : end + 2;
      code += " ";
    } else if (c === "'") {
      let value = "";
      i++;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") {
          value += "'";
          i += 2;
        } else if (sql[i] === "'") {
          i++;
          break;
        } else {
          value += sql[i++];
        }
      }
      literals.push(value);
      code += "''";
    } else {
      code += c;
      i++;
    }
  }
  return { code, literals };
}

/** The blank learners fill in: WHERE salary ___ 5000. */
export const GAP = "___";

// ---------------------------------------------------------------- check

export type Dataset = "visible" | "hidden";

export type RunOutcome =
  | { ok: true; result: QueryResult }
  | { ok: false; error: string }
  /** The SQL ran but returned no rows-and-columns (e.g. only CREATE or UPDATE). */
  | { ok: true; result: null };

/** Runs SQL on the visible or the hidden tables. */
export type Runner = (sql: string, dataset: Dataset) => Promise<RunOutcome>;

/**
 * One specific reason a query is wrong. Only produced when the cause is
 * certain, and never shows any part of the solution.
 */
export type Hint =
  /** The starter's ___ is still in the query. */
  | { kind: "gap" }
  /** A text value that exists in the data, but with other letter case. */
  | { kind: "case"; wrote: string; actual: string }
  /** = NULL or <> NULL, which is never true. */
  | { kind: "nullCompare"; negated: boolean }
  /** The right rows, some of them repeated: the JOIN multiplied rows. */
  | { kind: "duplicates" };

export type CheckVerdict =
  | { kind: "correct" }
  | { kind: "error"; hint?: Hint }
  | { kind: "noResult" }
  | { kind: "wrong"; expectedRows: number; gotRows: number; mismatch: Mismatch; hint?: Hint }
  /** Right on the visible tables, wrong on the hidden ones. */
  | { kind: "hidden" };

export interface CheckTask {
  solution: string;
  ordered?: boolean;
  /** Text values learners can see in the tables (for the letter-case hint). */
  textValues?: readonly string[];
}

export interface CheckResult {
  verdict: CheckVerdict;
  /** The learner's query on the visible tables, to show its result or error. */
  outcome: RunOutcome;
}

function nullCompare(code: string): Hint | undefined {
  // `x = NULL`, `x <> NULL`, `x != NULL` (but not <= / >=), or NULL first.
  const m = /(<>|!=|[^<>!]=|^=)\s*NULL\b/i.exec(code) ?? /\bNULL\s*(<>|!=|=)/i.exec(code);
  if (!m) return undefined;
  return { kind: "nullCompare", negated: m[1] === "<>" || m[1] === "!=" };
}

function caseHint(sql: string, textValues: readonly string[]): Hint | undefined {
  const { code, literals } = scanSql(sql);
  // The learner may compare case-insensitively on purpose.
  if (/\b(ILIKE|LOWER|UPPER|INITCAP)\b/i.test(code)) return undefined;
  const exact = new Set(textValues);
  for (const wrote of literals) {
    if (exact.has(wrote)) continue;
    const actual = textValues.find((v) => v.toLowerCase() === wrote.toLowerCase());
    if (actual) return { kind: "case", wrote, actual };
  }
  return undefined;
}

function duplicatesHint(sql: string, expected: QueryResult, got: QueryResult): Hint | undefined {
  if (!/\bJOIN\b/i.test(scanSql(sql).code) || got.rows.length <= expected.rows.length) return undefined;
  const want = new Set(expected.rows.map(rowKey));
  const have = new Set(got.rows.map(rowKey));
  // Exactly the right distinct rows, just more of them.
  if (want.size !== have.size || [...have].some((k) => !want.has(k))) return undefined;
  return { kind: "duplicates" };
}

/** The most useful certain hint for a wrong (but running) query. */
export function findHint(sql: string, expected: QueryResult, got: QueryResult, textValues: readonly string[] = []): Hint | undefined {
  const { code } = scanSql(sql);
  if (code.includes(GAP)) return { kind: "gap" };
  return nullCompare(code) ?? caseHint(sql, textValues) ?? duplicatesHint(sql, expected, got);
}

/** Runs the learner's query and the solution on both datasets and compares. */
export async function checkQuery(run: Runner, sql: string, task: CheckTask): Promise<CheckResult> {
  const ordered = task.ordered ?? false;
  const outcome = await run(sql, "visible");
  if (!outcome.ok) {
    return { outcome, verdict: { kind: "error", hint: scanSql(sql).code.includes(GAP) ? { kind: "gap" } : undefined } };
  }
  const expected = await run(task.solution, "visible");
  if (!outcome.result || !expected.ok || !expected.result) return { outcome, verdict: { kind: "noResult" } };

  const visible = compareResults(expected.result, outcome.result, ordered);
  if (!visible.correct && visible.mismatch) {
    const hint = visible.mismatch.kind === "columns" ? undefined : findHint(sql, expected.result, outcome.result, task.textValues);
    return {
      outcome,
      verdict: { kind: "wrong", expectedRows: expected.result.rows.length, gotRows: outcome.result.rows.length, mismatch: visible.mismatch, hint },
    };
  }

  const expectedHidden = await run(task.solution, "hidden");
  // A solution that can't run on the hidden tables is a content bug: don't blame the learner.
  if (!expectedHidden.ok || !expectedHidden.result) return { outcome, verdict: { kind: "correct" } };
  const mineHidden = await run(sql, "hidden");
  const passes = mineHidden.ok && mineHidden.result && compareResults(expectedHidden.result, mineHidden.result, ordered).correct;
  return { outcome, verdict: passes ? { kind: "correct" } : { kind: "hidden" } };
}

// ---------------------------------------------------------------- saving

/** A stable id for a task, so a solved task can be found again after reload. */
export function taskKey(task: string, solution: string): string {
  let h = 0x811c9dc5;
  const s = `${task}\n${solution}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `sql-${(h >>> 0).toString(36)}`;
}
