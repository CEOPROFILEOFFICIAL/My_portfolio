// Vercel Serverless Function — receives the contact form and stores it
// in Supabase through the "pf-contact" Edge Function, which keeps the
// service-role key inside Supabase and applies rate limiting. No
// secret is stored in Vercel or ever reaches the browser.
import {
  setSecurityHeaders, methodNotAllowed, bodyTooLarge, originAllowed, clientIp,
} from './_pf-admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  setSecurityHeaders(res);
  if (!originAllowed(req)) return res.status(403).json({ error: 'Forbidden.' });
  if (bodyTooLarge(req, 16384)) return res.status(413).json({ error: 'Request too large.' });

  const { name, email, message, website } = req.body || {};
  // Honeypot: bots fill the hidden field, humans never see it.
  if (website) return res.status(200).json({ ok: true });
  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
    return res.status(400).json({ error: 'Name, email and message are all required.' });
  }
  const clean = {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    message: message.trim(),
  };
  if (!clean.name || !clean.email || !clean.message) {
    return res.status(400).json({ error: 'Name, email and message are all required.' });
  }
  if (clean.name.length > 80 || clean.email.length > 120 || clean.message.length > 2000) {
    return res.status(400).json({ error: 'Input too long.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }

  const url = (process.env.SUPABASE_URL || 'https://chezhgwolzjgxjmgotfq.supabase.co').replace(/\/$/, '');
  try {
    const resp = await fetch(`${url}/functions/v1/pf-contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...clean, _ip: clientIp(req) }),
    });
    if (resp.status === 429) {
      return res.status(429).json({ error: 'Too many messages. Please try again later.' });
    }
    if (!resp.ok) {
      console.error('Contact save failed:', resp.status);
      return res.status(502).json({ error: 'Could not save your message. Please try again.' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact function error:', err && err.message);
    return res.status(502).json({ error: 'Could not save your message. Please try again.' });
  }
}
