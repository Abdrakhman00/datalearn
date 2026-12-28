import type { Lesson } from "@/types/content";

const runningLag: Lesson = {
  id: "running-totals-lag",
  title: { en: "Running totals, LAG and LEAD" },
  description: { en: "Running totals with SUM() OVER, and LAG and LEAD to compare a row with its neighbour. Plus the ties trap in ORDER BY." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Revenue so far",
          "",
          "A new table: `daily_sales`, two stores over four days.",
          "",
          "- **North:** Mar 1 120, Mar 2 90, Mar 3 150, Mar 4 200",
          "- **South:** Mar 1 80, Mar 2 110, Mar 3 60, Mar 4 130",
          "",
          "The question: *how much has each store earned so far, day by day?* That's a **running total** (cumulative sum).",
          "",
          "Put ORDER BY inside OVER and an aggregate stops looking at the whole partition. It looks only at the rows **up to the current one**:",
          "",
          "```sql",
          "SELECT day, store, revenue,",
          "       SUM(revenue) OVER (PARTITION BY store ORDER BY day) AS running_total",
          "FROM daily_sales;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. Watch the window (●) grow by one row each day, and start again for the second store.",
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "daily-sales",
        query: {
          select: ["day", "store", "revenue"],
          functions: [{ fn: "SUM", column: "revenue", as: "running_total" }],
          partitionBy: "store",
          orderBy: [{ column: "day", dir: "ASC" }],
        },
      },
    },
    {
      type: "quiz",
      question: { en: "What is running_total for North on Mar 3?" },
      options: [{ en: "150" }, { en: "360" }, { en: "560" }, { en: "610" }],
      correctIndex: 1,
      explanation: {
        en: "North's first three days: 120 + 90 + 150 = 360. 560 is North's full total (Mar 4), and 610 would mix in South's rows — PARTITION BY store keeps them apart.",
      },
    },
    {
      type: "quiz",
      question: { en: "What changes if you remove ORDER BY day and keep SUM(revenue) OVER (PARTITION BY store)?" },
      options: [
        { en: "Nothing" },
        { en: "Every North row shows 560 and every South row 380 — the store's full total" },
        { en: "It becomes an error" },
        { en: "Only the last day keeps a value" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Without ORDER BY the window is the whole partition, exactly like lesson 1. ORDER BY is what turns an aggregate into a running one.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## LAG and LEAD: look at a neighbour",
          "",
          "*How did revenue change compared to the day before?* `LAG(column)` reads the value from the **previous row** in the window; `LEAD(column)` reads the **next** one. The first row has no previous row, so LAG returns NULL there.",
          "",
          "```sql",
          "SELECT day, store, revenue,",
          "       LAG(revenue) OVER (PARTITION BY store ORDER BY day) AS prev_day",
          "FROM daily_sales;",
          "```",
          "",
          "With the previous value on the same row, the change is simple arithmetic: `revenue - LAG(revenue) OVER (...)`.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "daily-sales",
        query: {
          select: ["day", "store", "revenue"],
          functions: [{ fn: "LAG", column: "revenue", as: "prev_day" }],
          partitionBy: "store",
          orderBy: [{ column: "day", dir: "ASC" }],
        },
      },
    },
    {
      type: "quiz",
      question: { en: "What is revenue - prev_day for South on Mar 3?" },
      options: [{ en: "60" }, { en: "-50" }, { en: "50" }, { en: "NULL" }],
      correctIndex: 1,
      explanation: {
        en: "South earned 60 on Mar 3 and 110 the day before: 60 - 110 = -50, a drop. On Mar 1 the change is NULL, because anything minus NULL is NULL.",
      },
    },
    {
      type: "quiz",
      question: { en: "What does LEAD(revenue) OVER (PARTITION BY store ORDER BY day) give on North's Mar 4 row?" },
      options: [{ en: "200" }, { en: "130 — South's Mar 4" }, { en: "NULL — North has no next day" }, { en: "150" }],
      correctIndex: 2,
      explanation: {
        en: "LEAD looks one row ahead inside the same partition. Mar 4 is North's last row, so there is nothing ahead: NULL. It never jumps into South's partition.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## A trap: ties in ORDER BY",
          "",
          "Now a running total for the **whole company**, no PARTITION BY. Each day has two rows — one per store — so ORDER BY day has ties:",
          "",
          "```sql",
          "SELECT day, store, revenue,",
          "       SUM(revenue) OVER (ORDER BY day) AS running_total",
          "FROM daily_sales;",
          "```",
          "",
          "Watch the two Mar 1 rows.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "daily-sales",
        query: {
          select: ["day", "store", "revenue"],
          functions: [{ fn: "SUM", column: "revenue", as: "running_total" }],
          orderBy: [{ column: "day", dir: "ASC" }],
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "Both Mar 1 rows show **200**, not 120 then 200. With ORDER BY, the default window frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`: it includes every row that **ties** with the current one. That's often what you want (a per-day total), but not a row-by-row running sum.",
          "",
          "To stop exactly at the current row, say `ROWS` explicitly:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "daily-sales",
        query: {
          select: ["day", "store", "revenue"],
          functions: [{ fn: "SUM", column: "revenue", as: "running_total" }],
          orderBy: [{ column: "day", dir: "ASC" }],
          frame: "rows",
        },
      },
    },
    {
      type: "text",
      body: {
        en: "One more detail: the two Mar 1 rows tie, so which comes first is not guaranteed — and with ROWS, that decides whether North's row shows 120 or 200. Add a tiebreaker to make it stable: `ORDER BY day, store ROWS BETWEEN …`.",
      },
    },
    {
      type: "quiz",
      question: { en: "SUM(revenue) OVER (ORDER BY day) — no ROWS clause. What does South's Mar 2 row show?" },
      options: [{ en: "110" }, { en: "290" }, { en: "400" }, { en: "940" }],
      correctIndex: 2,
      explanation: {
        en: "The default RANGE frame includes both Mar 2 rows (its peers) and everything before: 120 + 80 + 90 + 110 = 400. With ROWS and North first, North's Mar 2 would be 290 and South's 400.",
      },
    },
  ],
};

export default runningLag;
