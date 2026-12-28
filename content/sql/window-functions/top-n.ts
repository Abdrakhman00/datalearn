import type { Lesson } from "@/types/content";

const topN: Lesson = {
  id: "top-n-per-group",
  title: { en: "Top N per group" },
  description: { en: "Top N per group, the classic SQL interview question: number rows per partition, keep the first ones, and handle ties correctly." },
  access: "free",
  minutes: 9,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## The most famous interview question",
          "",
          "*“Show the two highest-paid employees in each department.”* Some version of this — top 3 products per category, latest order per customer, best score per class — appears in almost every SQL interview.",
          "",
          "You already have both pieces:",
          "",
          "1. `ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC)` numbers the employees **inside each department**, highest salary first.",
          "2. Keep the rows where that number is 1 or 2.",
          "",
          "The catch: window functions don't exist yet when WHERE runs, so this is an error:",
          "",
          "```sql",
          "SELECT name, department, salary",
          "FROM employees",
          "WHERE ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) <= 2;  -- error",
          "```",
          "",
          "The fix is a CTE: compute the number first, as an ordinary column, then filter it.",
          "",
          "```sql",
          "WITH ranked AS (",
          "  SELECT name, department, salary,",
          "         ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC) AS rn",
          "  FROM employees",
          ")",
          "SELECT *",
          "FROM ranked",
          "WHERE rn <= 2;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Press **Play**. Step 1 numbers every department from 1. Step 2 reads the CTE and keeps only rn 1 and 2.",
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "employees",
        query: {
          select: ["name", "department", "salary"],
          functions: [{ fn: "ROW_NUMBER", as: "rn" }],
          partitionBy: "department",
          orderBy: [{ column: "salary", dir: "DESC" }],
          filter: { name: "ranked", where: { conditions: [{ column: "rn", op: "<=", value: 2 }] } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Marketing has only 2 people. How many rows does the query return in total?" },
      options: [{ en: "2" }, { en: "4" }, { en: "6" }, { en: "8" }],
      correctIndex: 2,
      explanation: {
        en: "Two per department: Engineering (Dana, Alice), Sales (Hana, Erik) and Marketing (Carol, Gani — the whole department). A department with fewer than N rows simply returns all of them.",
      },
    },
    {
      type: "quiz",
      question: { en: "How do you change the query to get only the highest-paid employee in each department?" },
      options: [
        { en: "WHERE rn = 1" },
        { en: "WHERE rn <= 1 AND rn >= 2" },
        { en: "Remove PARTITION BY" },
        { en: "ORDER BY salary instead of ORDER BY salary DESC" },
      ],
      correctIndex: 0,
      explanation: {
        en: "rn = 1 is the top row of each partition: Dana, Hana and Carol. Removing PARTITION BY would number the whole company, so rn = 1 would be only Dana. ORDER BY salary would find the lowest-paid instead.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Ties: which ranking function?",
          "",
          "*Top 3 students per class* — but in class A, Chen and Gleb both scored 85, in third place. What should happen?",
          "",
          "- **ROW_NUMBER** returns exactly 3 per class and drops one of them — which one is not guaranteed.",
          "- **RANK** keeps both: they share rank 3. Class A returns 4 rows.",
          "- **DENSE_RANK** keeps both too, and would also keep the *next* score as rank 4 if you asked for top 4 distinct scores.",
          "",
          "There is no single right answer — it depends on the question. In an interview, **say which one you chose and why**. Here is RANK:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "scores",
        query: {
          select: ["student", "class", "score"],
          functions: [{ fn: "RANK", as: "rnk" }],
          partitionBy: "class",
          orderBy: [{ column: "score", dir: "DESC" }],
          filter: { name: "ranked", where: { conditions: [{ column: "rnk", op: "<=", value: 3 }] } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Same query, but with ROW_NUMBER instead of RANK. How many rows does it return?" },
      options: [{ en: "6 — exactly 3 per class" }, { en: "7, like RANK" }, { en: "8" }, { en: "4" }],
      correctIndex: 0,
      explanation: {
        en: "ROW_NUMBER never repeats a number, so each class has exactly one row with 1, 2 and 3. In class A only one of Chen and Gleb gets 3 — the other gets 4 and is filtered out.",
      },
    },
    {
      type: "quiz",
      question: { en: "“Latest order per customer” — which window do you need?" },
      options: [
        { en: "ROW_NUMBER() OVER (ORDER BY order_date DESC), then rn = 1" },
        { en: "ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC), then rn = 1" },
        { en: "ROW_NUMBER() OVER (PARTITION BY order_date ORDER BY customer_id), then rn = 1" },
        { en: "MAX(order_date) with WHERE" },
      ],
      correctIndex: 1,
      explanation: {
        en: "“Per customer” → PARTITION BY customer_id. “Latest” → ORDER BY order_date DESC, so the newest order is number 1. Without PARTITION BY you'd get only the single latest order in the whole table.",
      },
    },
  ],
};

export default topN;
