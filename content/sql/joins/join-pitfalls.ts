import type { Lesson } from "@/types/content";

const joinPitfalls: Lesson = {
  id: "join-pitfalls",
  title: { en: "JOIN pitfalls: duplicates and NULL keys" },
  description: { en: "Two SQL JOIN traps: one-to-many joins that multiply rows, and NULL keys that never match. Learn to spot both before you trust a result." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## A JOIN can multiply rows",
          "",
          "One user can have many orders — a **one-to-many** relationship. After the join, each user appears once **per matching order**. Alice has two orders, so she is in the result twice.",
          "",
          "That matters the moment you count:",
          "",
          "```sql",
          "SELECT COUNT(*)",
          "FROM users u",
          "JOIN orders o ON u.id = o.user_id;",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "What does this COUNT(*) return?" },
      options: [
        { en: "3 — one per user who ordered" },
        { en: "4 — one per matching order" },
        { en: "5" },
        { en: "1" },
      ],
      correctIndex: 1,
      explanation: {
        en: "COUNT(*) counts result rows, and the join produced 4 rows (Alice twice, Bob, Carol). It counted orders, not users.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Count what you mean",
          "",
          "To count users who placed at least one order, count each user once:",
          "",
          "```sql",
          "SELECT COUNT(DISTINCT u.id)",
          "FROM users u",
          "JOIN orders o ON u.id = o.user_id;",
          "```",
          "",
          "The same trap hits SUM: if you join users with orders and then add up a column from `users` (say, a signup bonus), Alice's bonus is counted twice. When a number after a JOIN looks too big, check whether rows were multiplied.",
          "",
          "It gets worse with two one-to-many tables. Join a user with 2 orders **and** 3 payments on the user id, and you get 2 × 3 = 6 rows for that one user.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "What does COUNT(DISTINCT u.id) return for the same join?" },
      options: [{ en: "3" }, { en: "4" }, { en: "2" }, { en: "5" }],
      correctIndex: 0,
      explanation: {
        en: "The result rows belong to Alice, Alice, Bob and Carol. DISTINCT counts each user id once: 3.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## NULL keys never match",
          "",
          "Here is a different `orders` table. Order #106 was a guest checkout, so its `user_id` is **NULL**.",
          "",
          "```text",
          "orders",
          "id  | user_id | product",
          "101 | 1       | Laptop",
          "102 | 1       | Mouse",
          "103 | 2       | Keyboard",
          "106 | NULL    | Headphones",
          "```",
          "",
          "Remember from the NULL lesson: a comparison with NULL is never true — not even `NULL = NULL`. So a NULL key never matches anything. Switch to **Every comparison** to see each check, then try LEFT and FULL OUTER JOIN and find out where the headphones end up.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "join-visualizer",
      props: {
        types: ["inner", "left", "full"],
        right: {
          name: "orders",
          singular: "order",
          idColumn: "id",
          labelColumn: "product",
          columns: ["id", "user_id", "product"],
          rows: [
            { id: 101, user_id: 1, product: "Laptop" },
            { id: 102, user_id: 1, product: "Mouse" },
            { id: 103, user_id: 2, product: "Keyboard" },
            { id: 106, user_id: null, product: "Headphones" },
          ],
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Which JOIN keeps the Headphones order (user_id = NULL) in the result?" },
      options: [
        { en: "FULL OUTER JOIN" },
        { en: "INNER JOIN" },
        { en: "users LEFT JOIN orders" },
        { en: "None — rows with NULL keys are always removed" },
      ],
      correctIndex: 0,
      explanation: {
        en: "The NULL key matches no user, so INNER JOIN drops the order and users LEFT JOIN orders never keeps unmatched orders. FULL OUTER JOIN keeps unmatched rows from both sides, so the headphones appear with NULL user columns.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Before you trust a JOIN",
          "",
          "- **Count rows** before and after the join. More rows than expected means a one-to-many match.",
          "- **Pick the join on purpose**: INNER for matches only, LEFT to keep the main table complete.",
          "- **Look for NULL keys**: they never match, so those rows vanish from INNER JOINs without any warning.",
        ].join("\n"),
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
        task: { en: "1. How many different users have placed an order? Return one number." },
        tables: ["users", "orders"],
        starter: "SELECT COUNT(___)\nFROM users u\nINNER JOIN orders o ON u.id = o.user_id;",
        solution: "SELECT COUNT(DISTINCT u.id)\nFROM users u\nINNER JOIN orders o ON u.id = o.user_id;",
        hint: { en: "COUNT(*) counts rows, and Alice has two. Count each user once." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. How many users have at least one order above 100? Return one number." },
        tables: ["users", "orders"],
        solution: "SELECT COUNT(DISTINCT u.id)\nFROM users u\nINNER JOIN orders o ON u.id = o.user_id\nWHERE o.amount > 100;",
        hint: { en: "A user with two such orders must still count once." },
      },
    },
  ],
};

export default joinPitfalls;
