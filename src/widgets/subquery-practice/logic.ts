// Pure grading for the subquery-practice widget. No React.
//
// A task points at a query for one of three visualizers: "subquery" (WHERE
// subqueries), "cte" (WITH / FROM subqueries) or "window" (window functions). Results always come from those
// widgets' own logic, so practice and visualization can never disagree.
//
// rows:   the learner ticks every row the query returns. Candidates are the
//         outer table's rows (subquery), the temporary table's rows (cte) or
//         the source table's rows (window — rows the filter keeps).
// value:  the query returns one value; the learner types it. A window task
//         can instead ask for one cell: column `ask.column` of source row `ask.row`.
// choose: several queries; the learner ticks every one that returns the same
//         rows as the solution (row order ignored — SQL promises none).

import { buildCteTable, computeCteResult, generateSqlLines as cteSql, type CteQuery } from "@/widgets/cte/logic";
import { TABLES as CTE_TABLES, type TableId as CteTableId } from "@/widgets/cte/data";
import { parseAnswer, sameValue } from "@/widgets/group-practice/logic";
import { checkRow, formatCell, type Cell, type Table } from "@/widgets/query-pipeline/logic";
import { TABLES as SQ_TABLES, type TableId as SqTableId } from "@/widgets/subquery/data";
import { computeSubqueryResult, generateSqlLines as sqSql, type SubqueryQuery } from "@/widgets/subquery/logic";
import { TABLES as WIN_TABLES, type TableId as WinTableId } from "@/widgets/window/data";
import {
  computeKept,
  computeRowValues,
  computeWindowResult,
  fnColumn,
  generateSqlLines as winSql,
  rowLabel as winRowLabel,
  type Table as WinTable,
  type WindowQuery,
} from "@/widgets/window/logic";

export { formatCell };
export type { Cell };

export type PracticeSpec =
  | { widget: "subquery"; outer?: SqTableId; inner?: SqTableId; query: SubqueryQuery }
  | { widget: "cte"; source?: CteTableId; query: CteQuery }
  | { widget: "window"; dataset?: WinTableId; query: WindowQuery; ask?: CellAsk };

/** One cell of a window query: `column` (a window column's name) of source row `row`. */
export interface CellAsk {
  row: number;
  column: string;
}

export interface SpecResult {
  columns: string[];
  rows: Cell[][];
}

// ---------------------------------------------------------------- running

function sqTables(spec: Extract<PracticeSpec, { widget: "subquery" }>): { outer: Table; inner: Table } {
  const outer = SQ_TABLES[spec.outer ?? "employees"];
  return { outer, inner: SQ_TABLES[spec.inner ?? spec.outer ?? "employees"] };
}

function cteSource(spec: Extract<PracticeSpec, { widget: "cte" }>): Table {
  return CTE_TABLES[spec.source ?? "employees"];
}

function winTable(spec: Extract<PracticeSpec, { widget: "window" }>): WinTable {
  return WIN_TABLES[spec.dataset ?? "employees"];
}

export function runSpec(spec: PracticeSpec): SpecResult {
  if (spec.widget === "window") return computeWindowResult(winTable(spec), spec.query);
  if (spec.widget === "subquery") {
    const { outer, inner } = sqTables(spec);
    const r = computeSubqueryResult(outer, inner, spec.query);
    return { columns: r.columns, rows: r.rows };
  }
  const r = computeCteResult(cteSource(spec), spec.query);
  return { columns: r.columns, rows: r.rows };
}

/** The query as SQL text lines. */
export function specSql(spec: PracticeSpec): string[] {
  if (spec.widget === "subquery") {
    const { outer, inner } = sqTables(spec);
    return sqSql(outer, inner, spec.query).map((l) => l.text);
  }
  if (spec.widget === "window") return winSql(winTable(spec), spec.query).map((l) => l.text);
  return cteSql(cteSource(spec), spec.query).map((l) => l.text);
}

// ---------------------------------------------------------------- rows

export interface Candidate {
  label: string;
}

function rowLabel(table: Table, i: number): string {
  const column = table.labelColumn ?? table.columns[1] ?? table.columns[0];
  const value = table.rows[i][column] ?? null;
  return typeof value === "number" ? `${column} ${value}` : formatCell(value);
}

