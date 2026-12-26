// Pure subquery logic for the subquery widget. No React, no side effects.
//
// Execution model (how a teacher explains it):
// - Uncorrelated (scalar, IN, NOT IN): the subquery runs first, once. Its
//   result — one value or a list — is plugged into the outer WHERE, which then
//   checks every outer row.
// - Correlated (scalar with `correlate`, EXISTS, NOT EXISTS): the subquery
//   mentions the outer row, so it runs again for every outer row.
//
// NULL follows SQL's three-valued logic: a comparison with NULL is unknown,
// and WHERE keeps only rows whose condition is true. That is why NOT IN with a
// NULL in the list keeps nothing, while NOT EXISTS is safe.

import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import type { Trace } from "@/widgets/_shared/types";
import { aggLabel, computeGroupResult, type Aggregate } from "@/widgets/group-by/logic";
import {
  checkRow,
  compareValues,
  conditionSql,
  formatCell,
  sqlLiteral,
  type Cell,
  type Condition,
  type Row,
  type Table,
  type Truth,
  type Where,
} from "@/widgets/query-pipeline/logic";

export type { Cell, Row, Table, Truth };

// ---------------------------------------------------------------- types

export type SubqueryKind = "scalar" | "in" | "not-in" | "exists" | "not-exists";
export type CompareOp = "=" | "<>" | ">" | ">=" | "<" | "<=";

export interface InnerQuery {
  /** scalar: the aggregate the subquery returns. */
  agg?: Aggregate;
  /** in / not-in: the column the subquery returns. */
  column?: string;
  /** A plain filter on the subquery's own rows. */
  where?: Where;
  /** Correlation: inner.innerColumn = outer.outerColumn, re-run for every outer row. */
  correlate?: { innerColumn: string; outerColumn: string };
}

export interface SubqueryQuery {
  kind: SubqueryKind;
  /** Outer SELECT columns. */
  select: string[];
  /** scalar / in / not-in: the outer column compared with the subquery. */
  column?: string;
  /** scalar: comparison operator. */
  op?: CompareOp;
  inner: InnerQuery;
  /** Table aliases, for the SQL text only (needed when both sides use the same table). */
  outerAlias?: string;
  innerAlias?: string;
}

export type SqPhase = "intro" | "inner" | "outer" | "summary";
export type InnerRowState = "idle" | "used" | "skipped";
export type OuterRowState = "waiting" | "kept" | "removed";

export type InnerOutput = { kind: "value"; value: Cell } | { kind: "list"; values: Cell[] } | { kind: "count"; count: number };

export interface Check {
  /** e.g. "6200 > 5562.5" or "4 IN (1, 2, 3)". */
  text: string;
  result: Truth;
}

export interface NarrationPart {
  key: TranslationKey;
  vars?: Record<string, string | number>;
}

export interface SqFrame {
  phase: SqPhase;
  innerState: InnerRowState[];
  innerOutput: InnerOutput | null;
  activeOuter: number | null;
  outerState: OuterRowState[];
  check: Check | null;
  resultRows: { rowId: number; cells: Cell[]; isNew: boolean }[];
  narration: NarrationPart[];
}

export interface SubqueryResult {
  columns: string[];
  rowIds: number[];
  rows: Cell[][];
}

// ---------------------------------------------------------------- helpers

export function isCorrelated(q: SubqueryQuery): boolean {
  return q.kind === "exists" || q.kind === "not-exists" || !!q.inner.correlate;
}

/** SQL equality for correlation: NULL never matches. */
function keysEqual(a: Cell | undefined, b: Cell | undefined): boolean {
  return a !== null && a !== undefined && b !== null && b !== undefined && a === b;
}

function labelOf(table: Table, row: Row): string {
  return formatCell(row[table.labelColumn ?? table.columns[1] ?? table.columns[0]]);
}

const listText = (values: Cell[]) => values.map((v) => formatCell(v)).join(", ");

/** Inner rows the subquery uses, for one outer row (or overall when uncorrelated). */
function innerRowIds(inner: Table, q: SubqueryQuery, outerRow: Row | null): number[] {
  return inner.rows.flatMap((row, i) => {
    if (q.inner.where && checkRow(row, i, q.inner.where).result !== true) return [];
    const c = q.inner.correlate;
    if (c && outerRow && !keysEqual(row[c.innerColumn], outerRow[c.outerColumn])) return [];
    return [i];
  });
}

