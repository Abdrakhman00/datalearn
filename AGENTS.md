# Project: DataLearn — interactive data-learning platform

Teaches data topics (SQL first; later Python, pandas, Power BI, data engineering)
through interactive, step-by-step visualizations instead of video lectures.
Target audience: beginners and people preparing for data analyst interviews.

## Stack
- Next.js (App Router), TypeScript strict, Tailwind CSS
- No backend yet. Later: Supabase for auth, progress, payments.
- Deployed on Vercel.
- Development OS: Windows. Use cross-platform npm scripts; no bash-only commands.

## Folder structure (already exists — do not change without asking)
- content/                  — all course content as typed TS config files
  - index.ts                — exports all tracks
  - faq.ts                  — FAQ questions and answers
  - <track-id>/index.ts     — track definition
  - <track-id>/<module-id>/ — module definition + one file per lesson
  - sql/patterns.ts         — query patterns and interview task types
  - sql/roadmap.ts          — upcoming SQL topics
- src/app/[locale]/...      — routes: home, track page, lesson page
- src/app/api/lead/         — email capture endpoint
- src/components/layout/    — Header, LanguageSwitcher, LessonSidebar, Footer
- src/components/home/      — home page sections
- src/components/lesson/    — StepRenderer, LessonNav, steps/*
- src/components/ui/        — reusable UI primitives (Button, Card, Badge...)
- src/widgets/_shared/      — shared widget building blocks (StepPlayer, Trace types)
- src/widgets/<widget-id>/  — interactive widgets (index.tsx UI, logic.ts, data.ts)
- src/widgets/registry.ts   — every widget is registered here
- src/lib/                  — content.ts, progress.ts, analytics.ts, i18n/
- src/types/content.ts      — Track, Module, Lesson, Step types

## Architecture rules
- Content hierarchy: Track → Module → Lesson → Step.
- Content is data, not hardcoded pages. Pages read content only through
  src/lib/content.ts. Lists shown on pages (FAQ, patterns, roadmap) live in
  content/, never hardcoded in components.
- Step types: "text" | "widget" | "quiz" | "lead". Rendered by StepRenderer
  with an exhaustive switch.
- Lessons have an optional minutes estimate. Which lessons are open to
  everyone and which unlock after an email is set in one file:
  content/access.ts (enforced in the browser by LessonGate).
- Adding a new track, module or lesson must NOT require changes to core
  platform code — only new content files and, if needed, a new widget.
- Language: English only for now. All UI strings live in src/lib/i18n/en.ts;
  content text uses LocalizedText objects. Supported locales are defined once
  in src/lib/i18n/index.ts (SUPPORTED_LOCALES), so adding "ru" later is a
  one-line change plus a dictionary file.
- Progress is stored through src/lib/progress.ts only (localStorage now,
  Supabase later). Wrap storage access in try/catch.
- Analytics go through one function trackEvent(name, props) in
  src/lib/analytics.ts so the provider can be swapped later.
- Use path aliases: "@/*" for src, "@content/*" for content.

## Widget rules (trace + player pattern)
- Widgets are referenced from lessons by id and resolved through
  src/widgets/registry.ts.
- Step-by-step widgets follow one pattern:
  - logic.ts: pure functions, no React. Builds a Trace of frames up front;
    each frame = full state of one step + a plain-English narration
    for beginners.
  - index.tsx: renders the current frame only.
  - Playback controls come from src/widgets/_shared/StepPlayer — never
    re-implement player controls inside a widget.
- The final frame of a trace must equal the correct result; logic.ts
  exports a direct result function for verification.
- Widgets accept optional props to override their data, and support a
  "preview" mode (autoplay loop, no controls) for use on marketing pages.

## Design rules
- Dark-first, premium, technical look. Dark theme is the default; light
  theme via toggle. Both must pass WCAG AA contrast.
- Design tokens (colors, radius, shadows) live as CSS variables in
  src/app/globals.css. Components use tokens, never raw hex values.
- Depth from layered surfaces and thin borders, not heavy shadows.
  One accent color, used sparingly.
- Status colors (matched / kept / skipped / null) are reserved for data
  visualizations only — never used as decoration. Never rely on color
  alone: pair with icons or labels.
- Fonts via next/font: Geist (UI), Geist Mono (code, tables, technical labels).
- Approved dependency: lucide-react for icons. Otherwise Tailwind only.
- Mobile-first. Every screen must work at 375px width.
- CSS transitions only; respect prefers-reduced-motion.

## How you work
- Before coding, show a short plan and the list of files you will create or change.
- One task at a time. Do not add features I did not ask for.
- No auth, database, or payments until I explicitly ask.
- Do not add new dependencies without asking me first.
- Do not change the folder structure without asking me first.
- Do not upgrade Next.js or any other package without asking me first,
  even if an upgrade reminder suggests it.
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
