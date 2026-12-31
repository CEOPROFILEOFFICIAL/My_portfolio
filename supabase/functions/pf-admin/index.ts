// Portfolio admin endpoint (Supabase Edge Function).
//
// This is what connects the CMAWORLD admin dashboard to Supabase
// WITHOUT any secret ever leaving Supabase:
//  - The service-role key is read from Supabase's own function
//    environment and is never returned, logged or stored elsewhere.
//  - The admin password is chosen by the site owner on first-time
//    setup (protected by a one-time setup code) and stored only as
//    a salted PBKDF2 hash in the private pf_admin_auth table.
//  - Sessions are short-lived HMAC tokens signed with a random
//    secret that is generated inside the database and never leaves it.
//
// The Vercel /api/admin-* routes are thin proxies to this function,
// so no ADMIN_PASSWORD / SUPABASE_SECRET_KEY env vars are needed.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PBKDF2_ITERATIONS = 120_000;
const TOKEN_TTL_MS = 12 * 3600 * 1000;
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;
const BUCKET = "portfolio-images";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function pbkdf2(secret: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return toHex(bits);
}
async function hashSecret(secret: string): Promise<{ hash: string; salt: string }> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { hash: await pbkdf2(secret, salt), salt };
}
async function verifySecret(secret: string, hash: string, salt: string): Promise<boolean> {
  if (!hash || !salt) return false;
  return timingSafeEqual(await pbkdf2(secret, salt), hash);
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}
async function issueToken(sessionSecret: string): Promise<string> {
  const exp = Date.now() + TOKEN_TTL_MS;
  return `${exp}.${await hmacHex(sessionSecret, `pf-admin:${exp}`)}`;
}
async function verifyToken(sessionSecret: string, token: string): Promise<boolean> {
  if (!sessionSecret || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  return timingSafeEqual(parts[1], await hmacHex(sessionSecret, `pf-admin:${exp}`));
}

// ---- Supabase REST helpers (service role, stays inside Supabase) ----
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

interface AuthRow {
  password_hash: string | null;
  password_salt: string | null;
  setup_code_hash: string | null;
  setup_code_salt: string | null;
  setup_expires_at: string | null;
  session_secret: string;
  failed_attempts: number;
  locked_until: string | null;
}

async function getAuth(): Promise<AuthRow | null> {
  const r = await sb("pf_admin_auth?id=eq.1&select=*");
  if (!r.ok) return null;
  const rows = await r.json();
  return rows[0] ?? null;
}
async function patchAuth(patch: Record<string, unknown>): Promise<boolean> {
  const r = await sb("pf_admin_auth?id=eq.1", "PATCH", { ...patch, updated_at: new Date().toISOString() });
  return r.ok;
}

async function registerFailure(auth: AuthRow): Promise<void> {
  const failed = (auth.failed_attempts ?? 0) + 1;
  if (failed >= MAX_FAILED) {
    await patchAuth({ failed_attempts: 0, locked_until: new Date(Date.now() + LOCK_MS).toISOString() });
  } else {
    await patchAuth({ failed_attempts: failed });
  }
}
function isLocked(auth: AuthRow): boolean {
  return Boolean(auth.locked_until && new Date(auth.locked_until).getTime() > Date.now());
}

// ---- Input whitelisting ----
function str(v: unknown, max: number): string {
  return String(v ?? "").trim().slice(0, max);
}
function cleanUrl(v: unknown): string {
  const s = str(v, 500);
  if (!s) return "";
  return /^https?:\/\/[^\s]+$/i.test(s) ? s : "";
}
function cleanSkill(body: Record<string, unknown>) {
  return {
    name: str(body.name, 80),
    percent: Math.max(0, Math.min(100, Math.round(Number(body.percent) || 0))),
    description: str(body.description, 500),
    group_name: str(body.group ?? body.group_name, 60),
    level: str(body.level, 60),
    sort_order: Math.round(Number(body.sort_order) || 0),
  };
}
function cleanProject(body: Record<string, unknown>) {
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => str(t, 40)).filter(Boolean).slice(0, 12)
    : [];
  return {
    title: str(body.title, 120),
    description: str(body.description, 1000),
    language: str(body.language, 40) || "Web",
    link: cleanUrl(body.link),
    github_url: cleanUrl(body.github ?? body.github_url),
    live_url: cleanUrl(body.live ?? body.live_url),
    status: str(body.status, 40),
    image_url: cleanUrl(body.image_url),
    tags,
    sort_order: Math.round(Number(body.sort_order) || 0),
  };
}
const SETTING_KEYS = new Set([
  "hero_badge", "hero_title", "hero_title_accent", "hero_roles", "hero_bio",
  "about_p1", "about_p2", "fact_degree", "fact_university", "fact_focus",
  "fact_location", "tools", "contact_email", "contact_github_url",
  "contact_github_label", "contact_linkedin_url", "contact_location",
]);

