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

export type Operator = "=" | "<>" | ">" | ">=" | "<" | "<=" | "IS NULL" | "IS NOT NULL" | "IN" | "BETWEEN" | "LIKE";
/** Operators the WHERE editor offers (IN, BETWEEN and LIKE are watch-only). */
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
  /**
   * Ignored by IS NULL / IS NOT NULL. null = the literal NULL (always "unknown").
   * For LIKE: the pattern, e.g. 'A%'.
   */
  value: string | number | null;
  /** IN: the list. BETWEEN: [low, high]. */
  values?: (string | number)[];
}

export type Combine = "AND" | "OR";

export interface Where {
  /** One or more conditions, joined by `combine` (default AND). */
  conditions: Condition[];
  combine?: Combine;
  /**
   * Optional groups of condition indexes. The conditions inside a group are
   * joined by the *other* combine and evaluated first. With `parens` the
   * groups are written in brackets; without, they rely on AND running before OR:
   *   combine OR,  groups [[1, 2]]              → a OR b AND c      = a OR (b AND c)
   *   combine AND, groups [[0, 1]], parens true → (a OR b) AND c
   */
  groups?: number[][];
  parens?: boolean;
}

// ---------------------------------------------------------------- expressions

/**
 * A computed value in SELECT. Numbers follow PostgreSQL: integer / integer
 * is integer division (7 / 2 = 3); a decimal literal (written "1.05") makes
 * the result decimal.
 */
export type Expr =
  | { col: string }
  | { num: number; /** As written, e.g. "100.0" (a decimal), "12" (an integer). */ text?: string }
  | { str: string }
  | { null: true }
  | { op: "+" | "-" | "*" | "/"; left: Expr; right: Expr }
  | { round: Expr; digits?: number }
  | { coalesce: Expr[] }
  | { case: { when: Condition; then: Expr }[]; else?: Expr };

export interface ComputedColumn {
  /** Output column name: the alias, or what PostgreSQL calls it without one (e.g. "?column?"). */
  name: string;
  expr: Expr;
  /** Write `AS name` (default true). */
  alias?: boolean;
}

export type Direction = "ASC" | "DESC";

export interface OrderKey {
  column: string;
  dir: Direction;
}

export interface Query {
  /**
   * "*" or a list of columns, in output order. A name listed in `computed`
   * is that computed column.
   */
  select: "*" | string[];
  /** Computed SELECT columns (salary * 12 AS yearly). List their names in `select`. */
  computed?: ComputedColumn[];
  /** SELECT DISTINCT: identical result rows are kept once. */
  distinct?: boolean;
  where?: Where;
  orderBy?: OrderKey[];
  limit?: number;
}

/** SQL's three-valued logic: true, false, or unknown (null). */
export type Truth = boolean | null;

export type Stage = "from" | "where" | "select" | "distinct" | "order" | "limit" | "result";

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
  /** IN list / BETWEEN bounds. */
  values?: (string | number)[];
  result: Truth;
}

/** A bracketed (or AND-before-OR) group of parts, evaluated first. */
export interface CheckGroup {
  /** Indexes into `parts`. */
  parts: number[];
  combine: Combine;
  result: Truth;
}

