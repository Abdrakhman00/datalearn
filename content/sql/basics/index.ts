import type { Module } from "@/types/content";
import selectColumns from "@content/sql/basics/select-columns";
import whereFilter from "@content/sql/basics/where-filter";
import orderByLimit from "@content/sql/basics/order-by-limit";
import nullValues from "@content/sql/basics/null-values";
import queryOrder from "@content/sql/basics/query-order";
import practice from "@content/sql/basics/practice";

const sqlBasics: Module = {
  id: "basics",
  title: { en: "SQL Basics" },
  shortDescription: { en: "SELECT, WHERE, ORDER BY, NULL — reading one table." },
  icon: "table",
  color: "sky",
  status: "live",
  lessons: [selectColumns, whereFilter, orderByLimit, nullValues, queryOrder, practice],
};

export default sqlBasics;
