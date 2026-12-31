// Admin login + first-time setup — proxied to the Supabase pf-admin
// Edge Function, which verifies the salted password hash stored in
// Supabase and issues a signed session token. No ADMIN_PASSWORD env
// var is needed: the owner chooses the password on first-time setup
// using a one-time setup code.
import { proxy } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { password, code, setup } = req.body || {};
  if (setup) {
    return proxy(res, { action: 'setup', code: code || '', password: password || '' });
  }
  return proxy(res, { action: 'login', password: password || '' });
}
