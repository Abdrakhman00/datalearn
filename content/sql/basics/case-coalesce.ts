import type { Lesson } from "@/types/content";

const payBand = {
  name: "pay_band",
  expr: {
    case: [
      { when: { column: "salary", op: ">=", value: 6000 }, then: { str: "High" } },
      { when: { column: "salary", op: ">=", value: 4500 }, then: { str: "Medium" } },
    ],
    else: { str: "Low" },
  },
};

const caseCoalesce: Lesson = {
  id: "case-coalesce",
  title: { en: "CASE WHEN and COALESCE" },
  description: { en: "Label rows with SQL CASE WHEN and replace NULLs with COALESCE. Watch each value get computed, and learn why the order of WHENs matters." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Label every salary: High, Medium or Low",
          "",
          "A report needs a **pay band** next to each name: *High* from 6000, *Medium* from 4500, *Low* below that. The table has no such column — you build it with **CASE**:",
          "",
          "```sql",
          "SELECT name, salary,",
          "  CASE",
          "    WHEN salary >= 6000 THEN 'High'",
          "    WHEN salary >= 4500 THEN 'Medium'",
          "    ELSE 'Low'",
          "  END AS pay_band",
          "FROM employees;",
          "```",
          "",
          "CASE checks the **WHEN** conditions from top to bottom. The **first** true one gives its **THEN** value. If none is true, **ELSE** gives the value. **END** closes the CASE.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "This query adds a pay_band column. How many rows will stay?" },
      options: [{ en: "3 — one per band" }, { en: "8 — every employee" }, { en: "Only the High ones" }],
      correctIndex: 1,
      explanation: { en: "CASE calculates a value for each row, like salary * 12 did. It doesn't filter, so all 8 rows stay." },
    },
    {
      type: "text",
      body: { en: "Press **Play** and watch CASE go through the WHENs for each employee." },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: { query: { select: ["name", "salary", "pay_band"], computed: [payBand] } },
    },
    {
      type: "quiz",
      question: { en: "How many employees got 'Medium'?" },
      options: [{ en: "2" }, { en: "3" }, { en: "4" }],
      correctIndex: 1,
      explanation: {
        en: "Carol (4800), Erik (5300) and Fatima (5900) are 4500 or more but below 6000. Alice, Dana and Hana stopped at the first WHEN: High.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The order of WHENs matters",
          "",
          "Alice earns 6200. That is `>= 6000`, but also `>= 4500`. She gets *High* only because that WHEN comes **first**.",
          "",
          "Put the most specific condition at the top. If `salary >= 4500` came first, Alice — and everyone else above 4500 — would stop there and get *Medium*.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## COALESCE fills in NULLs",
          "",
          "In the table with gaps, three people have no bonus: NULL. In a report you often want 0 instead.",
          "",
          "**COALESCE(a, b, …)** returns the first value in the list that is **not NULL**:",
          "",
          "```sql",
          "SELECT name, bonus, COALESCE(bonus, 0) AS bonus_or_zero",
          "FROM employees;",
          "```",
          "",
          "A known bonus stays as it is. A NULL bonus becomes 0.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "query-pipeline",
      props: {
        dataset: "employees-with-nulls",
        query: {
          select: ["name", "bonus", "bonus_or_zero"],
          computed: [{ name: "bonus_or_zero", expr: { coalesce: [{ col: "bonus" }, { num: 0 }] } }],
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Your turn",
          "",
          "These tasks use **employees** and **staff** — the company with gaps in `city` and `bonus`. Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. From staff: each person's bonus, with 0 when the bonus is missing. Columns: name, bonus." },
        tables: ["staff"],
        starter: "SELECT name, ___(bonus, 0) AS bonus\nFROM staff;",
        solution: "SELECT name, COALESCE(bonus, 0) AS bonus\nFROM staff;",
        hint: { en: "Which function returns the first value that is not NULL?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Label each employee 'Senior' if they earn 6000 or more, otherwise 'Junior'. Columns: name, level." },
        tables: ["employees"],
        solution: "SELECT name,\n  CASE WHEN salary >= 6000 THEN 'Senior' ELSE 'Junior' END AS level\nFROM employees;",
        hint: { en: "One WHEN for 'Senior', and ELSE for everybody else. Don't forget END." },
      },
    },
    {
      type: "text",
      body: { en: "## Fix the query\n\nThis one runs, but nobody gets 'High'. Find out why and fix it." },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. Pay bands: 'High' from 6000, 'Medium' from 4500, 'Low' below that. Columns: name, pay_band." },
        tables: ["employees"],
        starter:
          "SELECT name,\n  CASE\n    WHEN salary >= 4500 THEN 'Medium'\n    WHEN salary >= 6000 THEN 'High'\n    ELSE 'Low'\n  END AS pay_band\nFROM employees;",
        solution:
          "SELECT name,\n  CASE\n    WHEN salary >= 6000 THEN 'High'\n    WHEN salary >= 4500 THEN 'Medium'\n    ELSE 'Low'\n  END AS pay_band\nFROM employees;",
        hint: { en: "CASE stops at the first true WHEN. Which WHEN is true for a salary of 7500?" },
      },
    },
    {
      type: "text",
      body: {
        en: "**Takeaway:** CASE picks a value with the first true WHEN, and COALESCE replaces NULL with the first real value you give it.",
      },
    },
  ],
};

export default caseCoalesce;
