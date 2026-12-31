// Admin image upload — proxied to the Supabase pf-admin Edge Function,
// which stores the image in the public "portfolio-images" Storage
// bucket using Supabase's own service-role key.
// Auth: Authorization: Bearer <token>. Body: { filename, contentType, data (base64) }.
import { proxy, bearerToken } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { filename, contentType, data } = req.body || {};
  return proxy(res, { action: 'upload', filename, contentType, data }, bearerToken(req));
}
