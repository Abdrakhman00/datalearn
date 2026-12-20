// Pure logic for the query-pipeline widget. No React, no side effects.
//
// Runs a single-table query (SELECT … FROM … WHERE … ORDER BY … LIMIT) the way
// a teacher explains it: clause by clause, in SQL's logical order
//   FROM → WHERE → SELECT → ORDER BY → LIMIT
// and records one frame per step. The final frame equals runQuery().
//
// Semantics follow PostgreSQL where it matters for beginners:
// - comparisons with NULL are "unknown" (three-valued logic); WHERE keeps
//   only rows whose condition is TRUE;
// - ORDER BY puts NULLs last for ASC and first for DESC;
// - the sort is stable (ties keep their table order), so the trace is
//   deterministic. Real databases don't promise this: say so in lessons.

import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import type { Trace } from "@/widgets/_shared/types";

// ---------------------------------------------------------------- types

export type Cell = string | number | null;
export type Row = Record<string, Cell>;

export interface Table {
  /** Table name as used in SQL, e.g. "employees". */
  name: string;
  columns: string[];
  rows: Row[];
  /** Human-friendly column for narration ("Alice"). Defaults to the second column. */
  labelColumn?: string;
}

export type Operator = "=" | "<>" | ">" | ">=" | "<" | "<=" | "IS NULL" | "IS NOT NULL";
export const OPERATORS: readonly Operator[] = ["=", "<>", ">", ">=", "<", "<=", "IS NULL", "IS NOT NULL"];
/** Operators offered for text columns. */
export const TEXT_OPERATORS: readonly Operator[] = ["=", "<>", "IS NULL", "IS NOT NULL"];

/** IS NULL / IS NOT NULL take no value. */
export function isNullOperator(op: Operator): op is "IS NULL" | "IS NOT NULL" {
  return op === "IS NULL" || op === "IS NOT NULL";
}

export interface Condition {
  column: string;
  op: Operator;
  /** Ignored by IS NULL / IS NOT NULL. null = the literal NULL (always "unknown"). */
  value: string | number | null;
}

export type Combine = "AND" | "OR";

export interface Where {
  /** One or more conditions, joined by `combine` (default AND). */
  conditions: Condition[];
  combine?: Combine;
}

export type Direction = "ASC" | "DESC";

export interface OrderKey {
  column: string;
  dir: Direction;
}

export interface Query {
  /** "*" or a list of columns, in output order. */
  select: "*" | string[];
  where?: Where;
  orderBy?: OrderKey[];
  limit?: number;
}

/** SQL's three-valued logic: true, false, or unknown (null). */
export type Truth = boolean | null;

export type Stage = "from" | "where" | "select" | "order" | "limit" | "result";

export type RowState =
  | "idle" // nothing to say about this row in this frame
  | "active" // being looked at right now
  | "kept" // passed WHERE
  | "removed" // failed WHERE
  | "cut"; // dropped by LIMIT

export interface FrameRow {
  /** Index in the source table. */
  id: number;
  state: RowState;
  /** Position given by ORDER BY (1-based), once the row has been placed. */
  rank: number | null;
}

export interface CheckPart {
  column: string;
  op: Operator;
  left: Cell;
  right: Cell;
  result: Truth;
}

/** WHERE evaluated for one row. */
export interface RowCheck {
  rowId: number;
  parts: CheckPart[];
  combine: Combine;
  result: Truth;
}

export interface NarrationPart {
  key: TranslationKey;
  vars?: Record<string, string | number>;
}

export interface PipelineFrame {
  stage: Stage;
  /** Rows to show, in display order. */
  rows: FrameRow[];
  /** Columns to show, in display order. */
  columns: string[];
  /** Shown columns that SELECT does not keep (rendered faded). */
  droppedColumns: string[];
  /** ORDER BY columns (rendered with a sort arrow). */
  sortKeys: OrderKey[];
  check: RowCheck | null;
  /** Draw the LIMIT cut line after this many rows, or null. */
  cutAfter: number | null;
  narration: NarrationPart[];
}

export interface QueryResult {
  columns: string[];
  /** Source-table index of each result row. */
  rowIds: number[];
  rows: Cell[][];
}

// ---------------------------------------------------------------- helpers

export function formatCell(value: Cell | undefined): string {
  return value === null || value === undefined ? "NULL" : String(value);
}

/** A literal as written in SQL: 'text' or 42. */
export function sqlLiteral(value: Cell): string {
  if (value === null) return "NULL";
  return typeof value === "number" ? String(value) : `'${value.replace(/'/g, "''")}'`;
}

