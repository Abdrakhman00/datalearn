import type { SUPPORTED_LOCALES } from "@/lib/i18n";
import type { IconName } from "@/lib/icons";

export type Locale = (typeof SUPPORTED_LOCALES)[number];

// Every content string must provide a value for each supported locale.
export type LocalizedText = Record<Locale, string>;

/** "open": anyone can read it. "email": free, unlocked after the visitor enters an email. Set in content/access.ts. */
export type Access = "open" | "email";

/** Topic color token name (see --topic-* in globals.css). */
export type TopicColor = "blue" | "indigo" | "violet" | "cyan" | "sky" | "fuchsia";

export type Status = "live" | "soon";

/** Top-level catalog groups, in menu order (see content/catalog.ts). */
export type CategoryId = "sql" | "data-analysis" | "data-engineering";

export interface CatalogCategory {
  id: CategoryId;
  title: LocalizedText;
  icon: IconName;
  color: TopicColor;
}

export interface Track {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  /** One line for menus and cards. */
  shortDescription: LocalizedText;
  category: CategoryId;
  icon: IconName;
  color: TopicColor;
  status: Status;
  modules: Module[];
}

export interface Module {
  id: string;
  title: LocalizedText;
  shortDescription: LocalizedText;
  icon: IconName;
  color: TopicColor;
  status: Status;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: LocalizedText;
  /** Meta description for search engines and link previews. Under 155 characters. */
  description: LocalizedText;
  /** Rough reading + practice time, in minutes. */
  minutes?: number;
  steps: Step[];
}

export interface TextStep {
  type: "text";
  /** Simple markdown. */
  body: LocalizedText;
}

export interface WidgetStep {
  type: "widget";
  /** Key in src/widgets/registry.ts. */
  widgetId: string;
  props?: Record<string, unknown>;
}

export interface QuizStep {
  type: "quiz";
  question: LocalizedText;
  options: LocalizedText[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface LeadStep {
  type: "lead";
  title: LocalizedText;
  description: LocalizedText;
}

export type Step = TextStep | WidgetStep | QuizStep | LeadStep;

// ------------------------------------------------------------ landing lists

/** A query pattern or interview task type (content/sql/patterns.ts). */
export interface PatternItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  status: Status;
  /** The lesson that teaches it (live items). */
  lesson?: { track: string; module: string; lesson: string };
}

export type RoadmapStatus = "done" | "next" | "later";

export interface RoadmapItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  status: RoadmapStatus;
}

export interface FaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
}

export interface PricingPlan {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  status: Status;
  /** Whole currency units. */
  price: number;
  /** Shown struck through next to the price. */
  regularPrice?: number;
  priceNote: LocalizedText;
  features: LocalizedText[];
  cta: {
    label: LocalizedText;
    /** "start": first free lesson; "early-access": the sign-up section. */
    target: "start" | "early-access";
  };
}

/** A legal page (privacy policy). Section bodies are simple markdown. */
export interface LegalDoc {
  title: LocalizedText;
  /** ISO date (YYYY-MM-DD) of the last change. */
  updated: string;
  /** Plain-language summary shown first. */
  summary: LocalizedText;
  /** Person or company running the site; null = not shown. */
  operator: LocalizedText | null;
  /** Where people send privacy requests; null = not set yet. */
  contactEmail: string | null;
  sections: { id: string; title: LocalizedText; body: LocalizedText }[];
}

export interface Author {
  name: LocalizedText;
  role: LocalizedText;
  /** Path under /public, or null for the placeholder avatar. */
  photo: string | null;
  story: LocalizedText[];
  /** Only real links: none is shown as "coming soon". */
  links: { label: string; href: string }[];
}