/** WHERE evaluated for one row. */
export interface RowCheck {
  rowId: number;
  parts: CheckPart[];
  combine: Combine;
  /** Present when the WHERE has groups. */
  groups?: CheckGroup[];
  /** Written with brackets (otherwise precedence groups them). */
  parens?: boolean;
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
  /** The row being looked at (DISTINCT and computed-column steps). */
  activeRow?: number;
  /** Computed cells not calculated yet (shown as "…"). */
  pending?: { columns: string[]; rowIds: number[] };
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

/** The right-hand side of a condition: 5000, ('Sales', 'Marketing'), 4000 AND 6000, 'A%'. */
export function targetSql(op: Operator, value: Cell, values?: (string | number)[]): string {
  if (op === "IN") return `(${(values ?? []).map(sqlLiteral).join(", ")})`;
  if (op === "BETWEEN") return `${sqlLiteral(values?.[0] ?? null)} AND ${sqlLiteral(values?.[1] ?? null)}`;
  return sqlLiteral(value);
}

export function conditionSql(c: Condition): string {
  return isNullOperator(c.op) ? `${c.column} ${c.op}` : `${c.column} ${c.op} ${targetSql(c.op, c.value, c.values)}`;
}

const otherCombine = (c: Combine): Combine => (c === "AND" ? "OR" : "AND");

/** Top-level items of a WHERE: a single condition index, or a group of them. */
function whereItems(where: Where): number[][] {
  const grouped = new Set((where.groups ?? []).flat());
  const items: number[][] = [];
  where.conditions.forEach((_, i) => {
    const group = where.groups?.find((g) => g[0] === i);
    if (group) items.push(group);
    else if (!grouped.has(i)) items.push([i]);
  });
  return items;
}

export function whereSql(where: Where): string {
  const combine = where.combine ?? "AND";
  if (!where.groups?.length) return where.conditions.map(conditionSql).join(` ${combine} `);
  return whereItems(where)
    .map((item) => {
      if (item.length === 1) return conditionSql(where.conditions[item[0]]);
      const inner = item.map((i) => conditionSql(where.conditions[i])).join(` ${otherCombine(combine)} `);
      return where.parens ? `(${inner})` : inner;
    })
    .join(` ${combine} `);
}

/** One evaluated condition as SQL with the row's value: 'Sales' IN ('Sales', 'Marketing'). */
export function partSql(p: CheckPart): string {
  return isNullOperator(p.op) ? `${formatCell(p.left)} ${p.op}` : `${sqlLiteral(p.left)} ${p.op} ${targetSql(p.op, p.right, p.values)}`;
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

/** LIKE: % = any text (also none), _ = exactly one character. Case-sensitive. */
export function likeMatches(text: string, pattern: string): boolean {
  const source = [...pattern]
    .map((ch) => (ch === "%" ? ".*" : ch === "_" ? "." : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .join("");
  return new RegExp(`^${source}$`, "s").test(text);
}

/** One condition for one value, including IN, BETWEEN and LIKE. */
export function testCondition(left: Cell, c: Pick<Condition, "op" | "value" | "values">): Truth {
  if (c.op === "IN") {
    if (left === null) return null;
    return (c.values ?? []).some((v) => compareValues(left, "=", v) === true);
  }
  if (c.op === "BETWEEN") {
    const [low, high] = c.values ?? [];
    if (left === null || low === undefined || high === undefined) return null;
    return combineTruth([compareValues(left, ">=", low), compareValues(left, "<=", high)], "AND");
  }
  if (c.op === "LIKE") {
    if (left === null || c.value === null) return null;
    return likeMatches(String(left), String(c.value));
  }
  return compareValues(left, c.op, c.value);
}

export function checkRow(row: Row, rowId: number, where: Where): RowCheck {
  const combine = where.combine ?? "AND";
  const parts: CheckPart[] = where.conditions.map((c) => {
    const left = row[c.column] ?? null;
    return { column: c.column, op: c.op, left, right: c.value, ...(c.values ? { values: c.values } : {}), result: testCondition(left, c) };
  });
  if (!where.groups?.length) return { rowId, parts, combine, result: combineTruth(parts.map((p) => p.result), combine) };

  // Groups first (brackets, or AND before OR), then the top level.
  const groups: CheckGroup[] = where.groups.map((g) => ({
    parts: g,
    combine: otherCombine(combine),
    result: combineTruth(g.map((i) => parts[i].result), otherCombine(combine)),
  }));
  const items = whereItems(where).map((item) =>
    item.length === 1 ? parts[item[0]].result : groups.find((g) => g.parts[0] === item[0])!.result,
  );
  return { rowId, parts, combine, groups, parens: !!where.parens, result: combineTruth(items, combine) };
}

/** How many items the top level of a check combines (a group counts once). */
export function topLevelCount(check: RowCheck): number {
  if (!check.groups) return check.parts.length;
  return check.parts.length - check.groups.reduce((n, g) => n + g.parts.length - 1, 0);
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

// ---------------------------------------------------------------- expressions

interface Value {
  v: Cell;
  /** A decimal (numeric) rather than an integer — decides how / divides. */
  dec: boolean;
}

/** Floating point noise off: 6200 * 1.05 is 6510, not 6510.000000000001. */
const clean = (x: number) => Number(x.toFixed(10));

function roundHalfAway(x: number, digits: number): number {
  const f = 10 ** digits;
  return clean((Math.sign(x) * Math.round(Math.abs(x) * f)) / f);
}

export function evalExpr(e: Expr, row: Row): Value {
  if ("col" in e) {
    const v = row[e.col] ?? null;
    return { v, dec: typeof v === "number" && !Number.isInteger(v) };
  }
  if ("num" in e) return { v: e.num, dec: e.text ? e.text.includes(".") : !Number.isInteger(e.num) };
  if ("str" in e) return { v: e.str, dec: false };
  if ("null" in e) return { v: null, dec: false };
  if ("op" in e) {
    const l = evalExpr(e.left, row);
    const r = evalExpr(e.right, row);
    const dec = l.dec || r.dec;
    if (l.v === null || r.v === null) return { v: null, dec };
    const a = Number(l.v);
    const b = Number(r.v);
    if (e.op === "+") return { v: clean(a + b), dec };
    if (e.op === "-") return { v: clean(a - b), dec };
    if (e.op === "*") return { v: clean(a * b), dec };
    // Integer / integer drops the fraction, like PostgreSQL.
    return { v: dec ? clean(a / b) : Math.trunc(a / b), dec };
  }
  if ("round" in e) {
    const x = evalExpr(e.round, row);
    const digits = e.digits ?? 0;
    return { v: x.v === null ? null : roundHalfAway(Number(x.v), digits), dec: digits > 0 };
  }
  if ("coalesce" in e) {
    for (const arg of e.coalesce) {
      const x = evalExpr(arg, row);
      if (x.v !== null) return x;
    }
    return { v: null, dec: false };
  }
  for (const w of e.case) if (testCondition(row[w.when.column] ?? null, w.when) === true) return evalExpr(w.then, row);
  return e.else ? evalExpr(e.else, row) : { v: null, dec: false };
}

const PRECEDENCE = { "+": 1, "-": 1, "*": 2, "/": 2 } as const;

/**
 * The expression as SQL. With `row`, columns are replaced by the row's
 * values: salary * 12 → 6200 * 12.
 */
export function exprSql(e: Expr, row?: Row): string {
  if ("col" in e) return row ? sqlLiteral(row[e.col] ?? null) : e.col;
  if ("num" in e) return e.text ?? String(e.num);
  if ("str" in e) return sqlLiteral(e.str);
  if ("null" in e) return "NULL";
  if ("op" in e) {
    const side = (x: Expr, right: boolean) => {
      const s = exprSql(x, row);
      if (!("op" in x)) return s;
      const lower = PRECEDENCE[x.op] < PRECEDENCE[e.op] || (right && PRECEDENCE[x.op] === PRECEDENCE[e.op]);
      return lower ? `(${s})` : s;
    };
    return `${side(e.left, false)} ${e.op} ${side(e.right, true)}`;
  }
  if ("round" in e) return `ROUND(${exprSql(e.round, row)}${e.digits !== undefined ? `, ${e.digits}` : ""})`;
  if ("coalesce" in e) return `COALESCE(${e.coalesce.map((x) => exprSql(x, row)).join(", ")})`;
  const whens = e.case.map((w) => `WHEN ${conditionSql(w.when)} THEN ${exprSql(w.then)}`).join(" ");
  return `CASE ${whens}${e.else ? ` ELSE ${exprSql(e.else)}` : ""} END`;
}

/** A SELECT item as written: salary * 12 AS yearly. */
export function computedSql(c: ComputedColumn): string {
  return c.alias === false ? exprSql(c.expr) : `${exprSql(c.expr)} AS ${c.name}`;
}

/** The table with every computed column added to each row. */
export function extendTable(table: Table, query: Query): Table {
  const computed = query.computed ?? [];
  if (computed.length === 0) return table;
  return {
    ...table,
    columns: [...table.columns, ...computed.map((c) => c.name)],
    rows: table.rows.map((row) => ({ ...row, ...Object.fromEntries(computed.map((c) => [c.name, evalExpr(c.expr, row).v])) })),
  };
}

const rowKey = (row: Row, columns: string[]) => JSON.stringify(columns.map((c) => row[c] ?? null));

// ---------------------------------------------------------------- result

/** The correct result, computed directly (no trace). */
export function runQuery(source: Table, query: Query): QueryResult {
  const table = extendTable(source, query);
  let ids = table.rows.map((_, i) => i);
  if (query.where && query.where.conditions.length > 0) {
    const where = query.where;
    ids = ids.filter((i) => checkRow(table.rows[i], i, where).result === true);
  }
  if (query.distinct) {
    // Identical rows (NULLs count as equal) are kept once: the first one.
    const selected = selectedColumns(source, query);
    const seen = new Set<string>();
    ids = ids.filter((i) => {
      const key = rowKey(table.rows[i], selected);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  if (query.orderBy?.length) {
    const keys = query.orderBy;
    ids = [...ids].sort((a, b) => compareRows(table.rows[a], table.rows[b], keys)); // stable
  }
  if (query.limit !== undefined) ids = ids.slice(0, Math.max(0, query.limit));
  const columns = selectedColumns(source, query);
  return { columns, rowIds: ids, rows: ids.map((i) => columns.map((c) => table.rows[i][c] ?? null)) };
}

// ---------------------------------------------------------------- trace

const YES_NO = (v: Truth): TranslationKey =>
  v === true ? "qp.word.yes" : v === false ? "qp.word.no" : "qp.word.unknown";

const PART_KEY: Partial<Record<Operator, TranslationKey>> = {
  "IS NULL": "qp.narr.where.partIsNull",
  "IS NOT NULL": "qp.narr.where.partIsNotNull",
  IN: "qp.narr.where.partIn",
  BETWEEN: "qp.narr.where.partBetween",
  LIKE: "qp.narr.where.partLike",
};

/** A value in narration: text in quotes, numbers as is, NULL. */
const shown = (v: Cell) => (typeof v === "string" ? sqlLiteral(v) : formatCell(v));

/** "yearly = 6200 * 12 = 74400", or the CASE / COALESCE steps for one row. */
function computeNarration(
  c: ComputedColumn,
  row: Row,
  n: (key: TranslationKey, vars?: Record<string, string | number>) => NarrationPart,
): NarrationPart[] {
  const value = shown(evalExpr(c.expr, row).v);
  const e = c.expr;
  if ("case" in e) {
    const parts: NarrationPart[] = [];
    for (const w of e.case) {
      const left = row[w.when.column] ?? null;
      const result = testCondition(left, w.when);
      parts.push(
        n(PART_KEY[w.when.op] ?? "qp.narr.where.part", {
          column: w.when.column,
          value: formatCell(left),
          op: w.when.op,
          target: targetSql(w.when.op, w.when.value, w.when.values),
        }),
        n(YES_NO(result)),
      );
      if (result === true) return [...parts, n("qp.narr.case.then", { name: c.name, value })];
    }
    return [...parts, n(e.else ? "qp.narr.case.else" : "qp.narr.case.elseNull", { name: c.name, value })];
  }
  if ("coalesce" in e) return [n("qp.narr.coalesce", { name: c.name, args: exprSql(e, row), value })];
  if ("col" in e || "num" in e || "str" in e || "null" in e) return [n("qp.narr.compute.copy", { name: c.name, value })];
  return [n("qp.narr.compute.calc", { name: c.name, formula: exprSql(e, row), value })];
}

/** How a sort key orders rows, e.g. "from the largest salary to the smallest". */
function sortHowKey(table: Table, key: OrderKey): TranslationKey {
  const kind = columnKind(table, key.column);
  if (kind === "number") return key.dir === "ASC" ? "qp.how.asc.number" : "qp.how.desc.number";
  return key.dir === "ASC" ? "qp.how.asc.text" : "qp.how.desc.text";
}

export function buildPipelineTrace(source: Table, query: Query): Trace<PipelineFrame> {
  // Rows carry their computed columns too; the FROM step shows only the source columns.
  const table = extendTable(source, query);
  const computed = query.computed ?? [];
  const frames: PipelineFrame[] = [];
  const where = query.where && query.where.conditions.length > 0 ? query.where : null;
  const orderBy = query.orderBy?.length ? query.orderBy : null;
  const selected = selectedColumns(source, query);
  const dropped = source.columns.filter((c) => !selected.includes(c));
  const total = table.rows.length;
  const n = (key: TranslationKey, vars: Record<string, string | number> = {}): NarrationPart => ({
    key,
    vars: { table: table.name, ...vars },
  });
  const idle = (ids: number[]): FrameRow[] => ids.map((id) => ({ id, state: "idle", rank: null }));

  // What the table looks like between steps.
  let ids = table.rows.map((_, i) => i);
  let columns = [...source.columns];
  let droppedShown: string[] = [];

  const push = (
    stage: Stage,
    rows: FrameRow[],
    narration: NarrationPart[],
    extra: Partial<Pick<PipelineFrame, "check" | "cutAfter" | "sortKeys" | "droppedColumns" | "pending" | "activeRow">> = {},
  ) =>
    frames.push({
      stage,
      rows,
      columns: [...columns],
      droppedColumns: extra.droppedColumns ?? [...droppedShown],
      sortKeys: extra.sortKeys ?? [],
      check: extra.check ?? null,
      cutAfter: extra.cutAfter ?? null,
      ...(extra.pending ? { pending: extra.pending } : {}),
      ...(extra.activeRow !== undefined ? { activeRow: extra.activeRow } : {}),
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
          n(PART_KEY[p.op] ?? "qp.narr.where.part", {
            column: p.column,
            value: formatCell(p.left),
            op: p.op,
            target: targetSql(p.op, p.right, p.values),
          }),
          n(YES_NO(p.result)),
        ),
      );
      // Groups are decided before the top level: brackets, or AND before OR.
      check.groups?.forEach((g) =>
        parts.push(
          n(check.parens ? "qp.narr.where.groupParens" : "qp.narr.where.groupAndFirst", {
            sql: g.parts.map((i) => conditionSql(where.conditions[i])).join(` ${g.combine} `),
          }),
          n(YES_NO(g.result)),
        ),
      );

      if (topLevelCount(check) > 1) {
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

  // SELECT, part 1: computed columns, calculated row by row.
  if (computed.length > 0) {
    const names = computed.map((c) => c.name);
    columns = [...source.columns, ...names];
    push("select", idle(ids), [n("qp.narr.compute.intro", { items: computed.map(computedSql).join(", ") })], {
      pending: { columns: names, rowIds: [...ids] },
    });
    ids.forEach((id, i) => {
      const row = source.rows[id];
      const narration: NarrationPart[] = [n("qp.narr.where.label", { label: labelOf(table, table.rows[id]) })];
      computed.forEach((c) => narration.push(...computeNarration(c, row, n)));
      push(
        "select",
        ids.map((rid) => ({ id: rid, state: rid === id ? "active" : "idle", rank: null })),
        narration,
        { pending: { columns: names, rowIds: ids.slice(i + 1) }, activeRow: id },
      );
    });
  }

  // SELECT, part 2: show which columns stay, then keep only those (plus any
  // column ORDER BY still needs, faded).
  push(
    "select",
    idle(ids),
    [
      query.select === "*"
        ? n("qp.narr.select.star", { columns: source.columns.join(", ") })
        : dropped.length === 0
          ? n("qp.narr.select.all", { columns: selected.join(", ") })
          : n("qp.narr.select.list", { columns: selected.join(", "), dropped: dropped.join(", ") }),
    ],
    { droppedColumns: dropped },
  );
  // (With DISTINCT, PostgreSQL only sorts by selected columns: lessons keep to that.)
  const sortOnly = (orderBy ?? []).map((k) => k.column).filter((c) => !selected.includes(c));
  columns = [...selected, ...sortOnly];
  droppedShown = sortOnly;

  // DISTINCT: walk the rows; a row whose values were seen before is removed.
  if (query.distinct && ids.length > 0) {
    push("distinct", idle(ids), [n("qp.narr.distinct.intro", { columns: selected.join(", ") })]);
    const seen = new Map<string, string>();
    const states = new Map<number, RowState>();
    ids.forEach((id) => {
      const row = table.rows[id];
      const key = rowKey(row, selected);
      const values = selected.map((c) => formatCell(row[c] ?? null)).join(" · ");
      const first = seen.get(key);
      const state: RowState = first === undefined ? "kept" : "removed";
      if (first === undefined) seen.set(key, labelOf(table, row));
      states.set(id, state);
      push(
        "distinct",
        ids.map((rid): FrameRow => ({ id: rid, state: states.get(rid) ?? "idle", rank: null })),
        [n(first === undefined ? "qp.narr.distinct.first" : "qp.narr.distinct.dup", { values, first: first ?? "" })],
        { activeRow: id },
      );
    });
    const kept = ids.filter((id) => states.get(id) === "kept");
    push("distinct", kept.map((id) => ({ id, state: "kept", rank: null })), [
      n("qp.narr.distinct.done", { kept: kept.length, total: ids.length, removed: ids.length - kept.length }),
    ]);
    ids = kept;
  }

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

/** The SELECT list: columns and computed items, in output order. */
export function selectListSql(query: Query): string {
  if (query.select === "*") return "*";
  return query.select
    .map((name) => {
      const c = query.computed?.find((x) => x.name === name);
      return c ? computedSql(c) : name;
    })
    .join(", ");
}

/** The query as SQL, one clause per line, tagged with the stage it runs in. */
export function generateSqlLines(table: Table, query: Query): SqlLine[] {
  const lines: SqlLine[] = [
    { stage: "select", text: `SELECT ${query.distinct ? "DISTINCT " : ""}${selectListSql(query)}` },
    { stage: "from", text: `FROM ${table.name}` },
  ];
  if (query.where && query.where.conditions.length > 0) lines.push({ stage: "where", text: `WHERE ${whereSql(query.where)}` });
  if (query.orderBy?.length) lines.push({ stage: "order", text: `ORDER BY ${orderSql(query.orderBy)}` });
  if (query.limit !== undefined) lines.push({ stage: "limit", text: `LIMIT ${query.limit}` });
  lines[lines.length - 1] = { ...lines[lines.length - 1], text: lines[lines.length - 1].text + ";" };
  return lines;
}

export const SQL_KEYWORDS = ["SELECT", "FROM", "WHERE", "AND", "OR", "ORDER BY", "ASC", "DESC", "LIMIT", "DISTINCT", "AS", "IN", "BETWEEN", "LIKE", "CASE", "WHEN", "THEN", "ELSE", "END", "ROUND", "COALESCE"] as const;
