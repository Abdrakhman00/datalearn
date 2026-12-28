// Pure JOIN logic for the join-visualizer widget. No React, no side effects:
// everything here can be unit-tested directly.
//
// Execution model (how a teacher explains it, not how a real engine optimizes):
// - INNER / LEFT: walk the left table. For each left row, scan the right table.
//   Each match adds one result row. No match: INNER skips, LEFT adds NULLs.
// - RIGHT: mirror of LEFT, walking the right table.
// - FULL OUTER: a LEFT pass, then a second pass adding right rows that never
//   matched, with NULLs on the left.

import { t, type TranslationKey } from "@/lib/i18n";
import type { Locale } from "@/types/content";
import type { Trace } from "@/widgets/_shared/types";

// ---------------------------------------------------------------- types

export type Cell = string | number | null;
export type Row = Record<string, Cell>;

export interface Table {
  /** Table name as used in SQL, e.g. "users". */
  name: string;
  columns: string[];
  rows: Row[];
  /** Used in narration ("user #4 Dana"). Defaults to the table name. */
  singular?: string;
  /** Column shown after "#". Defaults to the first column. */
  idColumn?: string;
  /** Human-friendly column, e.g. "name". Defaults to the second column. */
  labelColumn?: string;
}

export type JoinType = "inner" | "left" | "right" | "full";
export type Granularity = "row" | "comparison";
export type Side = "left" | "right";

export const JOIN_TYPES: readonly JoinType[] = ["inner", "left", "right", "full"];

export const JOIN_LABELS: Record<JoinType, string> = {
  inner: "INNER JOIN",
  left: "LEFT JOIN",
  right: "RIGHT JOIN",
  full: "FULL OUTER JOIN",
};

export type SourceRowStatus =
  | "waiting" // not looked at yet
  | "active" // being processed right now
  | "matched" // found at least one partner
  | "kept-with-null" // no partner, kept anyway; other side is NULL
  | "skipped"; // no partner, not in the result

export interface JoinResultRow {
  /** Left table columns, then right table columns. Missing side = null. */
  cells: Cell[];
  /** Row index in the left table, or null for a NULL-filled left side. */
  leftRowId: number | null;
  rightRowId: number | null;
}

export interface FrameResultRow extends JoinResultRow {
  /** True if this row was added in this frame. */
  isNew: boolean;
}

export interface Comparison {
  leftValue: Cell;
  rightValue: Cell;
  isMatch: boolean;
}

export interface NarrationPart {
  key: TranslationKey;
  vars?: Record<string, string | number>;
}

export interface JoinFrame {
  phase: "intro" | "scan" | "second-pass" | "summary";
  /** Table being walked in this frame (its active row gets the pointer). */
  driver: Side;
  /** Row index in the left table, or null. */
  activeLeftRowId: number | null;
  /** Row index in the right table, or null. */
  activeRightRowId: number | null;
  comparison: Comparison | null;
  leftStatus: SourceRowStatus[];
  rightStatus: SourceRowStatus[];
  resultRows: FrameResultRow[];
  /** One or more sentences; render with narrationText(). */
  narration: NarrationPart[];
}

// ---------------------------------------------------------------- helpers

/** SQL equality: NULL never equals anything, not even NULL. */
function keysMatch(a: Cell | undefined, b: Cell | undefined): boolean {
  return a !== null && a !== undefined && b !== null && b !== undefined && a === b;
}

export function formatCell(value: Cell | undefined): string {
  return value === null || value === undefined ? "NULL" : String(value);
}

function labelOf(table: Table, row: Row): string {
  const col = table.labelColumn ?? table.columns[1] ?? table.columns[0];
  return formatCell(row[col]);
}

function describeRow(table: Table, row: Row): string {
  const idCol = table.idColumn ?? table.columns[0];
  return `${table.singular ?? table.name} #${formatCell(row[idCol])} ${labelOf(table, row)}`;
}

function makeCells(left: Table, right: Table, li: number | null, ri: number | null): Cell[] {
  const l = left.columns.map((c) => (li === null ? null : (left.rows[li][c] ?? null)));
  const r = right.columns.map((c) => (ri === null ? null : (right.rows[ri][c] ?? null)));
  return [...l, ...r];
}

