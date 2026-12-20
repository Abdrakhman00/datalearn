// Pure grading for the predict-output widget: the learner picks the source
// rows they expect in the result; we compare with runQuery().

import { runQuery, type Query, type Table } from "@/widgets/query-pipeline/logic";

export type PickVerdict =
  | "correct" // picked, and in the result
  | "missed" // not picked, but in the result
  | "wrong" // picked, but not in the result
  | "neutral"; // not picked, not in the result

export interface PredictionGrade {
  correct: boolean;
  /** One verdict per source row. */
  verdicts: PickVerdict[];
  expected: number;
  hits: number;
  missed: number;
  wrong: number;
}

/** Membership only: for ORDER BY … LIMIT the learner predicts which rows, not their order. */
export function gradePrediction(table: Table, query: Query, picked: ReadonlySet<number>): PredictionGrade {
  const inResult = new Set(runQuery(table, query).rowIds);
  const verdicts = table.rows.map((_, i): PickVerdict => {
    if (picked.has(i)) return inResult.has(i) ? "correct" : "wrong";
    return inResult.has(i) ? "missed" : "neutral";
  });
  const count = (v: PickVerdict) => verdicts.filter((x) => x === v).length;
  const missed = count("missed");
  const wrong = count("wrong");
  return { correct: missed === 0 && wrong === 0, verdicts, expected: inResult.size, hits: count("correct"), missed, wrong };
}
