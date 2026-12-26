import type { RoadmapItem } from "@/types/content";

// Upcoming SQL topics, in order. No dates: status only.
export const roadmap: RoadmapItem[] = [
  {
    id: "basics",
    title: { en: "SQL Basics" },
    description: { en: "SELECT, WHERE, ORDER BY, LIMIT and NULL — visualized, with practice tasks." },
    status: "done",
  },
  {
    id: "joins",
    title: { en: "JOINs" },
    description: { en: "INNER, LEFT, RIGHT and FULL OUTER JOIN step by step — plus duplicate rows and NULL keys." },
    status: "done",
  },
  {
    id: "group-by",
    title: { en: "GROUP BY & Aggregation" },
    description: { en: "COUNT, SUM, AVG, GROUP BY and HAVING — watch rows collapse into groups." },
    status: "done",
  },
  {
    id: "subqueries-ctes",
    title: { en: "Subqueries & CTEs" },
    description: { en: "Subqueries, EXISTS and WITH — build big queries from small readable steps." },
    status: "done",
  },
  {
    id: "window-functions",
    title: { en: "Window Functions" },
    description: { en: "Rankings, top N per group and running totals — without losing rows." },
    status: "done",
  },
  {
    id: "interview-practice",
    title: { en: "SQL Interview Practice" },
    description: { en: "Write real SQL in the browser and get it checked, interview style." },
    status: "done",
  },
];