/** "number" if every non-NULL value in the column is a number. */
export function columnKind(table: Table, column: string): "number" | "text" {
  const values = table.rows.map((r) => r[column]).filter((v) => v !== null && v !== undefined);
  return values.length > 0 && values.every((v) => typeof v === "number") ? "number" : "text";
}

/** Distinct non-NULL values of a column, in first-seen order. */
export function distinctValues(table: Table, column: string): Cell[] {
  const seen = new Set<Cell>();
  for (const row of table.rows) {
    const v = row[column] ?? null;
    if (v !== null) seen.add(v);
  }
  return [...seen];
}

export function selectedColumns(table: Table, query: Query): string[] {
  return query.select === "*" ? [...table.columns] : [...query.select];
}

function labelOf(table: Table, row: Row): string {
  return formatCell(row[table.labelColumn ?? table.columns[1] ?? table.columns[0]]);
}

export function conditionSql(c: Condition): string {
  return isNullOperator(c.op) ? `${c.column} ${c.op}` : `${c.column} ${c.op} ${sqlLiteral(c.value)}`;
}

export function whereSql(where: Where): string {
  return where.conditions.map(conditionSql).join(` ${where.combine ?? "AND"} `);
}

export function orderSql(keys: OrderKey[]): string {
  return keys.map((k) => `${k.column} ${k.dir}`).join(", ");
}

export function narrationText(parts: NarrationPart[], locale: Locale): string {
  return parts.map((p) => t(locale, p.key, p.vars)).join(" ");
}

// ---------------------------------------------------------------- semantics

export function compareValues(left: Cell, op: Operator, right: Cell): Truth {
  // IS [NOT] NULL is the only test that gives a plain yes/no for NULL.
  if (op === "IS NULL") return left === null;
  if (op === "IS NOT NULL") return left !== null;
  if (left === null || right === null) return null;
  // Mixed types (e.g. a typo'd number on a text column): compare as text.
  const [a, b] =
    typeof left === typeof right ? [left, right] : [String(left), String(right)];
  switch (op) {
    case "=":
      return a === b;
    case "<>":
      return a !== b;
    case ">":
      return a > b;
    case ">=":
      return a >= b;
    case "<":
      return a < b;
    case "<=":
      return a <= b;
  }
  return null;
}

export function combineTruth(values: Truth[], combine: Combine): Truth {
  if (combine === "AND") {
    if (values.includes(false)) return false;
    return values.includes(null) ? null : true;
  }
  if (values.includes(true)) return true;
  return values.includes(null) ? null : false;
}

export function checkRow(row: Row, rowId: number, where: Where): RowCheck {
  const combine = where.combine ?? "AND";
  const parts = where.conditions.map((c) => {
    const left = row[c.column] ?? null;
    return { column: c.column, op: c.op, left, right: c.value, result: compareValues(left, c.op, c.value) };
  });
  return { rowId, parts, combine, result: combineTruth(parts.map((p) => p.result), combine) };
}

/** Negative if row a comes before row b. NULLs last for ASC, first for DESC. */
function compareRows(a: Row, b: Row, keys: OrderKey[]): number {
  for (const { column, dir } of keys) {
    const x = a[column] ?? null;
    const y = b[column] ?? null;
    if (x === y) continue;
    // NULL behaves as larger than any value (PostgreSQL default).
    let cmp: number;
    if (x === null) cmp = 1;
    else if (y === null) cmp = -1;
    else cmp = x < y ? -1 : x > y ? 1 : 0;
    if (cmp !== 0) return dir === "ASC" ? cmp : -cmp;
  }
  return 0;
}

// ---------------------------------------------------------------- result

/** The correct result, computed directly (no trace). */
export function runQuery(table: Table, query: Query): QueryResult {
  let ids = table.rows.map((_, i) => i);
  if (query.where && query.where.conditions.length > 0) {
    const where = query.where;
    ids = ids.filter((i) => checkRow(table.rows[i], i, where).result === true);
  }
  if (query.orderBy?.length) {
    const keys = query.orderBy;
    ids = [...ids].sort((a, b) => compareRows(table.rows[a], table.rows[b], keys)); // stable
  }
  if (query.limit !== undefined) ids = ids.slice(0, Math.max(0, query.limit));
  const columns = selectedColumns(table, query);
  return { columns, rowIds: ids, rows: ids.map((i) => columns.map((c) => table.rows[i][c] ?? null)) };
}

// ---------------------------------------------------------------- trace

const YES_NO = (v: Truth): TranslationKey =>
  v === true ? "qp.word.yes" : v === false ? "qp.word.no" : "qp.word.unknown";

