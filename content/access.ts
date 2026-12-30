// Which lessons anyone can open. Every other lesson shows its introduction,
// then asks for an email (no password) to unlock the rest of the course.
//
// Keys are "track/module/lesson"; "track/module/*" opens a whole module.
export const openLessons: string[] = [
  "sql/basics/*",
  "sql/joins/join-basics",
  "sql/joins/left-join",
];
