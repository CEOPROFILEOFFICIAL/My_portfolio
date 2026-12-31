-- ============================================================
-- Portfolio database schema (Supabase)
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run: every statement is idempotent.
-- ============================================================

-- Contact form submissions (read/write via the serverless function only)
create table if not exists pf_messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz default now()
);
alter table pf_messages enable row level security;

-- Site-wide editable text: hero, about, facts, contact info (key -> value)
create table if not exists pf_site_settings (
  key text primary key,
  value text not null default ''
);
alter table pf_site_settings enable row level security;

-- Skills with proficiency bars
create table if not exists pf_skills (
  id bigint generated always as identity primary key,
  name text not null,
  percent int not null default 80 check (percent >= 0 and percent <= 100),
  description text not null default '',
  sort_order int not null default 0
);
alter table pf_skills enable row level security;

-- Projects (image_url points at the public portfolio-images bucket)
create table if not exists pf_projects (
  id bigint generated always as identity primary key,
  title text not null,
  description text not null default '',
  language text not null default 'Web',
  link text not null default '',
  image_url text not null default '',
  tags text[] not null default '{}',
  sort_order int not null default 0,
  created_at timestamptz default now()
);
alter table pf_projects enable row level security;

-- NOTE: with RLS enabled and no public policies, only the secret key
-- (used by the Vercel serverless functions) can read/write these tables.
-- The public website reads through /api/content, never directly.

-- Contact form also works without any Vercel secret through the
-- Supabase Edge Function in supabase/functions/pf-contact, which
-- inserts into pf_messages using Supabase's own service-role key.

-- Admin auth (private): salted password hash + one-time setup code hash.
-- The session secret is generated inside the database. RLS is on with no
-- public policies and anon/authenticated have no grants, so only the
-- pf-admin Edge Function (service role, inside Supabase) can touch it.
create table if not exists pf_admin_auth (
  id int primary key check (id = 1),
  password_hash text,
  password_salt text,
  setup_code_hash text,
  setup_code_salt text,
  setup_expires_at timestamptz,
  session_secret text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz default now()
);
alter table pf_admin_auth enable row level security;
revoke all on pf_admin_auth from anon, authenticated;

-- Extra content columns used by the admin dashboard / public site.
alter table pf_skills add column if not exists group_name text not null default '';
alter table pf_skills add column if not exists level text not null default '';
alter table pf_projects add column if not exists github_url text not null default '';
alter table pf_projects add column if not exists live_url text not null default '';
alter table pf_projects add column if not exists status text not null default '';

-- The admin dashboard is connected to Supabase through the pf-admin
-- Edge Function (supabase/functions/pf-admin): it verifies the admin
-- password hash, issues signed session tokens and performs CRUD on the
-- pf_* tables. No secret key or admin password is stored in Vercel.

-- Security hardening (2026-12-31):
--  * pf_rate_limits: DB-backed throttling for admin login/setup
--    (per-IP) and the contact form (per-IP + per-email). Identifiers
--    are stored only as SHA-256 hashes.
--  * No anon/authenticated grants on any pf_* table (RLS on, no
--    public policies = deny-all for direct API access; only the
--    Edge Functions' service role can touch the data).
--  * portfolio-images bucket: 4MB limit, image MIME types only.
create table if not exists pf_rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table pf_rate_limits enable row level security;
revoke all on pf_rate_limits from anon, authenticated;
revoke all on pf_messages, pf_skills, pf_projects, pf_site_settings,
  pf_admin_auth from anon, authenticated;
update storage.buckets
  set file_size_limit = 4194304,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
  where id = 'portfolio-images';
