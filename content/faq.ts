import type { FaqItem } from "@/types/content";

export const faq: FaqItem[] = [
  {
    id: "what",
    question: { en: "What is DataLearn?" },
    answer: {
      en: "A learning platform for the data field: SQL, Python, pandas, Power BI, statistics and data engineering. Every course combines short lessons, step-by-step visualizations that make hard topics easy to see, and hands-on practice. SQL comes first — the SQL Basics and JOINs modules are live today.",
    },
  },
  {
    id: "free",
    question: { en: "What is free?" },
    answer: {
      en: "The SQL Basics module (with practice tasks) and the JOINs module are free, with no sign-up. Your progress is saved in this browser.",
    },
  },
  {
    id: "install",
    question: { en: "Do I need to install anything?" },
    answer: { en: "No. Everything runs in your browser — no database, no setup." },
  },
  {
    id: "interviews",
    question: { en: "Is it good for interview prep?" },
    answer: {
      en: "JOINs come up in almost every data analyst interview, and seeing how they work row by row makes the tricky cases (missing matches, NULLs, duplicates) much easier to reason about. A dedicated SQL interview practice module with interview-style tasks is in the works.",
    },
  },
  {
    id: "pro",
    question: { en: "When will Pro launch?" },
    answer: {
      en: "There is no fixed date yet. Join the early-access list and you will hear first — and get the early-access price.",
    },
  },
  {
    id: "next",
    question: { en: "What's coming next?" },
    answer: {
      en: "GROUP BY and aggregation is next, then window functions, subqueries and CTEs, and SQL interview practice. After SQL: Python, pandas, Power BI and statistics. See the roadmap above.",
    },
  },
];
