import type { Track } from "@/types/content";
import joins from "@content/sql/joins";

const sql: Track = {
  id: "sql",
  title: { en: "SQL" },
  description: { en: "Query and combine data with SQL." },
  status: "live",
  modules: [joins],
};

export default sql;
