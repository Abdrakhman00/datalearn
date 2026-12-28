import type { Lesson } from "@/types/content";

const orderByLimit: Lesson = {
  id: "order-by-limit",
  title: { en: "Sorting with ORDER BY and LIMIT" },
  description: { en: "Sort SQL results with ORDER BY, ASC and DESC, and keep the top rows with LIMIT. See the order change step by step, then write it yourself." },
  access: "free",
  minutes: 8,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Rows have no order until you ask for one",
          "",
          "A table is not a list: the database may return rows in any order it likes. To get a guaranteed order, add **ORDER BY**.",
          "",
          "- `ORDER BY salary` or `ORDER BY salary ASC` — smallest first (ASC is the default).",
          "- `ORDER BY salary DESC` — largest first.",
          "",
          "**LIMIT n** then keeps only the first *n* rows. Together they answer one of the most common interview questions: *“Who are the top 3 highest-paid employees?”*",
          "",
          "```sql",
          "SELECT name, salary",
          "FROM employees",
          "ORDER BY salary DESC",
          "LIMIT 3;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. ORDER BY places the rows one position at a time — the number on the left is each row's new position. Then LIMIT draws a line and cuts everything below it.",
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "salary"],
          orderBy: [{ column: "salary", dir: "DESC" }],
          limit: 3,
        },
        controls: ["order", "limit"],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Try it yourself",
          "",
          "1. Switch **DESC** to **ASC**. Now you get the 3 *lowest* salaries.",
          "2. Sort by `name`. Text sorts from A to Z with ASC.",
          "3. Set ORDER BY to *none* but keep LIMIT 3. Read the warning — this is a classic interview trap.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## All four together",
          "",
          "Here is everything from this module in one query. Watch the highlighted line in the SQL: the database does **not** run the clauses in the order you write them. WHERE runs before SELECT, and LIMIT runs last.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "salary"],
          where: { conditions: [{ column: "salary", op: ">", value: 5000 }] },
          orderBy: [{ column: "salary", dir: "DESC" }],
          limit: 3,
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Which query returns the 2 lowest salaries?" },
      options: [
        { en: "ORDER BY salary DESC LIMIT 2" },
        { en: "ORDER BY salary ASC LIMIT 2" },
        { en: "LIMIT 2 ORDER BY salary" },
        { en: "LIMIT 2 with no ORDER BY" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Sort from smallest to largest (ASC), then keep the first 2. LIMIT must come after ORDER BY, and without ORDER BY there is no guarantee which 2 rows you get.",
      },
    },
    {
      type: "quiz",
      question: { en: "If you write ORDER BY salary with no direction, how are rows sorted?" },
      options: [
        { en: "Largest salary first" },
        { en: "Smallest salary first" },
        { en: "In random order" },
        { en: "It is an error" },
      ],
      correctIndex: 1,
      explanation: { en: "ASC (ascending, smallest first) is the default. Write DESC when you want the largest first." },
    },
    {
      type: "text",
      body: {
        en: [
          "## Write it yourself",
          "",
          "Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. The 3 lowest salaries: name and salary, lowest first." },
        tables: ["employees"],
        starter: "SELECT name, salary\nFROM employees\nORDER BY salary ___\nLIMIT 3;",
        solution: "SELECT name, salary\nFROM employees\nORDER BY salary ASC\nLIMIT 3;",
        ordered: true,
        hint: { en: "Smallest first is ascending order." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The highest-paid employee in Sales: name and salary." },
        tables: ["employees"],
        solution: "SELECT name, salary\nFROM employees\nWHERE department = 'Sales'\nORDER BY salary DESC\nLIMIT 1;",
        hint: { en: "Keep only Sales with WHERE, sort from highest to lowest, then keep 1 row." },
      },
    },
  ],
};

export default orderByLimit;
