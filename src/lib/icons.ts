import {
  Braces,
  Briefcase,
  ChartColumn,
  ChartPie,
  Code,
  Database,
  Gauge,
  Layers,
  Merge,
  Network,
  Sheet,
  Sigma,
  Table2,
  Rows3,
  Workflow,
  type LucideIcon,
} from "lucide-react";

// Content files refer to icons by name (plain strings stay serializable);
// this map turns a name into a lucide component.
export const ICONS = {
  database: Database,
  table: Table2,
  merge: Merge,
  layers: Layers,
  rows: Rows3,
  braces: Braces,
  briefcase: Briefcase,
  chart: ChartColumn,
  "chart-pie": ChartPie,
  code: Code,
  sheet: Sheet,
  sigma: Sigma,
  network: Network,
  workflow: Workflow,
  gauge: Gauge,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function getIcon(name: IconName): LucideIcon {
  return ICONS[name];
}
