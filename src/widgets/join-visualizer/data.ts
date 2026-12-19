import type { Table } from "@/widgets/join-visualizer/logic";

// Default tables, chosen so every JOIN type gives a different result:
// - Alice and Bob have 2 orders each (one user row → several result rows)
// - Dan and Eve have no orders (dropped by INNER/RIGHT, kept by LEFT/FULL)
// - Order 106 belongs to user 9, who doesn't exist (kept only by RIGHT/FULL)
// Row counts: INNER 5 · LEFT 7 · RIGHT 6 · FULL OUTER 8

export const users: Table = {
  name: "users",
  columns: ["id", "name"],
  rows: [
    { id: 1, name: "Alice" },
    { id: 2, name: "Bob" },
    { id: 3, name: "Carol" },
    { id: 4, name: "Dan" },
    { id: 5, name: "Eve" },
  ],
};

export const orders: Table = {
  name: "orders",
  columns: ["id", "user_id", "product"],
  rows: [
    { id: 101, user_id: 1, product: "Laptop" },
    { id: 102, user_id: 1, product: "Mouse" },
    { id: 103, user_id: 2, product: "Keyboard" },
    { id: 104, user_id: 2, product: "Monitor" },
    { id: 105, user_id: 3, product: "Headphones" },
    { id: 106, user_id: 9, product: "Webcam" },
  ],
};

export const DEFAULT_LEFT_KEY = "id";
export const DEFAULT_RIGHT_KEY = "user_id";
