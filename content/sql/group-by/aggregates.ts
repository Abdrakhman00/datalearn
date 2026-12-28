import type { Lesson } from "@/types/content";

const aggregates: Lesson = {
  id: "aggregates",
  title: { en: "Aggregate functions: many rows, one answer" },
  description: { en: "SQL aggregate functions COUNT, SUM, AVG, MIN and MAX turn many rows into one answer. See how they skip NULLs, then practice." },
  access: "free",
  minutes: 8,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## From a list of rows to one number",
          "",
          "So far every query returned rows. But many real questions need **one number** about many rows:",
          "",
          "- How many employees do we have?",
          "- What is the total salary bill?",
          "- What is the average, lowest and highest salary?",
          "",
          "That is what **aggregate functions** do. They take a whole column of values and squeeze it into a single result:",
          "",
          "- `COUNT(*)` — how many rows",
          "- `SUM(salary)` — add the values up",
          "- `AVG(salary)` — the average (sum ÷ how many)",
          "- `MIN(salary)` / `MAX(salary)` — the smallest / largest value",
          "",
          "```sql",
          "SELECT COUNT(*), AVG(salary)",
          "FROM employees;",
          "```",
          "",
          "Our `employees` table has 8 rows, but this query returns **exactly one row**.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. Without GROUP BY all 8 rows land in one group — then the whole group collapses into a single result row. Watch the calculation in the explanation.",
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        query: {
          groupBy: null,
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "AVG", column: "salary" },
          ],
        },
        controls: ["aggregate"],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Try it yourself",
          "",
          "1. Change **Aggregate 2** to `SUM(salary)`. What does the company pay in total?",
          "2. Try `MIN(salary)` and `MAX(salary)`. What are the lowest and highest salary?",
          "3. Set a function to `MIN` and the column to `name`. MIN and MAX work on text too — alphabetically.",
          "",
          "MAX gives you the number, not the person. You will find the person with a subquery later.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does SELECT COUNT(*), MAX(salary) FROM employees return?" },
      options: [{ en: "1" }, { en: "2" }, { en: "8" }, { en: "16" }],
      correctIndex: 0,
      explanation: {
        en: "Without GROUP BY, aggregates squeeze the whole table into a single row — no matter how many aggregates you list or how many rows the table has.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Aggregates skip NULLs",
          "",
          "Here is the same company with some gaps: three people have no bonus yet (`NULL`), and Fatima's bonus is `0`.",
          "",
          "This is where `COUNT(*)` and `COUNT(column)` differ:",
          "",
          "- `COUNT(*)` counts **rows** — every row, whatever is in it.",
          "- `COUNT(bonus)` counts **values** — rows where bonus is not NULL.",
          "",
          "`SUM`, `AVG`, `MIN` and `MAX` skip NULLs too. So `AVG(bonus)` is the average of the 5 known bonuses, not of all 8 people. And `0` is a real value: Fatima *is* counted.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        dataset: "employees-with-nulls",
        query: {
          groupBy: null,
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "COUNT", column: "bonus" },
            { fn: "AVG", column: "bonus" },
          ],
        },
        controls: ["aggregate"],
      },
    },
    {
      type: "quiz",
      question: { en: "In the table with gaps, what does COUNT(bonus) return?" },
      options: [{ en: "8" }, { en: "5" }, { en: "4" }, { en: "3" }],
      correctIndex: 1,
      explanation: {
        en: "8 rows, 3 of them with a NULL bonus: COUNT(bonus) counts the 5 values that are not NULL. Fatima's 0 is a value, so she is counted.",
      },
    },
    {
      type: "quiz",
      question: { en: "AVG(bonus) returns 450. Why not 2250 / 8 = 281.25?" },
      options: [
        { en: "AVG rounds the result" },
        { en: "AVG skips NULLs, so it divides 2250 by the 5 known bonuses" },
        { en: "AVG treats NULL as 0" },
        { en: "AVG ignores the 0 bonus" },
      ],
      correctIndex: 1,
      explanation: {
        en: "AVG = SUM of the non-NULL values ÷ COUNT of the non-NULL values = 2250 / 5 = 450. If you really want missing bonuses to count as 0, you have to say so explicitly — for example with COALESCE(bonus, 0).",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Up next",
          "",
          "One number for the whole table is useful — but the questions people actually ask sound like *“average salary **per department**”*. You can't write that yet: this query fails, because SQL doesn't know which of the 8 department values to show next to one count:",
          "",
          "```sql",
          "SELECT department, COUNT(*)",
          "FROM employees;  -- error",
          "```",
          "",
          "The next lesson fixes it with **GROUP BY**.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Write it yourself",
          "",
          "Fill the gap `___` in the first query. The second one uses the table **staff**: the same company, with gaps in `city` and `bonus`.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. The lowest and the highest salary in the company. Columns: lowest, highest." },
        tables: ["employees"],
        starter: "SELECT ___(salary) AS lowest, MAX(salary) AS highest\nFROM employees;",
        solution: "SELECT MIN(salary) AS lowest, MAX(salary) AS highest\nFROM employees;",
        hint: { en: "Which function returns the smallest value?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. From staff: the number of people, the number of people with a bonus, and the average bonus. Columns: people, with_bonus, avg_bonus." },
        tables: ["staff"],
        solution: "SELECT COUNT(*) AS people, COUNT(bonus) AS with_bonus, AVG(bonus) AS avg_bonus\nFROM staff;",
        hint: { en: "COUNT(*) counts rows. COUNT(column) counts only the values that are not NULL." },
      },
    },
  ],
};

export default aggregates;
