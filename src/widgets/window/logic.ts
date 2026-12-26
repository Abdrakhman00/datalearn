// Pure window-function logic for the window widget. No React, no side effects.
//
// Execution model (how a teacher explains it):
// 1. PARTITION BY splits the rows into partitions (no PARTITION BY: one
//    partition, the whole table). Unlike GROUP BY, nothing collapses.
// 2. ORDER BY sorts the rows inside each partition.
// 3. For every row, the function looks at that row's window and writes one
//    value into a new column. Every row stays: N rows in, N rows out.
//
// Semantics follow PostgreSQL defaults:
// - Aggregates without ORDER BY see the whole partition. With ORDER BY the
//   default frame is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, so a
//   running total includes the current row's peers (rows tied on ORDER BY).
// - RANK / DENSE_RANK give peers the same number; ROW_NUMBER doesn't, and the
//   order among peers is not guaranteed (here: original table order).
// - NULLs sort last for ASC and first for DESC.

import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import type { Trace } from "@/widgets/_shared/types";
import { computeGroupResult, type AggFn } from "@/widgets/group-by/logic";
import {
  checkRow,
  formatCell,
  whereSql,
  type Cell,
  type OrderKey,
  type Row,
  type Table as BaseTable,
  type Where,
} from "@/widgets/query-pipeline/logic";

export type { Cell, OrderKey, Row, Where };

/** A table; `labelColumns` names a row in narration by several columns ("North Mar 2"). */
export type Table = BaseTable & { labelColumns?: string[] };

// ---------------------------------------------------------------- types

export type RankFn = "ROW_NUMBER" | "RANK" | "DENSE_RANK";
export type OffsetFn = "LAG" | "LEAD";

export type WindowFunction =
  | { fn: RankFn; as?: string }
  /** column "*" only with COUNT. */
  | { fn: AggFn; column: string; as?: string }
  | { fn: OffsetFn; column: string; offset?: number; as?: string };

export interface WindowQuery {
  /** Plain columns, shown before the window columns. */
  select: string[];
  /** Window columns; they all share the same OVER (...). */
  functions: WindowFunction[];
  partitionBy?: string;
  orderBy?: OrderKey[];
  /**
   * "rows": ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW — a running
   * aggregate stops at the current row even when later rows tie with it.
   * Default (omitted): RANGE, PostgreSQL's default, which includes ties.
   */
  frame?: "rows";
  /**
   * Filter on a window column. Window functions can't be used in WHERE, so
   * the query becomes WITH name AS (...) SELECT * FROM name WHERE ...
   */
  filter?: { name: string; where: Where };
}

export type WinPhase = "intro" | "arrange" | "compute" | "filter" | "summary";

export interface Partition {
  /** Partition value; null for the NULL partition (or the whole table). */
  key: Cell;
  /** Source row indexes in window order. */
  rowIds: number[];
}

export interface NarrationPart {
  key: TranslationKey;
  vars?: Record<string, string | number>;
}

export interface WinFrame {
  phase: WinPhase;
  /** false: rows in table order. true: grouped into partitions and sorted. */
  arranged: boolean;
  /** Row being computed. */
  activeRow: number | null;
  /** Rows the first function looks at for the active row. */
  windowRows: number[];
  /** Per source row: the window values once computed, else null. */
  values: (Cell[] | null)[];
  /** Per source row, once the filter ran: passes WHERE? (null before.) */
  kept: (boolean | null)[];
  narration: NarrationPart[];
}

export interface WindowResult {
  columns: string[];
  rows: Cell[][];
}

// ---------------------------------------------------------------- helpers

export function isRankFn(f: WindowFunction): f is { fn: RankFn; as?: string } {
  return f.fn === "ROW_NUMBER" || f.fn === "RANK" || f.fn === "DENSE_RANK";
}

export function isOffsetFn(f: WindowFunction): f is { fn: OffsetFn; column: string; offset?: number; as?: string } {
  return f.fn === "LAG" || f.fn === "LEAD";
}

/** ROW_NUMBER(), AVG(salary), LAG(revenue), LAG(revenue, 2). */
export function fnSql(f: WindowFunction): string {
  if (isRankFn(f)) return `${f.fn}()`;
  if (isOffsetFn(f)) return `${f.fn}(${f.column}${f.offset && f.offset !== 1 ? `, ${f.offset}` : ""})`;
  return `${f.fn}(${f.column})`;
}

export function fnColumn(f: WindowFunction): string {
  return f.as ?? fnSql(f);
}

export function orderText(keys: OrderKey[]): string {
  return keys.map((k) => (k.dir === "DESC" ? `${k.column} DESC` : k.column)).join(", ");
}

