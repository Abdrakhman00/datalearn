import type { Lesson } from "@/types/content";

const whereFilter: Lesson = {
  id: "where-filter",
  title: { en: "Filtering rows with WHERE" },
  description: { en: "Filter rows with SQL WHERE: comparisons, AND and OR, case-sensitive text and why AND runs before OR. Watch every row get checked." },
  access: "free",
  minutes: 8,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## WHERE keeps only the rows you need",
          "",
          "SELECT chooses columns. **WHERE** chooses rows. It checks every row against a condition and keeps the row only if the answer is *yes*.",
          "",
          "```sql",
          "SELECT name, department, salary",
          "FROM employees",
          "WHERE salary > 5000;",
          "```",
          "",
          "Comparison operators you can use:",
          "",
          "- `=` equal, `<>` not equal",
          "- `>` greater than, `>=` greater than or equal",
          "- `<` less than, `<=` less than or equal",
          "",
          "Text values go in single quotes — `department = 'Sales'`. Numbers don't — `salary > 5000`.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play** and watch WHERE check each employee. The badge under the explanation shows the exact comparison for the current row.",
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "department", "salary"],
          where: { conditions: [{ column: "salary", op: ">", value: 5000 }] },
        },
        controls: ["where"],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Try it yourself",
          "",
          "1. Change the column to `department` and pick `'Sales'`. How many rows are left?",
          "2. Click **Add a condition** and make it `salary > 5000`, joined with **AND**. Watch what happens to Bob.",
          "3. Switch **AND** to **OR**. Does the result get bigger or smaller?",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## AND vs OR",
          "",
          "- **AND** — *both* conditions must be true. Each extra AND can only keep the same rows or fewer.",
          "- **OR** — *at least one* condition must be true. Each extra OR can only keep the same rows or more.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Text is case-sensitive",
          "",
          "To SQL, 'Sales' and 'sales' are two different values. Every letter must match, capitals included:",
          "",
          "```sql",
          "WHERE department = 'Sales'   -- 3 rows",
          "WHERE department = 'sales'   -- 0 rows, no error",
          "```",
          "",
          "There is no error message — just an empty result. When a text filter finds nothing, check the capitals first.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does WHERE city = 'london' return? (Three employees work in London.)" },
      options: [{ en: "3" }, { en: "0" }, { en: "An error" }],
      correctIndex: 1,
      explanation: { en: "The table says 'London' with a capital L. 'london' matches nothing, so the result is empty — and SQL doesn't warn you." },
    },
    {
      type: "text",
      body: {
        en: [
          "## AND runs before OR",
          "",
          "*Who in Sales or Marketing earns more than 5000?* This looks right:",
          "",
          "```sql",
          "SELECT name, department, salary",
          "FROM employees",
          "WHERE department = 'Sales' OR department = 'Marketing' AND salary > 5000;",
          "```",
          "",
          "But SQL always does **AND before OR** — like `×` before `+` in maths. So it reads the condition as: *Sales* — **or** — *Marketing and more than 5000*.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "With AND running first, how many rows will stay?" },
      options: [{ en: "2" }, { en: "3" }, { en: "5" }],
      correctIndex: 1,
      explanation: {
        en: "Every Sales employee stays, whatever they earn: Bob (4100), Erik and Hana. No one in Marketing earns more than 5000. That makes 3 rows — Bob shouldn't be there.",
      },
    },
    {
      type: "text",
      body: { en: "Press **Play** and watch the AND part get decided first for each row. Keep an eye on Bob." },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "department", "salary"],
          where: { conditions: [{ column: "department", op: "=", value: "Sales" }, { column: "department", op: "=", value: "Marketing" }, { column: "salary", op: ">", value: 5000 }], combine: "OR", groups: [[1, 2]] },
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Brackets decide what goes together",
          "",
          "Put brackets around the part that belongs together. Brackets always run first:",
          "",
          "```sql",
          "WHERE (department = 'Sales' OR department = 'Marketing') AND salary > 5000;",
          "```",
          "",
          "Now the department check happens first, and **then** every row must also earn more than 5000. Bob drops out: 2 rows.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "department", "salary"],
          where: { conditions: [{ column: "department", op: "=", value: "Sales" }, { column: "department", op: "=", value: "Marketing" }, { column: "salary", op: ">", value: 5000 }], combine: "AND", groups: [[0, 1]], parens: true },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "How many employees does WHERE department = 'Sales' AND salary > 5000 return?" },
      options: [{ en: "2" }, { en: "3" }, { en: "5" }, { en: "6" }],
      correctIndex: 0,
      explanation: {
        en: "There are 3 people in Sales: Bob (4100), Erik (5300) and Hana (6800). AND needs both conditions to be true, so Bob drops out — Erik and Hana stay.",
      },
    },
    {
      type: "quiz",
      question: { en: "Which condition is written correctly?" },
      options: [
        { en: "WHERE city = London" },
        { en: "WHERE city == 'London'" },
        { en: "WHERE city = 'London'" },
        { en: "WHERE 'city' = London" },
      ],
      correctIndex: 2,
      explanation: {
        en: "Column names are written as-is, text values go in single quotes, and SQL uses a single = for equality.",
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
        task: { en: "1. Name and salary of employees who earn more than 5000." },
        tables: ["employees"],
        starter: "SELECT name, salary\nFROM employees\nWHERE salary ___ 5000;",
        solution: "SELECT name, salary\nFROM employees\nWHERE salary > 5000;",
        hint: { en: "Pick the comparison operator that means “more than”." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Engineers who don't work in London: name and city." },
        tables: ["employees"],
        solution: "SELECT name, city\nFROM employees\nWHERE department = 'Engineering' AND city <> 'London';",
        hint: { en: "Both conditions must be true, so join them with AND. “Not equal” is <>." },
      },
    },
    {
      type: "text",
      body: { en: "## Fix the query\n\nThis one runs, but Bob is in the result. Fix it." },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. Employees in Sales or Marketing who earn more than 5000. Columns: name, department, salary." },
        tables: ["employees"],
        starter: "SELECT name, department, salary\nFROM employees\nWHERE department = 'Sales' OR department = 'Marketing' AND salary > 5000;",
        solution: "SELECT name, department, salary\nFROM employees\nWHERE (department = 'Sales' OR department = 'Marketing') AND salary > 5000;",
        hint: { en: "AND runs before OR. Which two conditions should be checked together first?" },
      },
    },
    {
      type: "text",
      body: {
        en: "**Takeaway:** WHERE keeps the rows where the condition is true — text must match exactly, and AND runs before OR unless brackets say otherwise.",
      },
    },
  ],
};

export default whereFilter;
