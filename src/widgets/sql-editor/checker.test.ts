// Tests for the SQL editor's Check, against the real in-browser PostgreSQL
// (PGlite also runs in Node). Run with `npm test`.

import assert from "node:assert/strict";
import { register } from "node:module";
import { describe, test } from "node:test";

// Node doesn't know the "@/…" and "@content/…" aliases or extension-less
// imports, so resolve them the way tsconfig does — before importing anything.
const root = new URL("../../../", import.meta.url).href;
const hook = `
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = ${JSON.stringify(root)};
export async function resolve(spec, ctx, next) {
  let url = null;
  if (spec.startsWith("@/")) url = new URL("src/" + spec.slice(2), ROOT);
  else if (spec.startsWith("@content/")) url = new URL("content/" + spec.slice(9), ROOT);
  else if (spec.startsWith(".") && ctx.parentURL && ctx.parentURL.startsWith("file:")) url = new URL(spec, ctx.parentURL);
  if (!url) return next(spec, ctx);
  const path = fileURLToPath(url);
  if (/\\.(m?[jt]sx?)$/.test(path)) return next(url.href, ctx);
  for (const c of [path + ".ts", path + ".tsx", path + "/index.ts"]) if (existsSync(c)) return next(pathToFileURL(c).href, ctx);
  return next(url.href, ctx);
}`;
register(`data:text/javascript,${encodeURIComponent(hook)}`);

const { runSql } = await import("@/widgets/sql-editor/db");
const { checkQuery, scanSql } = await import("@/widgets/sql-editor/logic");
const { VISIBLE_TEXT_VALUES } = await import("@/widgets/sql-editor/data");
const { default: sqlTrack } = await import("@content/sql/index");

const check = (sql: string, solution: string, ordered = false) =>
  checkQuery(runSql, sql, { solution, ordered, textValues: VISIBLE_TEXT_VALUES }).then((r) => r.verdict);

const LONDON = "SELECT name, salary\nFROM employees\nWHERE city = 'London';";
const TOP3 = "SELECT name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 3;";

describe("Check", () => {
  test("a correct answer passes, written differently", async () => {
    assert.deepEqual(await check("select name, salary from employees where 'London' = city order by name", LONDON), { kind: "correct" });
  });

  test("a wrong answer fails with the row count and a missing row", async () => {
    const v = await check("SELECT name, salary FROM employees WHERE salary > 5000", LONDON);
    assert.equal(v.kind, "wrong");
    if (v.kind !== "wrong") return;
    assert.equal(v.expectedRows, 3);
    assert.equal(v.gotRows, 5);
    assert.equal(v.mismatch.kind, "rows");
    assert.equal(v.hint, undefined);
  });

  test("a syntax error is an error, not a wrong answer", async () => {
    assert.deepEqual(await check("SELEC name FROM employees", LONDON), { kind: "error", hint: undefined });
  });

  test("a starter with the ___ gap left in asks to fill it", async () => {
    assert.deepEqual(await check("SELECT name, salary\nFROM employees\nWHERE salary ___ 5000;", LONDON), { kind: "error", hint: { kind: "gap" } });
  });

  test("the right rows in the wrong order fail when order matters", async () => {
    const sorted = "SELECT * FROM (SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3) t ORDER BY salary";
    const v = await check(sorted, TOP3, true);
    assert.equal(v.kind, "wrong");
    if (v.kind === "wrong") assert.equal(v.mismatch.kind, "order");
    // …and pass when it doesn't.
    assert.deepEqual(await check(sorted, TOP3, false), { kind: "correct" });
  });

  test("a hard-coded answer passes on the visible rows but fails on the hidden ones", async () => {
    assert.deepEqual(await check("SELECT name, salary FROM employees WHERE name IN ('Alice', 'Carol', 'Erik')", LONDON), { kind: "hidden" });
    assert.deepEqual(await check("SELECT 'Dana', 7500 UNION ALL SELECT 'Hana', 6800 UNION ALL SELECT 'Alice', 6200", TOP3, true), {
      kind: "hidden",
    });
  });

  test("a missed edge case fails on the hidden rows: COUNT(*) after a JOIN", async () => {
    // Visible: nobody has two orders above 100. Hidden: Tom has two.
    const solution = "SELECT COUNT(DISTINCT u.id) FROM users u JOIN orders o ON u.id = o.user_id WHERE o.amount > 100";
    assert.deepEqual(await check("SELECT COUNT(*) FROM users u JOIN orders o ON u.id = o.user_id WHERE o.amount > 100", solution), { kind: "hidden" });
  });
});

