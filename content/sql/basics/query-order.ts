import type { Lesson } from "@/types/content";

const queryOrder: Lesson = {
  id: "query-order",
  title: { en: "The order SQL really runs in" },
  description: { en: "SQL runs FROM, WHERE, SELECT, ORDER BY and LIMIT in a different order than you write them. See why aliases fail in WHERE but work in ORDER BY." },
  access: "free",
  minutes: 7,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## You write one order, the database runs another",
          "",
          "You **write** a query top to bottom: SELECT, FROM, WHERE, ORDER BY, LIMIT. But the database **runs** it in a different order — the **logical** order:",
          "",
          "1. **FROM** — take the table",
          "2. **WHERE** — filter the rows",
          "3. **SELECT** — pick and calculate the columns (then **DISTINCT**, if you wrote it, removes repeated rows)",
          "4. **ORDER BY** — sort what's left",
          "5. **LIMIT** — keep the first rows",
          "",
          "Think of it as a pipeline: each step receives the table from the step before and passes a smaller or reshaped table on.",
          "",
          "This is the **LOGICAL** order: a model for predicting the result. Inside, the database may execute the query differently, for example to make it faster. The result is the same.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play** and watch the **Run order** strip under the SQL. The highlighted line jumps from FROM down to WHERE, back up to SELECT, then down again.",
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "salary"],
          where: { conditions: [{ column: "salary", op: ">", value: 5000 }] },
          orderBy: [{ column: "salary", dir: "DESC" }],
          limit: 3,
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Why it matters",
          "",
          "### 1. WHERE can't use a name you create in SELECT",
          "",
          "You know `AS` from the calculations lesson: it gives a column a name, an *alias*. But WHERE runs **before** SELECT, so the alias doesn't exist yet:",
          "",
          "```sql",
          "SELECT name, salary * 12 AS yearly",
          "FROM employees",
          "WHERE yearly > 60000;   -- error: column \"yearly\" does not exist",
          "```",
          "",
          "Fix: repeat the expression — `WHERE salary * 12 > 60000`.",
          "",
          "### 2. ORDER BY can use it",
          "",
          "ORDER BY runs **after** SELECT, so `ORDER BY yearly DESC` works fine. ORDER BY can even sort by a column you didn't select: the original columns are still available for sorting. SELECT only decides which columns you see at the end. In the widget, such a column stays visible but faded until the result.",
          "",
          "### 3. LIMIT always comes last",
          "",
          "LIMIT cuts the table only after it has been filtered and sorted. That's exactly why *ORDER BY … LIMIT 3* gives you a real top 3.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Sandbox",
          "",
          "Every part of the query is yours now. Before you press **Play**, predict: which rows survive WHERE? Which row lands in position 1? Which columns are faded, and why?",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "salary"],
          orderBy: [
            { column: "department", dir: "ASC" },
            { column: "salary", dir: "DESC" },
          ],
          limit: 4,
        },
        controls: ["columns", "where", "order", "limit"],
      },
    },
    {
      type: "quiz",
      question: { en: "Which clause does the database run first?" },
      options: [{ en: "SELECT" }, { en: "FROM" }, { en: "WHERE" }, { en: "ORDER BY" }],
      correctIndex: 1,
      explanation: { en: "Nothing can happen before the database knows which table to read — so FROM runs first, even though you write SELECT first." },
    },
    {
      type: "quiz",
      question: { en: "Why does WHERE yearly > 60000 fail when yearly is defined in SELECT as salary * 12 AS yearly?" },
      options: [
        { en: "Aliases can't contain numbers" },
        { en: "WHERE runs before SELECT, so yearly doesn't exist yet" },
        { en: "WHERE only works with text columns" },
        { en: "You must write LIMIT first" },
      ],
      correctIndex: 1,
      explanation: { en: "The alias is created in step 3 (SELECT), but WHERE runs in step 2. Repeat the expression in WHERE instead." },
    },
    {
      type: "quiz",
      question: { en: "What is the correct run order?" },
      options: [
        { en: "SELECT → FROM → WHERE → ORDER BY → LIMIT" },
        { en: "FROM → SELECT → WHERE → LIMIT → ORDER BY" },
        { en: "FROM → WHERE → SELECT → ORDER BY → LIMIT" },
        { en: "FROM → WHERE → ORDER BY → LIMIT → SELECT" },
      ],
      correctIndex: 2,
      explanation: { en: "Take the table, filter rows, pick columns, sort, then cut. The first option is the order you write it in." },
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
        task: { en: "1. The yearly salary (salary * 12) of everyone whose yearly salary is above 60000. Columns: name, yearly." },
        tables: ["employees"],
        starter: "SELECT name, salary * 12 AS yearly\nFROM employees\nWHERE ___ > 60000;",
        solution: "SELECT name, salary * 12 AS yearly\nFROM employees\nWHERE salary * 12 > 60000;",
        hint: { en: "WHERE runs before SELECT. Does the name yearly exist yet when WHERE runs?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The names of the 3 highest-paid employees, highest first. Show only the name column." },
        tables: ["employees"],
        solution: "SELECT name\nFROM employees\nORDER BY salary DESC\nLIMIT 3;",
        ordered: true,
        hint: { en: "ORDER BY can sort by a column that is not in SELECT." },
      },
    },
  ],
};

export default queryOrder;
