import type { Lesson } from "@/types/content";

// Every task is checked by running the learner's SQL and the solution on the
// same in-browser PostgreSQL and comparing the results.

const warmUp: Lesson = {
  id: "warm-up",
  title: { en: "Warm-up: write real SQL" },
  description: { en: "Warm up for SQL interviews: write real queries in a browser editor, run them on PostgreSQL and get every answer checked." },
  access: "free",
  minutes: 15,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Now you write the SQL",
          "",
          "So far you mostly predicted what a query does, and wrote short queries at the end of lessons. In an interview you write every query yourself — so from here on, every task has an editor.",
          "",
          "It runs a **real PostgreSQL**, right in your browser. The first time you run a query it takes a few seconds to start; after that queries are instant. Nothing you type can break the data: every query is undone after it runs.",
          "",
          "The tables are the ones you know from the course: **employees**, **users**, **orders**, **scores** and **daily_sales**. Click a table name above an editor to see its rows.",
          "",
          "How **Check** works: it runs your query and a correct one, then compares the results.",
          "",
          "- The same columns, in the order the task lists them. Column names don't matter.",
          "- The same rows. Row order only matters when the task asks for an order.",
          "- Numbers only need to match to 2 decimal places.",
          "- Both queries also run on a hidden copy of the tables with other rows, so hard-coded answers don't pass.",
          "",
          "Use **Run** as often as you like to look at intermediate results — that's what people do in real interviews too.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Name and salary of every employee in London." },
        tables: ["employees"],
        starter: "SELECT\nFROM employees;",
        solution: "SELECT name, salary\nFROM employees\nWHERE city = 'London';",
        hint: { en: "Filter with WHERE. Text values go in single quotes: 'London'." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The three highest-paid employees: name and salary, highest first." },
        tables: ["employees"],
        solution: "SELECT name, salary\nFROM employees\nORDER BY salary DESC\nLIMIT 3;",
        ordered: true,
        hint: { en: "Sort with ORDER BY … DESC, then keep the first rows with LIMIT." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. For each department: the department, the number of employees and the average salary." },
        tables: ["employees"],
        solution: "SELECT department, COUNT(*) AS employees, ROUND(AVG(salary), 2) AS avg_salary\nFROM employees\nGROUP BY department;",
        hint: { en: "One row per department means GROUP BY department. COUNT(*) and AVG(salary) are computed per group." },
        explanation: { en: "ROUND(..., 2) only makes the output tidier — the check accepts the unrounded average too." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "4. Every order with its customer: the user's name, the product and the amount. Leave out orders whose user doesn't exist." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, o.product, o.amount\nFROM orders o\nJOIN users u ON u.id = o.user_id;",
        hint: { en: "orders.user_id points at users.id. An INNER JOIN keeps only the orders that find a matching user." },
        explanation: { en: "The Webcam order belongs to user 7, who isn't in users — the INNER JOIN drops it." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "5. Users who have never placed an order: just their name." },
        tables: ["users", "orders"],
        solution: "SELECT u.name\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nWHERE o.id IS NULL;",
        hint: { en: "A LEFT JOIN keeps every user. Users without orders get NULL in all the orders columns — find those." },
        explanation: { en: "NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id) works just as well." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "6. Departments whose total payroll is above 15000: the department and the total." },
        tables: ["employees"],
        solution: "SELECT department, SUM(salary) AS payroll\nFROM employees\nGROUP BY department\nHAVING SUM(salary) > 15000;",
        hint: { en: "You filter on a group's total, so the condition goes in HAVING, not WHERE." },
        explanation: { en: "WHERE runs before grouping and can't see SUM(salary). HAVING runs after it." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Warmed up",
          "",
          "That's the core of most interview questions: filter, sort, join, group. Next come the questions interviewers love most — top N per group, running totals and “find what's missing”.",
        ].join("\n"),
      },
    },
  ],
};

export default warmUp;
