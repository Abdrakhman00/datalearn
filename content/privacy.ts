import type { LegalDoc } from "@/types/content";

// Privacy policy. Describes what the site really does today — update it
// whenever data handling changes (new form, new analytics or ad pixel, auth).
// TODO(privacy): set contactEmail (and operator, if you want a name or company
// shown) before launch.
export const privacyPolicy: LegalDoc = {
  title: { en: "Privacy policy" },
  updated: "2026-12-28",
  summary: {
    en: "Short version: we collect your email only if you give it to us (for updates or to unlock lessons) or create an account, we count page visits without cookies, and your lesson progress stays in your browser unless you sign in to save it to your account. We don't sell data and we don't show ads.",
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
          "**Your email address — only if you enter it.** When you sign up for updates or enter your email to unlock lessons, we store your email, where on the site you entered it (for example, \"early access\" or the lesson unlock form), the site language, the date and whether you ticked \"Send me one short SQL lesson a week\". That box is unticked by default; unlocking lessons works without it.",
          "",
          "**Your account — only if you sign in.** When you sign in with an email link, we store your email address. When you sign in with Google, Google shares your email address and name with us; we don't get your Google password or access to anything else in your Google account. We also store when the account was created and when you last signed in.",
          "",
          "**Anonymous usage statistics.** We use Umami to count visits. It records which pages are opened, the referring website, browser, operating system, device type and country, plus actions such as \"lesson completed\" or \"quiz answered\". Umami does not use cookies, does not store your IP address and cannot identify you or follow you across other websites.",
          "",
          "**Your lesson progress.** Without an account, it stays in your browser's local storage and is never sent to us. When you sign in, we also store which lessons you completed, and when, in your account — so it's there on every device. Signing out removes the copy from that browser.",
          "",
          "**Data that stays in your browser.** Your light or dark theme, dismissed announcements and the fact that you unlocked the lessons (not your email) are saved in your browser's local storage. They are never sent to us; clearing your browser data removes them.",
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
          "- To unlock the full SQL course for you.",
          "- To email you when new lessons, practice tasks or courses go live, and about early access.",
          "- If you ticked the box, to send you one short SQL lesson a week.",
          "- To let you sign in to your account.",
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
          "- **Supabase** — stores the email list, user accounts and their lesson progress, and sends sign-in emails.",
          "- **Google** — only if you choose “Continue with Google”, to confirm who you are.",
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
        en: "When you sign in, we set cookies that keep you signed in. They are strictly necessary for your account to work and are removed when you sign out. We don't use cookies for analytics or advertising. If we ever add advertising or tracking tools that need cookies, we will update this policy and ask for your consent first.",
      },
    },
    {
      id: "retention",
      title: { en: "How long we keep data" },
      body: {
        en: "We keep your email until you unsubscribe or ask us to delete it, and your account until you ask us to delete it. Usage statistics are anonymous and kept in aggregate form.",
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
