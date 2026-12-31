// Admin setup status — reports only whether the required environment
// variables are present (true/false), never their values. The admin
// page uses this to show a clear setup notice instead of failing.
export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const adminPasswordSet = Boolean(process.env.ADMIN_PASSWORD);
  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
  );
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    configured: adminPasswordSet && supabaseConfigured,
    adminPasswordSet,
    supabaseConfigured,
  });
}