/** Short names for the two tables in SQL, e.g. { left: "u", right: "o" }. */
export interface Aliases {
  left: string;
  right: string;
}

/** One column in SELECT, e.g. { side: "left", column: "name" } → u.name. */
export interface SelectColumn {
  side: Side;
  column: string;
}

/**
 * Qualified result column names, e.g. ["users.id", "users.name", "orders.id", ...],
 * or with aliases ["u.id", "u.name", "o.id", ...].
 */
export function resultColumns(left: Table, right: Table, aliases?: Aliases): string[] {
  return [
    ...left.columns.map((c) => `${aliases?.left ?? left.name}.${c}`),
    ...right.columns.map((c) => `${aliases?.right ?? right.name}.${c}`),
  ];
}

/** Positions of the SELECT columns inside a joined row's cells. */
export function selectIndexes(left: Table, right: Table, select: SelectColumn[]): number[] {
  return select.map((s) =>
    s.side === "left" ? left.columns.indexOf(s.column) : left.columns.length + right.columns.indexOf(s.column),
  );
}

/** "u.name, o.product" */
export function selectList(left: Table, right: Table, select: SelectColumn[], aliases?: Aliases): string {
  return select.map((s) => `${s.side === "left" ? (aliases?.left ?? left.name) : (aliases?.right ?? right.name)}.${s.column}`).join(", ");
}

/**
 * The query's final result: the joined rows, keeping only the SELECT columns.
 * Without `select` (SELECT *), every column.
 */
export function computeSelectResult(
  left: Table,
  right: Table,
  leftKey: string,
  rightKey: string,
  type: JoinType,
  select?: SelectColumn[],
): Cell[][] {
  const rows = computeJoinResult(left, right, leftKey, rightKey, type);
  if (!select?.length) return rows.map((r) => r.cells);
  const idx = selectIndexes(left, right, select);
  return rows.map((r) => idx.map((i) => r.cells[i] ?? null));
}

export function narrationText(parts: NarrationPart[], locale: Locale): string {
  return parts.map((p) => t(locale, p.key, p.vars)).join(" ");
}

// ---------------------------------------------------------------- result

/**
 * The correct JOIN result, computed directly (no trace). Row order matches
 * the trace: walk the driving table in order, matches in the other table's
 * order; FULL appends never-matched right rows at the end.
 */
export function computeJoinResult(
  left: Table,
  right: Table,
  leftKey: string,
  rightKey: string,
  type: JoinType,
): JoinResultRow[] {
  const out: JoinResultRow[] = [];
  const add = (li: number | null, ri: number | null) =>
    out.push({ cells: makeCells(left, right, li, ri), leftRowId: li, rightRowId: ri });

  if (type === "right") {
    right.rows.forEach((r, ri) => {
      const matches = left.rows.flatMap((l, li) => (keysMatch(l[leftKey], r[rightKey]) ? [li] : []));
      if (matches.length) matches.forEach((li) => add(li, ri));
      else add(null, ri);
    });
    return out;
  }

  const rightMatched = right.rows.map(() => false);
  left.rows.forEach((l, li) => {
    const matches = right.rows.flatMap((r, ri) => (keysMatch(l[leftKey], r[rightKey]) ? [ri] : []));
    matches.forEach((ri) => {
      rightMatched[ri] = true;
      add(li, ri);
    });
    if (!matches.length && type !== "inner") add(li, null);
  });
  if (type === "full") {
    rightMatched.forEach((matched, ri) => {
      if (!matched) add(null, ri);
    });
  }
  return out;
}

// ---------------------------------------------------------------- trace

const GOAL_KEY: Record<JoinType, TranslationKey> = {
  inner: "join.narr.goal.inner",
  left: "join.narr.goal.left",
  right: "join.narr.goal.right",
  full: "join.narr.goal.full",
};

const SUMMARY_KEY: Record<JoinType, TranslationKey> = {
  inner: "join.narr.summary.inner",
  left: "join.narr.summary.left",
  right: "join.narr.summary.right",
  full: "join.narr.summary.full",
};