function mapSkill(s: Record<string, unknown>) {
  return { ...s, group: s.group_name ?? "" };
}
function mapProject(p: Record<string, unknown>) {
  return { ...p, github: p.github_url ?? "", live: p.live_url ?? "" };
}

async function publicContent() {
  const [sRes, skRes, pRes] = await Promise.all([
    sb("pf_site_settings?select=key,value"),
    sb("pf_skills?select=*&order=sort_order.asc,id.asc"),
    sb("pf_projects?select=*&order=sort_order.asc,id.asc"),
  ]);
  if (!sRes.ok || !skRes.ok || !pRes.ok) return null;
  const settings: Record<string, string> = {};
  for (const row of await sRes.json()) settings[row.key] = row.value;
  return {
    settings,
    skills: (await skRes.json()).map(mapSkill),
    projects: (await pRes.json()).map(mapProject),
    configured: true,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!SB_URL || !SB_KEY) return json({ error: "Server is not configured yet." }, 500);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const action = String(body.action ?? "");

  try {
    // ---------- Public actions ----------
    if (action === "status") {
      const auth = await getAuth();
      const passwordSet = Boolean(auth?.password_hash);
      return json({
        configured: true,
        supabaseConfigured: true,
        adminPasswordSet: passwordSet,
        needsSetup: !passwordSet,
      });
    }

    if (action === "public-content") {
      const content = await publicContent();
      if (!content) return json({ settings: {}, skills: [], projects: [], configured: false });
      return json(content);
    }

    if (action === "setup") {
      const auth = await getAuth();
      if (!auth) return json({ error: "Admin is not ready yet." }, 500);
      if (auth.password_hash) return json({ error: "Admin password is already set. Please log in." }, 409);
      if (isLocked(auth)) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
      const code = str(body.code, 40).toUpperCase();
      const password = String(body.password ?? "");
      if (password.length < 8) return json({ error: "Choose a password of at least 8 characters." }, 400);
      const expired = !auth.setup_expires_at || new Date(auth.setup_expires_at).getTime() < Date.now();
      const ok = !expired && auth.setup_code_hash && auth.setup_code_salt &&
        await verifySecret(code, auth.setup_code_hash, auth.setup_code_salt);
      if (!ok) {
        await registerFailure(auth);
        await new Promise((r) => setTimeout(r, 600));
        return json({ error: expired ? "Setup code has expired." : "Wrong setup code." }, 401);
      }
      const { hash, salt } = await hashSecret(password);
      const saved = await patchAuth({
        password_hash: hash,
        password_salt: salt,
        setup_code_hash: null,
        setup_code_salt: null,
        setup_expires_at: null,
        failed_attempts: 0,
        locked_until: null,
      });
      if (!saved) return json({ error: "Could not save the password. Try again." }, 502);
      return json({ ok: true, token: await issueToken(auth.session_secret) });
    }

    if (action === "login") {
      const auth = await getAuth();
      if (!auth) return json({ error: "Admin is not ready yet." }, 500);
      if (!auth.password_hash) {
        return json({ error: "First-time setup needed.", needsSetup: true }, 409);
      }
      if (isLocked(auth)) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
      const ok = auth.password_salt &&
        await verifySecret(String(body.password ?? ""), auth.password_hash, auth.password_salt);
      if (!ok) {
        await registerFailure(auth);
        await new Promise((r) => setTimeout(r, 600));
        return json({ error: "Wrong password." }, 401);
      }
      await patchAuth({ failed_attempts: 0, locked_until: null });
      return json({ ok: true, token: await issueToken(auth.session_secret) });
    }

    // ---------- Authenticated actions ----------
    const auth = await getAuth();
    if (!auth) return json({ error: "Admin is not ready yet." }, 500);
    const header = req.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : String(body.token ?? "");
    if (!await verifyToken(auth.session_secret, token)) {
      return json({ error: "Not authorized. Please log in again." }, 401);
    }

    if (action === "change-password") {
      const ok = auth.password_hash && auth.password_salt &&
        await verifySecret(String(body.currentPassword ?? ""), auth.password_hash, auth.password_salt);
      if (!ok) return json({ error: "Current password is wrong." }, 401);
      const next = String(body.newPassword ?? "");
      if (next.length < 8) return json({ error: "Choose a password of at least 8 characters." }, 400);
      const { hash, salt } = await hashSecret(next);
      if (!await patchAuth({ password_hash: hash, password_salt: salt })) {
        return json({ error: "Could not save the password. Try again." }, 502);
      }
      return json({ ok: true, token: await issueToken(auth.session_secret) });
    }

    if (action === "overview") {
      const counts: Record<string, number> = {};
      for (const [name, table] of Object.entries({
        messages: "pf_messages", skills: "pf_skills",
        projects: "pf_projects", settings: "pf_site_settings",
      })) {
        const r = await fetch(`${SB_URL}/rest/v1/${table}?select=*`, {
          method: "HEAD",
          headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Prefer: "count=exact" },
        });
        const range = r.headers.get("content-range") ?? "";
        counts[name] = Number(range.split("/")[1]) || 0;
      }
      return json(counts);
    }

    if (action === "settings-get") {
      const r = await sb("pf_site_settings?select=key,value&order=key.asc");
      return json(await r.json(), r.ok ? 200 : 502);
    }
    if (action === "settings-put") {
      const settings = (body.settings ?? {}) as Record<string, unknown>;
      for (const [k, v] of Object.entries(settings)) {
        if (!SETTING_KEYS.has(k)) continue;
        const r = await sb("pf_site_settings", "POST", { key: k, value: str(v, 2000) });
        if (!r.ok) return json({ error: "Could not save settings." }, 502);
      }
      return json({ ok: true });
    }

    const TABLES: Record<string, string> = {
      skills: "pf_skills", projects: "pf_projects", messages: "pf_messages",
    };
    const resource = String(body.resource ?? "");
    if (TABLES[resource]) {
      const table = TABLES[resource];
      const id = Math.round(Number(body.id) || 0);
      if (action === "list") {
        const order = resource === "messages" ? "created_at.desc" : "sort_order.asc,id.asc";
        const r = await sb(`${table}?select=*&order=${order}&limit=200`);
        if (!r.ok) return json({ error: "Database request failed." }, 502);
        const rows = await r.json();
        return json(resource === "skills" ? rows.map(mapSkill)
          : resource === "projects" ? rows.map(mapProject) : rows);
      }
      if (action === "create" && resource !== "messages") {
        const payload = resource === "skills" ? cleanSkill(body.data ?? {}) : cleanProject(body.data ?? {});
        if (!(payload as { name?: string }).name && !(payload as { title?: string }).title) {
          return json({ error: "Name/title is required." }, 400);
        }
        const r = await sb(table, "POST", payload);
        if (!r.ok) return json({ error: "Could not save." }, 502);
        const rows = await r.json();
        return json(resource === "skills" ? rows.map(mapSkill) : rows.map(mapProject));
      }
      if (action === "update" && resource !== "messages") {
        if (!id) return json({ error: "Missing id" }, 400);
        const payload = resource === "skills" ? cleanSkill(body.data ?? {}) : cleanProject(body.data ?? {});
        const r = await sb(`${table}?id=eq.${id}`, "PATCH", payload);
        if (!r.ok) return json({ error: "Could not save." }, 502);
        const rows = await r.json();
        return json(resource === "skills" ? rows.map(mapSkill) : rows.map(mapProject));
      }
      if (action === "delete") {
        if (!id) return json({ error: "Missing id" }, 400);
        const r = await sb(`${table}?id=eq.${id}`, "DELETE");
        if (!r.ok) return json({ error: "Could not delete." }, 502);
        return json({ ok: true });
      }
    }

    if (action === "upload") {
      const data = String(body.data ?? "");
      const contentType = String(body.contentType ?? "");
      if (!/^image\/(jpeg|png|webp|gif)$/.test(contentType)) {
        return json({ error: "Only JPG, PNG, WebP or GIF images are allowed." }, 400);
      }
      if (!data || data.length > 5_000_000) {
        return json({ error: "Image is too large (max ~3.5MB)." }, 400);
      }
      let bytes: Uint8Array;
      try {
        bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      } catch {
        return json({ error: "Invalid image data." }, 400);
      }
      const base = String(body.filename ?? "image").toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-").slice(0, 80) || "image";
      const name = `${Date.now()}-${base}`;
      const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${name}`, {
        method: "POST",
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${SB_KEY}`,
          "Content-Type": contentType,
          "x-upsert": "false",
        },
        body: bytes,
      });
      if (!r.ok) return json({ error: "Image upload failed." }, 502);
      return json({ url: `${SB_URL}/storage/v1/object/public/${BUCKET}/${name}` });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    console.error("pf-admin error:", err instanceof Error ? err.message : "unknown");
    return json({ error: "Database request failed." }, 502);
  }
});
