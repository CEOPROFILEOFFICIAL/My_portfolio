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
const ALLOWED_ORIGINS = new Set([
  "https://cmaworld.vercel.app",
  "https://chaudhary-muhammad-ahmad-portfolio.vercel.app",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "content-type, authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

// New hashes use 600k iterations (OWASP guidance for PBKDF2-HMAC-SHA256).
// Verification also accepts the legacy 120k so the existing admin
// password / setup code keep working; hashes upgrade on next change.
const PBKDF2_ITERATIONS = 600_000;
const PBKDF2_LEGACY_ITERATIONS = 120_000;
const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 128;
const TOKEN_TTL_MS = 12 * 3600 * 1000;
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;
const BUCKET = "portfolio-images";

let currentReq: Request | null = null;
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...(currentReq ? corsHeaders(currentReq) : {}),
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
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

async function pbkdf2(
  secret: string,
  saltHex: string,
  iterations: number = PBKDF2_ITERATIONS,
): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations },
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
  if (timingSafeEqual(await pbkdf2(secret, salt), hash)) return true;
  return timingSafeEqual(
    await pbkdf2(secret, salt, PBKDF2_LEGACY_ITERATIONS),
    hash,
  );
}
function validNewPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH &&
    password.length <= MAX_PASSWORD_LENGTH;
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
  if (exp > Date.now() + TOKEN_TTL_MS + 60_000) return false;
  if (token.length > 256) return false;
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

// Per-IP brute-force throttle (in addition to the global lockout).
// IPs are stored only as SHA-256 hashes in pf_rate_limits.
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return toHex(digest);
}
async function ipRateKey(ip: string): Promise<string> {
  return ip ? await sha256Hex(`admin-auth:${ip}`) : "";
}
async function ipIsLocked(ip: string): Promise<boolean> {
  const key = await ipRateKey(ip);
  if (!key) return false;
  try {
    const r = await sb(`pf_rate_limits?key=eq.${key}&select=locked_until`);
    if (!r.ok) return false;
    const rows = await r.json();
    const until = rows[0]?.locked_until;
    return Boolean(until && new Date(until).getTime() > Date.now());
  } catch {
    return false;
  }
}
async function registerIpFailure(ip: string): Promise<void> {
  const key = await ipRateKey(ip);
  if (!key) return;
  try {
    const now = Date.now();
    const r = await sb(`pf_rate_limits?key=eq.${key}&select=*`);
    const rows = r.ok ? await r.json() : [];
    const row = rows[0];
    const windowStart = row ? new Date(row.window_start).getTime() : 0;
    if (!row || now - windowStart > LOCK_MS) {
      await sb("pf_rate_limits", "POST", {
        key,
        window_start: new Date(now).toISOString(),
        count: 1,
        locked_until: null,
        updated_at: new Date(now).toISOString(),
      });
      return;
    }
    const count = (row.count ?? 0) + 1;
    await sb(`pf_rate_limits?key=eq.${key}`, "PATCH", {
      count,
      locked_until: count >= MAX_FAILED
        ? new Date(now + LOCK_MS).toISOString()
        : null,
      updated_at: new Date(now).toISOString(),
    });
  } catch {
    // Global lockout still applies if throttling storage fails.
  }
}
async function clearIpFailures(ip: string): Promise<void> {
  const key = await ipRateKey(ip);
  if (!key) return;
  try {
    await sb(`pf_rate_limits?key=eq.${key}`, "DELETE");
  } catch { /* ignore */ }
}
// Rotate the session secret so every previously issued token dies.
// Used on login, setup and password change (single-admin site).
async function rotateSession(auth: AuthRow): Promise<string> {
  const secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const saved = await patchAuth({ session_secret: secret });
  return issueToken(saved ? secret : auth.session_secret);
}

