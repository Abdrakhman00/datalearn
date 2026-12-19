import type { Lesson } from "@/types/content";

const joinBasics: Lesson = {
  id: "join-basics",
  title: { en: "JOIN basics" },
  access: "free",
  steps: [
    {
      type: "text",
      body: {
        en: [
          "## Why JOIN exists",
          "",
          "Real databases split data across several tables, so nothing is stored twice.",
          "A `users` table holds people, and an `orders` table holds what they bought, with a `user_id` pointing back to the person.",
          "To answer a question like *who bought what?*, you need both tables at once.",
          "A **JOIN** glues them together by matching `users.id` to `orders.user_id`.",
        ].join("\n"),
      },
    },
    {
      type: "text",
      body: {
        en: "Pick **INNER JOIN** and press **Play**. Read the explanation at the top at every step.",
      },
    },
    {
      type: "widget",
      widgetId: "join-visualizer",
    },
    {
      type: "text",
      body: {
        en: "Now try **LEFT JOIN**. Watch what happens to the user with no orders.",
      },
    },
  ],
};

export default joinBasics;
