import type { CteQuery, Table } from "@/widgets/cte/logic";
import { TABLES as SUBQUERY_TABLES } from "@/widgets/subquery/data";

// The same tables as the rest of the Subqueries module.
// - employees, SUM(salary) per department: Engineering 19600, Sales 16200,
//   Marketing 8700 → AVG(total) = 14833.33.
// - orders, SUM(amount) per user_id: 1 → 1225, 2 → 80, 3 → 300, 7 → 60.

export const TABLES = {
  employees: SUBQUERY_TABLES.employees,
  orders: SUBQUERY_TABLES.orders,
} satisfies Record<string, Table>;

export type TableId = keyof typeof TABLES;

/** Average payroll per department: an aggregate of an aggregate. */
export const DEFAULT_QUERY: CteQuery = {
  name: "dept_totals",
  body: { groupBy: "department", aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
  outer: { aggregate: { fn: "AVG", column: "total" } },
};
