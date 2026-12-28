import type { Lesson, Step } from "@/types/content";

const task = (en: string, props: Record<string, unknown>): Step => ({
  type: "widget",
  widgetId: "join-practice",
  props: { task: { en }, ...props },
});

const joinsPractice: Lesson = {
  id: "practice",
  title: { en: "Practice: JOINs" },
  description: { en: "Practice SQL JOINs: predict which rows INNER, LEFT, RIGHT and FULL JOIN return on two datasets, then write JOIN queries that get checked." },
  access: "free",
  minutes: 15,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## How this practice works",
          "",
          "Each task shows a JOIN query, the two tables, and every row that *could* appear in a result. Tick the rows you expect, then press **Check**.",
          "",
          "- ✓ in the result — you got it",
          "- ! in the result — you missed it",
          "- ✗ not in the result — a wrong pick",
          "",
          "Stuck? Check anyway, then press **Watch it run** to see the JOIN step by step.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: { en: "## Warm-up: users and orders" },
    },
    task("Who bought what? Pick the rows INNER JOIN returns.", { type: "inner" }),
    task("Now every user stays. Pick the rows LEFT JOIN returns.", { type: "left" }),
    task("This time every order stays. Pick the rows RIGHT JOIN returns.", { type: "right" }),
    task("Find users who never placed an order. Which rows survive the WHERE?", {
      type: "left",
      whereNull: "right",
    }),
    {
      type: "text",
      body: {
        en: [
          "## New data: employees and departments",
          "",
          "Watch out: Emil has no department yet (`dept_id` is NULL), Farah's department 50 no longer exists, and nobody works in Legal.",
        ].join("\n"),
      },
    },
    task("List employees with their department. Pick the rows INNER JOIN returns.", {
      type: "inner",
      dataset: "employees-departments",
    }),
    task("HR wants every employee, even without a valid department. Pick the rows LEFT JOIN returns.", {
      type: "left",
      dataset: "employees-departments",
    }),
    task("Find departments with no employees. Which rows survive the WHERE?", {
      type: "right",
      whereNull: "left",
      dataset: "employees-departments",
    }),
    task("A full audit: keep everything from both tables. Pick the rows FULL OUTER JOIN returns.", {
      type: "full",
      dataset: "employees-departments",
    }),
    {
      type: "quiz",
      question: {
        en: "You need a report of all departments with their head count — including departments with nobody in them. Which query is the right start?",
      },
      options: [
        { en: "FROM departments d LEFT JOIN employees e ON e.dept_id = d.id" },
        { en: "FROM departments d INNER JOIN employees e ON e.dept_id = d.id" },
        { en: "FROM employees e LEFT JOIN departments d ON e.dept_id = d.id" },
        { en: "FROM employees e INNER JOIN departments d ON e.dept_id = d.id" },
      ],
      correctIndex: 0,
      explanation: {
        en: "Start from departments and LEFT JOIN employees: every department stays, Legal included (with NULL employee columns). Then COUNT(e.id) gives 0 for Legal — COUNT of a column skips NULLs.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Now write the JOINs yourself",
          "",
          "Two tasks in the editor. In the editor, `orders` also has an `amount` column. Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Orders whose user doesn't exist: order id and product." },
        tables: ["users", "orders"],
        starter: "SELECT o.id, o.product\nFROM orders o\nLEFT JOIN users u ON u.id = o.user_id\nWHERE ___;",
        solution: "SELECT o.id, o.product\nFROM orders o\nLEFT JOIN users u ON u.id = o.user_id\nWHERE u.id IS NULL;",
        hint: { en: "After the LEFT JOIN, an order without a user has NULL in every users column." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. The 2 biggest orders that belong to a real user: name, product and amount, biggest first." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, o.product, o.amount\nFROM orders o\nINNER JOIN users u ON u.id = o.user_id\nORDER BY o.amount DESC\nLIMIT 2;",
        ordered: true,
        hint: { en: "Join first, so orders without a user drop out. Then sort and cut." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Module complete",
          "",
          "You can now pick the right JOIN on purpose, find rows without a match, and spot duplicated rows and NULL keys before they break a report.",
          "",
          "Next up: **GROUP BY and aggregates** — counting and summing per group, the other half of almost every analytics question.",
        ].join("\n"),
      },
    },
  ],
};

export default joinsPractice;
