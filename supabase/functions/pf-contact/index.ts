// Portfolio contact endpoint (Supabase Edge Function).
//
// Security:
//  - The service-role key is read from Supabase's own function
//    environment and never leaves Supabase.
//  - CORS is restricted to the portfolio's own origins. (The normal
//    path is server-to-server from the Vercel /api/contact route.)
//  - Body size, field lengths and email format are validated.
//  - Honeypot field + per-IP and per-email rate limiting
//    (DB-backed, IPs/emails stored only as SHA-256 hashes).
//  - Responses are generic and never leak internals.
const ALLOWED_ORIGINS = new Set([
  "https://cmaworld.vercel.app",
  "https://chaudhary-muhammad-ahmad-portfolio.vercel.app",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

function sb(path: string, method = "GET", body?: unknown): Promise<Response> {
  return fetch(`${SB_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation,resolution=merge-duplicates",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Returns false when the caller is over the limit for this window.
async function rateLimit(
  scope: string,
  identifier: string,
  max: number,
  windowMs: number,
): Promise<boolean> {
  if (!identifier) return true;
  try {
    const key = await sha256Hex(`${scope}:${identifier}`);
    const now = Date.now();
    const r = await sb(`pf_rate_limits?key=eq.${key}&select=*`);
    const rows = r.ok ? await r.json() : [];
    const row = rows[0];
    if (row?.locked_until && new Date(row.locked_until).getTime() > now) return false;
    const windowStart = row ? new Date(row.window_start).getTime() : 0;
    if (!row || now - windowStart > windowMs) {
      await sb("pf_rate_limits", "POST", {
        key,
        window_start: new Date(now).toISOString(),
        count: 1,
        locked_until: null,
        updated_at: new Date(now).toISOString(),
      });
      return true;
    }
    const count = (row.count ?? 0) + 1;
    const locked = count > max;
    await sb(`pf_rate_limits?key=eq.${key}`, "PATCH", {
      count,
      locked_until: locked ? new Date(now + windowMs).toISOString() : null,
      updated_at: new Date(now).toISOString(),
    });
    return !locked;
  } catch {
    return true; // never break the contact form because throttling failed
  }
}

function cleanText(value: unknown, max: number): string {
  return String(value ?? "")
    // Strip control characters (keep newlines/tabs in the message).
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max + 1);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return json(req, { error: "Forbidden." }, 403);
  }
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders(req) });
  }
  if (req.method !== "POST") {
    return json(req, { error: "Method not allowed" }, 405);
  }
  if (!SB_URL || !SB_KEY) {
    return json(req, { error: "Could not save your message. Please try again." }, 500);
  }

  const raw = await req.text();
  if (raw.length > 16384) {
    return json(req, { error: "Request too large." }, 413);
  }
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(req, { error: "Invalid request." }, 400);
  }

  // Honeypot: real visitors never fill the hidden "website" field.
  if (body.website) return json(req, { ok: true });

  const name = cleanText(body.name, 80);
  const email = cleanText(body.email, 120).toLowerCase();
  const message = cleanText(body.message, 2000);

  if (!name || !email || !message) {
    return json(req, { error: "Name, email and message are all required." }, 400);
  }
  if (name.length > 80 || email.length > 120 || message.length > 2000) {
    return json(req, { error: "Input too long." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(req, { error: "Invalid email address." }, 400);
  }

  // Rate limits: max 3 messages / 10 min per IP, 5 / hour per email.
  const ip = String(body._ip ?? "").trim() ||
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const ipOk = await rateLimit("contact-ip", ip, 3, 10 * 60 * 1000);
  const emailOk = await rateLimit("contact-email", email, 5, 60 * 60 * 1000);
  if (!ipOk || !emailOk) {
    return json(req, { error: "Too many messages. Please try again later." }, 429);
  }

  const resp = await fetch(`${SB_URL}/rest/v1/pf_messages`, {
    method: "POST",
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ name, email, message }),
  });

  if (!resp.ok) {
    console.error("pf_messages insert failed:", resp.status);
    return json(req, { error: "Could not save your message. Please try again." }, 502);
  }
  return json(req, { ok: true });
});
