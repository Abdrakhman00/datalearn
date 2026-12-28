import { orders } from "@/widgets/group-by/data";
import { users } from "@/widgets/join-visualizer/data";
import { employees, employeesWithNulls } from "@/widgets/query-pipeline/data";
import { TABLES as WIN_TABLES } from "@/widgets/window/data";

// The same tables as the rest of the course, loaded into a real PostgreSQL
// (PGlite) so learners can write their own queries against familiar data.
//
// Every table exists twice:
// - SEED_TABLES: the rows learners see (schema "public").
// - HIDDEN_TABLES: the same columns with other rows (schema "hidden"). Check
//   runs the learner's query and the solution on both, so a query that only
//   works on the visible rows (hard-coded names, a missed edge case) fails.

export type Value = string | number | null;

export interface SeedTable {
  name: string;
  columns: { name: string; type: "INTEGER" | "NUMERIC" | "TEXT" }[];
  rows: Record<string, Value>[];
}

type Source = { name: string; columns: string[]; rows: Record<string, unknown>[] };

function columnType(rows: Record<string, unknown>[], column: string): "INTEGER" | "NUMERIC" | "TEXT" {
  const values = rows.map((r) => r[column]).filter((v) => v !== null && v !== undefined);
  if (values.length && values.every((v) => typeof v === "number")) {
    return values.every((v) => Number.isInteger(v)) ? "INTEGER" : "NUMERIC";
  }
  return "TEXT";
}

function seed(source: Source): SeedTable {
  return {
    name: source.name,
    columns: source.columns.map((name) => ({ name, type: columnType(source.rows, name) })),
    rows: source.rows.map((row) => Object.fromEntries(source.columns.map((c) => [c, (row[c] ?? null) as Value]))),
  };
}

// - team: who reports to whom. Mira (the CEO) has no manager: manager_id is
//   NULL, which is exactly what breaks NOT IN. Managers: Mira, Noah, Omar.
const team: Source = {
  name: "team",
  columns: ["id", "name", "manager_id"],
  rows: [
    { id: 1, name: "Mira", manager_id: null },
    { id: 2, name: "Noah", manager_id: 1 },
    { id: 3, name: "Omar", manager_id: 1 },
    { id: 4, name: "Priya", manager_id: 2 },
    { id: 5, name: "Quinn", manager_id: 2 },
    { id: 6, name: "Rosa", manager_id: 3 },
  ],
};

// - staff: the employees "with gaps" from the NULL lesson (bonus and city
//   can be NULL; Fatima's bonus is 0, a real value).
const staff: Source = { ...employeesWithNulls, name: "staff" };

export const SEED_TABLES: SeedTable[] = [employees, staff, users, orders, WIN_TABLES.scores, WIN_TABLES["daily-sales"], team].map(seed);

export type SeedTableName = "employees" | "staff" | "users" | "orders" | "scores" | "daily_sales" | "team";

// ---------------------------------------------------------------- hidden

/** The hidden copy of a table: the same columns and types, other rows. */
function hidden(name: SeedTableName, rows: Value[][]): SeedTable {
  const visible = SEED_TABLES.find((t) => t.name === name);
  if (!visible) throw new Error(`Unknown table ${name}`);
  return {
    name,
    columns: visible.columns,
    rows: rows.map((r) => Object.fromEntries(visible.columns.map((c, i) => [c.name, r[i]]))),
  };
}

