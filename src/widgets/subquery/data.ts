import { orders } from "@/widgets/group-by/data";
import { users } from "@/widgets/join-visualizer/data";
import { employees } from "@/widgets/query-pipeline/data";
import type { SubqueryQuery, Table } from "@/widgets/subquery/logic";

// Tables learners already know from earlier modules.
// - employees: AVG(salary) = 5562.5 → Alice, Dana, Fatima, Hana earn more.
//   Per department: Engineering 6533.33, Sales 5400, Marketing 4350 →
//   above their own department's average: Dana, Hana, Carol.
// - users + orders: users with orders = Alice, Bob, Carol; without = Dana.
//   orders.user_id = (1, 1, 2, 3, 7): duplicates and a user that doesn't exist.
// - orders-with-null adds a guest order with user_id NULL. Then
//   id NOT IN (SELECT user_id FROM orders) keeps nobody, not even Dana.

const ordersWithNull: Table = {
  ...orders,
  labelColumn: "product",
  rows: [...orders.rows, { id: 106, user_id: null, product: "Headphones", amount: 90 }],
};

const ordersTable: Table = { ...orders, labelColumn: "product" };

export const TABLES = {
  employees,
  users,
  orders: ordersTable,
  "orders-with-null": ordersWithNull,
} satisfies Record<string, Table>;

export type TableId = keyof typeof TABLES;

export const DEFAULT_QUERY: SubqueryQuery = {
  kind: "scalar",
  select: ["name", "salary"],
  column: "salary",
  op: ">",
  inner: { agg: { fn: "AVG", column: "salary" } },
};
