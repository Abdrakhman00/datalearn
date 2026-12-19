import type { ComponentType } from "react";
import JoinVisualizer from "@/widgets/join-visualizer";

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
};
