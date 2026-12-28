import type { Lesson } from "@/types/content";

// Interview questions on JOIN + GROUP BY. Each task targets a classic trap:
// zeros that disappear, COUNT(*) vs COUNT(column), orphan rows, HAVING,
// self-joins and percentages.

const joinsGrouping: Lesson = {
  id: "joins-grouping",
  title: { en: "Interview: joins and grouping" },
  description: { en: "SQL interview questions on joins and grouping: totals per customer, customers without orders and shares, with the usual traps." },
  access: "free",
  minutes: 20,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## The questions behind most SQL interviews",
          "",
          "“Total per customer”, “customers without orders”, “share of users who bought something” — almost every analyst interview has one. They look easy. The trap is usually a row that silently disappears or gets counted twice.",
          "",
          "The data:",
          "",
          "- **users** — 1 Alice, 2 Bob, 3 Carol, 4 Dana.",
          "- **orders** — 101 Laptop 1200 and 102 Mouse 25 (user 1), 103 Keyboard 80 (user 2), 104 Monitor 300 (user 3), 105 Webcam 60 (user 7 — who doesn't exist).",
          "- **employees** — id, name, department, city, salary (click the table to see it).",
          "",
          "Tip: before you press **Check**, press **Run** and look at the rows. Does every user you expect appear? Exactly once?",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "1. How much has each user spent? Show every user — someone who never ordered spent 0. Columns: name, total." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, COALESCE(SUM(o.amount), 0) AS total\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name;",
        hint: { en: "An INNER JOIN drops Dana. A LEFT JOIN keeps her, but SUM over nothing is NULL, not 0 — COALESCE turns NULL into 0." },
        explanation: { en: "Group by u.id as well as u.name: two different users can share a name." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "2. How many orders has each user placed? Every user, zeros included. Columns: name, order_count." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, COUNT(o.id) AS order_count\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name;",
        hint: { en: "Try COUNT(*) first and look at Dana. After a LEFT JOIN her row exists — with NULLs in every orders column." },
        explanation: {
          en: "COUNT(*) counts rows, so Dana's NULL-filled row counts as 1. COUNT(o.id) counts non-NULL values, so she gets 0. This is one of the most common interview traps.",
        },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "3. Data quality check: orders that point at a user who doesn't exist. Columns: order id, product." },
        tables: ["users", "orders"],
        solution: "SELECT o.id, o.product\nFROM orders o\nLEFT JOIN users u ON u.id = o.user_id\nWHERE u.id IS NULL;",
        hint: { en: "The same anti-join as “users without orders”, turned around: start FROM orders and LEFT JOIN users." },
        explanation: { en: "NOT EXISTS (SELECT 1 FROM users u WHERE u.id = o.user_id) works too." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "4. Users who spent more than 500 in total. Columns: name, total." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, SUM(o.amount) AS total\nFROM users u\nJOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name\nHAVING SUM(o.amount) > 500;",
        hint: { en: "The condition is on a total, so it belongs in HAVING. WHERE amount > 500 would filter single orders instead." },
        explanation: { en: "With WHERE o.amount > 500 you'd still get Alice here — but only by luck: her Laptop alone is above 500. With different data the two queries disagree." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "5. Cities with more than 2 employees: the city, the number of employees and the highest salary there." },
        tables: ["employees"],
        solution: "SELECT city, COUNT(*) AS employees, MAX(salary) AS top_salary\nFROM employees\nGROUP BY city\nHAVING COUNT(*) > 2;",
        hint: { en: "Group by city, then keep only the groups whose COUNT(*) is above 2." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "6. Self-join: every pair of employees who work in the same city, each pair once. Columns: first name, second name (the one with the smaller id first)." },
        tables: ["employees"],
        solution: "SELECT a.name, b.name\nFROM employees a\nJOIN employees b ON a.city = b.city AND a.id < b.id;",
        hint: { en: "Join employees to itself with two aliases. a.city = b.city pairs people up; a.id < b.id removes “Alice–Alice” and keeps only one of “Alice–Carol” and “Carol–Alice”." },
        explanation: { en: "With a.id <> b.id you'd get every pair twice. The < trick is the standard way to list each pair once." },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "7. What percentage of users have placed at least one order? Return one number." },
        tables: ["users", "orders"],
        solution: "SELECT ROUND(100.0 * COUNT(DISTINCT o.user_id) / COUNT(DISTINCT u.id), 1) AS pct\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id;",
        hint: {
          en: "Count distinct buyers among real users — start FROM users. Counting user_ids in orders alone includes user 7. And watch out for integer division: 3 / 4 * 100 is 0, while 100.0 * 3 / 4 is 75.",
        },
        explanation: {
          en: "Three of four users ordered: 75. The LEFT JOIN from users ignores the orphan order, and DISTINCT stops Alice from counting twice.",
        },
      },
    },
    {
      type: "widget",
      widgetId: "sql-editor",
      props: {
        task: { en: "8. The average order amount of each user who has ordered, highest average first. Columns: name, avg_amount." },
        tables: ["users", "orders"],
        solution: "SELECT u.name, ROUND(AVG(o.amount), 2) AS avg_amount\nFROM users u\nJOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name\nORDER BY avg_amount DESC;",
        ordered: true,
        hint: { en: "Only users who ordered, so an INNER JOIN is fine. ORDER BY can use the alias of an aggregate." },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Traps to remember",
          "",
          "- **Zeros disappear** with an INNER JOIN. Use LEFT JOIN from the table whose rows must all appear.",
          "- **COUNT(*) counts rows**, COUNT(column) counts non-NULL values. After a LEFT JOIN that's the difference between 1 and 0.",
          "- **SUM of nothing is NULL** — wrap it in COALESCE(…, 0).",
          "- **Conditions on totals** go in HAVING.",
          "- **Percentages:** pick the right denominator, use DISTINCT, and multiply by 100.0.",
          "",
          "Next: subqueries and CTEs, interview style.",
        ].join("\n"),
      },
    },
  ],
};

export default joinsGrouping;
