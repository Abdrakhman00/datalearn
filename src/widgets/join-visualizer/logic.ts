// Pure JOIN logic for the join-visualizer widget. No React, no side effects,
// so it can be unit-tested directly.

export type Cell = string | number | null;
export type Row = Record<string, Cell>;

export interface Table {
  /** Table name as used in SQL, e.g. "users". */
  name: string;
  columns: string[];
  rows: Row[];
}

export type JoinType = "inner" | "left" | "right" | "full";

export const JOIN_TYPES: readonly JoinType[] = ["inner", "left", "right", "full"];

export const JOIN_LABELS: Record<JoinType, string> = {
  inner: "INNER JOIN",
  left: "LEFT JOIN",
  right: "RIGHT JOIN",
  full: "FULL OUTER JOIN",
};

/**
 * What happened to a source row:
 * - matched: it found at least one partner in the other table
 * - kept-unmatched: no partner, but the JOIN type keeps it (other side becomes NULL)
 * - excluded: no partner, and the JOIN type drops it
 */
export type RowStatus = "matched" | "kept-unmatched" | "excluded";

export interface ResultColumn {
  side: "left" | "right";
  column: string;
  /** Qualified name, e.g. "users.id". */
  label: string;
}

export interface ResultRow {
  /** One value per result column. Missing side = null (SQL NULL). */
  cells: Cell[];
  /** Index of the source row in the left table, or null if none. */
  leftIndex: number | null;
  /** Index of the source row in the right table, or null if none. */
  rightIndex: number | null;
  kind: "matched" | "left-only" | "right-only";
}

export interface JoinResult {
  columns: ResultColumn[];
  rows: ResultRow[];
  leftStatus: RowStatus[];
  rightStatus: RowStatus[];
}

/** SQL equality: NULL never equals anything, not even NULL. */
function keysMatch(a: Cell | undefined, b: Cell | undefined): boolean {
  return a !== null && a !== undefined && b !== null && b !== undefined && a === b;
}

/**
 * Join two tables. Result row order: left rows in order (each followed by
 * its matches in right-table order), then right rows with no match.
 */
export function computeJoin(
  left: Table,
  right: Table,
  leftKey: string,
  rightKey: string,
  type: JoinType,
): JoinResult {
  const keepLeft = type === "left" || type === "full";
  const keepRight = type === "right" || type === "full";

  const columns: ResultColumn[] = [
    ...left.columns.map((column) => ({
      side: "left" as const,
      column,
      label: `${left.name}.${column}`,
    })),
    ...right.columns.map((column) => ({
      side: "right" as const,
      column,
      label: `${right.name}.${column}`,
    })),
  ];

  const leftNulls = left.columns.map((): Cell => null);
  const rightNulls = right.columns.map((): Cell => null);
  const leftCells = (r: Row) => left.columns.map((c) => r[c] ?? null);
  const rightCells = (r: Row) => right.columns.map((c) => r[c] ?? null);

  const rows: ResultRow[] = [];
  const rightHasMatch = right.rows.map(() => false);

  const leftStatus: RowStatus[] = left.rows.map((lRow, li) => {
    let matched = false;
    right.rows.forEach((rRow, ri) => {
      if (!keysMatch(lRow[leftKey], rRow[rightKey])) return;
      matched = true;
      rightHasMatch[ri] = true;
      rows.push({
        cells: [...leftCells(lRow), ...rightCells(rRow)],
        leftIndex: li,
        rightIndex: ri,
        kind: "matched",
      });
    });
    if (matched) return "matched";
    if (!keepLeft) return "excluded";
    rows.push({
      cells: [...leftCells(lRow), ...rightNulls],
      leftIndex: li,
      rightIndex: null,
      kind: "left-only",
    });
    return "kept-unmatched";
  });

  const rightStatus: RowStatus[] = right.rows.map((rRow, ri) => {
    if (rightHasMatch[ri]) return "matched";
    if (!keepRight) return "excluded";
    rows.push({
      cells: [...leftNulls, ...rightCells(rRow)],
      leftIndex: null,
      rightIndex: ri,
      kind: "right-only",
    });
    return "kept-unmatched";
  });

  return { columns, rows, leftStatus, rightStatus };
}

export interface SqlNames {
  left?: string;
  right?: string;
  leftKey?: string;
  rightKey?: string;
}

/** SQL for the selected JOIN. Defaults match the widget's default tables. */
export function generateSql(
  type: JoinType,
  { left = "users", right = "orders", leftKey = "id", rightKey = "user_id" }: SqlNames = {},
): string {
  return [
    "SELECT *",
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
] as const;
