// Pure GROUP BY logic for the group-by widget. No React, no side effects.
//
// Execution model (how a teacher explains it):
// 1. WHERE (optional) removes rows first — grouping never sees them.
// 2. GROUP BY walks the remaining rows and drops each one into the group for
//    its value. All NULLs share one group. No GROUP BY = one group of all rows.
// 3. Each group collapses into one result row; aggregates are computed from
//    the group's rows (NULLs are skipped, except by COUNT(*)).
// 4. HAVING (optional) keeps or removes whole groups by an aggregate.
//
// Groups appear in the order their first row is seen. Real databases give no
// order without ORDER BY; the lessons say so.

import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import type { Trace } from "@/widgets/_shared/types";
import {
  checkRow,
  compareValues,
  formatCell,
  sqlLiteral,
  whereSql,
  type Cell,
  type Row,
  type Table as BaseTable,
  type Where,
} from "@/widgets/query-pipeline/logic";

export type { Cell, Row, Where };

/**
 * A table to group. `fromSql` replaces the FROM clause in the generated SQL,
 * e.g. when the rows are the result of a JOIN ("users LEFT JOIN orders ...").
 */
export type Table = BaseTable & { fromSql?: string };

// ---------------------------------------------------------------- types

export type AggFn = "COUNT" | "SUM" | "AVG" | "MIN" | "MAX";
export const AGG_FNS: readonly AggFn[] = ["COUNT", "SUM", "AVG", "MIN", "MAX"];

export interface Aggregate {
  fn: AggFn;
  /** A column name, or "*" (COUNT only). */
  column: string;
}

export type HavingOp = "=" | "<>" | ">" | ">=" | "<" | "<=";
export const HAVING_OPS: readonly HavingOp[] = [">", ">=", "<", "<=", "=", "<>"];

export interface Having {
  agg: Aggregate;
  op: HavingOp;
  value: number;
}

export interface GroupQuery {
  /** Grouping column, or null for "no GROUP BY" (the whole table is one group). */
  groupBy: string | null;
  /** Aggregates in the SELECT list, in order. */
  aggregates: Aggregate[];
  where?: Where;
  having?: Having;
}

export type GbPhase = "intro" | "where" | "group" | "aggregate" | "having" | "summary";

export type SourceRowState = "waiting" | "removed" | "grouped";

export type GroupState = "building" | "collapsed" | "kept" | "removed";

export interface FrameGroup {
  /** Group value; null = the NULL group (or the single group without GROUP BY). */
  key: Cell;
  /** Source row indexes, in the order they joined. */
  rowIds: number[];
  state: GroupState;
  /** Aggregate results (same order as query.aggregates) once collapsed. */
  values: Cell[] | null;
  /** HAVING aggregate result, once checked. */
  havingValue: Cell | null;
}

export interface FrameResultRow {
  /** Index of the group in `groups`. */
  groupIndex: number;
  cells: Cell[];
  isNew: boolean;
}

export interface NarrationPart {
  key: TranslationKey;
  vars?: Record<string, string | number>;
}

export interface GbFrame {
  phase: GbPhase;
  rowState: SourceRowState[];
  /** Source row being placed into a group. */
  activeRow: number | null;
  /** For each source row: index of its group, or null. */
  rowGroup: (number | null)[];
  groups: FrameGroup[];
  /** Group being collapsed or checked by HAVING. */
  activeGroup: number | null;
  resultRows: FrameResultRow[];
  narration: NarrationPart[];
}

export interface GroupResult {
  columns: string[];
  rows: Cell[][];
}

// ---------------------------------------------------------------- helpers

export function aggLabel(a: Aggregate): string {
  return `${a.fn}(${a.column})`;
}

/** Valid aggregate for the table? ("*" only with COUNT; SUM/AVG need numbers.) */
export function isValidAggregate(table: Table, a: Aggregate): boolean {
  if (a.column === "*") return a.fn === "COUNT";
  if (!table.columns.includes(a.column)) return false;
  if (a.fn === "SUM" || a.fn === "AVG") return isNumericColumn(table, a.column);
  return true;
}

