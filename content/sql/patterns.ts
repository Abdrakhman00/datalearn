import type { PatternItem } from "@/types/content";

export const queryPatterns: PatternItem[] = [
  {
    id: "combine-tables",
    title: { en: "Combine related tables" },
    description: { en: "INNER, LEFT, RIGHT and FULL JOIN — and when each one keeps a row." },
    status: "live",
  },
  {
    id: "anti-join",
    title: { en: "Find rows without a match" },
    description: { en: "LEFT JOIN … WHERE key IS NULL, e.g. users who never ordered." },
    status: "soon",
  },
  {
    id: "aggregate",
    title: { en: "Summarize per group" },
    description: { en: "GROUP BY with COUNT, SUM and AVG, filtered with HAVING." },
    status: "soon",
  },
  {
    id: "top-n",
    title: { en: "Top N per group" },
    description: { en: "ROW_NUMBER() over a partition, then keep the first rows." },
    status: "soon",
  },
  {
    id: "running-total",
    title: { en: "Running totals" },
    description: { en: "SUM() OVER (ORDER BY …) without collapsing rows." },
    status: "soon",
  },
];

export const interviewTaskTypes: PatternItem[] = [
  {
    id: "no-orders",
    title: { en: "Customers without orders" },
    description: { en: "A classic anti-join question." },
    status: "soon",
  },
  {
    id: "second-highest",
    title: { en: "Second highest value" },
    description: { en: "Ties, NULLs and the empty case." },
    status: "soon",
  },
  {
    id: "top-per-category",
    title: { en: "Top product per category" },
    description: { en: "Window functions versus subqueries." },
    status: "soon",
  },
  {
    id: "growth",
    title: { en: "Month-over-month growth" },
    description: { en: "Compare a row with the previous period." },
    status: "soon",
  },
  {
    id: "streaks",
    title: { en: "Consecutive days" },
    description: { en: "Find streaks and gaps in activity." },
    status: "soon",
  },
];
