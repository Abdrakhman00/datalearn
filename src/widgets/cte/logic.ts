// Pure CTE logic for the cte widget. No React, no side effects.
//
// Execution model (how a teacher explains it): a query in two steps.
// 1. The named query (WITH name AS (...), or a subquery in FROM) runs first and
//    builds a small temporary table, one row per group.
// 2. The main query reads only that table — as if it were a normal table —
//    either filtering its rows (WHERE) or aggregating them again.
//
// The named query is a GROUP BY query, computed by the group-by widget's own
// logic so the numbers always match what learners saw there.

import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import type { Trace } from "@/widgets/_shared/types";
import { aggLabel, computeGroupResult, type Aggregate } from "@/widgets/group-by/logic";
import {
  checkRow,
  formatCell,
  isNullOperator,
  sqlLiteral,
  whereSql,
  type Cell,
  type Row,
  type Table,
  type Truth,
  type Where,
} from "@/widgets/query-pipeline/logic";

export type { Cell, Row, Table, Truth };

// ---------------------------------------------------------------- types

/** An aggregate with an optional output name: SUM(salary) AS total. */
export interface NamedAggregate extends Aggregate {
  as?: string;
}

/** The named query: a GROUP BY over the source table. */
export interface CteBody {
  /** Grouping column, or null for one row over the whole table. */
  groupBy: string | null;
  aggregates: NamedAggregate[];
  where?: Where;
}

/** The main query, reading the named table. Use either `where` (+ `select`) or `aggregate`. */
export interface CteOuter {
  /** Columns to return (default: all columns of the named table). */
  select?: string[];
  where?: Where;
  /** One aggregate over the named table's rows: AVG(total). */
  aggregate?: NamedAggregate;
}

export interface CteQuery {
  /** Name of the temporary table: dept_totals. */
  name: string;
  body: CteBody;
  outer: CteOuter;
  /** How the SQL is spelled: WITH ... AS (default) or a subquery in FROM. */
  syntax?: "with" | "from";
}

export type CtePhase = "intro" | "build" | "ready" | "outer" | "summary";

/** Source row: not yet used, in the group being built, already in a built row, or removed by the body's WHERE. */
export type SourceRowState = "idle" | "active" | "done" | "skipped";

/** Named-table row during the main query. */
export type CteRowState = "waiting" | "kept" | "removed" | "used";

export interface Check {
  text: string;
  result: Truth;
}

export interface NarrationPart {
  key: TranslationKey;
  vars?: Record<string, string | number>;
}

export interface ResultRow {
  rowId: number;
  cells: Cell[];
  isNew: boolean;
}

export interface CteFrame {
  phase: CtePhase;
  sourceState: SourceRowState[];
  /** How many rows of the named table exist so far. */
  builtRows: number;
  /** Named-table row being built or checked. */
  activeRow: number | null;
  cteState: CteRowState[];
  check: Check | null;
  resultRows: ResultRow[];
  narration: NarrationPart[];
}

export interface CteResult {
  /** The temporary table built in step 1. */
  cte: Table;
  columns: string[];
  rows: Cell[][];
}

// ---------------------------------------------------------------- helpers

export function columnName(a: NamedAggregate): string {
  return a.as ?? aggLabel(a);
}

function aggSql(a: NamedAggregate): string {
  return a.as ? `${aggLabel(a)} AS ${a.as}` : aggLabel(a);
}

/** Columns of the temporary table. */
export function cteColumns(q: CteQuery): string[] {
  return [...(q.body.groupBy ? [q.body.groupBy] : []), ...q.body.aggregates.map(columnName)];
}

/** Columns of the final result. */
export function outerColumns(q: CteQuery): string[] {
  if (q.outer.aggregate) return [columnName(q.outer.aggregate)];
  return q.outer.select ?? cteColumns(q);
}

/** The temporary table, computed by the group-by logic. */
export function buildCteTable(source: Table, q: CteQuery): Table {
  const columns = cteColumns(q);
  const grouped = computeGroupResult(source, { groupBy: q.body.groupBy, aggregates: q.body.aggregates, where: q.body.where });
  const rows = grouped.rows.map((cells) => Object.fromEntries(columns.map((c, i) => [c, cells[i] ?? null])) as Row);
  return { name: q.name, columns, rows, labelColumn: columns[0] };
}

