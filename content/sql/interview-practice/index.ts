import type { Module } from "@/types/content";
import joinsGrouping from "@content/sql/interview-practice/joins-grouping";
import warmUp from "@content/sql/interview-practice/warm-up";

const interviewPractice: Module = {
  id: "interview-practice",
  title: { en: "SQL Interview Practice" },
  shortDescription: { en: "Write real SQL and get it checked, interview style." },
  icon: "briefcase",
  color: "cyan",
  status: "live",
  lessons: [warmUp, joinsGrouping],
};

export default interviewPractice;
