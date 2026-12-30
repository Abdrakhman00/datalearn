import type { PricingPlan } from "@/types/content";

/** ISO 4217 code for every price below. */
export const currency = "USD";

export const plans: PricingPlan[] = [
  {
    id: "free",
    name: { en: "Free" },
    description: { en: "The full SQL course, free." },
    status: "live",
    price: 0,
    priceNote: { en: "No password, no card" },
    features: [
      { en: "SQL Basics and the first JOINs lessons: open right away" },
      { en: "Every other SQL lesson: unlocked with your email" },
      { en: "Step-by-step visualizations" },
      { en: "SQL tasks checked in your browser" },
      { en: "Progress saved in your browser, or in your account" },
    ],
    cta: { label: { en: "Start with SQL Basics" }, target: "start" },
  },
  {
    id: "pro",
    name: { en: "Pro" },
    description: { en: "Early access to the courses that come next." },
    status: "soon",
    price: 10,
    regularPrice: 25,
    priceNote: { en: "Early-access price" },
    features: [
      { en: "Everything in Free" },
      { en: "New courses first, as they launch" },
      { en: "The early-access price" },
    ],
    cta: { label: { en: "Join the early-access list" }, target: "early-access" },
  },
];
