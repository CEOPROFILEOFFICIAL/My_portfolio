// Admin setup/session status — proxied from the Supabase pf-admin
// Edge Function. Reports only booleans (configured / needs setup /
// currently authenticated), never secrets.
import { proxy, methodNotAllowed, sessionToken } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  return proxy(req, res, { action: 'status' }, sessionToken(req));
}
