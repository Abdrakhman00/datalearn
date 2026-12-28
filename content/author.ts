import type { Author } from "@/types/content";

// The "About the author" block is hidden while this is null. To show it, set
// the real name, role, story and links (only links that exist). For a photo,
// put the file in /public and set `photo: "/author.jpg"`. Example:
//
// export const author: Author | null = {
//   name: { en: "Your name" },
//   role: { en: "SQL instructor" },
//   photo: null,
//   story: [{ en: "A sentence or two about you." }],
//   links: [{ label: "LinkedIn", href: "https://www.linkedin.com/in/…" }],
// };
export const author: Author | null = null;
