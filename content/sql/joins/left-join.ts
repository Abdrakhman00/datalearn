import type { Lesson } from "@/types/content";

const leftJoin: Lesson = {
  id: "left-join",
  title: { en: "LEFT JOIN: keep every row on the left" },
  description: { en: "SQL LEFT JOIN keeps every row of the left table. Find rows without a match with IS NULL, and see how WHERE can undo a LEFT JOIN." },
  access: "free",
  minutes: 9,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Keep everyone, matched or not",
          "",
          "INNER JOIN drops Dana because she has no orders. Often that is exactly the wrong answer: *list all users with their orders* should still list Dana.",
          "",
          "```sql",
          "SELECT u.name, o.product",
          "FROM users u",
          "LEFT JOIN orders o ON u.id = o.user_id;",
          "```",
          "",
          "**LEFT JOIN keeps every row of the left table** — the one after `FROM`. When a row has no match, it stays in the result and the columns from the right table are filled with **NULL**.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Run **LEFT JOIN** and watch Dana. Then switch to **INNER JOIN** and compare the two results.",
      },
    },
    {
      type: "widget",
      widgetId: "join-visualizer",
      props: {
        types: ["left", "inner"],
        initialType: "left",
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
      question: { en: "How many rows does users LEFT JOIN orders return?" },
      options: [{ en: "4" }, { en: "5" }, { en: "6" }, { en: "8" }],
      correctIndex: 1,
      explanation: {
        en: "The 4 matched rows from INNER JOIN, plus Dana with NULL order columns: 5. Order #105 is still missing — it is on the right side, and LEFT JOIN only protects the left table.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Which table is \"left\"?",
          "",
          "The left table is the one written first, after `FROM`. Swap the tables and you get a different question:",
          "",
          "- `FROM users LEFT JOIN orders` — every user, with orders if any.",
          "- `FROM orders LEFT JOIN users` — every order, with its user if any (order #105 stays, Dana disappears).",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Find rows with no match",
          "",
          "A classic interview task: *find users who never placed an order.* LEFT JOIN, then keep only the rows where the right side is NULL:",
          "",
          "```sql",
          "SELECT u.name",
          "FROM users u",
          "LEFT JOIN orders o ON u.id = o.user_id",
          "WHERE o.id IS NULL;",
          "```",
          "",
          "Check `o.id` — the primary key of orders. A real order always has an id, so a NULL there can only mean *no matching order was found*.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "What does the \"users who never ordered\" query above return?" },
      options: [{ en: "Dana" }, { en: "Dana and the Webcam order" }, { en: "Nothing" }, { en: "Every user" }],
      correctIndex: 0,
      explanation: {
        en: "After the LEFT JOIN only Dana's row has o.id = NULL, so WHERE keeps just her. The Webcam order is not a user, and it was never in this result.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Careful: WHERE can undo a LEFT JOIN",
          "",
          "Say you want every user, with their laptop orders if they have any:",
          "",
          "```sql",
          "SELECT u.name, o.product",
          "FROM users u",
          "LEFT JOIN orders o ON u.id = o.user_id",
          "WHERE o.product = 'Laptop';",
          "```",
          "",
          "WHERE runs **after** the join. For Bob, Carol and Dana `o.product` is `'Keyboard'`, `'Monitor'` or NULL — never `'Laptop'` — so WHERE removes them. The LEFT JOIN kept them, and WHERE threw them away.",
          "",
          "To filter the right table but keep every left row, put the condition in **ON**:",
          "",
          "```sql",
          "LEFT JOIN orders o ON u.id = o.user_id AND o.product = 'Laptop'",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does the query with WHERE o.product = 'Laptop' return?" },
      options: [{ en: "1" }, { en: "4" }, { en: "5" }, { en: "0" }],
      correctIndex: 0,
      explanation: {
        en: "Only Alice's Laptop row survives WHERE. With the condition moved into ON you get 4 rows: Alice with her Laptop, and Bob, Carol and Dana with NULL.",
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
        task: { en: "1. Every user with their products, users without orders too. Columns: name, product." },
        tables: ["users", "orders"],
        starter: "SELECT u.name, o.product\nFROM users u\n___ JOIN orders o ON u.id = o.user_id;",
        solution: "SELECT u.name, o.product\nFROM users u\nLEFT JOIN orders o ON u.id = o.user_id;",
        hint: { en: "Which JOIN keeps every row of the table after FROM?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Every user, with only their orders above 100. A user without such an order still appears once, with NULL. Columns: name, product." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, o.product\nFROM users u\nLEFT JOIN orders o ON u.id = o.user_id AND o.amount > 100;",
        hint: { en: "A condition in WHERE would remove the users without such an order. Where else can it go?" },
      },
    },
  ],
};

export default leftJoin;