export function buildJoinTrace(
  left: Table,
  right: Table,
  leftKey: string,
  rightKey: string,
  type: JoinType,
  granularity: Granularity = "row",
): Trace<JoinFrame> {
  const driver: Side = type === "right" ? "right" : "left";
  const other: Side = driver === "left" ? "right" : "left";
  const tables = { left, right };
  const keys = { left: leftKey, right: rightKey };
  const D = tables[driver];
  const O = tables[other];
  const dKey = keys[driver];
  const oKey = keys[other];
  const keepDriving = type !== "inner";

  const status: Record<Side, SourceRowStatus[]> = {
    left: left.rows.map(() => "waiting"),
    right: right.rows.map(() => "waiting"),
  };
  const results: JoinResultRow[] = [];
  let newFrom = 0; // results added since the last frame are "new"
  const frames: JoinFrame[] = [];

  const baseVars = {
    join: JOIN_LABELS[type],
    left: left.name,
    right: right.name,
    driver: D.name,
    other: O.name,
    driverKey: dKey,
    otherKey: oKey,
  };
  const n = (key: TranslationKey, vars: Record<string, string | number> = {}): NarrationPart => ({
    key,
    vars: { ...baseVars, ...vars },
  });

  /** Map (driving row, other row) indexes to left/right. */
  const ids = (d: number | null, o: number | null) =>
    driver === "left"
      ? { activeLeftRowId: d, activeRightRowId: o }
      : { activeLeftRowId: o, activeRightRowId: d };

  const addResult = (li: number | null, ri: number | null) =>
    results.push({ cells: makeCells(left, right, li, ri), leftRowId: li, rightRowId: ri });
  const addDriven = (d: number, o: number | null) =>
    driver === "left" ? addResult(d, o) : addResult(o, d);

  const push = (
    phase: JoinFrame["phase"],
    frameDriver: Side,
    active: { activeLeftRowId: number | null; activeRightRowId: number | null },
    comparison: Comparison | null,
    narration: NarrationPart[],
  ) => {
    frames.push({
      phase,
      driver: frameDriver,
      ...active,
      comparison,
      leftStatus: [...status.left],
      rightStatus: [...status.right],
      resultRows: results.map((r, i) => ({ ...r, isNew: i >= newFrom })),
      narration,
    });
    newFrom = results.length;
  };

  // Intro
  push("intro", driver, ids(null, null), null, [n("join.narr.intro"), n(GOAL_KEY[type])]);

  // Main pass over the driving table
  D.rows.forEach((dRow, di) => {
    const dVal = dRow[dKey] ?? null;
    const rowVars = { row: describeRow(D, dRow), label: labelOf(D, dRow), value: formatCell(dVal) };
    const take = n("join.narr.take", rowVars);

    // No partner found: keep with NULLs or skip, depending on JOIN type.
    const decide = (): NarrationPart => {
      if (keepDriving) {
        addDriven(di, null);
        status[driver][di] = "kept-with-null";
        return n("join.narr.keep", rowVars);
      }
      status[driver][di] = "skipped";
      return n("join.narr.skip", rowVars);
    };

    if (granularity === "row") {
      const matches = O.rows.flatMap((oRow, oi) => (keysMatch(dVal, oRow[oKey]) ? [oi] : []));
      let narration: NarrationPart[];
      if (matches.length) {
        matches.forEach((oi) => {
          addDriven(di, oi);
          status[other][oi] = "matched";
        });
        status[driver][di] = "matched";
        const list = matches.map((oi) => describeRow(O, O.rows[oi])).join(", ");
        narration = [
          take,
          matches.length === 1
            ? n("join.narr.foundOne", { ...rowVars, match: list })
            : n("join.narr.foundMany", { ...rowVars, count: matches.length, matches: list }),
        ];
      } else {
        narration = [
          take,
          n(dVal === null ? "join.narr.nullKey" : "join.narr.noneFound", rowVars),
          decide(),
        ];
      }
      push("scan", driver, ids(di, null), null, narration);
      return;
    }

    // granularity === "comparison": one frame per single comparison
    status[driver][di] = "active";
    let anyMatch = false;
    O.rows.forEach((oRow, oi) => {
      const oVal = oRow[oKey] ?? null;
      const isMatch = keysMatch(dVal, oVal);
      if (isMatch) {
        anyMatch = true;
        addDriven(di, oi);
        status[other][oi] = "matched";
      }
      if (anyMatch && oi === O.rows.length - 1) status[driver][di] = "matched";
      const comparison: Comparison =
        driver === "left"
          ? { leftValue: dVal, rightValue: oVal, isMatch }
          : { leftValue: oVal, rightValue: dVal, isMatch };
      const cmpVars = {
        ...rowVars,
        a: formatCell(dVal),
        b: formatCell(oVal),
        match: describeRow(O, oRow),
      };
      const cmpKey: TranslationKey = isMatch
        ? "join.narr.compareMatch"
        : dVal === null || oVal === null
          ? "join.narr.compareNull"
          : "join.narr.compareNoMatch";
      const parts = [n(cmpKey, cmpVars)];
      if (oi === 0) parts.unshift(take);
      push("scan", driver, ids(di, oi), comparison, parts);
    });
    if (!anyMatch) {
      const parts = [n("join.narr.checkedAll", rowVars), decide()];
      if (O.rows.length === 0) parts.unshift(take);
      push("scan", driver, ids(di, null), null, parts);
    }
  });

  // FULL OUTER: second pass over right rows that never matched
  if (type === "full") {
    const unmatched = right.rows.flatMap((_, ri) => (status.right[ri] === "waiting" ? [ri] : []));
    push(
      "second-pass",
      "right",
      { activeLeftRowId: null, activeRightRowId: null },
      null,
      [n(unmatched.length ? "join.narr.secondPass" : "join.narr.secondPassNone")],
    );
    unmatched.forEach((ri) => {
      const row = right.rows[ri];
      addResult(null, ri);
      status.right[ri] = "kept-with-null";
      push("second-pass", "right", { activeLeftRowId: null, activeRightRowId: ri }, null, [
        n("join.narr.secondPassRow", { row: describeRow(right, row), label: labelOf(right, row) }),
      ]);
    });
  }

  // Summary: anything never reached is not in the result
  for (const side of ["left", "right"] as const) {
    status[side] = status[side].map((s) => (s === "waiting" ? "skipped" : s));
  }
  push("summary", driver, ids(null, null), null, [
    n("join.narr.summary", { count: results.length }),
    n(SUMMARY_KEY[type]),
  ]);

  return { frames };
}

