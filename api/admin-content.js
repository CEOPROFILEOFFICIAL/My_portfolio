// Admin content API — messages, skills, projects, settings, password.
// Thin proxy to the Supabase pf-admin Edge Function, which checks the
// session (HttpOnly cookie) and talks to the pf_* tables with
// Supabase's own service-role key. No secret is stored in Vercel.
import { proxy, sessionToken, methodNotAllowed, bodyTooLarge, setSecurityHeaders } from './_pf-admin.js';

export default async function handler(req, res) {
  if (bodyTooLarge(req, 65536)) {
    setSecurityHeaders(res);
    return res.status(413).json({ error: 'Request too large.' });
  }
  const token = sessionToken(req);
  const resource = req.query.resource;
  const id = req.query.id;

  if (resource === 'password' && req.method === 'PUT') {
    const { currentPassword, newPassword } = req.body || {};
    return proxy(req, res, {
      action: 'change-password',
      currentPassword: typeof currentPassword === 'string' ? currentPassword.slice(0, 128) : '',
      newPassword: typeof newPassword === 'string' ? newPassword.slice(0, 128) : '',
    }, token);
  }
  if (resource === 'settings') {
    if (req.method === 'GET') return proxy(req, res, { action: 'settings-get' }, token);
    if (req.method === 'PUT') {
      const settings = (req.body && typeof req.body.settings === 'object' && req.body.settings) || {};
      return proxy(req, res, { action: 'settings-put', settings }, token);
    }
    return methodNotAllowed(res, 'GET, PUT');
  }
  if (['skills', 'projects', 'messages'].includes(resource)) {
    if (req.method === 'GET') return proxy(req, res, { action: 'list', resource }, token);
    if (req.method === 'POST') return proxy(req, res, { action: 'create', resource, data: req.body || {} }, token);
    if (req.method === 'PUT') return proxy(req, res, { action: 'update', resource, id, data: req.body || {} }, token);
    if (req.method === 'DELETE') return proxy(req, res, { action: 'delete', resource, id }, token);
    return methodNotAllowed(res, 'GET, POST, PUT, DELETE');
  }
  setSecurityHeaders(res);
  return res.status(400).json({ error: 'Unknown resource' });
}
