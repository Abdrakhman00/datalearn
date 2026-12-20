import type { Query, Table } from "@/widgets/query-pipeline/logic";

// One small table for the whole SQL Basics module, so learners meet familiar
// rows in every lesson. Designed so that:
// - every salary is different (ORDER BY salary has no ties);
// - each department and city appears 2–3 times (good WHERE / ORDER BY ties);
// - salary > 5000 keeps 5 of 8 rows; department = 'Sales' keeps 3.

export const employees: Table = {
  name: "employees",
  labelColumn: "name",
  columns: ["id", "name", "department", "city", "salary"],
  rows: [
    { id: 1, name: "Alice", department: "Engineering", city: "London", salary: 6200 },
    { id: 2, name: "Bob", department: "Sales", city: "Berlin", salary: 4100 },
    { id: 3, name: "Carol", department: "Marketing", city: "London", salary: 4800 },
    { id: 4, name: "Dana", department: "Engineering", city: "Berlin", salary: 7500 },
    { id: 5, name: "Erik", department: "Sales", city: "London", salary: 5300 },
    { id: 6, name: "Fatima", department: "Engineering", city: "Paris", salary: 5900 },
    { id: 7, name: "Gani", department: "Marketing", city: "Berlin", salary: 3900 },
    { id: 8, name: "Hana", department: "Sales", city: "Paris", salary: 6800 },
  ],
};

export const DEFAULT_QUERY: Query = {
  select: ["name", "salary"],
  where: { conditions: [{ column: "salary", op: ">", value: 5000 }] },
  orderBy: [{ column: "salary", dir: "DESC" }],
  limit: 3,
};

// The same company, with gaps: for the NULL lesson.
// - bonus IS NULL → Bob, Erik, Gani (3); bonus = NULL → nobody (0)
// - Fatima's bonus is 0, which is a value, not NULL
// - city <> 'London' → 4 rows, not 6: Carol and Gani (city NULL) drop out too
export const employeesWithNulls: Table = {
  name: "employees",
  labelColumn: "name",
  columns: ["id", "name", "department", "city", "bonus"],
  rows: [
    { id: 1, name: "Alice", department: "Engineering", city: "London", bonus: 500 },
    { id: 2, name: "Bob", department: "Sales", city: "Berlin", bonus: null },
    { id: 3, name: "Carol", department: "Marketing", city: null, bonus: 300 },
    { id: 4, name: "Dana", department: "Engineering", city: "Berlin", bonus: 800 },
    { id: 5, name: "Erik", department: "Sales", city: "London", bonus: null },
    { id: 6, name: "Fatima", department: "Engineering", city: "Paris", bonus: 0 },
    { id: 7, name: "Gani", department: "Marketing", city: null, bonus: null },
    { id: 8, name: "Hana", department: "Sales", city: "Paris", bonus: 650 },
  ],
};

/** Named tables that lesson content can pick with the `dataset` prop. */
export const DATASETS = {
  employees,
  "employees-with-nulls": employeesWithNulls,
} satisfies Record<string, Table>;

export type DatasetId = keyof typeof DATASETS;
