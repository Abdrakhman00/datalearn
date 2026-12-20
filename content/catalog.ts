import type { CatalogCategory } from "@/types/content";

// Catalog categories in menu order. Tracks join a category via Track.category.
export const categories: CatalogCategory[] = [
  { id: "sql", title: { en: "SQL" }, icon: "database", color: "blue" },
  { id: "data-analysis", title: { en: "Data Analysis" }, icon: "chart", color: "violet" },
  { id: "data-engineering", title: { en: "Data Engineering" }, icon: "workflow", color: "cyan" },
];