function aggregateOver(inner: Table, ids: number[], agg: Aggregate): Cell {
  const sub: Table = { ...inner, rows: ids.map((i) => inner.rows[i]) };
  return computeGroupResult(sub, { groupBy: null, aggregates: [agg] }).rows[0][0];
}

/** value IN (list), SQL semantics. */
export function inList(value: Cell, list: Cell[]): Truth {
  if (list.length === 0) return false;
  if (value === null) return null;
  if (list.some((v) => v !== null && compareValues(value, "=", v) === true)) return true;
  return list.includes(null) ? null : false;
}

function not(v: Truth): Truth {
  return v === null ? null : !v;
}

interface RowEval {
  result: Truth;
  used: number[];
  output: InnerOutput;
  check: Check;
}

function evaluateRow(outer: Table, inner: Table, q: SubqueryQuery, oi: number, uncorrelated: InnerOutput | null): RowEval {
  const row = outer.rows[oi];
  const left = q.column ? (row[q.column] ?? null) : null;
  switch (q.kind) {
    case "scalar": {
      const used = innerRowIds(inner, q, q.inner.correlate ? row : null);
      const value = uncorrelated?.kind === "value" ? uncorrelated.value : aggregateOver(inner, used, q.inner.agg!);
      const op = q.op ?? ">";
      return {
        result: compareValues(left, op, value),
        used,
        output: { kind: "value", value },
        check: { text: `${formatCell(left)} ${op} ${formatCell(value)}`, result: compareValues(left, op, value) },
      };
    }
    case "in":
    case "not-in": {
      const values = uncorrelated?.kind === "list" ? uncorrelated.values : [];
      const r = q.kind === "in" ? inList(left, values) : not(inList(left, values));
      const word = q.kind === "in" ? "IN" : "NOT IN";
      return {
        result: r,
        used: innerRowIds(inner, q, null),
        output: { kind: "list", values },
        check: { text: `${formatCell(left)} ${word} (${listText(values)})`, result: r },
      };
    }
    case "exists":
    case "not-exists": {
      const used = innerRowIds(inner, q, row);
      const exists = used.length > 0;
      const r = q.kind === "exists" ? exists : !exists;
      return {
        result: r,
        used,
        output: { kind: "count", count: used.length },
        check: { text: `${q.kind === "exists" ? "EXISTS" : "NOT EXISTS"} (${used.length})`, result: r },
      };
    }
  }
}

/** Result of an uncorrelated subquery: one value or a list. */
function runUncorrelated(inner: Table, q: SubqueryQuery): { output: InnerOutput; used: number[] } | null {
  if (isCorrelated(q)) return null;
  const used = innerRowIds(inner, q, null);
  if (q.kind === "scalar") return { output: { kind: "value", value: aggregateOver(inner, used, q.inner.agg!) }, used };
  return { output: { kind: "list", values: used.map((i) => inner.rows[i][q.inner.column!] ?? null) }, used };
}

// ---------------------------------------------------------------- result

/** The correct result, computed directly (no trace). Outer rows keep their order. */
export function computeSubqueryResult(outer: Table, inner: Table, q: SubqueryQuery): SubqueryResult {
  const pre = runUncorrelated(inner, q);
  const rowIds = outer.rows.flatMap((_, oi) =>
    evaluateRow(outer, inner, q, oi, pre?.output ?? null).result === true ? [oi] : [],
  );
  return { columns: [...q.select], rowIds, rows: rowIds.map((i) => q.select.map((c) => outer.rows[i][c] ?? null)) };
}

// ---------------------------------------------------------------- trace

