import type { SUPPORTED_LOCALES } from "@/lib/i18n";

export type Locale = (typeof SUPPORTED_LOCALES)[number];

// Every content string must provide a value for each supported locale.
export type LocalizedText = Record<Locale, string>;

export type Access = "free" | "registered" | "paid";

export interface Track {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  status: "live" | "soon";
  modules: Module[];
}

export interface Module {
  id: string;
  title: LocalizedText;
  lessons: Lesson[];
}

export interface Lesson {
  id: string;
  title: LocalizedText;
  access: Access;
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
