// English UI dictionary. This object defines the set of valid translation keys:
// every other locale's dictionary must provide exactly these keys.
const en = {
  "site.name": "DataLearn",
  "nav.home": "Home",
  "nav.tracks": "Tracks",
  "nav.language": "Language",

  "home.heroTitle": "Learn data skills by seeing them, not by watching videos",
  "home.heroSubtitle":
    "Short interactive lessons in SQL, Python and Power BI. Every concept comes with a visual you can play with.",
  "home.tracksHeading": "Tracks",

  "track.startLearning": "Start learning",
  "track.comingSoon": "Coming soon",
  "track.comingSoonBody": "This track is in the works. Check back soon.",
  "track.lessonsCount": "{count} lessons",
  "track.modules": "Modules",

  "lesson.lessons": "Lessons",
  "lesson.next": "Next lesson",
  "lesson.previous": "Previous",
  "lesson.finish": "Finish lesson",
  "lesson.completed": "Completed",
  "lesson.closeMenu": "Close",
  "lesson.quizPlaceholder": "Quiz coming soon",
  "lesson.leadPlaceholder": "Sign-up form coming soon",
  "lesson.unknownWidget": "Unknown widget: {id}",
  "lesson.unknownWidgetHint": "Register it in src/widgets/registry.ts.",

  "join.typeGroup": "JOIN type",
  "join.pickType": "Pick a JOIN type above to see which rows survive.",
  "join.result": "Result",
  "join.rowsCount": "{count} rows",
  "join.sql": "SQL",
  "join.venn": "Venn diagram of {left} and {right}",
  "join.vennSelected": "Venn diagram of {left} and {right}, highlighting the {type} region",
  "join.keyColumn": "join key",
  "join.status.matched": "Match found",
  "join.status.kept": "No match, kept (other side becomes NULL)",
  "join.status.excluded": "No match, dropped",
  "join.legend": "Legend",
  "join.statusColumn": "Status",
  "join.nullMeaning": "= no value",
  "join.explain.inner":
    "INNER JOIN keeps only the rows that have a match in both {left} and {right}.",
  "join.explain.left":
    "LEFT JOIN keeps every row from {left}, even those with no matching {right}. Missing {right} data becomes NULL.",
  "join.explain.right":
    "RIGHT JOIN keeps every row from {right}, even those with no matching {left}. Missing {left} data becomes NULL.",
  "join.explain.full":
    "FULL OUTER JOIN keeps every row from both {left} and {right}. Wherever there is no match, the missing side becomes NULL.",
} as const;

export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;

export default en satisfies Dictionary;