/** How a sort key orders rows, e.g. "from the largest salary to the smallest". */
function sortHowKey(table: Table, key: OrderKey): TranslationKey {
  const kind = columnKind(table, key.column);
  if (kind === "number") return key.dir === "ASC" ? "qp.how.asc.number" : "qp.how.desc.number";
  return key.dir === "ASC" ? "qp.how.asc.text" : "qp.how.desc.text";
}

export function buildPipelineTrace(table: Table, query: Query): Trace<PipelineFrame> {
  const frames: PipelineFrame[] = [];
  const where = query.where && query.where.conditions.length > 0 ? query.where : null;
  const orderBy = query.orderBy?.length ? query.orderBy : null;
  const selected = selectedColumns(table, query);
  const dropped = table.columns.filter((c) => !selected.includes(c));
  const total = table.rows.length;
  const n = (key: TranslationKey, vars: Record<string, string | number> = {}): NarrationPart => ({
    key,
    vars: { table: table.name, ...vars },
  });
  const idle = (ids: number[]): FrameRow[] => ids.map((id) => ({ id, state: "idle", rank: null }));

  // What the table looks like between steps.
  let ids = table.rows.map((_, i) => i);
  let columns = [...table.columns];
  let droppedShown: string[] = [];

  const push = (
    stage: Stage,
    rows: FrameRow[],
    narration: NarrationPart[],
    extra: Partial<Pick<PipelineFrame, "check" | "cutAfter" | "sortKeys" | "droppedColumns">> = {},
  ) =>
    frames.push({
      stage,
      rows,
      columns: [...columns],
      droppedColumns: extra.droppedColumns ?? [...droppedShown],
      sortKeys: extra.sortKeys ?? [],
      check: extra.check ?? null,
      cutAfter: extra.cutAfter ?? null,
      narration,
    });

  // FROM
  push("from", idle(ids), [n("qp.narr.from", { count: total })]);

  // WHERE: one frame per row, then a summary that removes the failed rows.
  if (where) {
    const condition = whereSql(where);
    push("where", idle(ids), [n("qp.narr.where.intro", { condition })]);

    const states = new Map<number, RowState>();
    ids.forEach((id) => {
      const row = table.rows[id];
      const check = checkRow(row, id, where);
      const label = labelOf(table, row);
      const parts: NarrationPart[] = [];

      // "Alice: salary is 6200 — is 6200 > 5000? Yes." for each condition.
      parts.push(n("qp.narr.where.label", { label }));
      check.parts.forEach((p) =>
        parts.push(
          n(p.op === "IS NULL" ? "qp.narr.where.partIsNull" : p.op === "IS NOT NULL" ? "qp.narr.where.partIsNotNull" : "qp.narr.where.part", {
            column: p.column,
            value: formatCell(p.left),
            op: p.op,
            target: sqlLiteral(p.right),
          }),
          n(YES_NO(p.result)),
        ),
      );

      if (check.parts.length > 1) {
        const anyUnknown = check.result === null;
        const key: TranslationKey = anyUnknown
          ? "qp.narr.where.combineUnknown"
          : check.combine === "AND"
            ? check.result
              ? "qp.narr.where.andTrue"
              : "qp.narr.where.andFalse"
            : check.result
              ? "qp.narr.where.orTrue"
              : "qp.narr.where.orFalse";
        parts.push(n(key));
      }
      parts.push(
        n(
          check.result === true
            ? "qp.narr.where.keep"
            : check.result === false
              ? "qp.narr.where.remove"
              : "qp.narr.where.removeUnknown",
        ),
      );

      const rows = ids.map((rid): FrameRow => ({
        id: rid,
        state: rid === id ? (check.result === true ? "kept" : "removed") : (states.get(rid) ?? "idle"),
        rank: null,
      }));
      // The current row (check.rowId) gets the pointer and shows its verdict.
      push("where", rows, parts, { check });
      states.set(id, check.result === true ? "kept" : "removed");
    });

    const kept = ids.filter((id) => states.get(id) === "kept");
    ids = kept;
    push(
      "where",
      kept.map((id) => ({ id, state: "kept", rank: null })),
      [
        kept.length === 0
          ? n("qp.narr.where.none")
          : n("qp.narr.where.done", { kept: kept.length, total, removed: total - kept.length }),
      ],
    );
  }

  // SELECT: show which columns stay, then keep only those (plus any column
  // ORDER BY still needs, faded).
  push(
    "select",
    idle(ids),
    [
      query.select === "*"
        ? n("qp.narr.select.star", { columns: table.columns.join(", ") })
        : dropped.length === 0
          ? n("qp.narr.select.all", { columns: selected.join(", ") })
          : n("qp.narr.select.list", { columns: selected.join(", "), dropped: dropped.join(", ") }),
    ],
    { droppedColumns: dropped },
  );
  const sortOnly = (orderBy ?? []).map((k) => k.column).filter((c) => !selected.includes(c));
  columns = [...selected, ...sortOnly];
  droppedShown = sortOnly;

  // ORDER BY: pick rows one at a time (selection sort; stable by construction).
  if (orderBy && ids.length > 0) {
    const how = sortHowKey(table, orderBy[0]);
    const intro: NarrationPart[] = [
      n("qp.narr.order.intro", { keys: orderSql(orderBy) }),
      n(how, { column: orderBy[0].column }),
    ];
    if (orderBy.length > 1) intro.push(n("qp.narr.order.tie", { first: orderBy[0].column, next: orderSql(orderBy.slice(1)) }));
    intro.push(n(ids.length > 1 ? "qp.narr.order.method" : "qp.narr.order.single"));
    push("order", idle(ids), intro, { sortKeys: orderBy });

    const placed: number[] = [];
    let remaining = [...ids];
    while (remaining.length > 0) {
      let best = remaining[0];
      for (const id of remaining) if (compareRows(table.rows[id], table.rows[best], orderBy) < 0) best = id;
      const position = placed.length + 1;
      const isLast = remaining.length === 1;
      placed.push(best);
      remaining = remaining.filter((id) => id !== best);
      if (ids.length === 1) break; // a single row needs no pick frames

      const row = table.rows[best];
      const value = orderBy.map((k) => `${k.column} = ${formatCell(row[k.column])}`).join(", ");
      push(
        "order",
        [
          ...placed.map((id, i): FrameRow => ({ id, state: id === best ? "active" : "idle", rank: i + 1 })),
          ...idle(remaining),
        ],
        [
          isLast
            ? n("qp.narr.order.last", { label: labelOf(table, row), position, value })
            : n("qp.narr.order.pick", {
                label: labelOf(table, row),
                position,
                remaining: remaining.length + 1,
                value,
              }),
        ],
        { sortKeys: orderBy },
      );
    }
    ids = placed;
  }

  // LIMIT
  const ranked = (list: number[]) => list.map((id, i): FrameRow => ({ id, state: "idle", rank: orderBy ? i + 1 : null }));
  if (query.limit !== undefined) {
    const limit = Math.max(0, query.limit);
    if (limit >= ids.length) {
      push("limit", ranked(ids), [n("qp.narr.limit.all", { limit, count: ids.length })], {
        sortKeys: orderBy ?? [],
      });
    } else {
      const narration = [n("qp.narr.limit.cut", { limit, cut: ids.length - limit })];
      if (!orderBy) narration.push(n("qp.narr.limit.noOrder"));
      push(
        "limit",
        ids.map((id, i): FrameRow => ({ id, state: i < limit ? "idle" : "cut", rank: orderBy ? i + 1 : null })),
        narration,
        { cutAfter: limit, sortKeys: orderBy ?? [] },
      );
      ids = ids.slice(0, limit);
    }
  }

  // Result: only the selected columns, in SELECT order.
  columns = selected;
  droppedShown = [];
  push(
    "result",
    idle(ids),
    [
      ids.length === 0
        ? n("qp.narr.result.empty")
        : n(ids.length === 1 ? "qp.narr.result.one" : "qp.narr.result", {
            count: ids.length,
            columns: selected.join(", "),
          }),
    ],
  );

  return { frames };
}

