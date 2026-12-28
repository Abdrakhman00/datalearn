import type { Lesson } from "@/types/content";

const inNotIn: Lesson = {
  id: "in-not-in",
  title: { en: "IN and NOT IN — and the NULL trap" },
  description: { en: "Filter with SQL IN and NOT IN subqueries, and avoid the NULL trap that makes NOT IN return no rows at all. With a safe fix." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Which users have placed an order?",
          "",
          "Back to the users and orders from the JOINs module. A subquery doesn't have to return one value — it can return a **list**. Then you check membership with `IN`:",
          "",
          "```sql",
          "SELECT name",
          "FROM users",
          "WHERE id IN (",
          "  SELECT user_id",
          "  FROM orders",
          ");",
          "```",
          "",
          "The subquery runs first and returns every `user_id` in `orders`. Then each user is kept if their `id` is in that list.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "users",
        inner: "orders",
        query: { kind: "in", select: ["name"], column: "id", inner: { column: "user_id" } },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "Two details in that list:",
          "",
          "- **1 appears twice** (Alice has two orders). It doesn't matter — IN only asks *“is it in there?”*, so unlike a JOIN, duplicates never multiply rows.",
          "- **7 belongs to nobody.** It doesn't matter either: no user has id 7, so nothing matches it.",
          "",
          "## NOT IN: users without orders",
          "",
          "Flip it with `NOT IN` and you get the users whose id is **not** in the list — Dana:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "users",
        inner: "orders",
        query: { kind: "not-in", select: ["name"], column: "id", inner: { column: "user_id" } },
      },
    },
    {
      type: "quiz",
      question: { en: "Which users does WHERE id IN (SELECT user_id FROM orders WHERE amount > 100) return?" },
      options: [{ en: "Alice, Bob, Carol" }, { en: "Alice and Carol" }, { en: "Only Alice" }, { en: "Dana" }],
      correctIndex: 1,
      explanation: {
        en: "Orders above 100: Laptop (1200, user 1) and Monitor (300, user 3). The list is (1, 3), so Alice and Carol. Bob's only order is the 80 Keyboard.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## The NULL trap",
          "",
          "Now a guest places an order without an account: order #106 has `user_id` = **NULL**. Nothing about Dana changed — she still has no orders. Run the same NOT IN query again:",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "users",
        inner: "orders-with-null",
        query: { kind: "not-in", select: ["name"], column: "id", inner: { column: "user_id" } },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "**The result is empty.** Dana is gone too. Here is why. `4 NOT IN (1, 2, 3, 7, NULL)` means:",
          "",
          "```sql",
          "4 <> 1 AND 4 <> 2 AND 4 <> 3 AND 4 <> 7 AND 4 <> NULL",
          "```",
          "",
          "The first four are true, but `4 <> NULL` is **unknown** — any comparison with NULL is. And `true AND unknown` is unknown. WHERE keeps only rows that are *true*, so Dana is removed. The same happens to every user: one NULL in the list and NOT IN returns **nothing** — with no error and no warning.",
          "",
          "`IN` is not affected: if a value is in the list, one `=` is true and that is enough.",
          "",
          "## The fix",
          "",
          "Keep NULLs out of the list:",
          "",
          "```sql",
          "WHERE id NOT IN (",
          "  SELECT user_id FROM orders",
          "  WHERE user_id IS NOT NULL",
          ")",
          "```",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "subquery",
      props: {
        outer: "users",
        inner: "orders-with-null",
        query: {
          kind: "not-in",
          select: ["name"],
          column: "id",
          inner: { column: "user_id", where: { conditions: [{ column: "user_id", op: "IS NOT NULL", value: null }] } },
        },
      },
    },
    {
      type: "quiz",
      question: { en: "The list returned by a NOT IN subquery contains one NULL. How many rows can the outer query return?" },
      options: [
        { en: "All rows" },
        { en: "Only rows whose value is NULL" },
        { en: "None" },
        { en: "Rows that are not in the list, as usual" },
      ],
      correctIndex: 2,
      explanation: {
        en: "For every row, either its value is in the list (NOT IN is false) or the comparison with NULL makes it unknown. Neither is true, so WHERE keeps nothing.",
      },
    },
    {
      type: "quiz",
      question: { en: "Which change makes NOT IN safe when the subquery column can contain NULL?" },
      options: [
        { en: "Write NOT IN twice" },
        { en: "Add WHERE user_id IS NOT NULL inside the subquery" },
        { en: "Use IN instead of NOT IN" },
        { en: "Add DISTINCT to the subquery" },
      ],
      correctIndex: 1,
      explanation: {
        en: "Filtering NULLs out of the list removes the unknown comparison. DISTINCT only removes duplicates — one NULL still remains. In the next lesson you'll meet NOT EXISTS, which never has this problem.",
      },
    },
  ],
};

export default inNotIn;