/** Rows the learner chooses from, and which of them are in the result. */
export function rowCandidates(spec: PracticeSpec): { candidates: Candidate[]; inResult: boolean[] } {
  if (spec.widget === "window") {
    // Every source column, so the learner can rank without scrolling back.
    const table = winTable(spec);
    return {
      candidates: table.rows.map((row) => ({ label: table.columns.map((c) => formatCell(row[c] ?? null)).join(" · ") })),
      inResult: computeKept(table, spec.query),
    };
  }
  if (spec.widget === "subquery") {
    const { outer, inner } = sqTables(spec);
    const kept = computeSubqueryResult(outer, inner, spec.query).rowIds;
    return {
      candidates: outer.rows.map((_, i) => ({ label: rowLabel(outer, i) })),
      inResult: outer.rows.map((_, i) => kept.includes(i)),
    };
  }
  const cte = buildCteTable(cteSource(spec), spec.query);
  const where = spec.query.outer.where;
  return {
    candidates: cte.rows.map((_, i) => ({ label: rowLabel(cte, i) })),
    inResult: cte.rows.map((row, i) => !where || checkRow(row, i, where).result === true),
  };
}

export type RowVerdict = "correct" | "missed" | "extra" | "neutral";

export interface RowsGrade {
  correct: boolean;
  verdicts: RowVerdict[];
  right: number;
}

export function gradeRows(spec: PracticeSpec, ticked: boolean[]): RowsGrade {
  const { inResult } = rowCandidates(spec);
  const verdicts = inResult.map((inside, i): RowVerdict => {
    const t = !!ticked[i];
    if (inside) return t ? "correct" : "missed";
    return t ? "extra" : "neutral";
  });
  const right = verdicts.filter((v) => v === "correct" || v === "neutral").length;
  return { correct: right === verdicts.length, verdicts, right };
}

// ---------------------------------------------------------------- value

export interface ValueGrade {
  correct: boolean;
  expected: Cell;
}

/** The single value a one-row, one-column query returns. */
export function expectedValue(spec: PracticeSpec): Cell {
  if (spec.widget === "window" && spec.ask) {
    const { row, column } = spec.ask;
    const k = spec.query.functions.findIndex((f) => fnColumn(f) === column);
    return computeRowValues(winTable(spec), spec.query)[row]?.[k] ?? null;
  }
  return runSpec(spec).rows[0]?.[0] ?? null;
}

/** For a cell task: the column and the row's name ("Farah", "North Mar 2"). */
export function askLabel(spec: PracticeSpec): { column: string; label: string } | null {
  if (spec.widget !== "window" || !spec.ask) return null;
  return { column: spec.ask.column, label: winRowLabel(winTable(spec), spec.ask.row) };
}

export function gradeValue(spec: PracticeSpec, raw: string): ValueGrade {
  const expected = expectedValue(spec);
  return { correct: sameValue(parseAnswer(raw), expected), expected };
}

// ---------------------------------------------------------------- choose

const rowText = (row: Cell[]) => row.map((c) => formatCell(c)).join(" · ");

/** Same rows, in any order, duplicates respected. Column names don't matter. */
export function sameRows(a: Cell[][], b: Cell[][]): boolean {
  if (a.length !== b.length) return false;
  const left = b.map(rowText);
  return a.every((row) => {
    const i = left.indexOf(rowText(row));
    if (i === -1) return false;
    left.splice(i, 1);
    return true;
  });
}

export type ChoiceVerdict =
  | "correct" // ticked, and it is right
  | "missed" // right, but not ticked
  | "extra" // ticked, but it returns something else
  | "neutral"; // not right and not ticked

export interface ChooseGrade {
  correct: boolean;
  /** Does each option return the right rows? */
  isRight: boolean[];
  verdicts: ChoiceVerdict[];
  results: SpecResult[];
  expected: SpecResult;
}

export function gradeChoose(options: PracticeSpec[], solution: PracticeSpec, ticked: boolean[]): ChooseGrade {
  const expected = runSpec(solution);
  const results = options.map(runSpec);
  const isRight = results.map((r) => sameRows(r.rows, expected.rows));
  const verdicts = isRight.map((right, i): ChoiceVerdict => {
    const t = !!ticked[i];
    if (right) return t ? "correct" : "missed";
    return t ? "extra" : "neutral";
  });
  return { correct: verdicts.every((v) => v === "correct" || v === "neutral"), isRight, verdicts, results, expected };
}

export function resultText(r: SpecResult): string[] {
  return r.rows.map(rowText);
}