export function overSql(q: WindowQuery): string {
  const parts = [
    ...(q.partitionBy ? [`PARTITION BY ${q.partitionBy}`] : []),
    ...(q.orderBy?.length ? [`ORDER BY ${orderText(q.orderBy)}`] : []),
  ];
  if (q.frame === "rows" && q.orderBy?.length) parts.push("ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW");
  return `OVER (${parts.join(" ")})`;
}

export function resultColumns(q: WindowQuery): string[] {
  return [...q.select, ...q.functions.map(fnColumn)];
}

function compareCells(x: Cell, y: Cell, dir: "ASC" | "DESC"): number {
  if (x === y) return 0;
  // NULL behaves as larger than any value (PostgreSQL default).
  let cmp: number;
  if (x === null) cmp = 1;
  else if (y === null) cmp = -1;
  else cmp = x < y ? -1 : x > y ? 1 : 0;
  return dir === "ASC" ? cmp : -cmp;
}

function compareRows(a: Row, b: Row, keys: OrderKey[]): number {
  for (const k of keys) {
    const c = compareCells(a[k.column] ?? null, b[k.column] ?? null, k.dir);
    if (c !== 0) return c;
  }
  return 0;
}

/** Partitions in first-seen order, each sorted by ORDER BY (stable). */
export function buildPartitions(table: Table, q: WindowQuery): Partition[] {
  const parts: Partition[] = [];
  table.rows.forEach((row, i) => {
    const key = q.partitionBy ? (row[q.partitionBy] ?? null) : null;
    const p = parts.find((x) => x.key === key);
    if (p) p.rowIds.push(i);
    else parts.push({ key, rowIds: [i] });
  });
  const keys = q.orderBy ?? [];
  if (keys.length) for (const p of parts) p.rowIds.sort((a, b) => compareRows(table.rows[a], table.rows[b], keys) || a - b);
  return parts;
}

/** Display order: partition after partition. */
export function windowOrder(table: Table, q: WindowQuery): number[] {
  return buildPartitions(table, q).flatMap((p) => p.rowIds);
}

function labelOf(table: Table, i: number): string {
  const columns = table.labelColumns ?? [table.labelColumn ?? table.columns[1] ?? table.columns[0]];
  return columns.map((c) => formatCell(table.rows[i][c] ?? null)).join(" ");
}

interface Computed {
  value: Cell;
  /** Rows this function looked at. */
  window: number[];
  narration: NarrationPart;
}

function aggregate(table: Table, ids: number[], fn: AggFn, column: string): Cell {
  const sub: Table = { ...table, rows: ids.map((i) => table.rows[i]) };
  return computeGroupResult(sub, { groupBy: null, aggregates: [{ fn, column }] }).rows[0]?.[0] ?? null;
}

function computeOne(table: Table, q: WindowQuery, part: Partition, pos: number, f: WindowFunction, partName: string): Computed {
  const ids = part.rowIds;
  const self = ids[pos];
  const label = labelOf(table, self);
  const keys = q.orderBy ?? [];
  const peer = (a: number, b: number) => keys.length > 0 && compareRows(table.rows[a], table.rows[b], keys) === 0;
  const firstPeer = ids.findIndex((id) => id === self || peer(id, self));
  let lastPeer = pos;
  while (lastPeer + 1 < ids.length && peer(ids[lastPeer + 1], self)) lastPeer++;
  const peers = ids.filter((id) => id !== self && peer(id, self)).map((id) => labelOf(table, id));

  if (isRankFn(f)) {
    const upTo = ids.slice(0, pos + 1);
    if (f.fn === "ROW_NUMBER") {
      return {
        value: pos + 1,
        window: upTo,
        narration: { key: peers.length ? "win.narr.rowNumber.tie" : "win.narr.rowNumber", vars: { label, n: pos + 1, part: partName, peers: peers.join(", ") } },
      };
    }
    if (f.fn === "RANK") {
      const value = firstPeer + 1;
      return {
        value,
        window: ids.slice(0, lastPeer + 1),
        narration: peers.length
          ? { key: "win.narr.rank.tie", vars: { label, peers: peers.join(", "), value, ahead: firstPeer } }
          : { key: firstPeer === 1 ? "win.narr.rank.one" : "win.narr.rank", vars: { label, ahead: firstPeer, value } },
      };
    }
    // DENSE_RANK: distinct ORDER BY values up to this row.
    let value = 0;
    ids.slice(0, lastPeer + 1).forEach((id, k) => {
      if (k === 0 || !peer(id, ids[k - 1])) value++;
    });
    return {
      value,
      window: ids.slice(0, lastPeer + 1),
      narration: {
        key: peers.length ? "win.narr.dense.tie" : "win.narr.dense",
        vars: { label, value, peers: peers.join(", "), order: keys.map((k) => k.column).join(", ") },
      },
    };
  }

  if (isOffsetFn(f)) {
    const offset = f.offset ?? 1;
    const target = f.fn === "LAG" ? pos - offset : pos + offset;
    const lag = f.fn === "LAG";
    if (target < 0 || target >= ids.length) {
      return {
        value: null,
        window: [],
        narration: { key: lag ? "win.narr.lag.none" : "win.narr.lead.none", vars: { label, part: partName, offset, fn: fnSql(f) } },
      };
    }
    const tid = ids[target];
    const value = table.rows[tid][f.column] ?? null;
    return {
      value,
      window: [tid],
      narration: {
        key: lag ? "win.narr.lag" : "win.narr.lead",
        vars: { label, target: labelOf(table, tid), fn: fnSql(f), value: formatCell(value), offset },
      },
    };
  }

  // Aggregate: whole partition, or running up to the last peer (RANGE) or the current row (ROWS).
  const running = keys.length > 0;
  const rowsFrame = q.frame === "rows";
  const window = running ? ids.slice(0, (rowsFrame ? pos : lastPeer) + 1) : ids;
  const value = aggregate(table, window, f.fn, f.column);
  const vars = { label, agg: fnSql(f), value: formatCell(value), count: window.length, part: partName, peers: peers.join(", ") };
  if (!running) return { value, window, narration: { key: "win.narr.agg", vars } };
  const key: TranslationKey =
    window.length === 1 && !(lastPeer > pos && !rowsFrame)
      ? "win.narr.running.first"
      : rowsFrame
        ? peers.length
          ? "win.narr.running.rowsTie"
          : "win.narr.running"
        : lastPeer > pos
          ? "win.narr.running.peers"
          : "win.narr.running";
  return { value, window, narration: { key, vars } };
}

