import type { Lesson } from "@/types/content";

const scalarSubquery: Lesson = {
  id: "scalar-subquery",
  title: { en: "Subqueries: a query inside a query" },
  description: { en: "Put a query inside a query: compare every row with an average computed by a SQL subquery, and learn why it must return one value." },
  access: "free",
  minutes: 8,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Who earns more than average?",
          "",
          "With what you know so far, this takes two queries:",
          "",
          "```sql",
          "SELECT AVG(salary) FROM employees;            -- 5562.5",
          "SELECT name, salary FROM employees",
          "WHERE salary > 5562.5;",
          "```",
          "",
          "It works — until someone gets a raise. The number 5562.5 is copied by hand, so it goes stale.",
          "",
          "A **subquery** puts the first query *inside* the second one, in brackets:",
          "",
          "```sql",
          "SELECT name, salary",
          "FROM employees",
          "WHERE salary > (",
          "  SELECT AVG(salary)",
          "  FROM employees",
          ");",
          "```",
          "",
          "The database runs the inner query **first**, gets one number, and uses it in the outer WHERE. Always fresh, never copied.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. Watch the subquery panel compute the average first — then the outer query compares every salary with it.",
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "employees",
        query: {
          kind: "scalar",
          select: ["name", "salary"],
          column: "salary",
          op: ">",
          inner: { agg: { fn: "AVG", column: "salary" } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Why can't you simply write WHERE salary > AVG(salary)?" },
      options: [
        { en: "AVG only works inside HAVING" },
        { en: "WHERE checks one row at a time, before any aggregate exists — so it can't use AVG directly" },
        { en: "Because salary is a number" },
        { en: "You can — it means the same thing" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Remember the order: WHERE runs before grouping, row by row, so aggregates aren't available there. A subquery computes the average separately, as its own small query, and hands WHERE a plain number.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## One value only",
          "",
          "When you compare with `>`, `=` or `<`, the subquery must return **exactly one value**: one row, one column. That is called a **scalar subquery**. Aggregates without GROUP BY are perfect for it — they always return one row.",
          "",
          "*Who earns the most?* Compare with MAX:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "employees",
        query: {
          kind: "scalar",
          select: ["name", "department", "salary"],
          column: "salary",
          op: "=",
          inner: { agg: { fn: "MAX", column: "salary" } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Which subquery would cause an error in WHERE salary > ( … )?" },
      options: [
        { en: "SELECT AVG(salary) FROM employees" },
        { en: "SELECT MIN(salary) FROM employees WHERE city = 'Paris'" },
        { en: "SELECT salary FROM employees" },
        { en: "SELECT MAX(salary) FROM employees" },
      ],
      correctIndex: 2,
      explanation: {
        en: "SELECT salary FROM employees returns 8 values. “salary > eight numbers” has no meaning, so the database stops with an error like “more than one row returned by a subquery”. The other three return exactly one value.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The subquery can filter too",
          "",
          "A subquery is a full query, so it can have its own WHERE. *Who earns more than the average in Marketing?*",
          "",
          "```sql",
          "SELECT name, salary",
          "FROM employees",
          "WHERE salary > (",
          "  SELECT AVG(salary)",
          "  FROM employees",
          "  WHERE department = 'Marketing'",
          ");",
          "```",
          "",
          "The inner WHERE filters only the subquery's rows (Carol 4800 and Gani 3900 → 4350). The outer query still checks all 8 employees.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many employees earn more than the Marketing average (4350)?" },
      options: [{ en: "2" }, { en: "4" }, { en: "6" }, { en: "8" }],
      correctIndex: 2,
      explanation: {
        en: "Everyone except Bob (4100) and Gani (3900): Alice, Carol, Dana, Erik, Fatima and Hana — 6 people. Note that Carol from Marketing herself passes: 4800 > 4350.",
      },
    },
  ],
};

export default scalarSubquery;
