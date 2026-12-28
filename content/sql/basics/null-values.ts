import type { Lesson } from "@/types/content";

const nullValues: Lesson = {
  id: "null-values",
  title: { en: "NULL: the missing value" },
  description: { en: "What NULL means in SQL, why = NULL finds nothing, and how IS NULL, <> and ORDER BY treat missing values. Three common traps, explained." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## NULL means “unknown”",
          "",
          "Sometimes a value simply isn't there: a bonus that hasn't been decided yet, a city nobody filled in. SQL marks these cells as **NULL**.",
          "",
          "- NULL is **not** 0. Fatima's bonus is `0` — that's a real, known value.",
          "- NULL is **not** an empty string `''`.",
          "- NULL means *we don't know*. And that changes how every comparison works.",
          "",
          "This version of our table has a few gaps in `city` and `bonus`.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "### Trap 1: `= NULL` finds nothing",
          "",
          "Let's find the employees who have no bonus, the obvious way. Press **Play** and watch what each check says.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        dataset: "employees-with-nulls",
        query: {
          select: ["name", "bonus"],
          where: { conditions: [{ column: "bonus", op: "=", value: null }] },
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "Every single check is **unknown** — even for Bob, whose bonus *is* NULL. Is one unknown value equal to another unknown value? SQL can't say, so the answer is unknown.",
          "",
          "WHERE keeps a row only when the condition is **true**. Unknown is not true, so every row is removed.",
          "",
          "The fix is a special test that always answers yes or no:",
          "",
          "```sql",
          "WHERE bonus IS NULL       -- the value is missing",
          "WHERE bonus IS NOT NULL   -- the value is there",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        dataset: "employees-with-nulls",
        query: {
          select: ["name", "city", "bonus"],
          where: { conditions: [{ column: "bonus", op: "IS NULL", value: null }] },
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
          "1. Switch the operator to `IS NOT NULL`. Is Fatima, with a bonus of 0, in the result?",
          "2. Now pick column `city`, operator `<>`, value `'London'`. There are 2 people in London — so you expect 6 rows. How many do you get?",
          "3. Click **Add a condition**, choose **OR**, and add `city IS NULL`. Who comes back?",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "### Trap 2: `<>` quietly drops NULLs too",
          "",
          "`city <> 'London'` is unknown for Carol and Gani, because their city is NULL. So they are removed, even though nothing says they live in London. If you want them, say so:",
          "",
          "```sql",
          "WHERE city <> 'London' OR city IS NULL",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "### Trap 3: NULLs in ORDER BY",
          "",
          "Where do NULLs go when you sort? In **PostgreSQL** they count as larger than any value: last with ASC, **first with DESC**. MySQL and SQL Server do the opposite.",
          "",
          "So the innocent-looking *“top 3 bonuses”* query below returns three people with **no** bonus at all. Press **Play**, then fix it: add the condition `bonus IS NOT NULL`.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        dataset: "employees-with-nulls",
        query: {
          select: ["name", "bonus"],
          orderBy: [{ column: "bonus", dir: "DESC" }],
          limit: 3,
        },
        controls: ["where", "order", "limit"],
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does WHERE bonus = NULL return?" },
      options: [{ en: "0" }, { en: "3 — Bob, Erik and Gani" }, { en: "4 — including Fatima" }, { en: "It returns an error" }],
      correctIndex: 0,
      explanation: {
        en: "Comparing anything with NULL using = gives unknown, and WHERE drops unknown rows. Use bonus IS NULL to find the 3 missing bonuses.",
      },
    },
    {
      type: "quiz",
      question: { en: "In this table, 2 of the 8 employees live in London and 2 have no city. How many rows does WHERE city <> 'London' return?" },
      options: [{ en: "8" }, { en: "6" }, { en: "4" }, { en: "2" }],
      correctIndex: 2,
      explanation: {
        en: "The 2 Londoners fail the check, and the 2 NULL cities give unknown — so they are removed too. 8 − 2 − 2 = 4.",
      },
    },
    {
      type: "quiz",
      question: { en: "Fatima's bonus is 0. Does WHERE bonus IS NULL return her?" },
      options: [
        { en: "Yes — 0 means there is no bonus" },
        { en: "No — 0 is a real value, not NULL" },
        { en: "Only in PostgreSQL" },
      ],
      correctIndex: 1,
      explanation: { en: "0 is a known number. NULL means the value is missing. IS NULL only matches missing values." },
    },
    {
      type: "text",
      body: {
        en: [
          "## Write it yourself",
          "",
          "These tasks use the table **staff**: the same company, with gaps in `city` and `bonus`. Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Employees whose bonus is missing: just the name." },
        tables: ["staff"],
        starter: "SELECT name\nFROM staff\nWHERE bonus ___;",
        solution: "SELECT name\nFROM staff\nWHERE bonus IS NULL;",
        hint: { en: "A missing value needs its own test. = doesn't work with NULL." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Everyone who doesn't live in London, including people whose city is unknown. Columns: name, city." },
        tables: ["staff"],
        solution: "SELECT name, city\nFROM staff\nWHERE city <> 'London' OR city IS NULL;",
        hint: { en: "city <> 'London' is unknown when city is NULL, so those rows drop out. Add them back with OR." },
      },
    },
  ],
};

export default nullValues;