function partitionName(table: Table, q: WindowQuery, p: Partition): string {
  return q.partitionBy ? formatCell(p.key) : table.name;
}

/** Every function's value for every source row. */
function computeAll(table: Table, q: WindowQuery): { values: Cell[][]; details: Computed[][] } {
  const values: Cell[][] = table.rows.map(() => []);
  const details: Computed[][] = table.rows.map(() => []);
  for (const p of buildPartitions(table, q)) {
    const name = partitionName(table, q, p);
    p.rowIds.forEach((id, pos) => {
      const cs = q.functions.map((f) => computeOne(table, q, p, pos, f, name));
      details[id] = cs;
      values[id] = cs.map((c) => c.value);
    });
  }
  return { values, details };
}

// ---------------------------------------------------------------- result

function cellsOf(table: Table, q: WindowQuery, i: number, values: Cell[] | null): Cell[] {
  return [...q.select.map((c) => table.rows[i][c] ?? null), ...(values ?? q.functions.map(() => null))];
}

/** Does the row pass the filter? (Its select + window columns, by name.) */
function passesFilter(q: WindowQuery, cells: Cell[]): boolean {
  if (!q.filter) return true;
  const row = Object.fromEntries(resultColumns(q).map((c, k) => [c, cells[k] ?? null])) as Row;
  return checkRow(row, 0, q.filter.where).result === true;
}

/** Per source row (table order): every window function's value. */
export function computeRowValues(table: Table, q: WindowQuery): Cell[][] {
  return computeAll(table, q).values;
}

/** Per source row (table order): is it in the result (passes the filter)? */
export function computeKept(table: Table, q: WindowQuery): boolean[] {
  const { values } = computeAll(table, q);
  return table.rows.map((_, i) => passesFilter(q, cellsOf(table, q, i, values[i])));
}

/** Names a source row in narration and tasks: "Alice", "North Mar 2". */
export function rowLabel(table: Table, i: number): string {
  return labelOf(table, i);
}

/** The correct result, computed directly (no trace), in window order. */
export function computeWindowResult(table: Table, q: WindowQuery): WindowResult {
  const { values } = computeAll(table, q);
  return {
    columns: resultColumns(q),
    rows: windowOrder(table, q)
      .map((i) => cellsOf(table, q, i, values[i]))
      .filter((cells) => passesFilter(q, cells)),
  };
}

/** A frame's table, in window order, without rows the filter removed (rows not yet computed have NULL values). */
export function frameRows(table: Table, q: WindowQuery, frame: WinFrame): Cell[][] {
  return windowOrder(table, q)
    .filter((i) => frame.kept[i] !== false)
    .map((i) => cellsOf(table, q, i, frame.values[i]));
}

// ---------------------------------------------------------------- trace

