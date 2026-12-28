import type { Lesson } from "@/types/content";

// Predict tasks are graded value by value; build tasks by result (columns and
// rows, any order), so any query that returns the right result counts.

const practice: Lesson = {
  id: "practice",
  title: { en: "Practice: GROUP BY" },
  description: { en: "Practice SQL GROUP BY: predict every group and number a query returns, then build grouping queries with HAVING that get checked." },
  access: "free",
  minutes: 15,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Time to practice",
          "",
          "Two kinds of tasks, mixed together:",
          "",
          "- **Predict the output** — read the query and fill in its result yourself: every group and every number. When WHERE or HAVING can remove groups, also tick which groups survive.",
          "- **Write the query** — pick the grouping column, the aggregates and the HAVING condition. Any query with the right result counts.",
          "",
          "Keep the employees in mind — the same 8 rows as always:",
          "",
          "- **Engineering:** Alice 6200 (London), Dana 7500 (Berlin), Fatima 5900 (Paris)",
          "- **Sales:** Bob 4100 (Berlin), Erik 5300 (London), Hana 6800 (Paris)",
          "- **Marketing:** Carol 4800 (London), Gani 3900 (Berlin)",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "predict",
        task: { en: "1. Head count and total salary per department." },
        query: {
          groupBy: "department",
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "SUM", column: "salary" },
          ],
        },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "build",
        task: { en: "2. Show the highest salary in each city." },
        solution: { groupBy: "city", aggregates: [{ fn: "MAX", column: "salary" }] },
        hint: { en: "One row per city means GROUP BY city. “Highest” is MAX." },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "predict",
        task: { en: "3. Some bonuses are missing (NULL), and Fatima's is 0. Fill in all three numbers." },
        dataset: "employees-with-nulls",
        query: {
          groupBy: null,
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "COUNT", column: "bonus" },
            { fn: "SUM", column: "bonus" },
          ],
        },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "build",
        task: { en: "4. Average salary per department." },
        solution: { groupBy: "department", aggregates: [{ fn: "AVG", column: "salary" }] },
        hint: { en: "GROUP BY department, then change COUNT to AVG and pick the salary column." },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "predict",
        task: { en: "5. Which departments have 3 or more people, and what do they pay in total?" },
        query: {
          groupBy: "department",
          aggregates: [{ fn: "SUM", column: "salary" }],
          having: { agg: { fn: "COUNT", column: "*" }, op: ">=", value: 3 },
        },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "build",
        task: { en: "6. Show the cities where the average salary is above 5500, with that average." },
        start: {
          groupBy: null,
          aggregates: [{ fn: "COUNT", column: "*" }],
          having: { agg: { fn: "AVG", column: "salary" }, op: ">", value: 0 },
        },
        controls: ["groupBy", "aggregate", "having"],
        solution: {
          groupBy: "city",
          aggregates: [{ fn: "AVG", column: "salary" }],
          having: { agg: { fn: "AVG", column: "salary" }, op: ">", value: 5500 },
        },
        hint: { en: "Three parts: GROUP BY city, show AVG(salary), and HAVING AVG(salary) > 5500. Only one city passes." },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "predict",
        task: { en: "7. Orders per user after a LEFT JOIN. Careful with Dana." },
        dataset: "users-orders-left",
        query: {
          groupBy: "users.name",
          aggregates: [{ fn: "COUNT", column: "orders.id" }],
        },
      },
    },
    {
      type: "widget",
      widgetId: "group-practice",
      props: {
        mode: "build",
        task: { en: "8. Every user with the total amount they spent (users without orders included)." },
        dataset: "users-orders-left",
        solution: { groupBy: "users.name", aggregates: [{ fn: "SUM", column: "orders.amount" }] },
        hint: { en: "The rows already come from a LEFT JOIN, so Dana is there. Group by the user's name and SUM the amount." },
      },
    },
    {
      type: "quiz",
      question: {
        en: "You want the number of employees per department, but only departments where someone earns more than 7000. Which query is right?",
      },
      options: [
        { en: "… WHERE salary > 7000 GROUP BY department" },
        { en: "… GROUP BY department HAVING MAX(salary) > 7000" },
        { en: "… GROUP BY department HAVING salary > 7000" },
        { en: "… WHERE MAX(salary) > 7000 GROUP BY department" },
      ],
      correctIndex: 1,
      explanation: {
        en: "“Someone earns more than 7000” is a fact about the group, so it goes in HAVING with an aggregate: MAX(salary) > 7000 keeps Engineering (Dana, 7500) with all 3 of its people. WHERE salary > 7000 would count only Dana. HAVING salary > 7000 is an error, and WHERE can't use aggregates.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Module complete 🎉",
          "",
          "You can now summarize data like an analyst:",
          "",
          "- aggregate functions and how they treat NULL",
          "- GROUP BY and the golden rule of SELECT",
          "- HAVING versus WHERE, and the full order of a query",
          "- counting per customer with LEFT JOIN — without the COUNT(*) trap",
          "",
          "Next up: **subqueries and CTEs** — using the result of one query inside another.",
        ].join("\n"),
      },
    },
  ],
};

export default practice;
