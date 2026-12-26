import type { Track } from "@/types/content";
import basics from "@content/sql/basics";
import joins from "@content/sql/joins";
import groupBy from "@content/sql/group-by";
import windowFunctions from "@content/sql/window-functions";
import subqueriesCtes from "@content/sql/subqueries-ctes";
import interviewPractice from "@content/sql/interview-practice";

const sql: Track = {
  id: "sql",
  title: { en: "SQL" },
  description: { en: "Query and combine data with SQL." },
  shortDescription: { en: "Query and combine data with SQL." },
  category: "sql",
  icon: "database",
  color: "blue",
  status: "live",
  modules: [basics, joins, groupBy, subqueriesCtes, windowFunctions, interviewPractice],
};

export default sql;
