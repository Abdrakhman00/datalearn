import type { Lesson } from "@/types/content";

// Interview questions on subqueries and CTEs: comparing with a computed
// value, correlated subqueries, the NOT IN + NULL trap, and multi-step CTEs.

const subqueriesCtes: Lesson = {
  id: "subqueries-ctes",
  title: { en: "Interview: subqueries and CTEs" },
  description: { en: "SQL interview questions that need subqueries and CTEs: above average, highest per group and second-highest value." },
  access: "free",
  minutes: 20,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## One query inside another",
          "",
          "“Above average”, “the highest in each group”, “the second-highest” — these questions need a number you have to compute first. That's what subqueries and CTEs are for.",
          "",
          "A good habit in interviews: **solve it in steps**. Write the inner query on its own, press **Run**, check the number, then wrap it.",
          "",
          "The data:",
          "",
          "- **employees** — Engineering: Alice 6200, Dana 7500, Fatima 5900. Sales: Bob 4100, Erik 5300, Hana 6800. Marketing: Carol 4800, Gani 3900.",
          "- **users** and **orders** — the same as in the previous lesson.",
          "- **team** — new: who reports to whom. Mira runs the company, so her manager_id is NULL.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Employees who earn more than the company average. Columns: name, salary." },
        tables: ["employees"],
        solution: "SELECT name, salary\nFROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees);",
        hint: { en: "WHERE salary > AVG(salary) is an error — aggregates aren't allowed in WHERE. Compute the average in a subquery instead." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Employees who earn more than the average of their own department. Columns: name, department, salary." },
        tables: ["employees"],
        solution:
          "SELECT e.name, e.department, e.salary\nFROM employees e\nWHERE e.salary > (\n  SELECT AVG(d.salary)\n  FROM employees d\n  WHERE d.department = e.department\n);",
        hint: { en: "A correlated subquery: the inner query uses the outer row's department, so it computes a different average for each employee." },
        explanation: { en: "A CTE with one average per department, joined back to employees, gives the same result — and AVG(...) OVER (PARTITION BY department) does too." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. The second-highest salary in the company — without LIMIT, OFFSET or window functions. Return one number." },
        tables: ["employees"],
        solution: "SELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);",
        hint: { en: "The second-highest salary is the highest one that is below the highest." },
        explanation: { en: "If two people shared the top salary, this still returns the next distinct value — usually what the interviewer wants." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "4. Team members who don't manage anyone. Column: name." },
        tables: ["team"],
        starter: "SELECT name\nFROM team\nWHERE id NOT IN (SELECT manager_id FROM team);",
        solution: "SELECT t.name\nFROM team t\nWHERE NOT EXISTS (\n  SELECT 1 FROM team r WHERE r.manager_id = t.id\n);",
        hint: {
          en: "Run the starter query first. It returns nothing — because Mira's manager_id is NULL, and x NOT IN (…, NULL) is never true. Use NOT EXISTS, or filter the NULLs out of the subquery.",
        },
        explanation: {
          en: "NOT IN with a NULL in the list returns no rows at all — a classic interview trap. WHERE manager_id IS NOT NULL inside the subquery fixes it too, but NOT EXISTS is safe by default.",
        },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "5. Departments whose average salary is above the company average. Columns: department, average salary." },
        tables: ["employees"],
        solution:
          "SELECT department, ROUND(AVG(salary), 2) AS avg_salary\nFROM employees\nGROUP BY department\nHAVING AVG(salary) > (SELECT AVG(salary) FROM employees);",
        hint: { en: "Group by department, then compare each group's AVG with a subquery in HAVING." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "6. The average department payroll: total salary per department first, then the average of those totals. Return one number." },
        tables: ["employees"],
        solution:
          "WITH payroll AS (\n  SELECT department, SUM(salary) AS total\n  FROM employees\n  GROUP BY department\n)\nSELECT ROUND(AVG(total), 2) AS avg_payroll\nFROM payroll;",
        hint: { en: "AVG(SUM(salary)) is an error — aggregates can't be nested. Put the per-department totals in a CTE, then average them." },
        explanation: { en: "Three totals: 19600, 16200 and 8700. Their average is 14833.33." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "7. Users whose total spend is above the average total spend of users who have ordered. Columns: name, total." },
        tables: ["users", "orders"],
        solution:
          "WITH totals AS (\n  SELECT u.name, SUM(o.amount) AS total\n  FROM users u\n  JOIN orders o ON o.user_id = u.id\n  GROUP BY u.id, u.name\n)\nSELECT name, total\nFROM totals\nWHERE total > (SELECT AVG(total) FROM totals);",
        hint: { en: "Step 1 (a CTE): one total per user. Step 2: compare each total with the AVG of the same CTE." },
        explanation: { en: "A CTE can be used more than once in the same query — here in FROM and in the subquery." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "8. Every employee next to the size of their department. Columns: name, department, dept_size." },
        tables: ["employees"],
        solution:
          "SELECT e.name, e.department, d.dept_size\nFROM employees e\nJOIN (\n  SELECT department, COUNT(*) AS dept_size\n  FROM employees\n  GROUP BY department\n) d ON d.department = e.department;",
        hint: { en: "Count per department in a subquery in FROM (or a CTE), then join it back to employees on department." },
        explanation: { en: "COUNT(*) OVER (PARTITION BY department) does the same in one line — the next lesson is all about window functions." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Patterns to remember",
          "",
          "- **Compare with a computed value:** WHERE salary > (SELECT AVG(salary) …).",
          "- **Per-group comparisons:** a correlated subquery, or a CTE joined back.",
          "- **Never NOT IN on a column that can be NULL** — use NOT EXISTS.",
          "- **Aggregates of aggregates:** first a CTE, then the second aggregate.",
          "- **Solve in steps:** run each CTE on its own before you build on it.",
          "",
          "Next: window functions, interview style.",
        ].join("\n"),
      },
    },
  ],
};

export default subqueriesCtes;
