import type { Track } from "@/types/content";

const postgresPerformance: Track = {
  id: "postgres-performance",
  title: { en: "PostgreSQL Performance" },
  description: { en: "Indexes and query plans, explained visually." },
  shortDescription: { en: "Indexes and EXPLAIN, made visible." },
  category: "data-engineering",
  icon: "gauge",
  color: "blue",
  status: "soon",
  modules: [],
};

export default postgresPerformance;
