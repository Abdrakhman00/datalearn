import type { Lesson } from "@/types/content";

const existsCorrelated: Lesson = {
  id: "exists-correlated",
  title: { en: "Correlated subqueries and EXISTS" },
  description: { en: "Correlated subqueries run once per row; EXISTS and NOT EXISTS check whether a match exists. Learn when to use each in SQL." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Above the average — of their own department",
          "",
          "In lesson 1 you compared every salary with **one** company-wide average. Now the question changes: *who earns more than the average of their own department?*",
          "",
          "Engineering, Sales and Marketing each have a different average, so one number is not enough. The subquery has to know **which row** the outer query is looking at:",
          "",
          "```sql",
          "SELECT e.name, e.department, e.salary",
          "FROM employees e",
          "WHERE e.salary > (",
          "  SELECT AVG(e2.salary)",
          "  FROM employees e2",
          "  WHERE e2.department = e.department",
          ");",
          "```",
          "",
          "The line `e2.department = e.department` links the inner query to the current outer row. A subquery that refers to the outer query like this is called **correlated**.",
          "",
          "Both sides read the same table, so each copy gets an **alias**: `e` is the outer row, `e2` is the inner one. Without aliases, `department = department` would compare a column with itself.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. This time the subquery doesn't run once at the start — it runs again for **every** employee, using only that employee's department.",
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
          op: ">",
          outerAlias: "e",
          innerAlias: "e2",
          inner: {
            agg: { fn: "AVG", column: "salary" },
            correlate: { innerColumn: "department", outerColumn: "department" },
          },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "The employees table has 8 rows. How many times does the correlated subquery run?" },
      options: [{ en: "Once" }, { en: "3 times — once per department" }, { en: "8 times — once per outer row" }, { en: "64 times" }],
      correctIndex: 2,
      explanation: {
        en: "A correlated subquery is evaluated for each outer row, because its answer depends on that row. Alice and Dana are both in Engineering, but the subquery still runs for each of them. (Real databases can optimise this, but the result is always the same as running it row by row.)",
      },
    },
    {
      type: "quiz",
      question: { en: "Hana earns 6800 and is in Sales (average 5400). Fatima earns 5900 and is in Engineering (average 6533.33). Who is in the result?" },
      options: [{ en: "Both" }, { en: "Only Hana" }, { en: "Only Fatima" }, { en: "Neither" }],
      correctIndex: 1,
      explanation: {
        en: "Hana: 6800 > 5400, true. Fatima: 5900 > 6533.33, false. Fatima earns more than the company average (5562.5), but not more than her own department's — that is exactly the difference a correlated subquery makes.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## EXISTS: “is there at least one?”",
          "",
          "Correlated subqueries are most often used with **EXISTS**. It doesn't care about values at all — it only asks whether the subquery returns **any row**:",
          "",
          "```sql",
          "SELECT u.name",
          "FROM users u",
          "WHERE EXISTS (",
          "  SELECT 1",
          "  FROM orders o",
          "  WHERE o.user_id = u.id",
          ");",
          "```",
          "",
          "For each user, the subquery looks for orders with that user's id. At least one row → EXISTS is **true**. No rows → **false**.",
          "",
          "`SELECT 1` is a convention: EXISTS ignores the selected columns, so people write a constant to make that obvious. `SELECT *` works the same way.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "users",
        inner: "orders",
        query: {
          kind: "exists",
          select: ["name"],
          outerAlias: "u",
          innerAlias: "o",
          inner: { correlate: { innerColumn: "user_id", outerColumn: "id" } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Alice has 2 orders. How many times does she appear in the EXISTS result?" },
      options: [{ en: "0" }, { en: "1" }, { en: "2" }, { en: "It depends on the order amounts" }],
      correctIndex: 1,
      explanation: {
        en: "EXISTS is just true or false for each user — it never multiplies rows. Compare with a JOIN, which would return Alice twice (once per order) and need DISTINCT.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## NOT EXISTS: the safe way to find “no match”",
          "",
          "Remember the NULL trap from the last lesson? A guest order with `user_id` = NULL made `NOT IN` return nobody. Ask the same question with **NOT EXISTS**, on the same data:",
          "",
          "```sql",
          "SELECT u.name",
          "FROM users u",
          "WHERE NOT EXISTS (",
          "  SELECT 1",
          "  FROM orders o",
          "  WHERE o.user_id = u.id",
          ");",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "users",
        inner: "orders-with-null",
        query: {
          kind: "not-exists",
          select: ["name"],
          outerAlias: "u",
          innerAlias: "o",
          inner: { correlate: { innerColumn: "user_id", outerColumn: "id" } },
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "**Dana is back.** For Dana, the subquery checks `o.user_id = 4`. On the NULL row that comparison is unknown, so the row is simply not returned. Not returned means *no rows*, and *no rows* means NOT EXISTS is true.",
          "",
          "EXISTS only ever answers true or false — never unknown — so a NULL can't poison the whole result.",
          "",
          "## Which one to use?",
          "",
          "- **Compare with one value** (average, maximum) → scalar subquery with `=`, `>`, `<`.",
          "- **“Has at least one…”** → `IN` or `EXISTS`. Both work; EXISTS can also check extra conditions on the matching rows.",
          "- **“Has none…”** → prefer `NOT EXISTS`. `NOT IN` breaks silently if the list can contain NULL.",
          "- **You need columns from the other table** in the result → that's a JOIN, not a subquery in WHERE.",
          "",
          "*Interview tip:* “Find customers who never placed an order” is one of the most common SQL interview questions. NOT EXISTS and LEFT JOIN … WHERE o.id IS NULL are both accepted answers — mentioning why NOT IN is risky is a bonus point.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "The orders table has a row with user_id = NULL. Which query still correctly returns the users without orders?" },
      options: [
        { en: "WHERE id NOT IN (SELECT user_id FROM orders)" },
        { en: "WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id)" },
        { en: "WHERE id <> (SELECT user_id FROM orders)" },
        { en: "WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id <> u.id)" },
      ],
      correctIndex: 1,
      explanation: {
        en: "NOT EXISTS is NULL-safe. NOT IN returns nobody because of the NULL. The <> version errors (the subquery returns many rows). The last one asks “is there any order from someone else?” — true for every user here.",
      },
    },
    {
      type: "quiz",
      question: { en: "Which users does this return? WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id AND o.amount > 100)" },
      options: [{ en: "Alice, Bob, Carol" }, { en: "Alice and Carol" }, { en: "Only Dana" }, { en: "Nobody" }],
      correctIndex: 1,
      explanation: {
        en: "The extra condition narrows the matching rows: Alice has the 1200 Laptop, Carol the 300 Monitor. Bob's only order is 80, so for him the subquery finds nothing and EXISTS is false.",
      },
    },
  ],
};

export default existsCorrelated;
