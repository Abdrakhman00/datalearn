// Lead capture endpoint (used by LeadStep later).
// Placeholder: storage is not decided yet, so it answers 501 instead of
// pretending to save the lead.
export async function POST() {
  return Response.json(
    { ok: false, error: "Lead capture is not implemented yet." },
    { status: 501 },
  );
}
