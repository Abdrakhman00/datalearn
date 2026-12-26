// The in-browser PostgreSQL (PGlite). Browser only: the package and its
// WebAssembly files load on first use, never during server rendering.
//
// One database per page, shared by every editor on it. Each query runs inside
// BEGIN … ROLLBACK, so a learner's INSERT, UPDATE or DROP never changes the
// data the next task sees. Queries run one at a time.

import type { PGlite } from "@electric-sql/pglite";
import { seedSql } from "@/widgets/sql-editor/data";
import { normalizeResult, type Field, type QueryResult } from "@/widgets/sql-editor/logic";

let dbPromise: Promise<PGlite> | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** Starts loading the database (idempotent). Safe to call early, e.g. on focus. */
export function getDb(): Promise<PGlite> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const { PGlite } = await import("@electric-sql/pglite");
      const db = await PGlite.create();
      await db.exec(seedSql());
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null; // allow a retry
    });
  }
  return dbPromise;
}

export type RunOutcome =
  | { ok: true; result: QueryResult }
  | { ok: false; error: string }
  /** The SQL ran but returned no rows-and-columns (e.g. only CREATE or UPDATE). */
  | { ok: true; result: null };

async function execute(db: PGlite, sql: string): Promise<RunOutcome> {
  await db.exec("BEGIN");
  try {
    const results = await db.exec(sql, { rowMode: "array" });
    const last = [...results].reverse().find((r) => r.fields.length > 0);
    if (!last) return { ok: true, result: null };
    return { ok: true, result: normalizeResult(last.fields as Field[], last.rows as unknown[][]) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  } finally {
    await db.exec("ROLLBACK").catch(() => {});
  }
}

export function runSql(sql: string): Promise<RunOutcome> {
  const run = queue.then(async () => execute(await getDb(), sql));
  queue = run.catch(() => {});
  return run;
}
