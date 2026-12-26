import { employees } from "@/widgets/query-pipeline/data";
import type { Table, WindowQuery } from "@/widgets/window/logic";

// - employees: the same 8 rows as every module. No salary ties.
//   AVG(salary) OVER () = 5562.5; per department 6533.33 / 5400 / 4350.
// - scores: exam results with ties, for RANK vs DENSE_RANK vs ROW_NUMBER.
//   ORDER BY score DESC: 95, 92, 88, 88, 85, 85, 85, 70
//   → RANK 1, 2, 3, 3, 5, 5, 5, 8; DENSE_RANK 1, 2, 3, 3, 4, 4, 4, 5.
//   Per class — A: 92, 88, 85, 85 · B: 95, 88, 85, 70.

const scores: Table = {
  name: "scores",
  labelColumn: "student",
  columns: ["student", "class", "score"],
  rows: [
    { student: "Aru", class: "A", score: 92 },
    { student: "Ben", class: "B", score: 88 },
    { student: "Chen", class: "A", score: 85 },
    { student: "Dina", class: "B", score: 95 },
    { student: "Emil", class: "A", score: 88 },
    { student: "Farah", class: "B", score: 85 },
    { student: "Gleb", class: "A", score: 85 },
    { student: "Hiro", class: "B", score: 70 },
  ],
};

// - daily_sales: two stores, four days. Per store ORDER BY day —
//   running North 120, 210, 360, 560 · South 80, 190, 250, 380;
//   LAG North NULL, 120, 90, 150 · South NULL, 80, 110, 60.
//   SUM OVER (ORDER BY day) has ties (two rows per day): RANGE gives
//   200, 200, 400, 400, 610, 610, 940, 940; ROWS 120, 200, 290, 400, 550, 610, 810, 940.

const dailySales: Table = {
  name: "daily_sales",
  labelColumns: ["store", "day"],
  columns: ["day", "store", "revenue"],
  rows: [
    { day: "Mar 1", store: "North", revenue: 120 },
    { day: "Mar 1", store: "South", revenue: 80 },
    { day: "Mar 2", store: "North", revenue: 90 },
    { day: "Mar 2", store: "South", revenue: 110 },
    { day: "Mar 3", store: "North", revenue: 150 },
    { day: "Mar 3", store: "South", revenue: 60 },
    { day: "Mar 4", store: "North", revenue: 200 },
    { day: "Mar 4", store: "South", revenue: 130 },
  ],
};

export const TABLES = { employees, scores, "daily-sales": dailySales } satisfies Record<string, Table>;

export type TableId = keyof typeof TABLES;

/** Each employee next to their department's average. */
export const DEFAULT_QUERY: WindowQuery = {
  select: ["name", "department", "salary"],
  functions: [{ fn: "AVG", column: "salary", as: "dept_avg" }],
  partitionBy: "department",
};
