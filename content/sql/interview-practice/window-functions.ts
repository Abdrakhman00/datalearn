import type { Lesson } from "@/types/content";

// Interview questions on window functions: top N per group, ties, Nth value
// per group, running totals, day-over-day change, shares and gaps.

const windowFunctions: Lesson = {
  id: "window-functions",
  title: { en: "Interview: window functions" },
  description: { en: "SQL interview questions on window functions: top N per group, running totals and change from the previous row." },
  access: "free",
  minutes: 20,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## The favourite interview topic",
          "",
          "If an interview has one “hard” SQL question, it's usually a window function: top N per group, a running total, a change from the previous row.",
          "",
          "Two rules decide most of these questions:",
          "",
          "- A window function **keeps every row** and adds a column. To filter on that column, compute it in a CTE first — window functions aren't allowed in WHERE.",
          "- **Ties:** ROW_NUMBER never repeats, RANK repeats and skips, DENSE_RANK repeats without skipping. Read the task for what should happen to ties.",
          "",
          "The data:",
          "",
          "- **employees** — Engineering: Alice 6200, Dana 7500, Fatima 5900. Sales: Bob 4100, Erik 5300, Hana 6800. Marketing: Carol 4800, Gani 3900.",
          "- **scores** — class A: Aru 92, Emil 88, Chen 85, Gleb 85. Class B: Dina 95, Ben 88, Farah 85, Hiro 70.",
          "- **daily_sales** — North: Mar 1 120, Mar 2 90, Mar 3 150, Mar 4 200. South: Mar 1 80, Mar 2 110, Mar 3 60, Mar 4 130.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. The two highest-paid employees of each department. Columns: name, department, salary." },
        tables: ["employees"],
        solution:
          "WITH ranked AS (\n  SELECT name, department, salary,\n         ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS rn\n  FROM employees\n)\nSELECT name, department, salary\nFROM ranked\nWHERE rn <= 2;",
        hint: { en: "Number the rows inside each department in a CTE, then keep rn <= 2. Select only the three columns the task asks for — not the rn column." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The top 5 students by score. If several students tie for fifth place, include all of them. Columns: student, score." },
        tables: ["scores"],
        solution:
          "WITH ranked AS (\n  SELECT student, score,\n         RANK() OVER (ORDER BY score DESC) AS rnk\n  FROM scores\n)\nSELECT student, score\nFROM ranked\nWHERE rnk <= 5;",
        hint: { en: "Chen, Farah and Gleb tie at 85 for fifth place. ROW_NUMBER keeps only one of them; DENSE_RANK also lets in Hiro. Which function keeps the tie and stops there?" },
        explanation: {
          en: "RANK gives 95 → 1, 92 → 2, 88 → 3, 88 → 3, 85 → 5, 70 → 8: seven students have rank 5 or better. DENSE_RANK gives 85 → 4 and 70 → 5, so <= 5 also keeps Hiro. ROW_NUMBER returns exactly five rows and picks one of the 85s arbitrarily.",
        },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. The second-highest salary in each department. Columns: department, salary." },
        tables: ["employees"],
        solution:
          "WITH ranked AS (\n  SELECT department, salary,\n         DENSE_RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS dr\n  FROM employees\n)\nSELECT department, salary\nFROM ranked\nWHERE dr = 2;",
        hint: { en: "Rank inside each department from the highest salary, then keep rank 2." },
        explanation: {
          en: "DENSE_RANK is the safe choice for “Nth highest value”: if two people shared the top salary, ROW_NUMBER = 2 would return the top salary again and RANK = 2 would return nothing.",
        },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "4. Each store's running total of revenue, day by day. Columns: day, store, revenue, running_total." },
        tables: ["daily_sales"],
        solution:
          "SELECT day, store, revenue,\n       SUM(revenue) OVER (PARTITION BY store ORDER BY day) AS running_total\nFROM daily_sales;",
        hint: { en: "SUM with ORDER BY inside OVER adds up the rows up to the current one. PARTITION BY store starts again for each store." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "5. Day-over-day change: each store's revenue minus its revenue the day before (NULL on the first day). Columns: store, day, change." },
        tables: ["daily_sales"],
        solution:
          "SELECT store, day,\n       revenue - LAG(revenue) OVER (PARTITION BY store ORDER BY day) AS change\nFROM daily_sales;",
        hint: { en: "LAG(revenue) brings the previous row's revenue into the current row. Subtract it from revenue." },
        explanation: { en: "On a store's first day LAG returns NULL, and revenue - NULL is NULL — exactly what the task asks for." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "6. Days when a store earned more than the day before. Columns: store, day, revenue." },
        tables: ["daily_sales"],
        solution:
          "WITH with_prev AS (\n  SELECT store, day, revenue,\n         LAG(revenue) OVER (PARTITION BY store ORDER BY day) AS prev\n  FROM daily_sales\n)\nSELECT store, day, revenue\nFROM with_prev\nWHERE revenue > prev;",
        hint: { en: "Put LAG in a CTE, then filter with WHERE revenue > prev. The first day has prev = NULL, so the comparison isn't true and that row drops out." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "7. Each employee's share of their department's payroll, in percent, rounded to 1 decimal. Columns: name, department, pct." },
        tables: ["employees"],
        solution:
          "SELECT name, department,\n       ROUND(100.0 * salary / SUM(salary) OVER (PARTITION BY department), 1) AS pct\nFROM employees;",
        hint: { en: "SUM(salary) OVER (PARTITION BY department) puts the department total on every row. Use 100.0 — with whole numbers, salary / total is 0." },
        explanation: { en: "Each department's shares add up to 100. Alice: 100.0 × 6200 / 19600 = 31.6." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "8. How far is each employee below the top salary of their department? Columns: name, department, gap (0 for the top earner)." },
        tables: ["employees"],
        solution: "SELECT name, department,\n       MAX(salary) OVER (PARTITION BY department) - salary AS gap\nFROM employees;",
        hint: { en: "MAX(salary) OVER (PARTITION BY department) is the department's top salary, on every row." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Patterns to remember",
          "",
          "- **Top N per group:** ROW_NUMBER / RANK in a CTE, then WHERE rn <= N.",
          "- **Ties:** “include ties” → RANK; “Nth highest value” → DENSE_RANK; “exactly N rows” → ROW_NUMBER.",
          "- **Running total:** SUM(…) OVER (PARTITION BY … ORDER BY …).",
          "- **Compare with the previous row:** LAG, and a CTE if you need to filter on it.",
          "- **Share of a total / gap to the best:** an aggregate OVER (PARTITION BY …) next to every row.",
          "",
          "Last lesson: a mock interview that mixes everything.",
        ].join("\n"),
      },
    },
  ],
};

export default windowFunctions;
