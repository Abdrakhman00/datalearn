import type { Lesson } from "@/types/content";

const joinBasics: Lesson = {
  id: "join-basics",
  title: { en: "INNER JOIN: only the matches" },
  description: { en: "How SQL INNER JOIN matches rows from two tables by a key. Watch every pair get compared, see which rows are kept, then write a JOIN yourself." },
  access: "free",
  minutes: 8,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Why JOIN exists",
          "",
          "Real databases split data across several tables, so nothing is stored twice. A `users` table holds people. An `orders` table holds what they bought, and each order has a `user_id` that points back to a person.",
          "",
          "```text",
          "users            orders",
          "id | name        id  | user_id | product",
          "1  | Alice       101 | 1       | Laptop",
          "2  | Bob         102 | 1       | Mouse",
          "3  | Carol       103 | 2       | Keyboard",
          "4  | Dana        104 | 3       | Monitor",
          "                 105 | 7       | Webcam",
          "```",
          "",
          "`users.id` is the **primary key**: it identifies each user. `orders.user_id` is a **foreign key**: it stores which user an order belongs to. To answer *who bought what?* you need both tables at once — that is what a **JOIN** does.",
          "",
          "Look at order #105: it points to user 7, who does not exist. In a real database, a **foreign key constraint** would normally block this row. Our practice table has no constraint, so you can see what a JOIN does with bad data.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Reading a JOIN",
          "",
          "```sql",
          "SELECT u.name, o.product",
          "FROM users u",
          "INNER JOIN orders o ON u.id = o.user_id;",
          "```",
          "",
          "- `FROM users u` — start from `users` and give it a short name, an **alias**, `u`.",
          "- `INNER JOIN orders o` — bring in `orders` as `o`.",
          "- `ON u.id = o.user_id` — the **join condition**: which rows belong together.",
          "",
          "Aliases are optional, but almost every real query uses them: `u.name` is shorter than `users.name` and makes clear which table a column comes from.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Watch INNER JOIN work",
          "",
          "Press **Play**. JOIN takes each user and looks for orders whose user_id equals this user's id. Read the explanation at every step — and keep an eye on Dana and on order #105.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "join-visualizer",
      props: {
        types: ["inner"],
        // Same query as the lesson: SELECT u.name, o.product … ON u.id = o.user_id.
        aliases: { left: "u", right: "o" },
        select: [
          { side: "left", column: "name" },
          { side: "right", column: "product" },
        ],
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## What INNER JOIN keeps",
          "",
          "**INNER JOIN keeps only pairs that match.** A row with no partner on the other side disappears from the result:",
          "",
          "- Dana has no orders, so she is not in the result.",
          "- Order #105 points to user 7, who doesn't exist, so it is not in the result either.",
          "- Alice has two orders, so she appears **twice** — one result row per match.",
          "",
          "Plain `JOIN` means exactly the same as `INNER JOIN`.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "How many rows does the INNER JOIN of users and orders return?" },
      options: [{ en: "4" }, { en: "5" }, { en: "6" }, { en: "9" }],
      correctIndex: 0,
      explanation: {
        en: "Alice matches 2 orders, Bob 1 and Carol 1: 4 rows. Dana has no orders and order #105 has no user, so INNER JOIN leaves both out.",
      },
    },
    {
      type: "quiz",
      question: { en: "Why is Dana missing from the INNER JOIN result?" },
      options: [
        { en: "She has no orders, and INNER JOIN keeps only rows that match on both sides" },
        { en: "Her id is too big" },
        { en: "INNER JOIN only returns the first 3 users" },
        { en: "Her name is NULL" },
      ],
      correctIndex: 0,
      explanation: {
        en: "No order has user_id = 4, so Dana has no partner. INNER JOIN drops rows without a partner. In the next lesson, LEFT JOIN keeps her.",
      },
    },
    {
      type: "quiz",
      question: { en: "Which join condition answers \"who bought what?\"" },
      options: [
        { en: "ON u.id = o.user_id" },
        { en: "ON u.id = o.id" },
        { en: "ON u.name = o.product" },
        { en: "No ON is needed" },
      ],
      correctIndex: 0,
      explanation: {
        en: "An order belongs to the user whose id equals its user_id. ON u.id = o.id would still run, but it compares a user id with an order id — the result would be silently wrong.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Write it yourself",
          "",
          "In the editor, `orders` also has an `amount` column. Fill the gap `___` in the first query. The second one starts empty.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. Who bought what? Columns: name, product." },
        tables: ["users", "orders"],
        starter: "SELECT u.name, o.product\nFROM users u\nINNER JOIN orders o ON u.id = ___;",
        solution: "SELECT u.name, o.product\nFROM users u\nINNER JOIN orders o ON u.id = o.user_id;",
        hint: { en: "Which column of orders points back to a user?" },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Orders above 100, with the customer's name. Columns: name, product, amount." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, o.product, o.amount\nFROM users u\nINNER JOIN orders o ON u.id = o.user_id\nWHERE o.amount > 100;",
        hint: { en: "JOIN the two tables first, then filter the rows with WHERE." },
      },
    },
  ],
};

export default joinBasics;
