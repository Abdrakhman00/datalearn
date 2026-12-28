import type { Lesson } from "@/types/content";

// The final lesson: harder questions that each combine several techniques
// from the course (joins, grouping, CTEs, window functions).

const mockInterview: Lesson = {
  id: "mock-interview",
  title: { en: "Mock interview" },
  description: { en: "A SQL mock interview: eight questions that each combine two or three techniques from the course. Write and check every query." },
  access: "free",
  minutes: 30,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## A mock interview",
          "",
          "Eight questions, the way a real interview would ask them. Each one needs **two or three techniques** from the course — the task doesn't tell you which.",
          "",
          "Try to work like in a real interview:",
          "",
          "- **Say the plan first**, even just to yourself: “one total per user, then the share of the overall total”.",
          "- **Build in steps.** Write the first CTE, press **Run**, look at the rows, then add the next step.",
          "- **Check the edge cases:** users with no orders, NULLs, ties, the first row of a group.",
          "- Open the hint only when you're stuck. Give yourself about 30 minutes for all eight.",
          "",
          "All the tables are here: **employees**, **users**, **orders**, **scores**, **daily_sales** and **team**.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. The top earner of each department, and how much more they earn than the second-highest earner there. Columns: department, name, lead_amount." },
        tables: ["employees"],
        solution:
          "WITH ranked AS (\n  SELECT department, name, salary,\n         ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS rn,\n         LEAD(salary) OVER (PARTITION BY department ORDER BY salary DESC) AS next_salary\n  FROM employees\n)\nSELECT department, name, salary - next_salary AS lead_amount\nFROM ranked\nWHERE rn = 1;",
        hint: { en: "Sort each department from the highest salary. On the top row, LEAD(salary) is the second-highest salary." },
        explanation: { en: "Both window functions share the same OVER (...), so the top row's LEAD is exactly the runner-up's salary." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Rank the cities by total payroll, the biggest first. Columns: city, payroll, rank." },
        tables: ["employees"],
        solution:
          "SELECT city, SUM(salary) AS payroll,\n       RANK() OVER (ORDER BY SUM(salary) DESC) AS payroll_rank\nFROM employees\nGROUP BY city\nORDER BY payroll DESC;",
        ordered: true,
        hint: { en: "GROUP BY city gives one row per city. A window function can then rank those rows — even by an aggregate: RANK() OVER (ORDER BY SUM(salary) DESC)." },
        explanation: { en: "Window functions run after GROUP BY, so they can use aggregates. A CTE with the totals first works too." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: {
          en: "3. Each user's share of the revenue from real users, in percent, rounded to 1 decimal. Include users who never ordered (0) and ignore orders whose user doesn't exist. Columns: name, pct.",
        },
        tables: ["users", "orders"],
        solution:
          "WITH totals AS (\n  SELECT u.name, COALESCE(SUM(o.amount), 0) AS total\n  FROM users u\n  LEFT JOIN orders o ON o.user_id = u.id\n  GROUP BY u.id, u.name\n)\nSELECT name, ROUND(100.0 * total / SUM(total) OVER (), 1) AS pct\nFROM totals;",
        hint: { en: "Step 1: one total per user — LEFT JOIN from users and COALESCE, as in lesson 6.2. Step 2: divide by SUM(total) OVER (), the grand total on every row." },
        explanation: { en: "Starting FROM users is what drops the orphan Webcam order: the grand total is 1605, not 1665." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "4. The largest order of each user who has ordered. Columns: name, product, amount." },
        tables: ["users", "orders"],
        solution:
          "WITH ranked AS (\n  SELECT u.name, o.product, o.amount,\n         ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY o.amount DESC) AS rn\n  FROM users u\n  JOIN orders o ON o.user_id = u.id\n)\nSELECT name, product, amount\nFROM ranked\nWHERE rn = 1;",
        hint: { en: "Join first, then number each user's orders from the largest amount. Keep rn = 1." },
        explanation: {
          en: "GROUP BY name with MAX(amount) finds the amount but not the product — that's why “the row with the max per group” is a window-function question.",
        },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "5. In the team table: every manager and their number of direct reports. Columns: manager name, reports." },
        tables: ["team"],
        solution: "SELECT m.name, COUNT(*) AS reports\nFROM team m\nJOIN team r ON r.manager_id = m.id\nGROUP BY m.id, m.name;",
        hint: { en: "A self-join: m is the manager, r is the person reporting to them (r.manager_id = m.id). Then count per manager." },
        explanation: { en: "The inner join leaves out people nobody reports to — exactly the non-managers." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "6. Each store's best day, and what percentage of the store's total revenue that day brought in (rounded to 1 decimal). Columns: store, day, pct." },
        tables: ["daily_sales"],
        solution:
          "WITH s AS (\n  SELECT store, day, revenue,\n         ROW_NUMBER() OVER (PARTITION BY store ORDER BY revenue DESC) AS rn,\n         SUM(revenue) OVER (PARTITION BY store) AS store_total\n  FROM daily_sales\n)\nSELECT store, day, ROUND(100.0 * revenue / store_total, 1) AS pct\nFROM s\nWHERE rn = 1;",
        hint: { en: "In one CTE: a ROW_NUMBER to find the best day, and SUM(revenue) OVER (PARTITION BY store) for the store total. Then filter and divide." },
        explanation: { en: "Compute the total before filtering — after WHERE rn = 1 only one row per store is left, and its SUM would be just that day." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "7. Students who scored above their class average, and by how many points. Columns: student, class, points_above." },
        tables: ["scores"],
        solution:
          "WITH s AS (\n  SELECT student, class, score,\n         AVG(score) OVER (PARTITION BY class) AS class_avg\n  FROM scores\n)\nSELECT student, class, ROUND(score - class_avg, 1) AS points_above\nFROM s\nWHERE score > class_avg;",
        hint: { en: "Put the class average next to every row with AVG(score) OVER (PARTITION BY class), then filter in the outer query." },
        explanation: { en: "Class A averages 87.5 and class B 84.5. A correlated subquery works too." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "8. The first day on which each store's running total reached 300 or more. Columns: store, day." },
        tables: ["daily_sales"],
        solution:
          "WITH running AS (\n  SELECT store, day,\n         SUM(revenue) OVER (PARTITION BY store ORDER BY day) AS total_so_far\n  FROM daily_sales\n)\nSELECT store, MIN(day) AS first_day\nFROM running\nWHERE total_so_far >= 300\nGROUP BY store;",
        hint: { en: "Step 1: the running total per store. Step 2: keep the days where it's at least 300. Step 3: the earliest of those days per store." },
        explanation: {
          en: "Three steps: a window function, a filter, then GROUP BY. MIN(day) works here because the days sort correctly as text; with a real DATE column it works the same way.",
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## SQL course complete 🎉",
          "",
          "You've gone from your first SELECT to the questions interviewers ask most:",
          "",
          "- filtering, sorting and the order a query runs in",
          "- every kind of JOIN, and the rows they keep or lose",
          "- GROUP BY, HAVING and the aggregate traps",
          "- subqueries, NOT EXISTS and multi-step CTEs",
          "- window functions: rankings, top N per group, running totals, LAG and LEAD",
          "- and writing all of it yourself, on a real PostgreSQL",
          "",
          "Before an interview, come back to this module and redo the tasks from an empty editor — if you can solve them without hints, you're ready.",
        ].join("\n"),
      },
    },
  ],
};

export default mockInterview;
