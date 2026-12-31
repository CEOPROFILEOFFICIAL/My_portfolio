// Admin image upload — proxied to the Supabase pf-admin Edge Function,
// which validates the image bytes and stores it in the public
// "portfolio-images" Storage bucket using Supabase's own service-role
// key. Auth: HttpOnly session cookie. Body: { filename, contentType,
// data (base64) }, size-limited.
import { proxy, sessionToken, methodNotAllowed, bodyTooLarge, setSecurityHeaders } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (bodyTooLarge(req, 6_000_000)) {
    setSecurityHeaders(res);
    return res.status(413).json({ error: 'Image is too large (max ~3.5MB).' });
  }
  const { filename, contentType, data } = req.body || {};
  return proxy(req, res, {
    action: 'upload',
    filename: typeof filename === 'string' ? filename.slice(0, 120) : '',
    contentType: typeof contentType === 'string' ? contentType.slice(0, 60) : '',
    data: typeof data === 'string' ? data : '',
  }, sessionToken(req));
}
