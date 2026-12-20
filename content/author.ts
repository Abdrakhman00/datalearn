import type { Author } from "@/types/content";

// TODO(author): replace these placeholders with the real name, photo
// (put the file in /public and set `photo: "/author.jpg"`), story and links.
export const author: Author = {
  name: { en: "Author name" },
  role: { en: "SQL instructor" },
  photo: null,
  story: [
    {
      en: "I teach SQL to beginners every week. The same moment keeps coming up: JOINs click only once people see which rows match and why.",
    },
    {
      en: "So I turned the diagrams I draw on the whiteboard into lessons you can step through yourself — at your own pace, as many times as you need.",
    },
  ],
  links: [
    { label: "LinkedIn", href: null },
    { label: "Telegram", href: null },
    { label: "YouTube", href: null },
  ],
};
