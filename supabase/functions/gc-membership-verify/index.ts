import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, apikey, authorization",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Content-Type": "application/json; charset=utf-8",
};
function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET") return reply({ error: "Method not allowed." }, 405);
  try {
    const token = new URL(req.url).searchParams.get("id") || "";
    if (!/^[a-f0-9-]{32,36}$/i.test(token)) return reply({ error: "Invalid membership verification link." }, 400);
    const projectUrl = Deno.env.get("SUPABASE_URL");
    const legacyServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    let secretKey = "";
    try { secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; } catch (_) {}
    const apiKey = legacyServiceKey || secretKey;
    if (!projectUrl || !apiKey) {
      console.error("Membership verifier is missing Supabase server credentials.");
      return reply({ error: "Membership verification service is temporarily unavailable." }, 503);
    }
    const objectUrl = projectUrl.replace(/\/$/, "") + "/storage/v1/object/gc-advertisements/membership-cards/" + encodeURIComponent(token) + ".json";
    const headers: Record<string, string> = { apikey: apiKey };
    if (legacyServiceKey) headers.Authorization = "Bearer " + legacyServiceKey;
    const stored = await fetch(objectUrl, { method: "GET", headers, cache: "no-store" });
    if (!stored.ok) {
      if (stored.status === 404) return reply({ error: "Membership record not found." }, 404);
      console.error("Membership storage lookup failed:", stored.status);
      return reply({ error: "Unable to verify this membership right now." }, 502);
    }
    const record = await stored.json();
    const state = String(record.status || "ACTIVE").toUpperCase();
    const todayIndia = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const expired = !!record.to && String(record.to) < todayIndia;
    const membershipStatus = state === "REVOKED" ? "REVOKED" : expired ? "EXPIRED" : state;
    return reply({
      membership: {
        cardNumber: record.cardNumber || record.membershipNo || null,
        membershipNo: record.membershipNo || null,
        name: record.name || null,
        category: record.category || null,
        plan: record.plan || null,
        amount: record.amount || null,
        memberId: record.memberId || null,
        from: record.from || null,
        to: record.to || null,
        status: membershipStatus,
      },
      sessionExpiresAt: Date.now() + 5 * 60 * 1000,
      sessionDurationSeconds: 300,
      verifiedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Membership verifier error:", error);
    return reply({ error: "Unable to verify this membership right now." }, 500);
  }
});