/** Cells of the final frame, for checking against runQuery(). */
export function frameCells(table: Table, frame: PipelineFrame): Cell[][] {
  return frame.rows.map((r) => frame.columns.map((c) => table.rows[r.id][c] ?? null));
}

// ---------------------------------------------------------------- SQL

export interface SqlLine {
  stage: Exclude<Stage, "result">;
  text: string;
}

/** The query as SQL, one clause per line, tagged with the stage it runs in. */
export function generateSqlLines(table: Table, query: Query): SqlLine[] {
  const lines: SqlLine[] = [
    { stage: "select", text: `SELECT ${query.select === "*" ? "*" : query.select.join(", ")}` },
    { stage: "from", text: `FROM ${table.name}` },
  ];
  if (query.where && query.where.conditions.length > 0) lines.push({ stage: "where", text: `WHERE ${whereSql(query.where)}` });
  if (query.orderBy?.length) lines.push({ stage: "order", text: `ORDER BY ${orderSql(query.orderBy)}` });
  if (query.limit !== undefined) lines.push({ stage: "limit", text: `LIMIT ${query.limit}` });
  lines[lines.length - 1] = { ...lines[lines.length - 1], text: lines[lines.length - 1].text + ";" };
  return lines;
}

export const SQL_KEYWORDS = ["SELECT", "FROM", "WHERE", "AND", "OR", "ORDER BY", "ASC", "DESC", "LIMIT"] as const;
