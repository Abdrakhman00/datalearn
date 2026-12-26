// Pure result handling for the SQL editor. No React, no database.
//
// A learner's query is right when it returns the same result as the task's
// solution, run on the same database:
// - the same number of columns, compared by position (names don't matter);
// - the same rows, ignoring order — unless the task asks for an order;
// - numbers equal to 2 decimal places, so AVG(...) and ROUND(AVG(...), 2) both pass.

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
