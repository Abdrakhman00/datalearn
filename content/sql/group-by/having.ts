import type { Lesson } from "@/types/content";

const having: Lesson = {
  id: "having",
  title: { en: "HAVING: filtering groups, not rows" },
  description: { en: "Filter groups with SQL HAVING, not WHERE. See why WHERE can't use AVG, the full order a query runs in, and WHERE and HAVING together." },
  access: "free",
  minutes: 9,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Which departments pay above 5000 on average?",
          "",
          "You already know how to filter with WHERE, so this looks natural:",
          "",
          "```sql",
          "SELECT department, AVG(salary)",
          "FROM employees",
          "WHERE AVG(salary) > 5000   -- error",
          "GROUP BY department;",
          "```",
          "",
          "The database refuses. **WHERE runs before GROUP BY** — at that moment there are no groups yet, so there is no average to compare. WHERE can only look at one row at a time.",
          "",
          "To filter **groups**, use **HAVING**. It runs after the groups are built and their aggregates are calculated:",
          "",
          "```sql",
          "SELECT department, COUNT(*), AVG(salary)",
          "FROM employees",
          "GROUP BY department",
          "HAVING AVG(salary) > 5000;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. The groups form and collapse exactly as before — then HAVING checks each group's average and removes the ones that fail.",
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        query: {
          groupBy: "department",
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "AVG", column: "salary" },
          ],
          having: { agg: { fn: "AVG", column: "salary" }, op: ">", value: 5000 },
        },
        controls: ["having"],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Try it yourself",
          "",
          "1. Change the value to `5400`. Does Sales stay? Now switch `>` to `>=`.",
          "2. Switch the operator to `<`. Which groups are left now?",
          "3. Set the value to `10000`. Every group is removed — an empty result is a valid answer.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Why does WHERE AVG(salary) > 5000 fail?" },
      options: [
        { en: "AVG can't be compared with a number" },
        { en: "WHERE runs before GROUP BY, so there are no groups or averages yet" },
        { en: "WHERE must come after GROUP BY in the query text" },
        { en: "The column must be called avg_salary first" },
      ],
      correctIndex: 1,
      explanation: {
        en: "WHERE filters individual rows before grouping. Aggregates only exist after GROUP BY, so a condition on an aggregate belongs in HAVING.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The full order of a query",
          "",
          "You write SELECT first, but the database runs the clauses in this **logical** order:",
          "",
          "1. `FROM` — take the table",
          "2. `WHERE` — filter **rows**",
          "3. `GROUP BY` — build groups",
          "4. `HAVING` — filter **groups**",
          "5. `SELECT` — pick the output columns",
          "6. `ORDER BY` — sort",
          "7. `LIMIT` — keep the first rows",
          "",
          "This is the **LOGICAL** order: a model for predicting the result. Inside, the database may execute the query differently. The result is the same.",
          "",
          "It also explains why ORDER BY can use a column that is not in SELECT: the original columns are still available for sorting.",
          "",
          "## WHERE and HAVING together",
          "",
          "They are not rivals — a query can use both. *“Among employees earning more than 4500, which departments have at least 2 people?”*",
          "",
          "- `salary > 4500` is about **one row** → WHERE.",
          "- `COUNT(*) >= 2` is about **a group** → HAVING.",
          "",
          "Watch WHERE remove Bob and Gani first. Marketing is left with only Carol — and then HAVING removes it.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        query: {
          groupBy: "department",
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "AVG", column: "salary" },
          ],
          where: { conditions: [{ column: "salary", op: ">", value: 4500 }] },
          having: { agg: { fn: "COUNT", column: "*" }, op: ">=", value: 2 },
        },
        controls: ["having"],
      },
    },
    {
      type: "quiz",
      question: { en: "In that last query, why is Marketing removed?" },
      options: [
        { en: "WHERE removed every Marketing employee" },
        { en: "WHERE removed Gani, so the group has 1 row, and HAVING COUNT(*) >= 2 fails" },
        { en: "Marketing's average salary is below 4500" },
        { en: "HAVING removes the smallest group automatically" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Gani (3900) fails WHERE salary > 4500, so only Carol reaches the Marketing group. COUNT(*) is 1, and 1 >= 2 is false.",
      },
    },
    {
      type: "quiz",
      question: { en: "You need departments with more than 2 employees, counting only people in London. Where does each condition go?" },
      options: [
        { en: "Both in WHERE" },
        { en: "Both in HAVING" },
        { en: "city = 'London' in WHERE, COUNT(*) > 2 in HAVING" },
        { en: "COUNT(*) > 2 in WHERE, city = 'London' in HAVING" },
      ],
      correctIndex: 2,
      explanation: {
        en: "A condition on a single row's value goes in WHERE. A condition on an aggregate goes in HAVING. Filtering rows in WHERE also means fewer rows to group, so it's faster.",
      },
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
        task: { en: "1. Departments with at least 3 employees. Columns: department, employees." },
        tables: ["employees"],
        starter: "SELECT department, COUNT(*) AS employees\nFROM employees\nGROUP BY department\n___ COUNT(*) >= 3;",
        solution: "SELECT department, COUNT(*) AS employees\nFROM employees\nGROUP BY department\nHAVING COUNT(*) >= 3;",
        hint: { en: "The condition is about a group, so it comes after GROUP BY." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Count only employees who earn more than 4500. Which departments have at least 2 of them? Columns: department, employees." },
        tables: ["employees"],
        solution: "SELECT department, COUNT(*) AS employees\nFROM employees\nWHERE salary > 4500\nGROUP BY department\nHAVING COUNT(*) >= 2;",
        hint: { en: "One condition is about a single row, the other about a group." },
      },
    },
  ],
};

export default having;
