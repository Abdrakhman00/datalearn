import type { ComponentType } from "react";
import Cte from "@/widgets/cte";
import GroupBy from "@/widgets/group-by";
import GroupPractice from "@/widgets/group-practice";
import JoinPractice from "@/widgets/join-practice";
import JoinVisualizer from "@/widgets/join-visualizer";
import PredictOutput from "@/widgets/predict-output";
import QueryBuilder from "@/widgets/query-builder";
import QueryPipeline from "@/widgets/query-pipeline";
import Subquery from "@/widgets/subquery";
import SqlEditor from "@/widgets/sql-editor";
import SubqueryPractice from "@/widgets/subquery-practice";
import WindowWidget from "@/widgets/window";

// Widget registry: maps a step's `widgetId` to a React component.
//
// To register a new widget:
//   1. Build it in src/widgets/<widget-name>/index.tsx (add "use client" if it
//      uses state or effects) and default-export the component.
//   2. Import it here and add an entry: "<widget-name>": Component.
//   3. Reference it from a lesson:
//        { type: "widget", widgetId: "<widget-name>", props: { ... } }
//
// Props come from lesson content, so they must be serializable (no functions).
// Every widget also receives a `locale` prop for its own UI strings.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const widgetRegistry: Record<string, ComponentType<any>> = {
  "join-visualizer": JoinVisualizer,
  "join-practice": JoinPractice,
  "query-pipeline": QueryPipeline,
  "predict-output": PredictOutput,
  "query-builder": QueryBuilder,
  "group-by": GroupBy,
  "group-practice": GroupPractice,
  subquery: Subquery,
  cte: Cte,
  "subquery-practice": SubqueryPractice,
  window: WindowWidget,
  "sql-editor": SqlEditor,
};
