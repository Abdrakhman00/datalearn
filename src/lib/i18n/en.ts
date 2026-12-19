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

  // Shared step player
  "player.controls": "Step controls",
  "player.reset": "Reset",
  "player.previous": "Previous step",
  "player.play": "Play",
  "player.pause": "Pause",
  "player.next": "Next step",
  "player.speed": "Playback speed",
  "player.stepOf": "Step {current} of {total}",
  "player.keyboardHint": "Keys: ← → step · Space play/pause",

  // Join visualizer: UI
  "join.typeGroup": "JOIN type",
  "join.granularity": "Detail level",
  "join.granularity.row": "Row by row",
  "join.granularity.comparison": "Every comparison",
  "join.skipToResult": "Skip to result →",
  "join.result": "Result",
  "join.resultEmpty": "No rows yet.",
  "join.rowsCount": "{count} rows",
  "join.sql": "SQL",
  "join.venn": "Venn diagram of {left} and {right}, highlighting the {type} region",
  "join.keyColumn": "join key",
  "join.statusColumn": "Status",
  "join.match": "match",
  "join.noMatch": "no match",
  "join.phase.intro": "How it works",
  "join.phase.scan": "Walking through {table}",
  "join.phase.secondPass": "Second pass: {table}",
  "join.phase.summary": "Result",
  "join.legend": "Legend",
  "join.status.active": "Current row",
  "join.status.compared": "Being compared",
  "join.status.matched": "Matched",
  "join.status.kept": "No match, kept with NULL",
  "join.status.skipped": "No match, skipped",
  "join.nullMeaning": "= no value",

  // Join visualizer: narration. Shared vars: {join}, {left}, {right},
  // {driver}, {other}, {driverKey}, {otherKey}.
  "join.narr.intro":
    "{join} walks through {driver} one row at a time. For each row, it looks for {other} where {other}.{otherKey} equals {driver}.{driverKey}.",
  "join.narr.goal.inner": "Only rows with a match in both tables end up in the result.",
  "join.narr.goal.left": "Every row of {left} ends up in the result, matched or not.",
  "join.narr.goal.right": "Every row of {right} ends up in the result, matched or not.",
  "join.narr.goal.full":
    "Every row of both tables ends up in the result. Unmatched {right} rows are collected in a second pass at the end.",
  "join.narr.take": "Take {row}. Look for {other} with {otherKey} = {value}.",
  "join.narr.foundOne": "Found 1 match: {match}. One result row is added.",
  "join.narr.foundMany": "Found {count} matches: {matches}. One result row is added for each.",
  "join.narr.noneFound": "No {other} found.",
  "join.narr.compareMatch":
    "Compare {driver}.{driverKey} = {a} with {other}.{otherKey} = {b} → match! Add a result row: {label} + {match}.",
  "join.narr.compareNoMatch":
    "Compare {driver}.{driverKey} = {a} with {other}.{otherKey} = {b} → no match.",
  "join.narr.checkedAll": "Checked every row of {other}: none match {label}.",
  "join.narr.keep": "{join} keeps {label} anyway — {other} columns become NULL.",
  "join.narr.skip": "{join} skips {label}: it won't appear in the result.",
  "join.narr.secondPass":
    "First pass done. Now FULL OUTER JOIN goes back to {right} for rows that never found a match.",
  "join.narr.secondPassNone":
    "First pass done. Every row of {right} already found a match, so there is nothing to add.",
  "join.narr.secondPassRow":
    "{row} never matched any row of {left}. FULL OUTER JOIN keeps it — {left} columns become NULL.",
  "join.narr.summary": "Done! The result has {count} rows.",
  "join.narr.summary.inner": "Rows without a match on the other side were left out.",
  "join.narr.summary.left": "Every row of {left} is here; {right} rows without a match were left out.",
  "join.narr.summary.right": "Every row of {right} is here; {left} rows without a match were left out.",
  "join.narr.summary.full": "Every row of both tables is here, with NULL wherever a match was missing.",
} as const;

export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;

export default en satisfies Dictionary;
