// Shared by the lead form (client) and POST /api/lead (server).

/** Where a sign-up came from, stored with the email. */
export const LEAD_SOURCES = ["early-access", "lesson", "gate"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

/** Loose check; the real proof is the confirmation email later. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EMAIL_MAX_LENGTH = 254;
