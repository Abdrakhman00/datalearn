// Pure grading for the query-builder widget. A learner's query is right when
// it returns the same result as the solution — not when it is written the
// same way, so `salary > 5000` and `salary >= 5300` can both be correct.

import { formatCell, runQuery, type Query, type Table } from "@/widgets/query-pipeline/logic";

export interface BuilderGrade {
  correct: boolean;
  missingColumns: string[];
  extraColumns: string[];
  /** Labels (e.g. names) of rows the answer has but the attempt lacks. */
  missingRows: string[];
  extraRows: string[];
  /** Same rows, but the solution's ORDER BY order isn't matched. */
  orderWrong: boolean;
  expectedCount: number;
  actualCount: number;
}

function label(table: Table, id: number): string {
  return formatCell(table.rows[id][table.labelColumn ?? table.columns[1] ?? table.columns[0]]);
}

/**
 * Columns are compared as a set (any order). Rows are compared as a set,
 * and in sequence too when the solution has an ORDER BY.
 */
export function gradeQuery(table: Table, attempt: Query, solution: Query): BuilderGrade {
  const got = runQuery(table, attempt);
  const want = runQuery(table, solution);

  const missingColumns = want.columns.filter((c) => !got.columns.includes(c));
  const extraColumns = got.columns.filter((c) => !want.columns.includes(c));
  const gotIds = new Set(got.rowIds);
  const wantIds = new Set(want.rowIds);
  const missingRows = want.rowIds.filter((id) => !gotIds.has(id)).map((id) => label(table, id));
  const extraRows = got.rowIds.filter((id) => !wantIds.has(id)).map((id) => label(table, id));
  const sameRows = missingRows.length === 0 && extraRows.length === 0;
  const orderWrong =
    sameRows && !!solution.orderBy?.length && got.rowIds.some((id, i) => id !== want.rowIds[i]);

  return {
    correct: missingColumns.length === 0 && extraColumns.length === 0 && sameRows && !orderWrong,
    missingColumns,
    extraColumns,
    missingRows,
    extraRows,
    orderWrong,
    expectedCount: want.rowIds.length,
    actualCount: got.rowIds.length,
  };
}
