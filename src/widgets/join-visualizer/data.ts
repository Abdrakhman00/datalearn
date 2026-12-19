import type { Table } from "@/widgets/join-visualizer/logic";

// Small on purpose: a beginner must be able to follow every step.
// - Alice has 2 orders (one user → two result rows)
// - Bob and Carol have 1 order each
// - Dana has no orders (dropped by INNER/RIGHT, kept with NULLs by LEFT/FULL)
// - Order #105 points to user 7, who doesn't exist (kept only by RIGHT/FULL)
// Row counts: INNER 4 · LEFT 5 · RIGHT 5 · FULL OUTER 6

export const users: Table = {
  name: "users",
  singular: "user",
  idColumn: "id",
  labelColumn: "name",
  columns: ["id", "name"],
  rows: [
    { id: 1, name: "Alice" },
    { id: 2, name: "Bob" },
    { id: 3, name: "Carol" },
    { id: 4, name: "Dana" },
  ],
};

export const orders: Table = {
  name: "orders",
  singular: "order",
  idColumn: "id",
  labelColumn: "product",
  columns: ["id", "user_id", "product"],
  rows: [
    { id: 101, user_id: 1, product: "Laptop" },
    { id: 102, user_id: 1, product: "Mouse" },
    { id: 103, user_id: 2, product: "Keyboard" },
    { id: 104, user_id: 3, product: "Monitor" },
    { id: 105, user_id: 7, product: "Webcam" },
  ],
};

export const DEFAULT_LEFT_KEY = "id";
export const DEFAULT_RIGHT_KEY = "user_id";
