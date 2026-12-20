import type { PricingPlan } from "@/types/content";

/** ISO 4217 code for every price below. */
export const currency = "USD";

export const plans: PricingPlan[] = [
  {
    id: "free",
    name: { en: "Free" },
    description: { en: "Learn to read and combine tables with SQL." },
    status: "live",
    price: 0,
    priceNote: { en: "No sign-up needed" },
    features: [
      { en: "SQL Basics module with practice" },
      { en: "JOINs module" },
      { en: "Step-by-step visualizer" },
      { en: "Progress saved in your browser" },
    ],
    cta: { label: { en: "Start with SQL Basics" }, target: "start" },
  },
  {
    id: "pro",
    name: { en: "Pro" },
    description: { en: "The full SQL path, from basics to interviews." },
    status: "soon",
    price: 10,
    regularPrice: 25,
    priceNote: { en: "Early-access price" },
    features: [
      { en: "Everything in Free" },
      { en: "All SQL modules" },
      { en: "SQL interview practice" },
    ],
    cta: { label: { en: "Join the early-access list" }, target: "early-access" },
  },
];
