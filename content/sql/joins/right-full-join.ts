import type { Lesson } from "@/types/content";

const rightFullJoin: Lesson = {
  id: "right-full-join",
  title: { en: "RIGHT and FULL OUTER JOIN" },
  description: { en: "RIGHT JOIN and FULL OUTER JOIN in SQL: keep every row on the right, or every row on both sides. Step through each, then practice." },
  access: "free",
  minutes: 8,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## RIGHT JOIN: keep every row on the right",
          "",
          "RIGHT JOIN is the mirror of LEFT JOIN: it keeps **every row of the right table**, and fills the left columns with NULL when there is no match.",
          "",
          "```sql",
          "SELECT u.name, o.product",
          "FROM users u",
          "RIGHT JOIN orders o ON u.id = o.user_id;",
          "```",
          "",
          "Now order #105 survives. It points to user 7, who doesn't exist — an **orphan** row. RIGHT JOIN is a quick way to spot data like that.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Run **RIGHT JOIN** and watch it walk through the orders instead of the users. Then try **FULL OUTER JOIN** and notice its second pass at the end.",
      },
    },
    {
      type: "widget",
      widgetId: "join-visualizer",
      props: {
        types: ["right", "full"],
        initialType: "right",
        // Same query as the lesson: SELECT u.name, o.product … ON u.id = o.user_id.
        aliases: { left: "u", right: "o" },
        select: [
          { side: "left", column: "name" },
          { side: "right", column: "product" },
        ],
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does users RIGHT JOIN orders return?" },
      options: [{ en: "4" }, { en: "5" }, { en: "6" }, { en: "7" }],
      correctIndex: 1,
      explanation: {
        en: "Every order appears once: 4 orders that found their user, plus order #105 with NULL user columns. Dana is gone — she is on the left side, and has no orders.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## You rarely need RIGHT JOIN",
          "",
          "Any RIGHT JOIN can be written as a LEFT JOIN by swapping the tables:",
          "",
          "```sql",
          "SELECT u.name, o.product",
          "FROM orders o",
          "LEFT JOIN users u ON u.id = o.user_id;",
          "```",
          "",
          "Same rows. Most teams stick to LEFT JOIN, so a query always reads as *start from this table, then add details*.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Which query returns the same rows as users RIGHT JOIN orders?" },
      options: [
        { en: "orders LEFT JOIN users" },
        { en: "users LEFT JOIN orders" },
        { en: "users INNER JOIN orders" },
        { en: "orders INNER JOIN users" },
      ],
      correctIndex: 0,
      explanation: {
        en: "RIGHT JOIN keeps every order. Putting orders first and using LEFT JOIN keeps every order too. users LEFT JOIN orders would keep every user instead.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## FULL OUTER JOIN: keep everything",
          "",
          "FULL OUTER JOIN keeps **every row of both tables**. Matched rows are combined; Dana gets NULL order columns, order #105 gets NULL user columns.",
          "",
          "It is handy for comparing two lists — for example, which customers exist in the CRM but not in billing, and the other way round.",
          "",
          "Note: MySQL does not support FULL OUTER JOIN. There you combine a LEFT JOIN and a RIGHT JOIN with `UNION`. PostgreSQL, SQL Server and most other databases support it directly.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does users FULL OUTER JOIN orders return?" },
      options: [{ en: "4" }, { en: "5" }, { en: "6" }, { en: "9" }],
      correctIndex: 2,
      explanation: {
        en: "4 matched rows, plus Dana (no orders), plus order #105 (no user): 6 rows.",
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
        task: { en: "1. Every order with its customer's name, also orders whose user doesn't exist. Columns: name, product." },
        tables: ["users", "orders"],
        starter: "SELECT u.name, o.product\nFROM users u\n___ JOIN orders o ON u.id = o.user_id;",
        solution: "SELECT u.name, o.product\nFROM users u\nRIGHT JOIN orders o ON u.id = o.user_id;",
        hint: { en: "Here orders is the right table. Which JOIN keeps all of its rows?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Both data problems in one query: users without orders, and orders without a user. Columns: name, product." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, o.product\nFROM users u\nFULL OUTER JOIN orders o ON u.id = o.user_id\nWHERE u.id IS NULL OR o.id IS NULL;",
        hint: { en: "Keep every row of both tables first. Then keep only the rows where one side found no partner." },
      },
    },
  ],
};

export default rightFullJoin;