export function buildSubqueryTrace(outer: Table, inner: Table, q: SubqueryQuery): Trace<SqFrame> {
  const frames: SqFrame[] = [];
  const outerState: OuterRowState[] = outer.rows.map(() => "waiting");
  let innerState: InnerRowState[] = inner.rows.map(() => "idle");
  let innerOutput: InnerOutput | null = null;
  const results: { rowId: number; cells: Cell[] }[] = [];
  let newFrom = 0;
  const base = { outer: outer.name, inner: inner.name, column: q.column ?? "", op: q.op ?? "" };
  const n = (key: TranslationKey, vars: Record<string, string | number> = {}): NarrationPart => ({
    key,
    vars: { ...base, ...vars },
  });
  const push = (phase: SqPhase, narration: NarrationPart[], activeOuter: number | null = null, check: Check | null = null) => {
    frames.push({
      phase,
      innerState: [...innerState],
      innerOutput,
      activeOuter,
      outerState: [...outerState],
      check,
      resultRows: results.map((r, i) => ({ ...r, cells: [...r.cells], isNew: i >= newFrom })),
      narration,
    });
    newFrom = results.length;
  };
  const markInner = (used: number[]) => {
    innerState = inner.rows.map((_, i) => (used.includes(i) ? "used" : q.inner.where ? "skipped" : "idle"));
  };
  const keep = (oi: number) => {
    outerState[oi] = "kept";
    results.push({ rowId: oi, cells: q.select.map((c) => outer.rows[oi][c] ?? null) });
  };

  const pre = runUncorrelated(inner, q);
  const c = q.inner.correlate;

  // Intro
  if (pre) push("intro", [n("sq.narr.intro")]);
  else {
    const link = c ? `${qualify(q.innerAlias, c.innerColumn)} = ${qualify(q.outerAlias, c.outerColumn)}` : "";
    push("intro", [n("sq.narr.introCorrelated", { link })]);
  }

  // Uncorrelated: run the subquery once
  if (pre) {
    markInner(pre.used);
    innerOutput = pre.output;
    const parts: NarrationPart[] = [];
    if (pre.output.kind === "value") {
      const agg = aggLabel(q.inner.agg!);
      const value = formatCell(pre.output.value);
      parts.push(n("sq.narr.inner.value", { agg, count: pre.used.length, value }));
      parts.push(n("sq.narr.plug.value", { value }));
    } else if (pre.output.kind === "list") {
      const values = pre.output.values;
      if (values.length === 0) parts.push(n("sq.narr.inner.empty", { innerColumn: q.inner.column! }));
      else parts.push(n("sq.narr.inner.list", { count: values.length, innerColumn: q.inner.column!, values: listText(values) }));
      parts.push(n("sq.narr.plug.list", { word: q.kind === "in" ? "IN" : "NOT IN", values: listText(values) }));
      if (values.includes(null)) parts.push(n("sq.narr.inner.listNull"));
    }
    push("inner", parts);
  }

  // Outer rows
  outer.rows.forEach((row, oi) => {
    const ev = evaluateRow(outer, inner, q, oi, pre?.output ?? null);
    const label = labelOf(outer, row);
    const left = q.column ? formatCell(row[q.column] ?? null) : "";
    const parts: NarrationPart[] = [];

    if (!pre) {
      markInner(ev.used);
      innerOutput = ev.output;
    }

    if (q.kind === "scalar") {
      const right = ev.output.kind === "value" ? formatCell(ev.output.value) : "";
      if (c) {
        parts.push(
          n("sq.narr.corr.scalar", {
            label,
            innerColumn: c.innerColumn,
            outerValue: sqlLiteral(row[c.outerColumn] ?? null),
            count: ev.used.length,
            agg: aggLabel(q.inner.agg!),
            value: right,
          }),
        );
      }
      const key: TranslationKey = c
        ? ev.result === true
          ? "sq.narr.corr.keep"
          : ev.result === false
            ? "sq.narr.corr.remove"
            : "sq.narr.corr.unknown"
        : ev.result === true
          ? "sq.narr.scalar.keep"
          : ev.result === false
            ? "sq.narr.scalar.remove"
            : "sq.narr.scalar.unknown";
      parts.push(n(key, { label, left, right }));
    } else if (q.kind === "in" || q.kind === "not-in") {
      const values = ev.output.kind === "list" ? ev.output.values : [];
      const isIn = q.kind === "in";
      let key: TranslationKey;
      if (values.length === 0) key = isIn ? "sq.narr.in.empty" : "sq.narr.notIn.empty";
      else if (row[q.column!] === null || row[q.column!] === undefined) key = "sq.narr.in.nullValue";
      else {
        const found = inList(row[q.column!] ?? null, values);
        key =
          found === true
            ? isIn
              ? "sq.narr.in.found"
              : "sq.narr.notIn.found"
            : found === false
              ? isIn
                ? "sq.narr.in.missing"
                : "sq.narr.notIn.missing"
              : isIn
                ? "sq.narr.in.unknown"
                : "sq.narr.notIn.unknown";
      }
      parts.push(n(key, { label, value: left }));
    } else {
      const cc = c!;
      const found = ev.used.length > 0;
      const isExists = q.kind === "exists";
      const key: TranslationKey = found
        ? isExists
          ? "sq.narr.exists.found"
          : "sq.narr.notExists.found"
        : isExists
          ? "sq.narr.exists.none"
          : "sq.narr.notExists.none";
      parts.push(
        n(key, { label, innerColumn: cc.innerColumn, outerValue: sqlLiteral(row[cc.outerColumn] ?? null), count: ev.used.length }),
      );
    }

    if (ev.result === true) keep(oi);
    else outerState[oi] = "removed";
    push("outer", parts, oi, ev.check);
  });

  // Summary
  if (!pre) {
    innerState = inner.rows.map(() => "idle");
    innerOutput = null;
  }
  push("summary", [
    results.length ? n("sq.narr.summary", { count: results.length, total: outer.rows.length }) : n("sq.narr.summary.none"),
  ]);

  return { frames };
}

