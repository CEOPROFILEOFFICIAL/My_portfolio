// Admin setup status — proxied from the Supabase pf-admin Edge Function.
// Reports only booleans (configured / needs first-time setup), never secrets.
import { proxy } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return proxy(res, { action: 'status' });
}
