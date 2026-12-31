// Admin content API — messages, skills, projects, settings, password.
// Thin proxy to the Supabase pf-admin Edge Function, which checks the
// session token and talks to the pf_* tables with Supabase's own
// service-role key. No secret is stored in Vercel or this repo.
// Auth: Authorization: Bearer <token> (issued by /api/admin-login).
import { proxy, bearerToken } from './_pf-admin.js';

export default async function handler(req, res) {
  const token = bearerToken(req);
  const resource = req.query.resource;
  const id = req.query.id;

  if (resource === 'password' && req.method === 'PUT') {
    const { currentPassword, newPassword } = req.body || {};
    return proxy(res, { action: 'change-password', currentPassword, newPassword }, token);
  }
  if (resource === 'settings') {
    if (req.method === 'GET') return proxy(res, { action: 'settings-get' }, token);
    if (req.method === 'PUT') {
      return proxy(res, { action: 'settings-put', settings: (req.body && req.body.settings) || {} }, token);
    }
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (['skills', 'projects', 'messages'].includes(resource)) {
    if (req.method === 'GET') return proxy(res, { action: 'list', resource }, token);
    if (req.method === 'POST') return proxy(res, { action: 'create', resource, data: req.body || {} }, token);
    if (req.method === 'PUT') return proxy(res, { action: 'update', resource, id, data: req.body || {} }, token);
    if (req.method === 'DELETE') return proxy(res, { action: 'delete', resource, id }, token);
    return res.status(405).json({ error: 'Method not allowed' });
  }
  return res.status(400).json({ error: 'Unknown resource' });
}