/** Source rows of each named-table row, in the same order as buildCteTable. */
function groupMembers(source: Table, q: CteQuery): number[][] {
  const passing = source.rows.flatMap((row, i) => (!q.body.where || checkRow(row, i, q.body.where).result === true ? [i] : []));
  const groupBy = q.body.groupBy;
  if (groupBy === null) return [passing];
  const groups: { key: Cell; ids: number[] }[] = [];
  for (const i of passing) {
    const key = source.rows[i][groupBy] ?? null;
    const g = groups.find((x) => x.key === key);
    if (g) g.ids.push(i);
    else groups.push({ key, ids: [i] });
  }
  return groups.map((g) => g.ids);
}

/** Row name for narration: "Engineering", or "user_id 7" when the value is a number. */
function keyLabel(column: string, value: Cell): string {
  return typeof value === "number" ? `${column} ${value}` : formatCell(value);
}

function checkText(row: Row, where: Where): Check {
  const rc = checkRow(row, 0, where);
  const text = rc.parts
    .map((p) => (isNullOperator(p.op) ? `${formatCell(p.left)} ${p.op}` : `${formatCell(p.left)} ${p.op} ${sqlLiteral(p.right)}`))
    .join(` ${rc.combine} `);
  return { text, result: rc.result };
}

function project(row: Row, columns: string[]): Cell[] {
  return columns.map((c) => row[c] ?? null);
}

// ---------------------------------------------------------------- result

/** The correct result, computed directly (no trace). Same row order as the trace. */
export function computeCteResult(source: Table, q: CteQuery): CteResult {
  const cte = buildCteTable(source, q);
  const columns = outerColumns(q);
  if (q.outer.aggregate) {
    const agg = computeGroupResult(cte, { groupBy: null, aggregates: [q.outer.aggregate] });
    return { cte, columns, rows: agg.rows };
  }
  const where = q.outer.where;
  const rows = cte.rows.filter((row, i) => !where || checkRow(row, i, where).result === true).map((row) => project(row, columns));
  return { cte, columns, rows };
}

// ---------------------------------------------------------------- trace

export function buildCteTrace(source: Table, q: CteQuery): Trace<CteFrame> {
  const frames: CteFrame[] = [];
  const cte = buildCteTable(source, q);
  const members = groupMembers(source, q);
  const columns = outerColumns(q);
  const sourceName = source.name;
  const name = q.name;

  const sourceState: SourceRowState[] = source.rows.map(() => "idle");
  let cteState: CteRowState[] = cte.rows.map(() => "waiting");
  let builtRows = 0;
  let results: Omit<ResultRow, "isNew">[] = [];

  const push = (f: Pick<CteFrame, "phase" | "narration"> & Partial<CteFrame>, newFrom = results.length) =>
    frames.push({
      activeRow: null,
      check: null,
      ...f,
      sourceState: [...sourceState],
      builtRows,
      cteState: [...cteState],
      resultRows: results.map((r, i) => ({ ...r, cells: [...r.cells], isNew: i >= newFrom })),
    });

  // Intro
  push({
    phase: "intro",
    narration: [{ key: q.syntax === "from" ? "cte.narr.introFrom" : "cte.narr.intro", vars: { name, source: sourceName } }],
  });

  // Body WHERE
  if (q.body.where) {
    const inGroups = new Set(members.flat());
    let removed = 0;
    source.rows.forEach((_, i) => {
      if (!inGroups.has(i)) {
        sourceState[i] = "skipped";
        removed++;
      }
    });
    push({ phase: "build", narration: [{ key: "cte.narr.where", vars: { name, source: sourceName, cond: whereSql(q.body.where), count: removed } }] });
  }

  // Build one row of the named table per group
  members.forEach((ids, gi) => {
    ids.forEach((i) => (sourceState[i] = "active"));
    builtRows = gi + 1;
    const row = cte.rows[gi];
    const values = q.body.aggregates.map((a) => `${columnName(a)} = ${formatCell(row[columnName(a)])}`).join(", ");
    const vars = { name, source: sourceName, count: ids.length, values, n: gi + 1, key: q.body.groupBy ? keyLabel(q.body.groupBy, row[q.body.groupBy] ?? null) : "" };
    push({
      phase: "build",
      activeRow: gi,
      narration: [{ key: q.body.groupBy ? (ids.length === 1 ? "cte.narr.buildGroupOne" : "cte.narr.buildGroup") : "cte.narr.buildAll", vars }],
    });
    ids.forEach((i) => (sourceState[i] = "done"));
  });

  // Ready
  push({
    phase: "ready",
    narration: [
      { key: cte.rows.length === 1 ? "cte.narr.readyOne" : "cte.narr.ready", vars: { name, source: sourceName, count: cte.rows.length, columns: cte.columns.join(", ") } },
    ],
  });

  // Main query
  const agg = q.outer.aggregate;
  if (agg) {
    cteState = cte.rows.map(() => "used");
    const value = computeCteResult(source, q).rows[0]?.[0] ?? null;
    const label = aggLabel(agg);
    const newFrom = results.length;
    results = [{ rowId: 0, cells: [value] }];
    if (agg.column === "*") {
      push({ phase: "outer", narration: [{ key: "cte.narr.outerCount", vars: { name, agg: label, count: cte.rows.length, value: formatCell(value) } }] }, newFrom);
    } else {
      const terms = cte.rows.map((r) => formatCell(r[agg.column])).join(agg.fn === "SUM" || agg.fn === "AVG" ? " + " : ", ");
      push(
        {
          phase: "outer",
          narration: [{ key: `cte.narr.outer.${agg.fn.toLowerCase()}` as TranslationKey, vars: { name, agg: label, count: cte.rows.length, terms, value: formatCell(value) } }],
        },
        newFrom,
      );
    }
  } else if (q.outer.where) {
    const where = q.outer.where;
    cte.rows.forEach((row, i) => {
      const check = checkText(row, where);
      const label = keyLabel(cte.columns[0], row[cte.columns[0]] ?? null);
      const newFrom = results.length;
      cteState[i] = check.result === true ? "kept" : "removed";
      if (check.result === true) results = [...results, { rowId: i, cells: project(row, columns) }];
      const key: TranslationKey = check.result === true ? "cte.narr.keep" : check.result === false ? "cte.narr.remove" : "cte.narr.unknown";
      push({ phase: "outer", activeRow: i, check, narration: [{ key, vars: { label, check: check.text } }] }, newFrom);
    });
  } else {
    const newFrom = results.length;
    cteState = cte.rows.map(() => "kept");
    results = cte.rows.map((row, i) => ({ rowId: i, cells: project(row, columns) }));
    push({ phase: "outer", narration: [{ key: "cte.narr.outerAll", vars: { name, count: cte.rows.length } }] }, newFrom);
  }

  // Summary
  push({
    phase: "summary",
    narration: [
      agg
        ? { key: "cte.narr.summaryAgg", vars: { value: formatCell(results[0]?.cells[0] ?? null) } }
        : results.length === 0
          ? { key: "cte.narr.summary.none" }
          : { key: "cte.narr.summary", vars: { count: results.length, total: cte.rows.length, name } },
    ],
  });

  return { frames };
}

