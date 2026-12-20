import type { Module } from "@/types/content";
import joinBasics from "@content/sql/joins/join-basics";
import joinPitfalls from "@content/sql/joins/join-pitfalls";
import leftJoin from "@content/sql/joins/left-join";
import joinsPractice from "@content/sql/joins/practice";
import rightFullJoin from "@content/sql/joins/right-full-join";

const joins: Module = {
  id: "joins",
  title: { en: "JOINs" },
  shortDescription: { en: "Combine tables — watch every row match." },
  icon: "merge",
  color: "blue",
  status: "live",
  lessons: [joinBasics, leftJoin, rightFullJoin, joinPitfalls, joinsPractice],
};

export default joins;
