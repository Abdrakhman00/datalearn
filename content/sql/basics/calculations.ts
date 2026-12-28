import type { Lesson } from "@/types/content";

const yearly = { name: "yearly", expr: { op: "*", left: { col: "salary" }, right: { num: 12 } } };

const calculations: Lesson = {
  id: "calculations",
  title: { en: "Calculations: AS, arithmetic and ROUND" },
  description: { en: "Calculate new columns in SQL: arithmetic, names with AS, the integer division trap and ROUND. Watch each row get its value, then practice." },
  access: "free",
  minutes: 9,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## How much does each person earn in a year?",
          "",
          "`salary` in our table is a **monthly** salary. HR asks: *what does each employee earn per year?*",
          "",
          "There is no such column. But SELECT can **calculate** one from the columns you have:",
          "",
          "```sql",
          "SELECT name, salary * 12 AS yearly",
          "FROM employees;",
          "```",
          "",
          "`*` means *multiply*. For every row, the database takes that row's salary and multiplies it by 12.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "SELECT name, salary * 12 AS yearly FROM employees; — how many rows will stay?" },
      options: [{ en: "8 — every employee" }, { en: "1 — one total" }, { en: "0 — yearly is not a column" }],
      correctIndex: 0,
      explanation: {
        en: "A calculation adds a column. It never removes rows: all 8 employees are still there, each with their own yearly value.",
      },
    },
    {
      type: "text",
      body: { en: "Press **Play**. SELECT works out `salary * 12` one row at a time. Cells that are not calculated yet show `…`." },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: { query: { select: ["name", "yearly"], computed: [yearly] } },
    },
    {
      type: "text",
      body: {
        en: [
          "## AS names the new column",
          "",
          "`AS yearly` gives the calculated column a name. That name is called an **alias**.",
          "",
          "Without AS, PostgreSQL names it `?column?` — not much help in a report. So name every calculated column.",
          "",
          "You can calculate with the four operators: `+` add, `-` subtract, `*` multiply, `/` divide.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Careful with /",
          "",
          "When both numbers are whole numbers (**integers**), PostgreSQL keeps the result whole and drops the rest:",
          "",
          "```sql",
          "SELECT 7 / 2;     -- 3, not 3.5",
          "SELECT 7 / 2.0;   -- 3.5",
          "```",
          "",
          "Write one of the numbers with a decimal point, like `2.0`, and you get the exact answer.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Alice's salary is 6200. What does salary / 1000 return for her?" },
      options: [{ en: "6" }, { en: "6.2" }, { en: "7" }, { en: "An error" }],
      correctIndex: 0,
      explanation: {
        en: "6200 and 1000 are both integers, so the fraction is dropped: 6. Write salary / 1000.0 to get 6.2.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## ROUND tidies the result",
          "",
          "Exact division can give long numbers: 6200 / 21.0 is 295.238095… **ROUND(value, digits)** keeps the number of decimals you ask for:",
          "",
          "```sql",
          "SELECT name, ROUND(salary / 21.0, 2) AS per_day",
          "FROM employees;",
          "```",
          "",
          "Here: what each person earns per working day, with 21 working days a month. Without the second number, `ROUND(x)` rounds to a whole number.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "salary", "per_day"],
          computed: [
            {
              name: "per_day",
              expr: { round: { op: "/", left: { col: "salary" }, right: { num: 21, text: "21.0" } }, digits: 2 },
            },
          ],
        },
      },
    },
    {
      type: "text",
      body: {
        en: ["## Your turn", "", "Fill the gap `___` in the first query. The second one starts empty."].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Each employee's yearly salary. Columns: name, yearly." },
        tables: ["employees"],
        starter: "SELECT name, salary ___ 12 AS yearly\nFROM employees;",
        solution: "SELECT name, salary * 12 AS yearly\nFROM employees;",
        hint: { en: "Which operator multiplies?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. What each employee earns per working day (21 days a month), rounded to 2 decimals. Columns: name, per_day." },
        tables: ["employees"],
        solution: "SELECT name, ROUND(salary / 21.0, 2) AS per_day\nFROM employees;",
        hint: { en: "Divide by 21.0, not 21, or the decimals are dropped before ROUND sees them." },
      },
    },
    {
      type: "text",
      body: { en: "## Fix the query\n\nThis one is broken. Run it, read the error, and fix it." },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. Each name with a 10% raise, rounded to a whole number, in a column called new_salary." },
        tables: ["employees"],
        starter: "SELECT name, ROUND(salary * 1.1 AS new_salary)\nFROM employees;",
        solution: "SELECT name, ROUND(salary * 1.1) AS new_salary\nFROM employees;",
        hint: { en: "AS names the whole calculated column, so it comes after the closing bracket of ROUND." },
      },
    },
    {
      type: "text",
      body: {
        en: "**Takeaway:** SELECT can calculate new columns from existing ones — name them with AS, and divide by a decimal like 21.0 when you need the fraction.",
      },
    },
  ],
};

export default calculations;
