import type { FaqItem } from "@/types/content";

export const faq: FaqItem[] = [
  {
    id: "what",
    question: { en: "What is DataLearn?" },
    answer: {
      en: "A learning platform for the data field: SQL, Python, pandas, Power BI, statistics and data engineering. Every course combines short lessons, step-by-step visualizations that make hard topics easy to see, and hands-on practice. SQL comes first — the full SQL course is live today: Basics, JOINs, GROUP BY, Subqueries & CTEs, Window Functions and Interview Practice.",
    },
  },
  {
    id: "free",
    question: { en: "What is free?" },
    answer: {
      en: "The full SQL course is free — all six modules, from Basics to Interview Practice. SQL Basics and the first two JOINs lessons open right away. For every other lesson, enter your email once (no password) and the whole course unlocks in this browser. Your progress is saved in this browser, or in your account if you sign in.",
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
      en: "JOINs come up in almost every data analyst interview, and seeing how they work row by row makes the tricky cases (missing matches, NULLs, duplicates) much easier to reason about. The Interview Practice module then has you write real SQL for interview-style questions and checks every answer.",
    },
  },
  {
    id: "pro",
    question: { en: "When will Pro launch?" },
    answer: {
      en: "There is no fixed date yet. Pro is for the courses that come after SQL. Join the early-access list and you will hear first — and get the early-access price.",
    },
  },
  {
    id: "next",
    question: { en: "What's coming next?" },
    answer: {
      en: "The SQL course is complete. Next: Python, pandas, Power BI and statistics. See the roadmap above.",
    },
  },
];