// ---------------------------------------------------------------- SQL

export interface SqlNames {
  left?: string;
  right?: string;
  leftKey?: string;
  rightKey?: string;
  /** With aliases, the SQL reads like the lessons: FROM users u … ON u.id = o.user_id. */
  aliases?: Aliases;
  /** Already formatted SELECT list ("u.name, o.product"); default "*". */
  select?: string;
}

/** SQL for the selected JOIN. Defaults match the widget's default tables. */
export function generateSql(
  type: JoinType,
  { left = "users", right = "orders", leftKey = "id", rightKey = "user_id", aliases, select = "*" }: SqlNames = {},
): string {
  if (aliases) {
    return [
      `SELECT ${select}`,
      `FROM ${left} ${aliases.left}`,
      `${JOIN_LABELS[type]} ${right} ${aliases.right} ON ${aliases.left}.${leftKey} = ${aliases.right}.${rightKey};`,
    ].join("\n");
  }
  return [
    `SELECT ${select}`,
    `FROM ${left}`,
    `${JOIN_LABELS[type]} ${right}`,
    `  ON ${left}.${leftKey} = ${right}.${rightKey};`,
  ].join("\n");
}

export const SQL_KEYWORDS = [
  "SELECT",
  "FROM",
  "INNER",
  "LEFT",
  "RIGHT",
  "FULL",
  "OUTER",
  "JOIN",
  "ON",
  "WHERE",
  "IS",
  "NULL",
] as const;
