import type { Lesson } from "@/types/content";

const inBetweenLike: Lesson = {
  id: "in-between-like",
  title: { en: "IN, BETWEEN and LIKE" },
  description: { en: "Shorter SQL filters with IN, BETWEEN and LIKE: lists, ranges and text patterns, shown row by row with tasks to practice." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Who works in Sales or Marketing?",
          "",
          "With what you know, you would write two conditions joined by OR:",
          "",
          "```sql",
          "WHERE department = 'Sales' OR department = 'Marketing'",
          "```",
          "",
          "That gets long fast — imagine five departments. **IN** checks a value against a whole list at once:",
          "",
          "```sql",
          "SELECT name, department",
          "FROM employees",
          "WHERE department IN ('Sales', 'Marketing');",
          "```",
          "",
          "The row stays if its value equals **any** value in the brackets.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "WHERE department IN ('Sales', 'Marketing') — how many of the 8 rows will stay?" },
      options: [{ en: "2" }, { en: "3" }, { en: "5" }, { en: "8" }],
      correctIndex: 2,
      explanation: {
        en: "Sales has 3 people (Bob, Erik, Hana) and Marketing has 2 (Carol, Gani): 5 rows. Only Engineering is filtered out.",
      },
    },
    {
      type: "text",
      body: { en: "Press **Play** and watch IN check each department against the list." },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "department"],
          where: { conditions: [{ column: "department", op: "IN", value: null, values: ["Sales", "Marketing"] }] },
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## BETWEEN: a range",
          "",
          "*Who earns from 4000 to 6000?* **BETWEEN low AND high** keeps values inside a range — **both ends included**:",
          "",
          "```sql",
          "WHERE salary BETWEEN 4000 AND 6000",
          "-- the same as: salary >= 4000 AND salary <= 6000",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name", "salary"],
          where: { conditions: [{ column: "salary", op: "BETWEEN", value: null, values: [4000, 6000] }] },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Bob earns 4100. Does WHERE salary BETWEEN 4100 AND 5300 keep him?" },
      options: [{ en: "Yes — both ends are included" }, { en: "No — 4100 is the edge, so it is left out" }],
      correctIndex: 0,
      explanation: { en: "BETWEEN includes both ends: it means >= 4100 AND <= 5300. Bob and Erik (5300) both stay." },
    },
    {
      type: "text",
      body: {
        en: [
          "## LIKE: a text pattern",
          "",
          "*Whose name contains the letter a?* **LIKE** compares text with a **pattern** — text with two wildcards:",
          "",
          "- `%` — any number of characters, also none",
          "- `_` — exactly one character",
          "",
          "So `'%a%'` means *anything, then a, then anything*: the name contains an `a`. `'A%'` means *starts with A*, and `'%a'` means *ends with a*.",
          "",
          "Like `=`, LIKE is **case-sensitive**: an `a` pattern does not match a capital `A`.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "WHERE name LIKE '%a%' — how many rows will stay?" },
      options: [{ en: "4" }, { en: "5" }, { en: "6" }],
      correctIndex: 1,
      explanation: {
        en: "Carol, Dana, Fatima, Gani and Hana contain a lowercase a: 5 rows. Alice starts with a capital A and has no lowercase a, so she is left out.",
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        query: {
          select: ["name"],
          where: { conditions: [{ column: "name", op: "LIKE", value: "%a%" }] },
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
        task: { en: "1. Employees who earn from 4000 to 5000, both included. Columns: name, salary." },
        tables: ["employees"],
        starter: "SELECT name, salary\nFROM employees\nWHERE salary ___ 4000 AND 5000;",
        solution: "SELECT name, salary\nFROM employees\nWHERE salary BETWEEN 4000 AND 5000;",
        hint: { en: "Which keyword means “from … to …, both included”?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Employees whose name ends with the letter a and who earn from 5000 to 7000. Columns: name, salary." },
        tables: ["employees"],
        solution: "SELECT name, salary\nFROM employees\nWHERE name LIKE '%a'\n  AND salary BETWEEN 5000 AND 7000;",
        hint: { en: "“Ends with a” is the pattern '%a'. Join the two conditions with AND." },
      },
    },
    {
      type: "text",
      body: { en: "## Fix the query\n\nThis one runs, but it returns nothing. Find out why and fix it." },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. Everyone who works in London or Paris. Columns: name, city." },
        tables: ["employees"],
        starter: "SELECT name, city\nFROM employees\nWHERE city IN ('london', 'paris');",
        solution: "SELECT name, city\nFROM employees\nWHERE city IN ('London', 'Paris');",
        hint: { en: "Compare the values in the list with the values in the table, letter by letter." },
      },
    },
    {
      type: "text",
      body: {
        en: "**Takeaway:** IN checks a list, BETWEEN a range with both ends included, and LIKE a text pattern. IN and LIKE compare text case-sensitively.",
      },
    },
  ],
};

export default inBetweenLike;