export function isNumericColumn(table: Table, column: string): boolean {
  const values = table.rows.map((r) => r[column]).filter((v) => v !== null && v !== undefined);
  return values.length > 0 && values.every((v) => typeof v === "number");
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Row name for narration: its label value, or "#5" when the label is NULL. */
function labelOf(table: Table, row: Row, index: number): string {
  const value = row[table.labelColumn ?? table.columns[1] ?? table.columns[0]] ?? null;
  return value === null ? `#${index + 1}` : formatCell(value);
}

/** Display name of a group in narration: Engineering, NULL. */
export function groupName(key: Cell): string {
  return formatCell(key);
}

interface AggDetail {
  value: Cell;
  /** Non-NULL inputs used (empty for COUNT(*)). */
  inputs: Cell[];
  /** NULL inputs skipped. */
  nulls: number;
  /** Rows in the group. */
  size: number;
}

function evaluate(table: Table, rowIds: number[], a: Aggregate): AggDetail {
  const size = rowIds.length;
  if (a.column === "*") return { value: size, inputs: [], nulls: 0, size };
  const all = rowIds.map((i) => table.rows[i][a.column] ?? null);
  const inputs = all.filter((v): v is string | number => v !== null);
  const nulls = all.length - inputs.length;
  let value: Cell;
  switch (a.fn) {
    case "COUNT":
      value = inputs.length;
      break;
    case "SUM":
      value = inputs.length ? round2((inputs as number[]).reduce((s, v) => s + v, 0)) : null;
      break;
    case "AVG":
      value = inputs.length ? round2((inputs as number[]).reduce((s, v) => s + v, 0) / inputs.length) : null;
      break;
    case "MIN":
    case "MAX": {
      if (!inputs.length) {
        value = null;
        break;
      }
      value = inputs.reduce((best, v) => {
        const better = a.fn === "MIN" ? v < best : v > best;
        return better ? v : best;
      });
      break;
    }
  }
  return { value, inputs, nulls, size };
}

/** Rows that pass WHERE (all rows when there is no WHERE). */
function passingRows(table: Table, where?: Where): number[] {
  return table.rows.flatMap((row, i) => (!where || checkRow(row, i, where).result === true ? [i] : []));
}

/** Groups in first-seen order. */
function buildGroups(table: Table, rowIds: number[], groupBy: string | null): { key: Cell; rowIds: number[] }[] {
  if (groupBy === null) return [{ key: null, rowIds: [...rowIds] }];
  const groups: { key: Cell; rowIds: number[] }[] = [];
  for (const i of rowIds) {
    const key = table.rows[i][groupBy] ?? null;
    const g = groups.find((x) => x.key === key);
    if (g) g.rowIds.push(i);
    else groups.push({ key, rowIds: [i] });
  }
  return groups;
}

function havingPasses(h: Having, value: Cell): boolean {
  return compareValues(value, h.op, h.value) === true;
}

export function resultColumns(query: GroupQuery): string[] {
  return [...(query.groupBy ? [query.groupBy] : []), ...query.aggregates.map(aggLabel)];
}

function resultCells(table: Table, query: GroupQuery, key: Cell, rowIds: number[]): Cell[] {
  const values = query.aggregates.map((a) => evaluate(table, rowIds, a).value);
  return query.groupBy ? [key, ...values] : values;
}

// ---------------------------------------------------------------- result

/** The correct result, computed directly (no trace). Same row order as the trace. */
export function computeGroupResult(table: Table, query: GroupQuery): GroupResult {
  const rows = passingRows(table, query.where);
  // Without GROUP BY an aggregate query always returns exactly one row, even
  // when WHERE removed everything (COUNT(*) = 0).
  const groups = buildGroups(table, rows, query.groupBy).filter((g) => query.groupBy === null || g.rowIds.length > 0);
  return {
    columns: resultColumns(query),
    rows: groups
      .filter((g) => !query.having || havingPasses(query.having, evaluate(table, g.rowIds, query.having.agg).value))
      .map((g) => resultCells(table, query, g.key, g.rowIds)),
  };
}

// ---------------------------------------------------------------- trace

const CALC_KEY: Record<AggFn, TranslationKey> = {
  COUNT: "gb.narr.calc.count",
  SUM: "gb.narr.calc.sum",
  AVG: "gb.narr.calc.avg",
  MIN: "gb.narr.calc.min",
  MAX: "gb.narr.calc.max",
};

function calcNarration(a: Aggregate, d: AggDetail): NarrationPart[] {
  const agg = aggLabel(a);
  const value = formatCell(d.value);
  if (a.column === "*") return [{ key: "gb.narr.calc.countStar", vars: { agg, value } }];
  const parts: NarrationPart[] = [];
  if (d.inputs.length === 0) {
    parts.push({ key: a.fn === "COUNT" ? CALC_KEY.COUNT : "gb.narr.calc.allNull", vars: { agg, value } });
  } else if (d.inputs.length === 1 && a.fn !== "COUNT") {
    parts.push({ key: "gb.narr.calc.single", vars: { agg, value } });
  } else {
    const terms = d.inputs.map((v) => formatCell(v)).join(a.fn === "SUM" || a.fn === "AVG" ? " + " : ", ");
    parts.push({ key: CALC_KEY[a.fn], vars: { agg, value, terms, n: d.inputs.length } });
  }
  if (d.nulls > 0) parts.push({ key: "gb.narr.nullsSkipped", vars: { agg, count: d.nulls } });
  return parts;
}

export function havingSql(h: Having): string {
  return `${aggLabel(h.agg)} ${h.op} ${h.value}`;
}

export function buildGroupTrace(table: Table, query: GroupQuery): Trace<GbFrame> {
  const frames: GbFrame[] = [];
  const rowState: SourceRowState[] = table.rows.map(() => "waiting");
  const rowGroup: (number | null)[] = table.rows.map(() => null);
  const groups: FrameGroup[] = [];
  const results: Omit<FrameResultRow, "isNew">[] = [];
  let newFrom = 0;
  const base = { table: table.name, column: query.groupBy ?? "" };
  const n = (key: TranslationKey, vars: Record<string, string | number> = {}): NarrationPart => ({
    key,
    vars: { ...base, ...vars },
  });

  const push = (phase: GbPhase, narration: NarrationPart[], activeRow: number | null = null, activeGroup: number | null = null) => {
    frames.push({
      phase,
      rowState: [...rowState],
      activeRow,
      rowGroup: [...rowGroup],
      groups: groups.map((g) => ({ ...g, rowIds: [...g.rowIds], values: g.values ? [...g.values] : null })),
      activeGroup,
      resultRows: results.map((r, i) => ({ ...r, cells: [...r.cells], isNew: i >= newFrom })),
      narration,
    });
    newFrom = results.length;
  };

  // Intro
  const aggs = query.aggregates.map(aggLabel).join(", ");
  push("intro", [
    query.groupBy
      ? n("gb.narr.intro.grouped", { count: table.rows.length })
      : n("gb.narr.intro.whole", { count: table.rows.length }),
    n(query.groupBy ? "gb.narr.goal" : "gb.narr.goalWhole", { aggs }),
  ]);

  // WHERE first
  const kept = passingRows(table, query.where);
  if (query.where) {
    const removed = table.rows.flatMap((row, i) => (kept.includes(i) ? [] : [labelOf(table, row, i)]));
    table.rows.forEach((_, i) => {
      if (!kept.includes(i)) rowState[i] = "removed";
    });
    push("where", [
      removed.length
        ? n("gb.narr.where", { condition: whereSql(query.where), removed: removed.join(", "), count: kept.length })
        : n("gb.narr.whereNone", { condition: whereSql(query.where), count: kept.length }),
    ]);
  }

  // GROUP BY: place rows
  if (query.groupBy === null) {
    groups.push({ key: null, rowIds: [...kept], state: "building", values: null, havingValue: null });
    kept.forEach((i) => {
      rowState[i] = "grouped";
      rowGroup[i] = 0;
    });
    push("group", [n("gb.narr.whole", { count: kept.length })], null, 0);
  } else {
    const col = query.groupBy;
    kept.forEach((i) => {
      const row = table.rows[i];
      const key = row[col] ?? null;
      let gi = groups.findIndex((g) => g.key === key);
      const isNew = gi === -1;
      if (isNew) {
        groups.push({ key, rowIds: [], state: "building", values: null, havingValue: null });
        gi = groups.length - 1;
      }
      groups[gi].rowIds.push(i);
      rowState[i] = "grouped";
      rowGroup[i] = gi;
      const vars = { label: labelOf(table, row, i), value: groupName(key), size: groups[gi].rowIds.length };
      const keyName: TranslationKey =
        key === null
          ? isNew
            ? "gb.narr.place.nullNew"
            : "gb.narr.place.nullJoin"
          : isNew
            ? "gb.narr.place.new"
            : "gb.narr.place.join";
      push("group", [n(keyName, vars)], i, gi);
    });
    if (kept.length === 0) push("group", [n("gb.narr.noRows")]);
  }

  // Aggregate: collapse each group into one row
  groups.forEach((g, gi) => {
    const details = query.aggregates.map((a) => evaluate(table, g.rowIds, a));
    g.values = details.map((d) => d.value);
    g.state = "collapsed";
    if (!query.having) results.push({ groupIndex: gi, cells: resultCells(table, query, g.key, g.rowIds) });
    const head =
      query.groupBy === null
        ? n("gb.narr.collapseWhole", { size: g.rowIds.length })
        : n(g.rowIds.length === 1 ? "gb.narr.collapseOne" : "gb.narr.collapse", { group: groupName(g.key), size: g.rowIds.length });
    push("aggregate", [head, ...query.aggregates.flatMap((a, ai) => calcNarration(a, details[ai]))], null, gi);
  });

  // HAVING: keep or remove whole groups
  if (query.having) {
    const h = query.having;
    groups.forEach((g, gi) => {
      const d = evaluate(table, g.rowIds, h.agg);
      g.havingValue = d.value;
      const pass = havingPasses(h, d.value);
      g.state = pass ? "kept" : "removed";
      if (pass) results.push({ groupIndex: gi, cells: resultCells(table, query, g.key, g.rowIds) });
      const vars = { condition: havingSql(h), group: groupName(g.key), agg: aggLabel(h.agg), value: formatCell(d.value) };
      const key: TranslationKey =
        query.groupBy === null
          ? pass
            ? "gb.narr.having.keptWhole"
            : "gb.narr.having.removedWhole"
          : pass
            ? "gb.narr.having.kept"
            : "gb.narr.having.removed";
      push("having", [n(key, vars)], null, gi);
    });
  }

  // Summary
  const inRows = kept.length;
  push("summary", [
    query.groupBy === null
      ? n(results.length ? "gb.narr.summary.whole" : "gb.narr.summary.wholeRemoved", { in: inRows })
      : query.having
        ? n("gb.narr.summary.having", { groups: groups.length, count: results.length })
        : n("gb.narr.summary", { in: inRows, count: results.length }),
  ]);

  return { frames };
}

export function narrationText(parts: NarrationPart[], locale: Locale): string {
  return parts.map((p) => t(locale, p.key, p.vars)).join(" ");
}

// ---------------------------------------------------------------- SQL

export type SqlClause = "select" | "from" | "where" | "group" | "having";

export interface SqlLine {
  clause: SqlClause;
  text: string;
}

export function generateSqlLines(table: Table, query: GroupQuery): SqlLine[] {
  const select = [...(query.groupBy ? [query.groupBy] : []), ...query.aggregates.map(aggLabel)].join(", ");
  const lines: SqlLine[] = [
    { clause: "select", text: `SELECT ${select}` },
    { clause: "from", text: `FROM ${table.fromSql ?? table.name}` },
  ];
  if (query.where) lines.push({ clause: "where", text: `WHERE ${whereSql(query.where)}` });
  if (query.groupBy) lines.push({ clause: "group", text: `GROUP BY ${query.groupBy}` });
  if (query.having) lines.push({ clause: "having", text: `HAVING ${havingSql(query.having)}` });
  lines[lines.length - 1] = { ...lines[lines.length - 1], text: `${lines[lines.length - 1].text};` };
  return lines;
}

/** Which SQL line is "running" in each phase. */
export const PHASE_CLAUSE: Record<GbPhase, SqlClause | null> = {
  intro: "from",
  where: "where",
  group: "group",
  aggregate: "select",
  having: "having",
  summary: null,
};

export { formatCell, sqlLiteral };
