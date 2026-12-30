// Lead capture: POST { email, source, locale, weekly } → a row in the Supabase
// `leads` table, through Supabase's REST API (no SDK dependency).
// `weekly` = the visitor ticked "Send me one short SQL lesson a week"
// (column weekly_lessons, see supabase/leads.sql).
//
// Env (server only): SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY.
// The key only needs INSERT on `leads` (row-level security: insert-only for
// anon), so it cannot read the list back. Emails are never logged.

import { isLocale } from "@/lib/i18n";
import { EMAIL_MAX_LENGTH, EMAIL_PATTERN, LEAD_SOURCES } from "@/lib/lead";

const MAX_BODY = 2_000;

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, "too_large");

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fail(400, "bad_request");
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "bad_request");
  }

  // Honeypot: a hidden field people never see. Bots fill it; pretend success.
  if (typeof body.company === "string" && body.company !== "") {
    return Response.json({ ok: true });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(email)) return fail(400, "invalid_email");

  const source: string = LEAD_SOURCES.find((s) => s === body.source) ?? "unknown";
  const locale = typeof body.locale === "string" && isLocale(body.locale) ? body.locale : null;
  const weekly = body.weekly === true;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fail(503, "not_configured");

  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  };
  // Legacy anon keys are JWTs and also go in Authorization; new sb_ keys don't.
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;

  const insert = (row: Record<string, unknown>) =>
    fetch(`${url.replace(/\/+$/, "")}/rest/v1/leads`, {
      method: "POST",
      headers,
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(8_000),
    });

  try {
    // weekly_lessons is sent only when ticked; the column defaults to false.
    let res = await insert(weekly ? { email, source, locale, weekly_lessons: true } : { email, source, locale });
    if (res.status === 400 && weekly) {
      // Most likely the weekly_lessons column hasn't been added yet: still save the email.
      console.error("[lead] Insert with weekly_lessons failed (400); saved without it. Run supabase/leads.sql.");
      res = await insert({ email, source, locale });
    }
    // 409 = this email is already on the list: that's a success for the visitor.
    // (The site can only insert, so an earlier weekly choice stays as it was.)
    if (res.ok || res.status === 409) return Response.json({ ok: true });
    console.error(`[lead] Supabase insert failed with status ${res.status}`);
    return fail(502, "storage_failed");
  } catch {
    console.error("[lead] Supabase request failed (network or timeout)");
    return fail(502, "storage_failed");
  }
}
