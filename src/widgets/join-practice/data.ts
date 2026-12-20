import { orders, users } from "@/widgets/join-visualizer/data";
import type { Table } from "@/widgets/join-visualizer/logic";

// employees ⟶ departments, built to show every JOIN case:
// - Engineering has 2 employees (one department → two result rows)
// - Emil has no department yet: dept_id is NULL (never matches)
// - Farah's dept_id 50 points to a department that was deleted (orphan)
// - Legal has no employees
// Row counts: INNER 4 · LEFT 6 · RIGHT 5 · FULL OUTER 7

export const employees: Table = {
  name: "employees",
  singular: "employee",
  idColumn: "id",
  labelColumn: "name",
  columns: ["id", "name", "dept_id"],
  rows: [
    { id: 1, name: "Aigerim", dept_id: 10 },
    { id: 2, name: "Ben", dept_id: 10 },
    { id: 3, name: "Chen", dept_id: 20 },
    { id: 4, name: "Dilnaz", dept_id: 30 },
    { id: 5, name: "Emil", dept_id: null },
    { id: 6, name: "Farah", dept_id: 50 },
  ],
};

export const departments: Table = {
  name: "departments",
  singular: "department",
  idColumn: "id",
  labelColumn: "name",
  columns: ["id", "name"],
  rows: [
    { id: 10, name: "Engineering" },
    { id: 20, name: "Sales" },
    { id: 30, name: "Marketing" },
    { id: 40, name: "Legal" },
  ],
};

export interface JoinDataset {
  left: Table;
  right: Table;
  leftKey: string;
  rightKey: string;
}

export const JOIN_DATASETS = {
  "users-orders": { left: users, right: orders, leftKey: "id", rightKey: "user_id" },
  "employees-departments": { left: employees, right: departments, leftKey: "dept_id", rightKey: "id" },
} satisfies Record<string, JoinDataset>;

export type JoinDatasetId = keyof typeof JOIN_DATASETS;
