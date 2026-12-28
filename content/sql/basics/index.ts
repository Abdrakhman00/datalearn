import type { Module } from "@/types/content";
import calculations from "@content/sql/basics/calculations";
import caseCoalesce from "@content/sql/basics/case-coalesce";
import distinct from "@content/sql/basics/distinct";
import inBetweenLike from "@content/sql/basics/in-between-like";
import selectColumns from "@content/sql/basics/select-columns";
import whereFilter from "@content/sql/basics/where-filter";
import orderByLimit from "@content/sql/basics/order-by-limit";
import nullValues from "@content/sql/basics/null-values";
import queryOrder from "@content/sql/basics/query-order";
import practice from "@content/sql/basics/practice";

const sqlBasics: Module = {
  id: "basics",
  title: { en: "SQL Basics" },
  shortDescription: { en: "SELECT, WHERE, ORDER BY, NULL, CASE — reading one table." },
  icon: "table",
  color: "sky",
  status: "live",
  lessons: [
    selectColumns,
    calculations,
    whereFilter,
    inBetweenLike,
    orderByLimit,
    nullValues,
    distinct,
    caseCoalesce,
    queryOrder,
    practice,
  ],
};

export default sqlBasics;