export function narrationText(parts: NarrationPart[], locale: Locale): string {
  return parts.map((p) => t(locale, p.key, p.vars)).join(" ");
}

// ---------------------------------------------------------------- SQL

export type SqlPart = "outer" | "where" | "inner";

export interface SqlLine {
  part: SqlPart;
  text: string;
}

function qualify(alias: string | undefined, column: string): string {
  return alias ? `${alias}.${column}` : column;
}

function qualifyCondition(alias: string | undefined, cond: Condition): string {
  return conditionSql({ ...cond, column: qualify(alias, cond.column) });
}

export function generateSqlLines(outer: Table, inner: Table, q: SubqueryQuery): SqlLine[] {
  const oa = q.outerAlias;
  const ia = q.innerAlias;
  const from = (table: Table, alias?: string) => (alias ? `${table.name} ${alias}` : table.name);

  let innerSelect: string;
  if (q.kind === "scalar") innerSelect = `${q.inner.agg!.fn}(${q.inner.agg!.column === "*" ? "*" : qualify(ia, q.inner.agg!.column)})`;
  else if (q.kind === "in" || q.kind === "not-in") innerSelect = qualify(ia, q.inner.column!);
  else innerSelect = "1";

  const innerWhere: string[] = [];
  if (q.inner.correlate) innerWhere.push(`${qualify(ia, q.inner.correlate.innerColumn)} = ${qualify(oa, q.inner.correlate.outerColumn)}`);
  if (q.inner.where) {
    const combine = q.inner.where.combine ?? "AND";
    innerWhere.push(q.inner.where.conditions.map((cond) => qualifyCondition(ia, cond)).join(` ${combine} `));
  }

  let head: string;
  if (q.kind === "scalar") head = `WHERE ${qualify(oa, q.column!)} ${q.op ?? ">"} (`;
  else if (q.kind === "in") head = `WHERE ${qualify(oa, q.column!)} IN (`;
  else if (q.kind === "not-in") head = `WHERE ${qualify(oa, q.column!)} NOT IN (`;
  else if (q.kind === "exists") head = "WHERE EXISTS (";
  else head = "WHERE NOT EXISTS (";

  return [
    { part: "outer", text: `SELECT ${q.select.map((col) => qualify(oa, col)).join(", ")}` },
    { part: "outer", text: `FROM ${from(outer, oa)}` },
    { part: "where", text: head },
    { part: "inner", text: `  SELECT ${innerSelect}` },
    { part: "inner", text: `  FROM ${from(inner, ia)}` },
    ...(innerWhere.length ? [{ part: "inner" as const, text: `  WHERE ${innerWhere.join(" AND ")}` }] : []),
    { part: "where", text: ");" },
  ];
}

/** SQL parts that are "running" in each phase. */
export function activeParts(phase: SqPhase, correlated: boolean): SqlPart[] {
  switch (phase) {
    case "intro":
      return [];
    case "inner":
      return ["inner"];
    case "outer":
      return correlated ? ["where", "inner"] : ["where"];
    case "summary":
      return ["outer"];
  }
}

export { formatCell };
