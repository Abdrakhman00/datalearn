import type { Module } from "@/types/content";
import cte from "@content/sql/subqueries-ctes/cte";
import subqueriesPractice from "@content/sql/subqueries-ctes/practice";
import existsCorrelated from "@content/sql/subqueries-ctes/exists-correlated";
import inNotIn from "@content/sql/subqueries-ctes/in-not-in";
import scalarSubquery from "@content/sql/subqueries-ctes/scalar-subquery";

const subqueriesCtes: Module = {
  id: "subqueries-ctes",
  title: { en: "Subqueries & CTEs" },
  shortDescription: { en: "Break big queries into readable steps." },
  icon: "braces",
  color: "fuchsia",
  status: "live",
  lessons: [scalarSubquery, inNotIn, existsCorrelated, cte, subqueriesPractice],
};

export default subqueriesCtes;
