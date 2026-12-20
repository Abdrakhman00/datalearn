import type { RoadmapItem } from "@/types/content";

// Upcoming SQL topics, in order. No dates: status only.
export const roadmap: RoadmapItem[] = [
  {
    id: "joins",
    title: { en: "JOINs" },
    description: { en: "INNER, LEFT, RIGHT and FULL OUTER JOIN step by step — plus duplicate rows and NULL keys." },
    status: "done",
  },
  {
    id: "basics",
    title: { en: "SQL Basics" },
    description: { en: "SELECT, WHERE, ORDER BY, LIMIT and NULL — visualized, with practice tasks." },
    status: "done",
  },
  {
    id: "group-by",
    title: { en: "GROUP BY & Aggregation" },
    description: { en: "Watch rows collapse into groups." },
    status: "next",
  },
  {
    id: "window-functions",
    title: { en: "Window Functions" },
    description: { en: "Rankings and running totals, frame by frame." },
    status: "later",
  },
  {
    id: "subqueries-ctes",
    title: { en: "Subqueries & CTEs" },
    description: { en: "Build big queries from small readable steps." },
    status: "later",
  },
  {
    id: "interview-practice",
    title: { en: "SQL Interview Practice" },
    description: { en: "Interview-style tasks with step-by-step checks." },
    status: "later",
  },
];
