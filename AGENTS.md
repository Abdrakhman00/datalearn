# Project: DataLearn — interactive data-learning platform

Teaches data topics (SQL first; later Python, pandas, Power BI, data engineering)
through interactive visualizations instead of video lectures.
Target audience: beginners and people preparing for data analyst interviews.

## Stack
- Next.js (App Router), TypeScript strict, Tailwind CSS
- No backend yet. Later: Supabase for auth, progress, payments.
- Deployed on Vercel.
- Development OS: Windows. Use cross-platform npm scripts; no bash-only commands.

## Folder structure (already exists — do not change without asking)
- content/                  — all course content as typed TS config files
  - index.ts                — exports all tracks
  - <track-id>/index.ts     — track definition
  - <track-id>/<module-id>/ — module definition + one file per lesson
- src/app/[locale]/...      — routes: home, track page, lesson page
- src/app/api/lead/         — email capture endpoint
- src/components/layout/    — Header, LanguageSwitcher, LessonSidebar
- src/components/lesson/    — StepRenderer, LessonNav, steps/*
- src/components/ui/        — small reusable UI pieces
- src/widgets/<widget-id>/  — interactive widgets (index.tsx UI, logic.ts, data.ts)
- src/widgets/registry.ts   — every widget is registered here
- src/lib/                  — content.ts, progress.ts, analytics.ts, i18n/
- src/types/content.ts      — Track, Module, Lesson, Step types

## Architecture rules
- Content hierarchy: Track → Module → Lesson → Step.
- Content is data, not hardcoded pages. Pages read content only through
  src/lib/content.ts.
- Step types: "text" | "widget" | "quiz" | "lead". Rendered by StepRenderer
  with an exhaustive switch.
- Widgets are referenced from lessons by id and resolved through
  src/widgets/registry.ts. Widget logic (calculations) lives in logic.ts,
  separate from UI, so it can be tested.
- Adding a new track, module or lesson must NOT require changes to core
  platform code — only new content files and, if needed, a new widget.
- Language: English only for now. All UI strings live in src/lib/i18n/en.ts;
  content text uses LocalizedText objects. Supported locales are defined once
  in src/lib/i18n/index.ts (SUPPORTED_LOCALES), so adding "ru" later is a
  one-line change plus a dictionary file.
- Every lesson has an access field: "free" | "registered" | "paid".
  Enforcement comes later; the field must exist now.
- Progress is stored through src/lib/progress.ts only (localStorage now,
  Supabase later). Wrap storage access in try/catch.
- Analytics go through one function trackEvent(name, props) in
  src/lib/analytics.ts so the provider can be swapped later.
- Use path aliases: "@/*" for src, "@content/*" for content.

## Design rules
- Mobile-first. Every screen must work at 375px width.
- Clean and minimal: lots of white space, one accent color, readable type.
- Tailwind only. No UI libraries unless I approve.
- Approved: lucide-react for icons. Fonts via next/font (Geist, Geist Mono).
- Design tokens (colors, radius, shadows) live as CSS variables in
  src/app/globals.css. Components use tokens, not raw hex values.
- Light and dark themes supported.
- Animations must be smooth on mobile; prefer CSS transitions.

## How you work
- Before coding, show a short plan and the list of files you will create or change.
- One task at a time. Do not add features I did not ask for.
- No auth, database, or payments until I explicitly ask.
- Do not add new dependencies without asking me first.
- Do not change the folder structure without asking me first.
- After each task: run `npx tsc --noEmit` and `npm run lint`, fix errors,
  then tell me exactly how to test it manually (which URLs, what to click).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
