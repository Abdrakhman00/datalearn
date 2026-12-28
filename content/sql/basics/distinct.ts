import type { Lesson } from "@/types/content";

const distinct: Lesson = {
  id: "distinct",
  title: { en: "DISTINCT: each value once" },
  description: { en: "Remove duplicate rows with SQL DISTINCT. See how it compares whole rows, how it treats NULLs, and practice on real tasks." },
  access: "free",
  minutes: 7,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## In which cities do we have staff?",
          "",
          "`SELECT city FROM employees;` answers it — but with 8 rows: London three times, Berlin three times, Paris twice. You want each city **once**.",
          "",
          "**DISTINCT** right after SELECT removes rows that are exact copies of a row already in the result:",
          "",
          "```sql",
          "SELECT DISTINCT city",
          "FROM employees;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "SELECT DISTINCT city FROM employees; — how many rows will stay?" },
      options: [{ en: "1" }, { en: "3" }, { en: "8" }],
      correctIndex: 1,
      explanation: { en: "There are three different cities — London, Berlin and Paris — so 3 rows." },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. DISTINCT runs right after SELECT: it walks the rows and removes each one it has already seen.",
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: { query: { select: ["city"], distinct: true } },
    },
    {
      type: "text",
      body: {
        en: [
          "## DISTINCT looks at the whole row",
          "",
          "With several columns, DISTINCT removes a row only when **every** selected column matches an earlier row:",
          "",
          "```sql",
          "SELECT DISTINCT department, city",
          "FROM employees;",
          "```",
          "",
          "Alice (Engineering, London) and Erik (Sales, London) share a city, but not a department — so both rows stay.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "SELECT DISTINCT department, city FROM employees; — how many rows will stay?" },
      options: [{ en: "3" }, { en: "6" }, { en: "8" }],
      correctIndex: 2,
      explanation: {
        en: "No two employees have the same department and the same city, so every pair is different: all 8 rows stay.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## NULLs count as the same",
          "",
          "In the table with gaps, Carol and Gani have no city. In WHERE, NULL never equals NULL — but DISTINCT treats all NULLs as **one** value, so you get a single NULL row.",
          "",
          "One more thing: without ORDER BY, the order of the result is not guaranteed. Add `ORDER BY city` when the order matters.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: { dataset: "employees-with-nulls", query: { select: ["city"], distinct: true } },
    },
    {
      type: "text",
      body: {
        en: ["## Your turn", "", "Fill the gap `___` in the first query. The second one starts empty."].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Every city where we have staff, each one once. Column: city." },
        tables: ["employees"],
        starter: "SELECT ___ city\nFROM employees;",
        solution: "SELECT DISTINCT city\nFROM employees;",
        hint: { en: "Which keyword, right after SELECT, removes repeated rows?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The cities where someone earns more than 5000, each once, from A to Z. Column: city." },
        tables: ["employees"],
        solution: "SELECT DISTINCT city\nFROM employees\nWHERE salary > 5000\nORDER BY city;",
        ordered: true,
        hint: { en: "Filter with WHERE first, then remove repeats with DISTINCT, then sort." },
      },
    },
    {
      type: "text",
      body: { en: "## Fix the query\n\nThis one runs, but Engineering and Sales show up more than once. Fix it." },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. The departments where someone earns more than 5000, each once. Column: department." },
        tables: ["employees"],
        starter: "SELECT DISTINCT department, name\nFROM employees\nWHERE salary > 5000;",
        solution: "SELECT DISTINCT department\nFROM employees\nWHERE salary > 5000;",
        hint: { en: "DISTINCT compares whole rows. Every name is different, so every row is different." },
      },
    },
    {
      type: "text",
      body: {
        en: "**Takeaway:** DISTINCT keeps each different row once — and it compares all the selected columns together, not just the first one.",
      },
    },
  ],
};

export default distinct;
