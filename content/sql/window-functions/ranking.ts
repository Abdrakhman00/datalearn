import type { Lesson } from "@/types/content";

const ranking: Lesson = {
  id: "ranking",
  title: { en: "Ranking: ROW_NUMBER, RANK and DENSE_RANK" },
  description: { en: "Number and rank rows in SQL with ROW_NUMBER, RANK and DENSE_RANK. See how each handles ties, and rank inside groups." },
  access: "free",
  minutes: 10,
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Number the rows",
          "",
          "Some window functions don't aggregate anything — they **rank**. The simplest is `ROW_NUMBER()`: 1, 2, 3 … in the order you choose with `ORDER BY` inside OVER:",
          "",
          "```sql",
          "SELECT name, salary,",
          "       ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn",
          "FROM employees;",
          "```",
          "",
          "The ORDER BY inside OVER decides the numbering. It is separate from the ORDER BY at the end of a query, which only sorts the output.",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "employees",
        query: {
          select: ["name", "salary"],
          functions: [{ fn: "ROW_NUMBER", as: "rn" }],
          orderBy: [{ column: "salary", dir: "DESC" }],
        },
      },
    },
    {
      type: "quiz",
      question: { en: "Which ORDER BY inside OVER gives the lowest salary rn = 1?" },
      options: [{ en: "ORDER BY salary DESC" }, { en: "ORDER BY salary" }, { en: "ORDER BY name" }, { en: "PARTITION BY salary" }],
      correctIndex: 1,
      explanation: {
        en: "ORDER BY salary (ascending is the default) puts Gani's 3900 first, so Gani gets rn = 1. DESC would give 1 to Dana's 7500.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Ties: three ways to rank",
          "",
          "Employees have no equal salaries, so numbering is easy. Exam scores do have ties. Here are the three ranking functions side by side on a `scores` table:",
          "",
          "```sql",
          "SELECT student, score,",
          "       ROW_NUMBER() OVER (ORDER BY score DESC) AS row_number,",
          "       RANK()       OVER (ORDER BY score DESC) AS rank,",
          "       DENSE_RANK() OVER (ORDER BY score DESC) AS dense_rank",
          "FROM scores;",
          "```",
          "",
          "Watch what happens at Ben and Emil (both 88) and at Chen, Farah and Gleb (all 85).",
        ].join("\n"),
      },
    },
    {
      type: "widget",
      widgetId: "window",
      props: {
        dataset: "scores",
        query: {
          select: ["student", "score"],
          functions: [
            { fn: "ROW_NUMBER", as: "row_number" },
            { fn: "RANK", as: "rank" },
            { fn: "DENSE_RANK", as: "dense_rank" },
          ],
          orderBy: [{ column: "score", dir: "DESC" }],
        },
      },
    },
    {
      type: "text",
      body: {
        en: [
          "- **ROW_NUMBER** — always 1, 2, 3, … with no repeats. Tied rows still get different numbers, and **which one comes first is not guaranteed**: the database may give Ben 3 today and 4 tomorrow. Add a tiebreaker to make it stable: `ORDER BY score DESC, student`.",
          "- **RANK** — tied rows share a number, then it **skips**: 1, 2, 3, 3, **5**. Like a sports table: two players in third place, nobody in fourth.",
          "- **DENSE_RANK** — tied rows share a number, **no gaps**: 1, 2, 3, 3, **4**. It counts distinct values.",
        ].join("\n"),
      },
    },
    {
      type: "quiz",
      question: { en: "Scores, highest first: 100, 90, 90, 80. What do RANK and DENSE_RANK give the 80?" },
      options: [{ en: "RANK 4, DENSE_RANK 3" }, { en: "RANK 3, DENSE_RANK 3" }, { en: "RANK 4, DENSE_RANK 4" }, { en: "RANK 3, DENSE_RANK 4" }],
      correctIndex: 0,
      explanation: {
        en: "Three rows are ahead of the 80, so RANK = 4 (the two 90s both have rank 2, and rank 3 is skipped). There are three distinct values up to it — 100, 90, 80 — so DENSE_RANK = 3.",
      },
    },
    {
      type: "text",
      body: {
        en: [
          "## Ranking inside groups",
          "",
          "Combine PARTITION BY and ORDER BY to rank **within** each group. Each class gets its own ranking that starts at 1:",
          "",
          "```sql",
          "SELECT student, class, score,",
          "       RANK() OVER (PARTITION BY class ORDER BY score DESC) AS class_rank",
          "FROM scores;",
          "```",
          "",
          "(The visualizer shows rows in window order. In a real database, add an ORDER BY at the end of the query if you need the output sorted.)",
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
          functions: [{ fn: "RANK", as: "class_rank" }],
          partitionBy: "class",
          orderBy: [{ column: "score", dir: "DESC" }],
        },
      },
    },
    {
      type: "quiz",
      question: { en: "In that result, how many students have class_rank = 1?" },
      options: [{ en: "1 — only Dina, the top score overall" }, { en: "2 — one per class" }, { en: "3" }, { en: "8" }],
      correctIndex: 1,
      explanation: {
        en: "PARTITION BY class restarts the ranking in every class: Aru (92) is first in A, Dina (95) is first in B. Gleb and Chen share rank 3 in class A.",
      },
    },
    {
      type: "quiz",
      question: {
        en: "Interview classic: “find the second-highest salary” — and two people may share the highest. Which function gives the right row rank 2?",
      },
      options: [{ en: "ROW_NUMBER" }, { en: "RANK" }, { en: "DENSE_RANK" }, { en: "COUNT" }],
      correctIndex: 2,
      explanation: {
        en: "With salaries 9000, 9000, 8000: ROW_NUMBER gives the second 9000 number 2 (wrong salary). RANK gives 1, 1, 3 — nobody has rank 2. DENSE_RANK gives 1, 1, 2, so the 8000 is rank 2 — the second-highest salary.",
      },
    },
  ],
};

export default ranking;
