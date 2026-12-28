import type { Lesson } from "@/types/content";

// Every task is graded by running the query through the subquery / cte
// widgets' own logic, so answers always match what the visualizers show.

const practice: Lesson = {
  id: "practice",
  title: { en: "Practice: subqueries and CTEs" },
  description: { en: "Practice SQL subqueries and CTEs: predict rows and values, pick the queries that are correct, then write your own subqueries." },
  access: "free",
  minutes: 15,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Time to practice",
          "",
          "Three kinds of tasks, mixed together:",
          "",
          "- **Predict the rows** — tick every row the query returns.",
          "- **Predict the value** — the query returns one number; type it.",
          "- **Pick the right queries** — several queries try to answer one question. Tick every one that gets it right. Often more than one does, and the wrong ones fail in interesting ways.",
          "",
          "The same data as the whole module:",
          "",
          "- **employees** — Engineering: Alice 6200 (London), Dana 7500 (Berlin), Fatima 5900 (Paris). Sales: Bob 4100 (Berlin), Erik 5300 (London), Hana 6800 (Paris). Marketing: Carol 4800 (London), Gani 3900 (Berlin). Average salary: 5562.5.",
          "- **users** — 1 Alice, 2 Bob, 3 Carol, 4 Dana.",
          "- **orders** — Laptop 1200 and Mouse 25 (user 1), Keyboard 80 (user 2), Monitor 300 (user 3), Webcam 60 (user 7, who doesn't exist).",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "rows",
        task: { en: "1. Who earns less than the company average?" },
        spec: {
          widget: "subquery",
          outer: "employees",
          query: { kind: "scalar", select: ["name", "salary"], column: "salary", op: "<", inner: { agg: { fn: "AVG", column: "salary" } } },
        },
        hint: { en: "The subquery returns one number: 5562.5. Compare every salary with it." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "value",
        task: { en: "2. The highest average salary of any city." },
        spec: {
          widget: "cte",
          source: "employees",
          query: {
            name: "city_avg",
            body: { groupBy: "city", aggregates: [{ fn: "AVG", column: "salary", as: "avg_salary" }] },
            outer: { aggregate: { fn: "MAX", column: "avg_salary" } },
          },
        },
        hint: { en: "Step 1: one average per city (London, Berlin, Paris). Step 2: the largest of those three numbers." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "choose",
        task: { en: "3. A guest order with user_id = NULL was added. Which queries still find the users who never ordered?" },
        solution: {
          widget: "subquery",
          outer: "users",
          inner: "orders-with-null",
          query: { kind: "not-exists", select: ["name"], outerAlias: "u", innerAlias: "o", inner: { correlate: { innerColumn: "user_id", outerColumn: "id" } } },
        },
        options: [
          {
            widget: "subquery",
            outer: "users",
            inner: "orders-with-null",
            query: { kind: "not-in", select: ["name"], column: "id", inner: { column: "user_id" } },
          },
          {
            widget: "subquery",
            outer: "users",
            inner: "orders-with-null",
            query: { kind: "not-exists", select: ["name"], outerAlias: "u", innerAlias: "o", inner: { correlate: { innerColumn: "user_id", outerColumn: "id" } } },
          },
          {
            widget: "subquery",
            outer: "users",
            inner: "orders-with-null",
            query: {
              kind: "not-in",
              select: ["name"],
              column: "id",
              inner: { column: "user_id", where: { conditions: [{ column: "user_id", op: "IS NOT NULL", value: null }] } },
            },
          },
          {
            widget: "subquery",
            outer: "users",
            inner: "orders-with-null",
            query: { kind: "in", select: ["name"], column: "id", inner: { column: "user_id" } },
          },
        ],
        hint: { en: "Two of them work. Remember what a single NULL does to NOT IN." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "rows",
        task: { en: "4. Who is the top earner of their own department?" },
        spec: {
          widget: "subquery",
          outer: "employees",
          query: {
            kind: "scalar",
            select: ["name", "department", "salary"],
            column: "salary",
            op: "=",
            outerAlias: "e",
            innerAlias: "e2",
            inner: { agg: { fn: "MAX", column: "salary" }, correlate: { innerColumn: "department", outerColumn: "department" } },
          },
        },
        hint: { en: "Correlated: for each person, the subquery finds the maximum of that person's department only. One winner per department." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "rows",
        task: { en: "5. Which users have at least one order under 100?" },
        spec: {
          widget: "subquery",
          outer: "users",
          inner: "orders",
          query: {
            kind: "exists",
            select: ["name"],
            outerAlias: "u",
            innerAlias: "o",
            inner: {
              correlate: { innerColumn: "user_id", outerColumn: "id" },
              where: { conditions: [{ column: "amount", op: "<", value: 100 }] },
            },
          },
        },
        hint: { en: "Orders under 100: Mouse 25, Keyboard 80, Webcam 60. Whose are they? (User 7 isn't in users.)" },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "rows",
        task: { en: "6. Which departments have an average salary above 5500?" },
        spec: {
          widget: "cte",
          source: "employees",
          query: {
            name: "dept_stats",
            body: {
              groupBy: "department",
              aggregates: [
                { fn: "COUNT", column: "*", as: "people" },
                { fn: "AVG", column: "salary", as: "avg_salary" },
              ],
            },
            outer: { select: ["department", "avg_salary"], where: { conditions: [{ column: "avg_salary", op: ">", value: 5500 }] } },
          },
        },
        hint: { en: "Averages: Engineering 6533.33, Sales 5400, Marketing 4350." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "choose",
        task: { en: "7. Which queries return the average payroll of a department (14833.33)?" },
        solution: {
          widget: "cte",
          source: "employees",
          query: {
            name: "dept_totals",
            body: { groupBy: "department", aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
            outer: { aggregate: { fn: "AVG", column: "total" } },
          },
        },
        options: [
          {
            widget: "cte",
            source: "employees",
            query: {
              name: "dept_totals",
              body: { groupBy: null, aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
              outer: { aggregate: { fn: "AVG", column: "total" } },
            },
          },
          {
            widget: "cte",
            source: "employees",
            query: {
              name: "dept_totals",
              syntax: "from",
              body: { groupBy: "department", aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
              outer: { aggregate: { fn: "AVG", column: "total" } },
            },
          },
          {
            widget: "cte",
            source: "employees",
            query: {
              name: "dept_avgs",
              body: { groupBy: "department", aggregates: [{ fn: "AVG", column: "salary", as: "avg_salary" }] },
              outer: { aggregate: { fn: "AVG", column: "avg_salary" } },
            },
          },
          {
            widget: "cte",
            source: "employees",
            query: {
              name: "dept_totals",
              body: { groupBy: "department", aggregates: [{ fn: "SUM", column: "salary", as: "total" }] },
              outer: { aggregate: { fn: "AVG", column: "total" } },
            },
          },
        ],
        hint: { en: "Payroll = SUM of salaries per department. Look for a missing GROUP BY, and for an average of averages." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "value",
        task: { en: "8. What does this query return? Careful: which users get a row in step 1?" },
        spec: {
          widget: "cte",
          source: "orders",
          query: {
            name: "order_counts",
            body: { groupBy: "user_id", aggregates: [{ fn: "COUNT", column: "*", as: "n" }] },
            outer: { aggregate: { fn: "AVG", column: "n" } },
          },
        },
        hint: { en: "Step 1 groups the orders table, so only user_ids that appear in orders get a row — including 7, and not Dana." },
      },
    },
    {
      type: "quiz",
      question: { en: "In an interview you're asked for customers who never placed an order. Which answer is safest?" },
      options: [
        { en: "WHERE id NOT IN (SELECT customer_id FROM orders)" },
        { en: "WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)" },
        { en: "WHERE id <> (SELECT customer_id FROM orders)" },
        { en: "WHERE id IN (SELECT customer_id FROM orders WHERE customer_id IS NULL)" },
      ],
      correctIndex: 1,
      explanation: {
        en: "NOT EXISTS gives the right answer even when customer_id can be NULL. NOT IN silently returns nothing if a single NULL appears; <> fails because the subquery returns many rows; the last one matches nobody, since NULL never equals an id.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Now write it yourself",
          "",
          "Two tasks in the editor, on the course's `employees`, `users` and `orders` tables. Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Users who have placed at least one order above 100. Column: name." },
        tables: ["users", "orders"],
        starter: "SELECT name\nFROM users\nWHERE id IN (SELECT ___ FROM orders WHERE amount > 100);",
        solution: "SELECT name\nFROM users\nWHERE id IN (SELECT user_id FROM orders WHERE amount > 100);",
        hint: { en: "The subquery must return user ids." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The lowest-paid employee of each department. If two people tie, show both. Columns: name, department, salary." },
        tables: ["employees"],
        solution: "SELECT e.name, e.department, e.salary\nFROM employees e\nWHERE e.salary = (\n  SELECT MIN(d.salary)\n  FROM employees d\n  WHERE d.department = e.department\n);",
        hint: { en: "Compare each salary with the lowest salary of the same department: a correlated subquery." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Module complete 🎉",
          "",
          "You can now use the result of one query inside another:",
          "",
          "- scalar subqueries — comparing with one computed value",
          "- IN and NOT IN, and the NULL trap that breaks NOT IN",
          "- correlated subqueries, EXISTS and the NULL-safe NOT EXISTS",
          "- subqueries in FROM and CTEs — breaking a hard question into named steps",
          "",
          "Next up: **window functions** — ranking, running totals and “top N per group”, the favourite topic of SQL interviews.",
        ].join("\n"),
      },
    },
  ],
};

export default practice;
