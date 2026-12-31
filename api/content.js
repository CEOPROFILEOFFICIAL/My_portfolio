// Public content API — settings/skills/projects managed from the admin
// panel, served by the Supabase pf-admin Edge Function (public-content
// action). The website always renders complete built-in content first,
// then merges this in. If Supabase is unreachable, this returns empty
// content with 200 (not an error), so the page stays perfect.
import { callPfAdmin } from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { status, data } = await callPfAdmin({ action: 'public-content' });
    if (status !== 200 || !data || data.configured !== true) {
      throw new Error(`pf-admin responded ${status}`);
    }
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(data);
  } catch (err) {
    console.error('Content API error:', err);
    return res.status(200).json({ settings: {}, skills: [], projects: [], configured: false });
  }
}
