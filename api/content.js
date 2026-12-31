// Public content API — settings/skills/projects managed from the admin
// panel, served by the Supabase pf-admin Edge Function (public-content
// action). Only public content fields are returned. If Supabase is
// unreachable, this returns empty content with 200 so the page stays
// complete with its built-in content.
import { callPfAdmin, methodNotAllowed } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    const { status, data } = await callPfAdmin({ action: 'public-content' });
    if (status !== 200 || !data || data.configured !== true) {
      throw new Error(`pf-admin responded ${status}`);
    }
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(data);
  } catch (err) {
    console.error('Content API error:', err && err.message);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ settings: {}, skills: [], projects: [], configured: false });
  }
}
