import type { Lesson } from "@/types/content";

const windowBasics: Lesson = {
  id: "window-basics",
  title: { en: "Window functions: aggregates that keep every row" },
  description: { en: "SQL window functions add an aggregate to every row without GROUP BY. Learn OVER and PARTITION BY, and when window functions run." },
  access: "free",
  minutes: 9,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Each employee next to the average",
          "",
          "A manager asks for a list: every employee, their salary, and the company's average salary on the same row — so it's easy to see who is above or below.",
          "",
          "GROUP BY can't do it. It **collapses** rows: with an aggregate and no GROUP BY you get one row, and the names are gone.",
          "",
          "A **window function** computes the same aggregate but **keeps every row**. You turn an aggregate into a window function by adding `OVER`:",
          "",
          "```sql",
          "SELECT name, salary,",
          "       AVG(salary) OVER () AS company_avg",
          "FROM employees;",
          "```",
          "",
          "`OVER ()` with empty brackets means: the window is the whole table. Every row looks at all 8 rows and gets the same average in a new column.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. Watch the new column fill in row by row — and notice that no row disappears.",
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "employees",
        query: { select: ["name", "salary"], functions: [{ fn: "AVG", column: "salary", as: "company_avg" }] },
      },
    },
    {
      type: "quiz",
      question: { en: "employees has 8 rows. How many rows does SELECT name, AVG(salary) OVER () FROM employees return?" },
      options: [{ en: "1" }, { en: "3" }, { en: "8" }, { en: "An error: name is not in GROUP BY" }],
      correctIndex: 2,
      explanation: {
        en: "A window function never removes rows: 8 in, 8 out. And because nothing is grouped, the golden rule of GROUP BY doesn't apply — you can select name next to the aggregate.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## PARTITION BY: a window per group",
          "",
          "Now: each employee next to **their department's** average. Add `PARTITION BY` inside OVER:",
          "",
          "```sql",
          "SELECT name, department, salary,",
          "       AVG(salary) OVER (PARTITION BY department) AS dept_avg",
          "FROM employees;",
          "```",
          "",
          "PARTITION BY splits the rows into groups — like GROUP BY — but the groups don't collapse. Each row's window is just its own department.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "employees",
        query: {
          select: ["name", "department", "salary"],
          functions: [{ fn: "AVG", column: "salary", as: "dept_avg" }],
          partitionBy: "department",
        },
      },
    },
    {
      type: "quiz",
      question: { en: "What is the difference between GROUP BY department and OVER (PARTITION BY department)?" },
      options: [
        { en: "None — they are two spellings of the same thing" },
        { en: "GROUP BY returns one row per department; PARTITION BY keeps every row and adds the value to each" },
        { en: "PARTITION BY only works with COUNT" },
        { en: "GROUP BY keeps every row; PARTITION BY returns one row per department" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Both split the rows by department. GROUP BY then collapses each group into one row (3 rows). A window function writes the group's value onto every member (8 rows).",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Several window columns at once",
          "",
          "Any aggregate works with OVER — COUNT, SUM, AVG, MIN, MAX — and you can add as many window columns as you like:",
          "",
          "```sql",
          "SELECT name, department, salary,",
          "       COUNT(*)    OVER (PARTITION BY department) AS people,",
          "       MAX(salary) OVER (PARTITION BY department) AS top_salary",
          "FROM employees;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "employees",
        query: {
          select: ["name", "department", "salary"],
          functions: [
            { fn: "COUNT", column: "*", as: "people" },
            { fn: "MAX", column: "salary", as: "top_salary" },
          ],
          partitionBy: "department",
        },
      },
    },
    {
      type: "quiz",
      question: { en: "In that result, what is top_salary on Gani's row?" },
      options: [{ en: "3900 — Gani's own salary" }, { en: "4800" }, { en: "7500" }, { en: "NULL" }],
      correctIndex: 1,
      explanation: {
        en: "Gani is in Marketing, so the window is the 2 Marketing rows: Carol 4800 and Gani 3900. The maximum is 4800 — and it appears on both Marketing rows.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## When do window functions run?",
          "",
          "Window functions are calculated **after** WHERE, GROUP BY and HAVING, right before ORDER BY and LIMIT. Two consequences:",
          "",
          "- WHERE filters rows *before* the windows are built: `WHERE city = 'London'` means the averages only see London rows.",
          "- You **can't** use a window function inside WHERE — it doesn't exist yet. To filter on it, compute it in a CTE first, then filter in the main query. That's exactly the “top N per group” pattern coming in a later lesson.",
          "",
          "You can, however, do arithmetic with it in SELECT:",
          "",
          "```sql",
          "SELECT name, salary,",
          "       salary - AVG(salary) OVER (PARTITION BY department) AS vs_dept",
          "FROM employees;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "You want only employees who earn more than their department's average. Which approach works?" },
      options: [
        { en: "WHERE salary > AVG(salary) OVER (PARTITION BY department)" },
        { en: "HAVING salary > AVG(salary) OVER (PARTITION BY department)" },
        { en: "Compute dept_avg with a window function in a CTE, then WHERE salary > dept_avg in the main query" },
        { en: "It's impossible in SQL" },
      ],
      correctIndex: 2,
      explanation: {
        en: "Window functions don't exist yet when WHERE and HAVING run, so the first two are errors. A CTE computes dept_avg as an ordinary column, and the main query filters it. (The correlated subquery from the previous module works too.)",
      },
    },
  ],
};

export default windowBasics;
