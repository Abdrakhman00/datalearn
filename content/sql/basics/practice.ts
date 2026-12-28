import type { Lesson } from "@/types/content";

// Answers are checked by result, not by text: any query that returns the
// same rows and columns as `solution` counts as correct.

const practice: Lesson = {
  id: "practice",
  title: { en: "Practice: SQL Basics" },
  description: { en: "Practice SQL basics: predict which rows a query returns, then build SELECT, WHERE, ORDER BY and LIMIT queries that are checked instantly." },
  access: "free",
  minutes: 15,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Time to practice",
          "",
          "Two kinds of tasks, mixed together:",
          "",
          "- **Predict the output** — read a query and click the rows you think it returns. Then watch it run to see why.",
          "- **Write the query** — build a query that answers the question. Any query with the right result counts, and if it's wrong you'll see exactly what is off.",
          "",
          "Stuck? Every task has a way out: **Hint**, **Show solution**, or watch your own query run step by step.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "predict-output",
      props: {
        task: { en: "1. Who works in Engineering?" },
        query: {
          select: ["name"],
          where: { conditions: [{ column: "department", op: "=", value: "Engineering" }] },
        },
      },
    },
    {
      type: "widget",
      widgetId: "query-builder",
      props: {
        task: { en: "2. Show the name and city of every employee." },
        controls: ["columns"],
        solution: { select: ["name", "city"] },
        hint: { en: "You need every row, so no WHERE. Only the columns change." },
      },
    },
    {
      type: "widget",
      widgetId: "predict-output",
      props: {
        task: { en: "3. OR keeps a row if at least one condition is true." },
        query: {
          select: ["name", "city", "salary"],
          where: {
            conditions: [
              { column: "city", op: "=", value: "London" },
              { column: "salary", op: ">", value: 6500 },
            ],
            combine: "OR",
          },
        },
      },
    },
    {
      type: "widget",
      widgetId: "query-builder",
      props: {
        task: { en: "4. Find everyone in Sales who earns more than 5000. Show name and salary." },
        controls: ["columns", "where"],
        start: { select: ["name", "salary"] },
        solution: {
          select: ["name", "salary"],
          where: {
            conditions: [
              { column: "department", op: "=", value: "Sales" },
              { column: "salary", op: ">", value: 5000 },
            ],
            combine: "AND",
          },
        },
        hint: { en: "Two conditions that must both be true: department = 'Sales' AND salary > 5000." },
      },
    },
    {
      type: "widget",
      widgetId: "predict-output",
      props: {
        task: { en: "5. Which rows survive the sort and the cut?" },
        query: {
          select: ["name", "salary"],
          orderBy: [{ column: "salary", dir: "ASC" }],
          limit: 2,
        },
      },
    },
    {
      type: "widget",
      widgetId: "query-builder",
      props: {
        task: { en: "6. Show the 3 lowest-paid employees — name and salary, lowest first." },
        controls: ["order", "limit"],
        start: { select: ["name", "salary"] },
        solution: {
          select: ["name", "salary"],
          orderBy: [{ column: "salary", dir: "ASC" }],
          limit: 3,
        },
        hint: { en: "Sort so the smallest salary comes first, then keep only the first 3 rows." },
      },
    },
    {
      type: "widget",
      widgetId: "predict-output",
      props: {
        task: { en: "7. Careful with NULL." },
        dataset: "employees-with-nulls",
        query: {
          select: ["name", "city"],
          where: { conditions: [{ column: "city", op: "<>", value: "Paris" }] },
        },
      },
    },
    {
      type: "widget",
      widgetId: "query-builder",
      props: {
        task: { en: "8. List the employees whose city is still unknown. Show only their names." },
        dataset: "employees-with-nulls",
        controls: ["columns", "where"],
        solution: {
          select: ["name"],
          where: { conditions: [{ column: "city", op: "IS NULL", value: null }] },
        },
        hint: { en: "“Unknown” means NULL — and = NULL never matches. Which operator tests for NULL?" },
      },
    },
    {
      type: "widget",
      widgetId: "query-builder",
      props: {
        task: { en: "9. Interview classic: who is the highest-paid person in Engineering? Show name and salary." },
        start: { select: "*" },
        solution: {
          select: ["name", "salary"],
          where: { conditions: [{ column: "department", op: "=", value: "Engineering" }] },
          orderBy: [{ column: "salary", dir: "DESC" }],
          limit: 1,
        },
        hint: { en: "Filter to Engineering, sort by salary from largest to smallest, keep 1 row." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Module complete",
          "",
          "You can now read any single table: choose columns with SELECT, filter rows with WHERE, handle NULL safely, sort with ORDER BY and cut with LIMIT — and you know the order the database really runs them in.",
          "",
          "Next up: **JOINs** — combining two tables into one.",
        ].join("\n"),
      },
    },
  ],
};

export default practice;
