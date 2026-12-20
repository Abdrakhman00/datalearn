import type { Track } from "@/types/content";
import sql from "@content/sql";
import python from "@content/python";
import pandas from "@content/pandas";
import powerbi from "@content/powerbi";
import statistics from "@content/statistics";
import dataModeling from "@content/data-modeling";
import etl from "@content/etl";
import postgresPerformance from "@content/postgres-performance";

// Order here is the order inside each catalog category.
export const tracks: Track[] = [
  sql,
  python,
  pandas,
  powerbi,
  statistics,
  dataModeling,
  etl,
  postgresPerformance,
];
