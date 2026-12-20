import type { Lesson } from "@/types/content";

const selectColumns: Lesson = {
  id: "select-columns",
  title: { en: "Tables and SELECT" },
  access: "free",
  minutes: 6,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## A table is rows and columns",
          "",
          "A database keeps data in **tables**. Each **row** is one thing — here, one employee. Each **column** is one fact about it: `name`, `department`, `city`, `salary`.",
          "",
          "Every query you write answers two questions first:",
          "",
          "- **FROM** — which table should I read?",
          "- **SELECT** — which columns do I want back?",
          "",
          "```sql",
          "SELECT name, salary",
          "FROM employees;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Below, the query starts as `SELECT *` — the star means *all columns*. Press **Play** and watch both steps. Then click the column chips to build your own SELECT, and press **Play** again.",
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: { select: "*" },
        controls: ["columns"],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## What to notice",
          "",
          "- SELECT never removes **rows**. With no filter, all 8 employees are still there — only the columns change.",
          "- Columns come back in the order you list them: `SELECT salary, name` puts salary first.",
          "- `SELECT *` is handy for a first look at a table. In real reports, list the columns you need: the result is smaller and easier to read.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "What does SELECT name, city FROM employees; return?" },
      options: [
        { en: "All 8 rows, with 2 columns" },
        { en: "Only 2 rows" },
        { en: "All 8 rows, with all 5 columns" },
        { en: "Only the rows where name and city are filled in" },
      ],
      correctIndex: 0,
      explanation: {
        en: "SELECT picks columns, not rows. Every employee is still in the result — you just see their name and city.",
      },
    },
    {
      type: "quiz",
      question: { en: "Which part of a query says which table to read?" },
      options: [{ en: "SELECT" }, { en: "FROM" }, { en: "The star *" }, { en: "The semicolon ;" }],
      correctIndex: 1,
      explanation: {
        en: "FROM names the table. SELECT then chooses which of its columns end up in the result.",
      },
    },
  ],
};

export default selectColumns;
