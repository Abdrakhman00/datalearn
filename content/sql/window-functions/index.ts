import type { Module } from "@/types/content";
import windowPractice from "@content/sql/window-functions/practice";
import ranking from "@content/sql/window-functions/ranking";
import runningLag from "@content/sql/window-functions/running-lag";
import topN from "@content/sql/window-functions/top-n";
import windowBasics from "@content/sql/window-functions/window-basics";

const windowFunctions: Module = {
  id: "window-functions",
  title: { en: "Window Functions" },
  shortDescription: { en: "Rankings and running totals without losing rows." },
  icon: "rows",
  color: "violet",
  status: "live",
  lessons: [windowBasics, ranking, topN, runningLag, windowPractice],
};

export default windowFunctions;
