// Pure logic for the join-practice widget: the learner ticks the rows they
// expect in a JOIN result; we grade against computeJoinResult().
//
// The rows offered are the FULL OUTER JOIN result: every matched pair plus
// every unmatched row of either table with NULLs. Any JOIN type's result (and
// any WHERE … IS NULL filter on it) is a subset of that list.

import {
  computeJoinResult,
  generateSql,
  type JoinResultRow,
  type JoinType,
  type Side,
  type Table,
} from "@/widgets/join-visualizer/logic";

export interface JoinTask {
  type: JoinType;
  /** Adds `WHERE <table>.<idColumn> IS NULL` for the given side (anti-join). */
  whereNull?: Side;
}

export type PickVerdict = "correct" | "missed" | "wrong" | "neutral";

export interface JoinPredictionGrade {
  correct: boolean;
  /** One verdict per candidate row. */
  verdicts: PickVerdict[];
  expected: number;
  hits: number;
  missed: number;
  wrong: number;
}

/** Stable id of a result row: which left and right rows it combines. */
export function rowKey(r: Pick<JoinResultRow, "leftRowId" | "rightRowId">): string {
  return `${r.leftRowId ?? "-"}:${r.rightRowId ?? "-"}`;
}

const idColumnOf = (table: Table) => table.idColumn ?? table.columns[0];

export function candidateRows(left: Table, right: Table, leftKey: string, rightKey: string): JoinResultRow[] {
  return computeJoinResult(left, right, leftKey, rightKey, "full");
}

/** The correct result of the task (direct computation, no trace). */
export function expectedRows(
  left: Table,
  right: Table,
  leftKey: string,
  rightKey: string,
  task: JoinTask,
): JoinResultRow[] {
  const rows = computeJoinResult(left, right, leftKey, rightKey, task.type);
  if (!task.whereNull) return rows;
  const index =
    task.whereNull === "left"
      ? left.columns.indexOf(idColumnOf(left))
      : left.columns.length + right.columns.indexOf(idColumnOf(right));
  return rows.filter((r) => r.cells[index] === null);
}

export function gradeJoinPrediction(
  left: Table,
  right: Table,
  leftKey: string,
  rightKey: string,
  task: JoinTask,
  picked: ReadonlySet<string>,
): JoinPredictionGrade {
  const inResult = new Set(expectedRows(left, right, leftKey, rightKey, task).map(rowKey));
  const verdicts = candidateRows(left, right, leftKey, rightKey).map((r): PickVerdict => {
    const k = rowKey(r);
    if (picked.has(k)) return inResult.has(k) ? "correct" : "wrong";
    return inResult.has(k) ? "missed" : "neutral";
  });
  const count = (v: PickVerdict) => verdicts.filter((x) => x === v).length;
  const missed = count("missed");
  const wrong = count("wrong");
  return { correct: missed === 0 && wrong === 0, verdicts, expected: inResult.size, hits: count("correct"), missed, wrong };
}

/** The task's SQL, e.g. "SELECT * FROM users LEFT JOIN orders ON … WHERE orders.id IS NULL;". */
export function taskSql(left: Table, right: Table, leftKey: string, rightKey: string, task: JoinTask): string {
  const sql = generateSql(task.type, { left: left.name, right: right.name, leftKey, rightKey });
  if (!task.whereNull) return sql;
  const table = task.whereNull === "left" ? left : right;
  return `${sql.replace(/;$/, "")}\nWHERE ${table.name}.${idColumnOf(table)} IS NULL;`;
}
