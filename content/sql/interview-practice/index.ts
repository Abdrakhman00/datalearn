import type { Module } from "@/types/content";
import mockInterview from "@content/sql/interview-practice/mock-interview";
import joinsGrouping from "@content/sql/interview-practice/joins-grouping";
import subqueriesCtes from "@content/sql/interview-practice/subqueries-ctes";
import windowFunctions from "@content/sql/interview-practice/window-functions";
import warmUp from "@content/sql/interview-practice/warm-up";

const interviewPractice: Module = {
  id: "interview-practice",
  title: { en: "SQL Interview Practice" },
  shortDescription: { en: "Write real SQL and get it checked, interview style." },
  icon: "briefcase",
  color: "cyan",
  status: "live",
  lessons: [warmUp, joinsGrouping, subqueriesCtes, windowFunctions, mockInterview],
};

export default interviewPractice;
