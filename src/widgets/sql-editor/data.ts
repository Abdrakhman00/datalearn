import { orders } from "@/widgets/group-by/data";
import { users } from "@/widgets/join-visualizer/data";
import { employees } from "@/widgets/query-pipeline/data";
import { TABLES as WIN_TABLES } from "@/widgets/window/data";

// The same tables as the rest of the course, loaded into a real PostgreSQL
// (PGlite) so learners can write their own queries against familiar data.

export interface SeedTable {
  name: string;
  columns: { name: string; type: "INTEGER" | "NUMERIC" | "TEXT" }[];
  rows: Record<string, string | number | null>[];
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
    rows: source.rows.map((row) => Object.fromEntries(source.columns.map((c) => [c, (row[c] ?? null) as string | number | null]))),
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

export const SEED_TABLES: SeedTable[] = [employees, users, orders, WIN_TABLES.scores, WIN_TABLES["daily-sales"], team].map(seed);

export type SeedTableName = "employees" | "users" | "orders" | "scores" | "daily_sales" | "team";

function literal(v: string | number | null): string {
  if (v === null) return "NULL";
  if (typeof v === "number") return String(v);
  return `'${v.replace(/'/g, "''")}'`;
}

/** CREATE TABLE + INSERT for every table. */
export function seedSql(tables: SeedTable[] = SEED_TABLES): string {
  return tables
    .map((t) => {
      const create = `CREATE TABLE ${t.name} (${t.columns.map((c) => `${c.name} ${c.type}`).join(", ")});`;
      const values = t.rows.map((r) => `(${t.columns.map((c) => literal(r[c.name])).join(", ")})`).join(",\n  ");
      return `${create}\nINSERT INTO ${t.name} VALUES\n  ${values};`;
    })
    .join("\n\n");
}
