// The in-browser PostgreSQL (PGlite). Browser only: the package and its
// WebAssembly files load on first use, never during server rendering.
//
// One database per page, shared by every editor on it. It holds the visible
// tables (schema "public") and their hidden copies (schema "hidden", see
// data.ts). Each query runs inside BEGIN … ROLLBACK, so a learner's INSERT,
// UPDATE or DROP never changes the data the next task sees. Queries run one
// at a time.
//
// Loading: preloadDb() starts the download once the page is idle, so the
// first Run is fast. useDbStatus() lets every editor show the same state.

import type { PGlite } from "@electric-sql/pglite";
import { HIDDEN_SCHEMA, HIDDEN_TABLES, seedSql } from "@/widgets/sql-editor/data";
import { normalizeResult, type Dataset, type Field, type RunOutcome } from "@/widgets/sql-editor/logic";

export type { RunOutcome } from "@/widgets/sql-editor/logic";

export type DbStatus = "idle" | "loading" | "ready" | "error";

let dbPromise: Promise<PGlite> | null = null;
let queue: Promise<unknown> = Promise.resolve();
let status: DbStatus = "idle";
const listeners = new Set<() => void>();

function setStatus(next: DbStatus) {
  status = next;
  listeners.forEach((l) => l());
}

export function getDbStatus(): DbStatus {
  return status;
}

export function subscribeDbStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function download(url: URL): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname}: HTTP ${response.status}`);
  return response;
}

/**
 * PGlite's own files, downloaded fresh on every attempt. PGlite caches its
 * downloads for the whole page — failed ones too — so if it fetched them
 * itself, "Try again" after a network error could never succeed.
 */
async function pgliteFiles() {
  const [pglite, initdb, data] = await Promise.all([
    download(new URL("../../../node_modules/@electric-sql/pglite/dist/pglite.wasm", import.meta.url)),
    download(new URL("../../../node_modules/@electric-sql/pglite/dist/initdb.wasm", import.meta.url)),
    download(new URL("../../../node_modules/@electric-sql/pglite/dist/pglite.data", import.meta.url)),
  ]);
  const [pgliteWasmModule, initdbWasmModule, fsBundle] = await Promise.all([
    pglite.arrayBuffer().then((b) => WebAssembly.compile(b)),
    initdb.arrayBuffer().then((b) => WebAssembly.compile(b)),
    data.blob(),
  ]);
  return { pgliteWasmModule, initdbWasmModule, fsBundle };
}

/** Starts loading the database (idempotent; after a failure it tries again). */
export function getDb(): Promise<PGlite> {
  if (!dbPromise) {
    setStatus("loading");
    dbPromise = (async () => {
      const { PGlite } = await import("@electric-sql/pglite");
      // In Node (tests) PGlite reads its files from disk itself.
      const db = await PGlite.create(typeof window === "undefined" ? {} : await pgliteFiles());
      await db.exec(seedSql());
      await db.exec(seedSql(HIDDEN_TABLES, HIDDEN_SCHEMA));
      return db;
    })();
    dbPromise.then(
      () => setStatus("ready"),
      () => {
        dbPromise = null; // allow a retry
        setStatus("error");
      },
    );
  }
  return dbPromise;
}

let preloadScheduled = false;

/**
 * Loads the database once the browser is idle, without blocking the page.
 * Called by every editor; only the first call schedules anything.
 */
export function preloadDb(): void {
  if (preloadScheduled || typeof window === "undefined") return;
  preloadScheduled = true;
  const start = () => void getDb().catch(() => {}); // the status shows the failure
  if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 5000 });
  else setTimeout(start, 1500);
}

async function execute(db: PGlite, sql: string, dataset: Dataset): Promise<RunOutcome> {
  await db.exec("BEGIN");
  try {
    // Same table names, other rows: unqualified names now find the hidden copy.
    if (dataset === "hidden") await db.exec(`SET LOCAL search_path TO ${HIDDEN_SCHEMA}`);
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

export function runSql(sql: string, dataset: Dataset = "visible"): Promise<RunOutcome> {
  const run = queue.then(async () => execute(await getDb(), sql, dataset));
  queue = run.catch(() => {});
  return run;
}