describe("Check hints", () => {
  test("wrong letter case in a text value", async () => {
    const v = await check("SELECT name, salary FROM employees WHERE city = 'london'", LONDON);
    assert.equal(v.kind, "wrong");
    if (v.kind === "wrong") assert.deepEqual(v.hint, { kind: "case", wrote: "london", actual: "London" });
  });

  test("no letter-case hint when the query compares case-insensitively", async () => {
    // Wrong (Paris, not London), and 'paris' differs from 'Paris' only by case — but LOWER() is on purpose.
    const v = await check("SELECT name, salary FROM employees WHERE LOWER(city) = 'paris'", LONDON);
    assert.equal(v.kind, "wrong");
    if (v.kind === "wrong") assert.equal(v.hint, undefined);
  });

  test("= NULL and <> NULL suggest IS NULL and IS NOT NULL", async () => {
    const solution = "SELECT name FROM staff WHERE bonus IS NULL";
    const eq = await check("SELECT name FROM staff WHERE bonus = NULL", solution);
    assert.equal(eq.kind, "wrong");
    if (eq.kind === "wrong") assert.deepEqual(eq.hint, { kind: "nullCompare", negated: false });
    const ne = await check("SELECT name FROM staff WHERE bonus <> NULL", "SELECT name FROM staff WHERE bonus IS NOT NULL");
    if (ne.kind === "wrong") assert.deepEqual(ne.hint, { kind: "nullCompare", negated: true });
    else assert.fail("expected a wrong verdict");
  });

  test("wrong number of columns shows both counts", async () => {
    const v = await check("SELECT name FROM employees WHERE city = 'London'", LONDON);
    assert.equal(v.kind, "wrong");
    if (v.kind === "wrong") assert.deepEqual(v.mismatch, { kind: "columns", expected: 2, got: 1 });
  });

  test("rows repeated by a JOIN", async () => {
    const solution = "SELECT name FROM users WHERE id IN (SELECT user_id FROM orders)";
    const v = await check("SELECT u.name FROM users u JOIN orders o ON o.user_id = u.id", solution);
    assert.equal(v.kind, "wrong");
    if (v.kind === "wrong") assert.deepEqual(v.hint, { kind: "duplicates" });
  });

  test("no hint when the cause isn't certain", async () => {
    const v = await check("SELECT name, salary FROM employees WHERE city = 'Paris'", LONDON);
    assert.equal(v.kind, "wrong");
    if (v.kind === "wrong") assert.equal(v.hint, undefined);
  });

  test("string literals and comments are not mistaken for code", () => {
    assert.deepEqual(scanSql("SELECT 'it''s = NULL' -- x = NULL\nFROM t /* = NULL */"), {
      code: "SELECT '' \nFROM t  ",
      literals: ["it's = NULL"],
    });
  });
});

describe("Course tasks", () => {
  const tasks: { id: string; solution: string; ordered?: boolean }[] = [];
  for (const m of sqlTrack.modules)
    for (const l of m.lessons)
      for (const s of l.steps)
        if (s.type === "widget" && s.widgetId === "sql-editor") {
          const p = s.props as { task: { en: string }; solution: string; ordered?: boolean };
          tasks.push({ id: `${m.id}/${l.id}: ${p.task.en}`, solution: p.solution, ordered: p.ordered });
        }

  test("every solution passes its own Check on both datasets", async () => {
    assert.ok(tasks.length >= 70, `found ${tasks.length} tasks`);
    for (const t of tasks) {
      for (const dataset of ["visible", "hidden"] as const) {
        const r = await runSql(t.solution, dataset);
        assert.ok(r.ok && r.result && r.result.rows.length > 0, `${t.id} returns no rows on the ${dataset} data`);
      }
      assert.deepEqual(await check(t.solution, t.solution, t.ordered), { kind: "correct" }, t.id);
    }
  });
});
