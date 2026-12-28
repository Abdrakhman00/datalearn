import type { Lesson } from "@/types/content";

const groupBy: Lesson = {
  id: "group-by",
  title: { en: "GROUP BY: one row per group" },
  description: { en: "SQL GROUP BY gives one row per group: averages per department, counts per city. Watch rows collapse into groups and learn the golden rule." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Averages per department",
          "",
          "*“What is the average salary in each department?”* You could run three queries — one `WHERE department = '…'` per department. That works for 3 departments, not for 300.",
          "",
          "**GROUP BY** does it in one go:",
          "",
          "```sql",
          "SELECT department, COUNT(*), AVG(salary)",
          "FROM employees",
          "GROUP BY department;",
          "```",
          "",
          "It works in two moves:",
          "",
          "1. **Sort rows into groups** — one group for every distinct `department` value.",
          "2. **Collapse each group into one row** — the aggregates are calculated from that group's rows only.",
          "",
          "8 rows go in, 3 rows come out: one per department.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play** and watch each employee drop into their department's group. Then every group collapses into one result row.",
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
        },
        controls: ["groupBy", "aggregate"],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Try it yourself",
          "",
          "1. Change **GROUP BY** to `city`. How many groups now, and how big is each?",
          "2. Change **Aggregate 2** to `MAX(salary)`. What is the highest salary in each group?",
          "3. Pick **(no GROUP BY)**. You are back to one group — and one row — like in the last lesson.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does SELECT department, COUNT(*) FROM employees GROUP BY department return?" },
      options: [{ en: "1" }, { en: "3" }, { en: "8" }, { en: "It depends on COUNT(*)" }],
      correctIndex: 1,
      explanation: {
        en: "GROUP BY returns one row per group. There are 3 distinct departments — Engineering, Sales and Marketing — so 3 rows.",
      },
    },
    {
      type: "quiz",
      question: { en: "What is AVG(salary) for the Sales group (Bob 4100, Erik 5300, Hana 6800)?" },
      options: [{ en: "5300" }, { en: "5400" }, { en: "16200" }, { en: "5562.5" }],
      correctIndex: 1,
      explanation: {
        en: "(4100 + 5300 + 6800) / 3 = 16200 / 3 = 5400. 16200 is the SUM, and 5562.5 is the average of the whole company, not of Sales.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The golden rule",
          "",
          "After grouping, every group becomes **one row**. So each column in `SELECT` must have one value per group. That leaves only two kinds of columns:",
          "",
          "- the column you **grouped by** — it is the same for every row in the group;",
          "- an **aggregate** — `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` squeeze the group into one value.",
          "",
          "Anything else is an error:",
          "",
          "```sql",
          "SELECT department, name, COUNT(*)",
          "FROM employees",
          "GROUP BY department;  -- error: which name?",
          "```",
          "",
          "The Engineering group has three names — Alice, Dana and Fatima. One row can't show all three, so the database refuses. (MySQL in some modes picks one at random instead — which is worse, because you get no warning.)",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Which query is an error?" },
      options: [
        { en: "SELECT department, COUNT(*) FROM employees GROUP BY department;" },
        { en: "SELECT city, MAX(salary) FROM employees GROUP BY city;" },
        { en: "SELECT department, name, AVG(salary) FROM employees GROUP BY department;" },
        { en: "SELECT COUNT(*), MIN(salary) FROM employees;" },
      ],
      correctIndex: 2,
      explanation: {
        en: "name is neither in GROUP BY nor inside an aggregate, and each department has several names. The other queries only select the grouping column and aggregates.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## NULL gets its own group",
          "",
          "In the table with gaps, Carol and Gani have no city. In WHERE, `city = NULL` matches nothing — but GROUP BY treats all NULLs as **one group**. Watch them end up together:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        dataset: "employees-with-nulls",
        query: {
          groupBy: "city",
          aggregates: [{ fn: "COUNT", column: "*" }],
        },
      },
    },
    {
      type: "quiz",
      question: { en: "In the table with gaps, how many rows does GROUP BY city return?" },
      options: [{ en: "3 — NULL cities are dropped" }, { en: "4 — the NULLs form one group" }, { en: "5 — each NULL is its own group" }, { en: "8" }],
      correctIndex: 1,
      explanation: {
        en: "London, Berlin and Paris, plus one NULL group for Carol and Gani. GROUP BY puts all NULLs together.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## About the order of groups",
          "",
          "The widget shows groups in the order their first row appears. A real database promises **no order at all** without `ORDER BY`. If the order matters, say so:",
          "",
          "```sql",
          "SELECT department, AVG(salary)",
          "FROM employees",
          "GROUP BY department",
          "ORDER BY AVG(salary) DESC;",
          "```",
          "",
          "Next: filtering **groups** — and why `WHERE AVG(salary) > 5000` doesn't work.",
        ].join("\n"),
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
        task: { en: "1. The number of employees in each city. Columns: city, employees." },
        tables: ["employees"],
        starter: "SELECT city, COUNT(*) AS employees\nFROM employees\nGROUP BY ___;",
        solution: "SELECT city, COUNT(*) AS employees\nFROM employees\nGROUP BY city;",
        hint: { en: "You want one row per city." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The average salary of each department, highest average first. Columns: department, avg_salary." },
        tables: ["employees"],
        solution: "SELECT department, AVG(salary) AS avg_salary\nFROM employees\nGROUP BY department\nORDER BY AVG(salary) DESC;",
        ordered: true,
        hint: { en: "One row per department, then sort the groups by their average." },
      },
    },
  ],
};

export default groupBy;