export function buildWindowTrace(table: Table, q: WindowQuery): Trace<WinFrame> {
  const frames: WinFrame[] = [];
  const parts = buildPartitions(table, q);
  const { details } = computeAll(table, q);
  const values: (Cell[] | null)[] = table.rows.map(() => null);
  const kept: (boolean | null)[] = table.rows.map(() => null);
  const order = q.orderBy ?? [];

  const push = (f: Omit<WinFrame, "values" | "kept" | "activeRow" | "windowRows"> & Partial<Pick<WinFrame, "activeRow" | "windowRows">>) =>
    frames.push({ activeRow: null, windowRows: [], ...f, values: values.map((v) => (v ? [...v] : null)), kept: [...kept] });

  // Intro
  push({
    phase: "intro",
    arranged: false,
    narration: [
      q.filter
        ? { key: "win.narr.introFilter", vars: { count: table.rows.length, table: table.name, name: q.filter.name } }
        : { key: "win.narr.intro", vars: { count: table.rows.length, table: table.name } },
    ],
  });

  // Arrange
  const narr: NarrationPart[] = [];
  if (q.partitionBy) {
    narr.push({
      key: "win.narr.partition",
      vars: { column: q.partitionBy, count: parts.length, list: parts.map((p) => `${formatCell(p.key)} (${p.rowIds.length})`).join(", ") },
    });
  } else {
    narr.push({ key: "win.narr.noPartition", vars: { count: table.rows.length, table: table.name } });
  }
  if (order.length) narr.push({ key: q.partitionBy ? "win.narr.order" : "win.narr.orderAll", vars: { order: orderText(order) } });
  push({ phase: "arrange", arranged: true, narration: narr });

  // Compute, row by row in window order
  for (const p of parts) {
    for (const id of p.rowIds) {
      const cs = details[id];
      values[id] = cs.map((c) => c.value);
      push({ phase: "compute", arranged: true, activeRow: id, windowRows: cs[0]?.window ?? [], narration: cs.map((c) => c.narration) });
    }
  }

  // Filter (step 2 of WITH ... SELECT * FROM name WHERE ...)
  if (q.filter) {
    const passed: string[] = [];
    for (const p of parts) {
      for (const id of p.rowIds) {
        kept[id] = passesFilter(q, cellsOf(table, q, id, values[id]));
        if (kept[id]) passed.push(labelOf(table, id));
      }
    }
    push({
      phase: "filter",
      arranged: true,
      narration: [
        {
          key: passed.length ? "win.narr.filter" : "win.narr.filter.none",
          vars: { name: q.filter.name, cond: whereSql(q.filter.where), kept: passed.length, count: table.rows.length, list: passed.join(", ") },
        },
      ],
    });
  }

  // Summary
  const out = kept.filter((k) => k !== false).length;
  push({
    phase: "summary",
    arranged: true,
    narration: [q.filter ? { key: "win.narr.summaryFilter", vars: { count: table.rows.length, kept: out } } : { key: "win.narr.summary", vars: { count: table.rows.length } }],
  });

  return { frames };
}

export function narrationText(parts: NarrationPart[], locale: Locale): string {
  return parts.map((p) => t(locale, p.key, p.vars)).join(" ");
}

// ---------------------------------------------------------------- SQL

export type SqlPart = "select" | "window" | "from" | "filter";

export interface SqlLine {
  part: SqlPart;
  text: string;
}

export function generateSqlLines(table: Table, q: WindowQuery): SqlLine[] {
  const over = overSql(q);
  const pad = q.filter ? "  " : "";
  const fns = q.functions.map((f, i): SqlLine => {
    const as = f.as ? ` AS ${f.as}` : "";
    const comma = i < q.functions.length - 1 ? "," : "";
    return { part: "window", text: `${pad}       ${fnSql(f)} ${over}${as}${comma}` };
  });
  const inner: SqlLine[] = [
    { part: "select", text: `${pad}SELECT ${q.select.join(", ")}${q.functions.length ? "," : ""}` },
    ...fns,
    { part: "from", text: `${pad}FROM ${table.name}${q.filter ? "" : ";"}` },
  ];
  if (!q.filter) return inner;
  return [
    { part: "select", text: `WITH ${q.filter.name} AS (` },
    ...inner,
    { part: "from", text: ")" },
    { part: "filter", text: "SELECT *" },
    { part: "filter", text: `FROM ${q.filter.name}` },
    { part: "filter", text: `WHERE ${whereSql(q.filter.where)};` },
  ];
}

/** SQL parts to highlight in each phase. */
export function activeParts(phase: WinPhase): SqlPart[] {
  if (phase === "arrange" || phase === "compute") return ["window"];
  if (phase === "filter") return ["filter"];
  return [];
}

export { formatCell };
