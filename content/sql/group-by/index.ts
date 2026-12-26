import type { Module } from "@/types/content";
import aggregates from "@content/sql/group-by/aggregates";
import groupByLesson from "@content/sql/group-by/group-by";
import groupByJoin from "@content/sql/group-by/group-by-join";
import having from "@content/sql/group-by/having";
import groupByPractice from "@content/sql/group-by/practice";

const groupBy: Module = {
  id: "group-by",
  title: { en: "GROUP BY & Aggregation" },
  shortDescription: { en: "Summarize rows with COUNT, SUM and AVG." },
  icon: "layers",
  color: "indigo",
  status: "live",
  lessons: [aggregates, groupByLesson, having, groupByJoin, groupByPractice],
};

export default groupBy;
