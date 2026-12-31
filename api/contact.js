// Vercel Serverless Function — receives the contact form and stores it in Supabase.
// Two ways it can save, in order:
//  1. Directly, if SUPABASE_URL + SUPABASE_SECRET_KEY are set in Vercel.
//  2. Through the Supabase Edge Function "pf-contact", which keeps the
//     service-role key inside Supabase — so contact works even before
//     any secret is added to Vercel. No secret ever reaches the browser.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, message, website } = req.body || {};
  // Honeypot: bots fill the hidden field, humans never see it.
  if (website) return res.status(200).json({ ok: true });
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are all required.' });
  }
  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
    return res.status(400).json({ error: 'Invalid input.' });
  }
  if (name.length > 80 || email.length > 120 || message.length > 2000) {
    return res.status(400).json({ error: 'Input too long.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }

  const payload = { name: name.trim(), email: email.trim(), message: message.trim() };
  const url = process.env.SUPABASE_URL || 'https://chezhgwolzjgxjmgotfq.supabase.co';
  const key = process.env.SUPABASE_SECRET_KEY;

  try {
    let resp;
    if (key) {
      resp = await fetch(`${url}/rest/v1/pf_messages`, {
        method: 'POST',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(payload),
      });
    } else {
      resp = await fetch(`${url}/functions/v1/pf-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }
    if (!resp.ok) {
      console.error('Contact save failed:', resp.status);
      return res.status(502).json({ error: 'Could not save your message. Please try again.' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact function error:', err);
    return res.status(502).json({ error: 'Could not save your message. Please try again.' });
  }
}