export function narrationText(parts: NarrationPart[], locale: Locale): string {
  return parts.map((p) => t(locale, p.key, p.vars)).join(" ");
}

// ---------------------------------------------------------------- SQL

export type SqlPart = "body" | "outer";

export interface SqlLine {
  part: SqlPart;
  text: string;
}

export function generateSqlLines(source: Table, q: CteQuery): SqlLine[] {
  const indent = "  ";
  const groupBy = q.body.groupBy;
  const bodyLines = [
    `SELECT ${[...(groupBy ? [groupBy] : []), ...q.body.aggregates.map(aggSql)].join(", ")}`,
    `FROM ${source.name}`,
    ...(q.body.where ? [`WHERE ${whereSql(q.body.where)}`] : []),
    ...(groupBy ? [`GROUP BY ${groupBy}`] : []),
  ].map((text): SqlLine => ({ part: "body", text: indent + text }));

  const select = q.outer.aggregate ? aggSql(q.outer.aggregate) : (q.outer.select ?? ["*"]).join(", ");
  const outerWhere: SqlLine[] = q.outer.where ? [{ part: "outer", text: `WHERE ${whereSql(q.outer.where)}` }] : [];

  const lines: SqlLine[] =
    q.syntax === "from"
      ? [
          { part: "outer", text: `SELECT ${select}` },
          { part: "outer", text: "FROM (" },
          ...bodyLines,
          { part: "body", text: `) AS ${q.name}` },
          ...outerWhere,
        ]
      : [
          { part: "body", text: `WITH ${q.name} AS (` },
          ...bodyLines,
          { part: "body", text: ")" },
          { part: "outer", text: `SELECT ${select}` },
          { part: "outer", text: `FROM ${q.name}` },
          ...outerWhere,
        ];
  lines[lines.length - 1] = { ...lines[lines.length - 1], text: `${lines[lines.length - 1].text};` };
  return lines;
}

/** SQL parts to highlight in each phase. */
export function activeParts(phase: CtePhase): SqlPart[] {
  if (phase === "build" || phase === "ready") return ["body"];
  if (phase === "outer") return ["outer"];
  return [];
}

export { formatCell };
