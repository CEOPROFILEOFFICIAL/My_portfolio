// Shared helper: talk to the Supabase "pf-admin" Edge Function.
//
// The admin dashboard is connected to Supabase through this function.
// The Supabase service-role key lives only inside Supabase's function
// environment — it is never stored in Vercel, in this repo, or sent
// to the browser. These Vercel routes are thin same-origin proxies.
const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://chezhgwolzjgxjmgotfq.supabase.co').replace(/\/$/, '');
export const PF_ADMIN_URL = `${SUPABASE_URL}/functions/v1/pf-admin`;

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

export function bearerToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

export async function proxy(res, body, token) {
  try {
    const { status, data } = await callPfAdmin(body, token);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(status).json(data);
  } catch (err) {
    console.error('pf-admin proxy error:', err);
    return res.status(502).json({ error: 'Could not reach the admin service. Please try again.' });
  }
}