// ---- Input whitelisting ----
function str(v: unknown, max: number): string {
  return String(v ?? "").trim().slice(0, max);
}
function cleanUrl(v: unknown): string {
  const s = str(v, 500);
  if (!s) return "";
  if (s === "/") return s;
  // https only: blocks javascript:/data:/vbscript: and mixed content.
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : "";
}
function cleanSkill(body: Record<string, unknown>) {
  return {
    name: str(body.name, 80),
    percent: Math.max(0, Math.min(100, Math.round(Number(body.percent) || 0))),
    description: str(body.description, 500),
    group_name: str(body.group ?? body.group_name, 60),
    level: str(body.level, 60),
    sort_order: Math.max(-1000, Math.min(1000, Math.round(Number(body.sort_order) || 0))),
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
    sort_order: Math.max(-1000, Math.min(1000, Math.round(Number(body.sort_order) || 0))),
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
    sb("pf_skills?select=id,name,percent,description,group_name,level,sort_order&order=sort_order.asc,id.asc"),
    sb("pf_projects?select=id,title,description,language,link,image_url,tags,sort_order,github_url,live_url,status&order=sort_order.asc,id.asc"),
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
  currentReq = req;
  const origin = req.headers.get("origin");
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return json({ error: "Forbidden." }, 403);
  }
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!SB_URL || !SB_KEY) return json({ error: "Admin is not ready yet." }, 500);

  const raw = await req.text();
  if (raw.length > 6_500_000) return json({ error: "Request too large." }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const action = String(body.action ?? "");
  if (action !== "upload" && raw.length > 65536) {
    return json({ error: "Request too large." }, 413);
  }
  const clientIp = String(body._ip ?? "").trim() ||
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();

  try {
    // ---------- Public actions ----------
    if (action === "status") {
      const auth = await getAuth();
      const passwordSet = Boolean(auth?.password_hash);
      const header = req.headers.get("authorization") ?? "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : "";
      const authenticated = Boolean(
        auth && token && await verifyToken(auth.session_secret, token),
      );
      return json({
        configured: true,
        supabaseConfigured: true,
        adminPasswordSet: passwordSet,
        needsSetup: !passwordSet,
        authenticated,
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
      if (isLocked(auth) || await ipIsLocked(clientIp)) {
        return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
      }
      const code = str(body.code, 40).toUpperCase();
      const password = String(body.password ?? "");
      if (!validNewPassword(password)) {
        return json({
          error: "Choose a strong password of at least 10 characters.",
        }, 400);
      }
      const expired = !auth.setup_expires_at || new Date(auth.setup_expires_at).getTime() < Date.now();
      const ok = !expired && auth.setup_code_hash && auth.setup_code_salt &&
        await verifySecret(code, auth.setup_code_hash, auth.setup_code_salt);
      if (!ok) {
        await registerFailure(auth);
        await registerIpFailure(clientIp);
        await new Promise((r) => setTimeout(r, 600));
        return json({ error: "Wrong or expired setup code." }, 401);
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
      await clearIpFailures(clientIp);
      return json({ ok: true, token: await rotateSession(auth) });
    }

    if (action === "login") {
      const auth = await getAuth();
      if (!auth) return json({ error: "Admin is not ready yet." }, 500);
      if (!auth.password_hash) {
        return json({ error: "First-time setup needed.", needsSetup: true }, 409);
      }
      if (isLocked(auth) || await ipIsLocked(clientIp)) {
        return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
      }
      const candidate = String(body.password ?? "");
      const ok = candidate.length <= MAX_PASSWORD_LENGTH && auth.password_salt &&
        await verifySecret(candidate, auth.password_hash, auth.password_salt);
      if (!ok) {
        await registerFailure(auth);
        await registerIpFailure(clientIp);
        await new Promise((r) => setTimeout(r, 600));
        return json({ error: "Wrong password." }, 401);
      }
      await patchAuth({ failed_attempts: 0, locked_until: null });
      await clearIpFailures(clientIp);
      return json({ ok: true, token: await rotateSession(auth) });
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
      if (!validNewPassword(next)) {
        return json({
          error: "Choose a strong password of at least 10 characters.",
        }, 400);
      }
      if (next === String(body.currentPassword ?? "")) {
        return json({ error: "New password must be different." }, 400);
      }
      const { hash, salt } = await hashSecret(next);
      if (!await patchAuth({
        password_hash: hash,
        password_salt: salt,
        failed_attempts: 0,
        locked_until: null,
      })) {
        return json({ error: "Could not save the password. Try again." }, 502);
      }
      // Rotating the session secret invalidates every old token.
      return json({ ok: true, token: await rotateSession(auth) });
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
        let value = str(v, 2000);
        if (k === "contact_github_url" || k === "contact_linkedin_url") {
          value = cleanUrl(v);
        } else if (k === "contact_email") {
          value = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(value)
            ? value.toLowerCase()
            : "";
        }
        const r = await sb("pf_site_settings", "POST", { key: k, value });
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
      const contentType = String(body.contentType ?? "").toLowerCase();
      const EXT: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
      };
      if (!EXT[contentType]) {
        return json({ error: "Only JPG, PNG, WebP or GIF images are allowed." }, 400);
      }
      if (!data || data.length > 5_000_000 || !/^[A-Za-z0-9+/=\s]+$/.test(data)) {
        return json({ error: "Image is too large (max ~3.5MB)." }, 400);
      }
      let bytes: Uint8Array;
      try {
        bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      } catch {
        return json({ error: "Invalid image data." }, 400);
      }
      if (bytes.length === 0 || bytes.length > 3_500_000) {
        return json({ error: "Image is too large (max ~3.5MB)." }, 400);
      }
      // Verify the actual file signature matches the claimed type.
      // This blocks renamed scripts/SVG/HTML from being stored.
      const head = Array.from(bytes.slice(0, 12));
      const ascii = (from: number, to: number) =>
        String.fromCharCode(...head.slice(from, to));
      const signatureOk =
        (contentType === "image/jpeg" && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) ||
        (contentType === "image/png" &&
          head.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10") ||
        (contentType === "image/gif" && ["GIF87a", "GIF89a"].includes(ascii(0, 6))) ||
        (contentType === "image/webp" && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP");
      if (!signatureOk) {
        return json({ error: "File content does not match an allowed image type." }, 400);
      }
      const base = String(body.filename ?? "image").toLowerCase()
        .replace(/\.[a-z0-9]+$/, "")
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60) || "image";
      const name = `${Date.now()}-${base}.${EXT[contentType]}`;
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