// Designed so that every task still makes sense, and every solution has one
// clear answer (no ties where a task sorts or keeps "the top" rows):
// - employees: 10 people, other names at the same ids. The same departments
//   and cities, plus Rome. Ties: Oscar and Raj both earn 5000 (Engineering's
//   3rd and 4th). 5000 * 12 = 60000 sits exactly on a boundary; Marco's 4500
//   too. Top 3: Jade 8100, Pia 7300, Lena 6900. Lowest 3: Sara, Kofi, Marco.
//   Engineering 4 people (25000), Sales 3 (17000), Marketing 3 (13600).
//   London 4, Paris 3, Berlin 2, Rome 1.
// - staff: three NULL bonuses, two bonuses of 0, a tie at 700, two NULL cities.
// - users / orders: two users without orders (Wes, Yan), an order of user 9,
//   who doesn't exist. Tom has 2 orders, Vic 3. Amount ties across users
//   (150) and inside one user (30), never on a user's largest order.
// - scores: ties at the top (90), for 3rd (84) and for 5th (78): RANK 1, 1,
//   3, 3, 5, 5, 5, 8, 9. Per class, two students tie for 2nd.
// - daily_sales: five days per store, a tie between two days (140), never on
//   a store's best day. North's running total hits exactly 300 on Mar 2. Day names stay single-digit ("Mar 1"–"Mar 5"), so
//   text order is day order.
// - team: two people without a manager (NULL), Cy manages three people.
export const HIDDEN_TABLES: SeedTable[] = [
  hidden("employees", [
    [1, "Ivan", "Sales", "Paris", 5200],
    [2, "Jade", "Engineering", "London", 8100],
    [3, "Kofi", "Marketing", "Berlin", 4400],
    [4, "Lena", "Engineering", "Berlin", 6900],
    [5, "Marco", "Sales", "London", 4500],
    [6, "Nora", "Marketing", "London", 5600],
    [7, "Oscar", "Engineering", "Paris", 5000],
    [8, "Pia", "Sales", "Rome", 7300],
    [9, "Raj", "Engineering", "London", 5000],
    [10, "Sara", "Marketing", "Paris", 3600],
  ]),
  hidden("staff", [
    [1, "Ivan", "Sales", "Paris", 300],
    [2, "Jade", "Engineering", "London", null],
    [3, "Kofi", "Marketing", null, 0],
    [4, "Lena", "Engineering", "Berlin", 700],
    [5, "Marco", "Sales", "London", null],
    [6, "Nora", "Marketing", null, 450],
    [7, "Oscar", "Engineering", "Paris", 0],
    [8, "Pia", "Sales", "Berlin", 700],
    [9, "Raj", "Engineering", "London", null],
    [10, "Sara", "Marketing", "Paris", 250],
  ]),
  hidden("users", [
    [1, "Tom"],
    [2, "Uma"],
    [3, "Vic"],
    [4, "Wes"],
    [5, "Xia"],
    [6, "Yan"],
  ]),
  hidden("orders", [
    [201, 1, "Desk", 450],
    [202, 1, "Chair", 150],
    [203, 2, "Lamp", 150],
    [204, 3, "Phone", 600],
    [205, 3, "Case", 30],
    [206, 3, "Cable", 30],
    [207, 5, "Tablet", 380],
    [208, 9, "Speaker", 90],
  ]),
  hidden("scores", [
    ["Ali", "A", 90],
    ["Bea", "B", 90],
    ["Cem", "A", 84],
    ["Dev", "B", 78],
    ["Eva", "A", 84],
    ["Fin", "B", 78],
    ["Gia", "A", 70],
    ["Hal", "B", 66],
    ["Ivy", "A", 78],
  ]),
  hidden("daily_sales", [
    ["Mar 1", "North", 160],
    ["Mar 1", "South", 60],
    ["Mar 2", "North", 140],
    ["Mar 2", "South", 70],
    ["Mar 3", "North", 140],
    ["Mar 3", "South", 150],
    ["Mar 4", "North", 90],
    ["Mar 4", "South", 200],
    ["Mar 5", "North", 210],
    ["Mar 5", "South", 120],
  ]),
  hidden("team", [
    [1, "Ada", null],
    [2, "Ben", 1],
    [3, "Cy", 1],
    [4, "Dee", 3],
    [5, "Eli", 3],
    [6, "Fay", 3],
    [7, "Gus", null],
  ]),
];

/** The schema that holds the hidden copy of every table. */
export const HIDDEN_SCHEMA = "hidden";

/** Every text value learners can see, e.g. to spot 'london' vs 'London'. */
export const VISIBLE_TEXT_VALUES: string[] = [
  ...new Set(SEED_TABLES.flatMap((t) => t.rows.flatMap((r) => Object.values(r).filter((v): v is string => typeof v === "string")))),
];

function literal(v: Value): string {
  if (v === null) return "NULL";
  if (typeof v === "number") return String(v);
  return `'${v.replace(/'/g, "''")}'`;
}

/** CREATE TABLE + INSERT for every table, optionally inside a schema. */
export function seedSql(tables: SeedTable[] = SEED_TABLES, schema?: string): string {
  const prefix = schema ? `${schema}.` : "";
  const create = schema ? `CREATE SCHEMA ${schema};\n\n` : "";
  return (
    create +
    tables
      .map((t) => {
        const table = `CREATE TABLE ${prefix}${t.name} (${t.columns.map((c) => `${c.name} ${c.type}`).join(", ")});`;
        const values = t.rows.map((r) => `(${t.columns.map((c) => literal(r[c.name])).join(", ")})`).join(",\n  ");
        return `${table}\nINSERT INTO ${prefix}${t.name} VALUES\n  ${values};`;
      })
      .join("\n\n")
  );
}
