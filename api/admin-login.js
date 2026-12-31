// Admin login + first-time setup + logout — proxied to the Supabase
// pf-admin Edge Function, which verifies the salted password hash
// stored in Supabase and issues a signed session token. The token is
// moved into an HttpOnly cookie by the proxy; it is never returned
// to page JavaScript.
import { proxy, methodNotAllowed, bodyTooLarge, setSecurityHeaders, clearSessionCookie, originAllowed } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (bodyTooLarge(req, 4096)) {
    setSecurityHeaders(res);
    return res.status(413).json({ error: 'Request too large.' });
  }
  const { password, code, setup, logout } = req.body || {};
  if (logout) {
    setSecurityHeaders(res);
    if (!originAllowed(req)) return res.status(403).json({ error: 'Forbidden.' });
    clearSessionCookie(res);
    return res.status(200).json({ ok: true });
  }
  if (setup) {
    return proxy(req, res, {
      action: 'setup',
      code: typeof code === 'string' ? code.slice(0, 40) : '',
      password: typeof password === 'string' ? password.slice(0, 128) : '',
    });
  }
  return proxy(req, res, {
    action: 'login',
    password: typeof password === 'string' ? password.slice(0, 128) : '',
  });
}
