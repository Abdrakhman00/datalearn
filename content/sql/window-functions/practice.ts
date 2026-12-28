import type { Lesson } from "@/types/content";

// Every task is graded by running the query through the window widget's own
// logic, so answers always match what the visualizer shows.
//
// Row indexes used by `ask` (table order):
// - scores: 0 Aru, 1 Ben, 2 Chen, 3 Dina, 4 Emil, 5 Farah, 6 Gleb, 7 Hiro.
// - daily-sales: 0 North Mar 1, 1 South Mar 1, 2 North Mar 2, 3 South Mar 2,
//   4 North Mar 3, 5 South Mar 3, 6 North Mar 4, 7 South Mar 4.

const byDay = [{ column: "day", dir: "ASC" as const }];

const practice: Lesson = {
  id: "practice",
  title: { en: "Practice: window functions" },
  description: { en: "Practice SQL window functions: predict rows and values with ranking, running totals and LAG, then write your own queries." },
  access: "free",
  minutes: 15,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Time to practice",
          "",
          "Three kinds of tasks, mixed together:",
          "",
          "- **Predict the rows** — the query filters on a window column. Tick every row that survives.",
          "- **Predict the value** — type one number the query computes (or NULL).",
          "- **Pick the right queries** — tick every query that returns the right rows. Often more than one does.",
          "",
          "The same data as the whole module:",
          "",
          "- **employees** — Engineering: Alice 6200, Dana 7500, Fatima 5900. Sales: Bob 4100, Erik 5300, Hana 6800. Marketing: Carol 4800, Gani 3900.",
          "- **scores** — class A: Aru 92, Emil 88, Chen 85, Gleb 85. Class B: Dina 95, Ben 88, Farah 85, Hiro 70.",
          "- **daily_sales** — North: Mar 1 120, Mar 2 90, Mar 3 150, Mar 4 200. South: Mar 1 80, Mar 2 110, Mar 3 60, Mar 4 130.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "rows",
        task: { en: "1. The two best days of each store." },
        spec: {
          widget: "window",
          dataset: "daily-sales",
          query: {
            select: ["store", "day", "revenue"],
            functions: [{ fn: "ROW_NUMBER", as: "rn" }],
            partitionBy: "store",
            orderBy: [{ column: "revenue", dir: "DESC" }],
            filter: { name: "ranked", where: { conditions: [{ column: "rn", op: "<=", value: 2 }] } },
          },
        },
        hint: { en: "Numbering starts again for each store, from the highest revenue down. Keep numbers 1 and 2." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "value",
        task: { en: "2. Which rank does Farah get?" },
        spec: {
          widget: "window",
          dataset: "scores",
          query: {
            select: ["student", "score"],
            functions: [{ fn: "RANK", as: "rnk" }],
            orderBy: [{ column: "score", dir: "DESC" }],
          },
          ask: { row: 5, column: "rnk" },
        },
        hint: { en: "No PARTITION BY: one ranking for the whole table. RANK is 1 + the number of students with a strictly higher score." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "choose",
        task: { en: "3. Which queries return the top earner of each department?" },
        solution: {
          widget: "window",
          query: {
            select: ["name", "department", "salary"],
            functions: [{ fn: "ROW_NUMBER", as: "rn" }],
            partitionBy: "department",
            orderBy: [{ column: "salary", dir: "DESC" }],
            filter: { name: "ranked", where: { conditions: [{ column: "rn", op: "=", value: 1 }] } },
          },
        },
        options: [
          {
            widget: "window",
            query: {
              select: ["name", "department", "salary"],
              functions: [{ fn: "ROW_NUMBER", as: "rn" }],
              orderBy: [{ column: "salary", dir: "DESC" }],
              filter: { name: "ranked", where: { conditions: [{ column: "rn", op: "=", value: 1 }] } },
            },
          },
          {
            widget: "window",
            query: {
              select: ["name", "department", "salary"],
              functions: [{ fn: "ROW_NUMBER", as: "rn" }],
              partitionBy: "department",
              orderBy: [{ column: "salary", dir: "DESC" }],
              filter: { name: "ranked", where: { conditions: [{ column: "rn", op: "=", value: 1 }] } },
            },
          },
          {
            widget: "window",
            query: {
              select: ["name", "department", "salary"],
              functions: [{ fn: "ROW_NUMBER", as: "rn" }],
              partitionBy: "department",
              orderBy: [{ column: "salary", dir: "ASC" }],
              filter: { name: "ranked", where: { conditions: [{ column: "rn", op: "=", value: 1 }] } },
            },
          },
          {
            widget: "window",
            query: {
              select: ["name", "department", "salary"],
              functions: [{ fn: "RANK", as: "rnk" }],
              partitionBy: "department",
              orderBy: [{ column: "salary", dir: "DESC" }],
              filter: { name: "ranked", where: { conditions: [{ column: "rnk", op: "=", value: 1 }] } },
            },
          },
        ],
        hint: { en: "Two of them work. Check each one for PARTITION BY and for the direction of ORDER BY. Do any salaries tie?" },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "value",
        task: { en: "4. How much has South earned so far on Mar 3?" },
        spec: {
          widget: "window",
          dataset: "daily-sales",
          query: {
            select: ["day", "store", "revenue"],
            functions: [{ fn: "SUM", column: "revenue", as: "running_total" }],
            partitionBy: "store",
            orderBy: byDay,
          },
          ask: { row: 5, column: "running_total" },
        },
        hint: { en: "Only South's rows, from Mar 1 up to and including Mar 3." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "rows",
        task: { en: "5. The top 3 distinct scores, across both classes." },
        spec: {
          widget: "window",
          dataset: "scores",
          query: {
            select: ["student", "class", "score"],
            functions: [{ fn: "DENSE_RANK", as: "dr" }],
            orderBy: [{ column: "score", dir: "DESC" }],
            filter: { name: "ranked", where: { conditions: [{ column: "dr", op: "<=", value: 3 }] } },
          },
        },
        hint: { en: "DENSE_RANK gives tied scores the same number and skips nothing: 95 → 1, 92 → 2, 88 → 3, 85 → 4." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "value",
        task: { en: "6. LAG with an offset: what is two_days_ago for North on Mar 4?" },
        spec: {
          widget: "window",
          dataset: "daily-sales",
          query: {
            select: ["day", "store", "revenue"],
            functions: [{ fn: "LAG", column: "revenue", offset: 2, as: "two_days_ago" }],
            partitionBy: "store",
            orderBy: byDay,
          },
          ask: { row: 6, column: "two_days_ago" },
        },
        hint: { en: "LAG(revenue, 2) looks two rows back inside the same store." },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "choose",
        task: { en: "7. A running total for the whole company that grows one row at a time: 120, 200, 290, 400, …. Which queries produce it?" },
        solution: {
          widget: "window",
          dataset: "daily-sales",
          query: {
            select: ["day", "store", "revenue"],
            functions: [{ fn: "SUM", column: "revenue", as: "total" }],
            orderBy: [
              { column: "day", dir: "ASC" },
              { column: "store", dir: "ASC" },
            ],
          },
        },
        options: [
          {
            widget: "window",
            dataset: "daily-sales",
            query: {
              select: ["day", "store", "revenue"],
              functions: [{ fn: "SUM", column: "revenue", as: "total" }],
              orderBy: byDay,
            },
          },
          {
            widget: "window",
            dataset: "daily-sales",
            query: {
              select: ["day", "store", "revenue"],
              functions: [{ fn: "SUM", column: "revenue", as: "total" }],
              orderBy: [
                { column: "day", dir: "ASC" },
                { column: "store", dir: "ASC" },
              ],
            },
          },
          {
            widget: "window",
            dataset: "daily-sales",
            query: {
              select: ["day", "store", "revenue"],
              functions: [{ fn: "SUM", column: "revenue", as: "total" }],
              partitionBy: "store",
              orderBy: byDay,
            },
          },
          {
            widget: "window",
            dataset: "daily-sales",
            query: {
              select: ["day", "store", "revenue"],
              functions: [{ fn: "SUM", column: "revenue", as: "total" }],
              orderBy: [
                { column: "day", dir: "ASC" },
                { column: "store", dir: "ASC" },
              ],
              frame: "rows",
            },
          },
        ],
        hint: { en: "Two rows share every day. With the default RANGE frame, tied rows are added together. What removes the ties?" },
      },
    },
    {
      type: "widget",
      widgetId: "subquery-practice",
      props: {
        mode: "value",
        task: { en: "8. The interview classic: the second-highest salary. What does this query return?" },
        spec: {
          widget: "window",
          query: {
            select: ["salary"],
            functions: [{ fn: "DENSE_RANK", as: "dr" }],
            orderBy: [{ column: "salary", dir: "DESC" }],
            filter: { name: "ranked", where: { conditions: [{ column: "dr", op: "=", value: 2 }] } },
          },
        },
        hint: { en: "Sort all eight salaries from the highest. Which one is number 2?" },
      },
    },
    {
      type: "quiz",
      question: { en: "You need each customer's most recent order. Which query shape is right?" },
      options: [
        { en: "WHERE ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) = 1" },
        { en: "A CTE with ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) AS rn, then WHERE rn = 1" },
        { en: "A CTE with ROW_NUMBER() OVER (ORDER BY ordered_at DESC) AS rn, then WHERE rn = 1" },
        { en: "GROUP BY customer_id with ROW_NUMBER() = 1 in HAVING" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Window functions run after WHERE and HAVING, so you can't filter on them directly. Compute the number in a CTE, then filter. Without PARTITION BY you get the single latest order in the whole table, not one per customer.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Now write it yourself",
          "",
          "Two tasks in the editor. Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Rank the students by score, highest first. Tied students share a rank, and no rank number is skipped. Columns: student, score, rnk." },
        tables: ["scores"],
        starter: "SELECT student, score,\n       ___() OVER (ORDER BY score DESC) AS rnk\nFROM scores;",
        solution: "SELECT student, score,\n       DENSE_RANK() OVER (ORDER BY score DESC) AS rnk\nFROM scores;",
        hint: { en: "Which ranking function leaves no gap after a tie?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The top 2 students of each class. If students tie for 2nd place, include all of them. Columns: class, student, score." },
        tables: ["scores"],
        solution: "WITH ranked AS (\n  SELECT class, student, score,\n         RANK() OVER (PARTITION BY class ORDER BY score DESC) AS rnk\n  FROM scores\n)\nSELECT class, student, score\nFROM ranked\nWHERE rnk <= 2;",
        hint: { en: "Rank inside each class, with a function that gives tied rows the same number. Then filter in a CTE." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Module complete 🎉",
          "",
          "You can now add a computed column to every row without losing any rows:",
          "",
          "- OVER () and PARTITION BY — an aggregate next to each row",
          "- ROW_NUMBER, RANK and DENSE_RANK — and how they treat ties",
          "- top N per group — ranking in a CTE, then filtering",
          "- running totals, LAG and LEAD — and the RANGE vs ROWS frame",
          "",
          "That completes the SQL topics. Next up: **interview practice** — real interview-style questions on everything from this course.",
        ].join("\n"),
      },
    },
  ],
};

export default practice;
