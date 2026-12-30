import type { Lesson } from "@/types/content";

const cte: Lesson = {
  id: "cte",
  title: { en: "From subquery to CTE: WITH" },
  description: { en: "Turn nested SQL subqueries into readable steps with WITH (CTEs): an average of totals, a subquery in FROM, and filtering a computed column." },
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## An average of totals",
          "",
          "From the GROUP BY module you know how to get each department's payroll:",
          "",
          "```sql",
          "SELECT department, SUM(salary) AS total",
          "FROM employees",
          "GROUP BY department;",
          "```",
          "",
          "Now the manager asks: *what is the average payroll of a department?* The natural guess fails:",
          "",
          "```sql",
          "SELECT AVG(SUM(salary)) FROM employees GROUP BY department;  -- error",
          "```",
          "",
          "Aggregates can't be nested. You need **two steps**: first one total per department, then the average of those totals.",
          "",
          "## A subquery in FROM",
          "",
          "A query's result is itself a table, so you can put a whole query where a table name goes — in FROM:",
          "",
          "```sql",
          "SELECT AVG(total) AS avg_total",
          "FROM (",
          "  SELECT department, SUM(salary) AS total",
          "  FROM employees",
          "  GROUP BY department",
          ") AS dept_totals;",
          "```",
          "",
          "The inner query builds a small temporary table, `AS dept_totals` gives it a name, and the outer query reads it like any other table. (MySQL requires this name; PostgreSQL 16 and newer allow leaving it out — but always write it.)",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. Watch step 1 build the temporary table one department at a time — then step 2 reads only that table.",
      },
    },
    {
      type: "widget",
      widgetId: "cte",
      props: {
        source: "employees",
        query: {
          name: "dept_totals",
          syntax: "from",
          body: { groupBy: "department", aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
          outer: { aggregate: { fn: "AVG", column: "total", as: "avg_total" } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does AVG(total) read in the outer query?" },
      options: [{ en: "8 — one per employee" }, { en: "3 — one per department" }, { en: "1" }, { en: "None — it reads employees directly" }],
      correctIndex: 1,
      explanation: {
        en: "The outer query only sees dept_totals: Engineering 19600, Sales 16200, Marketing 8700. AVG of those three values is 14833.33. The 8 employee rows were used up in step 1.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The same query, with WITH",
          "",
          "Subqueries in FROM work, but they read inside-out: the first step is buried in the middle. A **CTE** (Common Table Expression) moves that step to the top and gives it a name:",
          "",
          "```sql",
          "WITH dept_totals AS (",
          "  SELECT department, SUM(salary) AS total",
          "  FROM employees",
          "  GROUP BY department",
          ")",
          "SELECT AVG(total) AS avg_total",
          "FROM dept_totals;",
          "```",
          "",
          "Read it top to bottom, like a recipe: *first build dept_totals, then use it.* The result is exactly the same — run it and compare.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "cte",
      props: {
        source: "employees",
        query: {
          name: "dept_totals",
          body: { groupBy: "department", aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
          outer: { aggregate: { fn: "AVG", column: "total", as: "avg_total" } },
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "Why people prefer CTEs:",
          "",
          "- **Readable.** Each step has a name that explains it, and the query reads in the order it runs.",
          "- **Chainable.** Several CTEs, separated by commas — each one can use the ones above it:",
          "",
          "```sql",
          "WITH dept_totals AS (",
          "  SELECT department, SUM(salary) AS total",
          "  FROM employees GROUP BY department",
          "),",
          "big_depts AS (",
          "  SELECT * FROM dept_totals WHERE total > 10000",
          ")",
          "SELECT COUNT(*) FROM big_depts;",
          "```",
          "",
          "- **Reusable.** The main query can mention the same CTE several times, instead of copying the subquery.",
          "",
          "A CTE is **temporary**: it exists only while this one query runs. Nothing is saved in the database.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "You run a query that starts with WITH dept_totals AS (...). Afterwards, what happens to SELECT * FROM dept_totals on its own?" },
      options: [
        { en: "It returns the same 3 rows" },
        { en: "It fails — dept_totals existed only during the previous query" },
        { en: "It returns an empty table" },
        { en: "It returns all employees" },
      ],
      correctIndex: 1,
      explanation: {
        en: "A CTE is not a saved table or view. It lives only inside the statement that defines it. To use it again, repeat the WITH part (or create a view — that's a different tool).",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Filtering a computed column",
          "",
          "Back to orders. *Which users spent more than 100 in total?* Step 1 sums each user's orders, step 2 filters the totals:",
          "",
          "```sql",
          "WITH user_totals AS (",
          "  SELECT user_id, COUNT(*) AS order_count, SUM(amount) AS total",
          "  FROM orders",
          "  GROUP BY user_id",
          ")",
          "SELECT user_id, total",
          "FROM user_totals",
          "WHERE total > 100;",
          "```",
          "",
          "In the main query, `total` is just an ordinary column of user_totals — so a plain WHERE can filter it. (HAVING SUM(amount) > 100 would also work here; once a query has three or four steps, CTEs stay readable where one big query doesn't.)",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "cte",
      props: {
        source: "orders",
        query: {
          name: "user_totals",
          body: {
            groupBy: "user_id",
            aggregates: [
              { fn: "COUNT", column: "*", as: "order_count" },
              { fn: "SUM", column: "amount", as: "total" },
            ],
          },
          outer: { select: ["user_id", "total"], where: { conditions: [{ column: "total", op: ">", value: 100 }] } },
        },
      },
    },
    {
      type: "quiz",
      question: {
        en: "WITH dept_sizes AS (SELECT department, COUNT(*) AS people FROM employees GROUP BY department) SELECT AVG(people) FROM dept_sizes — what is the result?",
      },
      options: [{ en: "8" }, { en: "3" }, { en: "2.67" }, { en: "An error: AVG of COUNT" }],
      correctIndex: 2,
      explanation: {
        en: "dept_sizes has 3 rows: Engineering 3, Sales 3, Marketing 2. AVG(people) = (3 + 3 + 2) / 3 = 2.67. This is legal because AVG reads an ordinary column of the CTE — nothing is nested.",
      },
    },
    {
      type: "quiz",
      question: { en: "Which statement about a subquery in FROM and the same query written as a CTE is true?" },
      options: [
        { en: "The CTE is faster because it is saved" },
        { en: "They return the same result; the CTE is easier to read and can be reused" },
        { en: "Only the subquery can use GROUP BY" },
        { en: "The CTE always returns one row" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Both describe the same two steps, so the result is identical. A CTE just names the step and puts it first. Interviewers love CTEs for exactly that reason — they show you can break a hard problem into small steps.",
      },
    },
  ],
};

export default cte;
