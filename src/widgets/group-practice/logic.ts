// Pure grading for the group-practice widget. No React.
//
// predict: the learner fills in the result table of a GROUP BY query — which
//          groups appear (when WHERE/HAVING can remove some) and every
//          aggregate value. Candidates are the groups of the whole table, so a
//          group that WHERE empties out is still offered (and must be left out).
// build:   the learner edits a GROUP BY query; it is correct when it returns
//          the same columns and rows as the solution. Row order is ignored:
//          without ORDER BY, SQL promises no order.

import { computeGroupResult, formatCell, resultColumns, type Cell, type GroupQuery, type Table } from "@/widgets/group-by/logic";

// ---------------------------------------------------------------- predict

export interface Candidate {
  /** Group value (null = NULL group, or the single group without GROUP BY). */
  key: Cell;
}

/** Every group the table could produce, in first-seen order (WHERE ignored). */
export function candidateGroups(table: Table, query: GroupQuery): Candidate[] {
  if (query.groupBy === null) return [{ key: null }];
  const keys: Cell[] = [];
  for (const row of table.rows) {
    const key = row[query.groupBy] ?? null;
    if (!keys.includes(key)) keys.push(key);
  }
  return keys.map((key) => ({ key }));
}

/** Can a group be missing from the result? Only with WHERE or HAVING. */
export function membershipMatters(query: GroupQuery): boolean {
  return !!query.where || !!query.having;
}

export interface CandidateAnswer {
  included: boolean;
  /** Raw text per aggregate, in query order. */
  values: string[];
}

export type ValueVerdict = "correct" | "wrong";
export type GroupVerdict =
  | "correct" // membership and every value right
  | "values" // right to include it, but some value is wrong
  | "missed" // in the result, but left out
  | "extra" // not in the result, but included
  | "neutral"; // not in the result and left out

export interface PredictGrade {
  correct: boolean;
  groups: GroupVerdict[];
  /** Per group, per aggregate: null when that value isn't graded. */
  values: (ValueVerdict | null)[][];
  /** The right answer per candidate: null = not in the result. */
  expected: (Cell[] | null)[];
}

/** Parse what the learner typed: "NULL" / empty → null, numbers → number, else text. */
export function parseAnswer(raw: string): Cell | undefined {
  const s = raw.trim();
  if (s === "") return undefined; // no answer yet
  if (s.toUpperCase() === "NULL") return null;
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) ? n : s;
}

export function sameValue(answer: Cell | undefined, expected: Cell): boolean {
  if (answer === undefined) return false;
  if (answer === null || expected === null) return answer === expected;
  if (typeof expected === "number") return typeof answer === "number" && Math.abs(answer - expected) < 0.01;
  return String(answer).toLowerCase() === String(expected).toLowerCase();
}

export function gradePredict(table: Table, query: GroupQuery, answers: CandidateAnswer[]): PredictGrade {
  const result = computeGroupResult(table, query);
  const offset = query.groupBy ? 1 : 0;
  const candidates = candidateGroups(table, query);
  const expected = candidates.map((c) => {
    const row = query.groupBy ? result.rows.find((r) => r[0] === c.key) : result.rows[0];
    return row ? row.slice(offset) : null;
  });
  const mustChoose = membershipMatters(query);

  const groups: GroupVerdict[] = [];
  const values: (ValueVerdict | null)[][] = [];
  candidates.forEach((_, i) => {
    const exp = expected[i];
    const ans = answers[i] ?? { included: !mustChoose, values: [] };
    const included = mustChoose ? ans.included : true;
    if (exp === null) {
      groups.push(included ? "extra" : "neutral");
      values.push(query.aggregates.map(() => null));
      return;
    }
    if (!included) {
      groups.push("missed");
      values.push(query.aggregates.map(() => null));
      return;
    }
    const v = exp.map((e, ai): ValueVerdict => (sameValue(parseAnswer(ans.values[ai] ?? ""), e) ? "correct" : "wrong"));
    values.push(v);
    groups.push(v.every((x) => x === "correct") ? "correct" : "values");
  });

  return {
    correct: groups.every((g) => g === "correct" || g === "neutral"),
    groups,
    values,
    expected,
  };
}

// ---------------------------------------------------------------- build

export interface BuildGrade {
  correct: boolean;
  /** Columns differ (names or order). */
  columnsWrong: boolean;
  expectedColumns: string[];
  actualColumns: string[];
  expectedCount: number;
  actualCount: number;
  /** Rows in the answer that the attempt lacks, as text. */
  missingRows: string[];
  /** Rows in the attempt that the answer lacks, as text. */
  extraRows: string[];
}

const rowText = (row: Cell[]) => row.map((c) => formatCell(c)).join(" · ");

export function gradeBuild(table: Table, attempt: GroupQuery, solution: GroupQuery): BuildGrade {
  const a = computeGroupResult(table, attempt);
  const s = computeGroupResult(table, solution);
  const expectedColumns = resultColumns(solution);
  const actualColumns = resultColumns(attempt);
  const columnsWrong = expectedColumns.join("|") !== actualColumns.join("|");
  const aRows = a.rows.map(rowText);
  const sRows = s.rows.map(rowText);
  // Multiset difference: order-insensitive, duplicates respected.
  const minus = (xs: string[], ys: string[]) => {
    const left = [...ys];
    return xs.filter((x) => {
      const i = left.indexOf(x);
      if (i === -1) return true;
      left.splice(i, 1);
      return false;
    });
  };
  const missingRows = columnsWrong ? [] : minus(sRows, aRows);
  const extraRows = columnsWrong ? [] : minus(aRows, sRows);
  return {
    correct: !columnsWrong && missingRows.length === 0 && extraRows.length === 0,
    columnsWrong,
    expectedColumns,
    actualColumns,
    expectedCount: s.rows.length,
    actualCount: a.rows.length,
    missingRows,
    extraRows,
  };
}
