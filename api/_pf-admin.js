// Shared helper: talk to the Supabase "pf-admin" Edge Function.
//
// Security model:
//  - The Supabase service-role key lives only inside Supabase's
//    function environment — never in Vercel, this repo, or the browser.
//  - The admin session token is kept in an HttpOnly, Secure,
//    SameSite=Strict cookie set by these routes. JavaScript on the
//    page can never read it, so an XSS bug cannot steal the session.
//  - Mutating requests must come from our own origin (CSRF defence
//    in depth, on top of SameSite=Strict).
//  - Request bodies are size-limited before anything is proxied.
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://chezhgwolzjgxjmgotfq.supabase.co').replace(/\/$/, '');
export const PF_ADMIN_URL = `${SUPABASE_URL}/functions/v1/pf-admin`;

export const ALLOWED_ORIGINS = new Set([
  'https://cmaworld.vercel.app',
  'https://chaudhary-muhammad-ahmad-portfolio.vercel.app',
]);

const COOKIE_NAME = 'pf_admin_session';
const COOKIE_MAX_AGE = 12 * 3600; // matches the Edge Function token TTL

export function setSecurityHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
}

export function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || String(req.headers['x-real-ip'] || '').trim();
  return /^[0-9a-fA-F:.]{3,64}$/.test(ip) ? ip : '';
}

// Returns true when the request may proceed. Browsers always send an
// Origin header on POST/PUT/DELETE, so a foreign Origin means CSRF.
export function originAllowed(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser client; cookie auth still applies
  return ALLOWED_ORIGINS.has(origin);
}

export function bodyTooLarge(req, maxBytes) {
  const len = Number(req.headers['content-length'] || 0);
  if (len > maxBytes) return true;
  try {
    return JSON.stringify(req.body || {}).length > maxBytes;
  } catch {
    return true;
  }
}

export function sessionToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ') && header.length < 512) return header.slice(7);
  const cookie = String(req.headers.cookie || '');
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE_NAME) {
      const value = rest.join('=');
      return value.length < 512 ? value : '';
    }
  }
  return '';
}

// Backwards-compatible name used by the admin routes.
export const bearerToken = sessionToken;

export function setSessionCookie(res, token) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${COOKIE_MAX_AGE}`,
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=0`,
  );
}

export async function callPfAdmin(body, token) {
  const resp = await fetch(PF_ADMIN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await resp.json().catch(() => ({}));
  return { status: resp.status, data };
}

export async function proxy(req, res, body, token, opts = {}) {
  setSecurityHeaders(res);
  if (!originAllowed(req)) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  try {
    const { status, data } = await callPfAdmin(
      { ...body, _ip: clientIp(req) },
      token,
    );
    const out = { ...(data || {}) };
    // Never hand the session token to page JavaScript: move it into
    // the HttpOnly cookie and strip it from the JSON response.
    if (out.token) {
      setSessionCookie(res, out.token);
      delete out.token;
    }
    if (opts.clearCookie) clearSessionCookie(res);
    return res.status(status).json(out);
  } catch (err) {
    console.error('pf-admin proxy error:', err && err.message);
    return res.status(502).json({ error: 'Could not reach the admin service. Please try again.' });
  }
}

export function methodNotAllowed(res, allow) {
  setSecurityHeaders(res);
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'Method not allowed' });
}
