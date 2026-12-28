import type { Lesson } from "@/types/content";

const groupByJoin: Lesson = {
  id: "group-by-join",
  title: { en: "GROUP BY with JOIN: counting per customer" },
  description: { en: "Count orders per customer with JOIN and GROUP BY, without losing customers who have zero orders. A common analytics and interview question." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## How many orders does each customer have?",
          "",
          "This is one of the most common questions in analytics — and in interviews. The names live in `users`, the orders in `orders`. So you JOIN first, then GROUP BY:",
          "",
          "```sql",
          "SELECT users.name, COUNT(*), SUM(orders.amount)",
          "FROM users",
          "INNER JOIN orders ON orders.user_id = users.id",
          "GROUP BY users.name;",
          "```",
          "",
          "Remember the order: **FROM runs first**, and the JOIN is part of FROM. GROUP BY never sees the two original tables — it sees the **rows the JOIN produced**. These are the same users and orders as in the JOINs module, now with an amount per order.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        dataset: "users-orders-inner",
        query: {
          groupBy: "users.name",
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "SUM", column: "orders.amount" },
          ],
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Someone is missing",
          "",
          "Alice, Bob and Carol are there. **Dana is not.** She has no orders, and INNER JOIN drops rows without a match — so she never reached GROUP BY.",
          "",
          "If the question is *“orders per customer”*, a customer with 0 orders is an important answer. To keep her, use **LEFT JOIN**: Dana stays as one row with NULLs on the orders side.",
          "",
          "Now compare `COUNT(*)` with `COUNT(orders.id)` for Dana:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "group-by",
      props: {
        dataset: "users-orders-left",
        query: {
          groupBy: "users.name",
          aggregates: [
            { fn: "COUNT", column: "*" },
            { fn: "COUNT", column: "orders.id" },
          ],
        },
        controls: ["aggregate"],
      },
    },
    {
      type: "quiz",
      question: { en: "After LEFT JOIN, why does COUNT(*) say Dana has 1 order?" },
      options: [
        { en: "Dana really has one order" },
        { en: "COUNT(*) counts rows, and LEFT JOIN kept one row for Dana — full of NULLs" },
        { en: "LEFT JOIN duplicates users without orders" },
        { en: "COUNT(*) treats NULL as 1" },
      ],
      correctIndex: 1,
      explanation: {
        en: "COUNT(*) counts rows, whatever is in them. Dana's row exists (that's the point of LEFT JOIN), so COUNT(*) is 1. COUNT(orders.id) counts only non-NULL order ids, so it correctly says 0.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The rule",
          "",
          "With LEFT JOIN, **count a column from the right table** — ideally its id — not `*`:",
          "",
          "```sql",
          "SELECT users.name, COUNT(orders.id) AS order_count",
          "FROM users",
          "LEFT JOIN orders ON orders.user_id = users.id",
          "GROUP BY users.name;",
          "```",
          "",
          "## Try it yourself",
          "",
          "In the widget above, set **Aggregate 2** to `SUM(orders.amount)`. Dana's total is **NULL**, not 0 — SUM has no values to add up. In a report you usually want 0, so wrap it: `COALESCE(SUM(orders.amount), 0)` turns NULL into 0.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Which query lists every user with their number of orders, showing 0 for users without orders?" },
      options: [
        { en: "INNER JOIN … COUNT(*)" },
        { en: "INNER JOIN … COUNT(orders.id)" },
        { en: "LEFT JOIN … COUNT(*)" },
        { en: "LEFT JOIN … COUNT(orders.id)" },
      ],
      correctIndex: 3,
      explanation: {
        en: "LEFT JOIN keeps users without orders, and COUNT(orders.id) skips their NULL order id, giving 0. INNER JOIN drops them entirely; LEFT JOIN with COUNT(*) shows 1 instead of 0.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## One more habit",
          "",
          "Two different customers can share a name. If you group by `users.name` alone, two Alices would merge into one group. In real work, group by the **id** and add the name next to it:",
          "",
          "```sql",
          "GROUP BY users.id, users.name",
          "```",
          "",
          "You can group by several columns: a group is then one distinct *combination* of their values.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Users Alice (id 1) and Alice (id 5) both have orders. What does GROUP BY users.name return for them?" },
      options: [
        { en: "Two rows, one per Alice" },
        { en: "One row that mixes both Alices' orders" },
        { en: "An error" },
        { en: "Nothing — duplicates are skipped" },
      ],
      correctIndex: 1,
      explanation: {
        en: "GROUP BY only looks at the grouping column. Both rows have name = 'Alice', so they land in the same group. GROUP BY users.id, users.name keeps them apart.",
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
        task: { en: "1. How many orders has each user placed? Users without orders show 0. Columns: name, orders." },
        tables: ["users", "orders"],
        starter: "SELECT u.name, COUNT(___) AS orders\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name;",
        solution: "SELECT u.name, COUNT(o.id) AS orders\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name;",
        hint: { en: "COUNT(*) would give Dana 1. Count a column from orders instead." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. Users who have placed more than one order. Columns: name, orders." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, COUNT(o.id) AS orders\nFROM users u\nINNER JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name\nHAVING COUNT(o.id) > 1;",
        hint: { en: "Join, make one group per user, then filter the groups." },
      },
    },
  ],
};

export default groupByJoin;
