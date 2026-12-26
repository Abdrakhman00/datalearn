import type { GroupQuery, Table } from "@/widgets/group-by/logic";
import { users } from "@/widgets/join-visualizer/data";
import { computeJoinResult, resultColumns as joinColumns, type Table as JoinTable } from "@/widgets/join-visualizer/logic";
import { employees, employeesWithNulls } from "@/widgets/query-pipeline/data";

// The GROUP BY module reuses tables learners already know. With `employees`:
// - GROUP BY department → Engineering 3, Sales 3, Marketing 2
// - AVG(salary): Engineering 6533.33, Sales 5400, Marketing 4350
// With `employees-with-nulls`:
// - COUNT(*) = 8, COUNT(bonus) = 5, AVG(bonus) = 450 (NULLs skipped)
// - GROUP BY city → London 2, Berlin 2, NULL 2, Paris 2

// The JOINs module's users and orders, with an amount per order. The rows of
// a JOIN are computed by the JOIN widget's own logic, so they always match
// what learners saw there. Dana has no orders: after LEFT JOIN she is one row
// full of NULLs, so COUNT(*) says 1 while COUNT(orders.id) says 0.
export const orders: JoinTable = {
  name: "orders",
  columns: ["id", "user_id", "product", "amount"],
  rows: [
    { id: 101, user_id: 1, product: "Laptop", amount: 1200 },
    { id: 102, user_id: 1, product: "Mouse", amount: 25 },
    { id: 103, user_id: 2, product: "Keyboard", amount: 80 },
    { id: 104, user_id: 3, product: "Monitor", amount: 300 },
    { id: 105, user_id: 7, product: "Webcam", amount: 60 },
  ],
};

const JOINED_COLUMNS = ["users.name", "orders.id", "orders.product", "orders.amount"];

function joined(type: "inner" | "left", name: string): Table {
  const all = joinColumns(users, orders);
  const rows = computeJoinResult(users, orders, "id", "user_id", type).map((r) =>
    Object.fromEntries(JOINED_COLUMNS.map((c) => [c, r.cells[all.indexOf(c)]])),
  );
  const join = type === "inner" ? "INNER JOIN" : "LEFT JOIN";
  return {
    name,
    columns: JOINED_COLUMNS,
    rows,
    labelColumn: "orders.product",
    fromSql: `users\n${join} orders ON orders.user_id = users.id`,
  };
}

export const DATASETS = {
  employees,
  "employees-with-nulls": employeesWithNulls,
  // INNER: 4 rows, Dana is gone. LEFT: 5 rows, Dana kept with NULLs.
  "users-orders-inner": joined("inner", "the INNER JOIN result"),
  "users-orders-left": joined("left", "the LEFT JOIN result"),
} satisfies Record<string, Table>;

export type DatasetId = keyof typeof DATASETS;

export const DEFAULT_QUERY: GroupQuery = {
  groupBy: "department",
  aggregates: [
    { fn: "COUNT", column: "*" },
    { fn: "AVG", column: "salary" },
  ],
};
