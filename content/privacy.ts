import type { LegalDoc } from "@/types/content";

// Privacy policy. Describes what the site really does today — update it
// whenever data handling changes (new form, new analytics or ad pixel, auth).
// TODO(privacy): set contactEmail (and operator, if you want a name or company
// shown) before launch.
export const privacyPolicy: LegalDoc = {
  title: { en: "Privacy policy" },
  updated: "2026-12-20",
  summary: {
    en: "Short version: we collect your email only if you give it to us, we count page visits without cookies, and your lesson progress stays in your browser. We don't sell data and we don't show ads.",
  },
  operator: null,
  contactEmail: null,
  sections: [
    {
      id: "who-we-are",
      title: { en: "Who we are" },
      body: {
        en: "DataLearn is an online platform for learning SQL and other data skills through interactive lessons. In this policy, \"we\" and \"us\" mean the team behind DataLearn, and \"you\" means anyone who visits the site.",
      },
    },
    {
      id: "what-we-collect",
      title: { en: "What we collect" },
      body: {
        en: [
          "**Your email address — only if you enter it.** When you sign up for updates, we store your email, where on the site you signed up (for example, \"early access\"), the site language and the date.",
          "",
          "**Anonymous usage statistics.** We use Umami to count visits. It records which pages are opened, the referring website, browser, operating system, device type and country, plus actions such as \"lesson completed\" or \"quiz answered\". Umami does not use cookies, does not store your IP address and cannot identify you or follow you across other websites.",
          "",
          "**Data that stays in your browser.** Your lesson progress, light or dark theme and dismissed announcements are saved in your browser's local storage. They are never sent to us; clearing your browser data removes them.",
          "",
          "**Technical logs.** Our hosting provider processes technical data such as IP addresses and request details to deliver the pages and protect the site from abuse.",
        ].join("\n"),
      },
    },
    {
      id: "how-we-use-it",
      title: { en: "How we use it" },
      body: {
        en: [
          "- To email you when new lessons, practice tasks or courses go live, and about early access.",
          "- To understand which lessons and pages help people learn, so we can improve them.",
          "- To keep the site secure and working.",
          "",
          "We don't sell your data, we don't share it for advertising, and we don't send spam.",
        ].join("\n"),
      },
    },
    {
      id: "consent",
      title: { en: "Your consent" },
      body: {
        en: "By submitting your email you agree that we store it and write to you for the purposes above. You can withdraw this at any time: every email we send will include an unsubscribe link, or you can write to us (see Contact) and we will delete your address.",
      },
    },
    {
      id: "services",
      title: { en: "Services we use" },
      body: {
        en: [
          "We rely on a few providers that process data on our behalf:",
          "",
          "- **Supabase** — stores the email list.",
          "- **Umami** — anonymous visit statistics.",
          "- **Vercel** — hosts the website.",
          "",
          "These providers may store data on servers outside your country. We share with them only what they need to provide their service.",
        ].join("\n"),
      },
    },
    {
      id: "cookies",
      title: { en: "Cookies" },
      body: {
        en: "We don't use cookies for analytics or advertising. If we ever add advertising or tracking tools that need cookies, we will update this policy and ask for your consent first.",
      },
    },
    {
      id: "retention",
      title: { en: "How long we keep data" },
      body: {
        en: "We keep your email until you unsubscribe or ask us to delete it. Usage statistics are anonymous and kept in aggregate form.",
      },
    },
    {
      id: "your-rights",
      title: { en: "Your rights" },
      body: {
        en: "You can ask us what data we hold about you, ask us to correct it, or ask us to delete it. Write to us using the contact below and we will answer within 30 days.",
      },
    },
    {
      id: "children",
      title: { en: "Children" },
      body: {
        en: "DataLearn is not intended for children under 13, and we don't knowingly collect their emails. If you believe a child has given us their email, contact us and we will delete it.",
      },
    },
    {
      id: "changes",
      title: { en: "Changes to this policy" },
      body: {
        en: "When we change how we handle data, we update this page and the date at the top. Significant changes will also be announced by email to subscribers.",
      },
    },
  ],
};
