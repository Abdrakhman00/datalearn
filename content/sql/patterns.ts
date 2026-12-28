import type { PatternItem } from "@/types/content";

export const queryPatterns: PatternItem[] = [
  {
    id: "combine-tables",
    title: { en: "Combine related tables" },
    description: { en: "INNER, LEFT, RIGHT and FULL JOIN — and when each one keeps a row." },
    status: "live",
    lesson: { track: "sql", module: "joins", lesson: "join-basics" },
  },
  {
    id: "anti-join",
    title: { en: "Find rows without a match" },
    description: { en: "LEFT JOIN … WHERE key IS NULL, e.g. users who never ordered." },
    status: "live",
    lesson: { track: "sql", module: "joins", lesson: "left-join" },
  },
  {
    id: "aggregate",
    title: { en: "Summarize per group" },
    description: { en: "GROUP BY with COUNT, SUM and AVG, filtered with HAVING." },
    status: "live",
    lesson: { track: "sql", module: "group-by", lesson: "group-by" },
  },
  {
    id: "top-n",
    title: { en: "Top N per group" },
    description: { en: "ROW_NUMBER() over a partition, then keep the first rows." },
    status: "live",
    lesson: { track: "sql", module: "window-functions", lesson: "top-n-per-group" },
  },
  {
    id: "running-total",
    title: { en: "Running totals" },
    description: { en: "SUM() OVER (ORDER BY …) without collapsing rows." },
    status: "live",
    lesson: { track: "sql", module: "window-functions", lesson: "running-totals-lag" },
  },
];

export const interviewTaskTypes: PatternItem[] = [
  {
    id: "no-orders",
    title: { en: "Customers without orders" },
    description: { en: "A classic anti-join question." },
    status: "live",
    lesson: { track: "sql", module: "joins", lesson: "left-join" },
  },
  {
    id: "second-highest",
    title: { en: "Second highest value" },
    description: { en: "Ties, NULLs and the empty case." },
    status: "live",
    lesson: { track: "sql", module: "window-functions", lesson: "ranking" },
  },
  {
    id: "top-per-category",
    title: { en: "Top product per category" },
    description: { en: "Window functions versus subqueries." },
    status: "live",
    lesson: { track: "sql", module: "window-functions", lesson: "top-n-per-group" },
  },
  {
    id: "growth",
    title: { en: "Change from the previous period" },
    description: { en: "Compare each row with the one before it, using LAG." },
    status: "live",
    lesson: { track: "sql", module: "window-functions", lesson: "running-totals-lag" },
  },
  {
    id: "streaks",
    title: { en: "Consecutive days" },
    description: { en: "Find streaks and gaps in activity." },
    status: "soon",
  },
];
