import type { Module } from "@/types/content";
import joinBasics from "@content/sql/joins/join-basics";

const joins: Module = {
  id: "joins",
  title: { en: "Joins" },
  lessons: [joinBasics],
};

export default joins;
