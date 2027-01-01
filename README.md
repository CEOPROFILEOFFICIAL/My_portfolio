<div align="center">

# 🌐 Portfolio — Chaudhary Muhammad Ahmad

### *Dark, modern, and fully self-managed — my corner of the internet.*

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

</div>

## 🚀 Live demo

**[cmaworld.vercel.app](https://cmaworld.vercel.app)**
— open it to see the portfolio live, with the Campus Honor Roll (SGPA 3.89), all projects and achievements.

**Connect:** [GitHub](https://github.com/CEOPROFILEOFFICIAL) ·
[LinkedIn](https://www.linkedin.com/in/ch-m-ahmad-98756a383) ·
[Instagram (@ceoprofileofficial)](https://www.instagram.com/ceoprofileofficial) ·
[WhatsApp +92 327 1309696](https://wa.me/923271309696)

My personal portfolio website. I am a BCS student at **COMSATS University
Abbottabad**, on the **Campus Honor Roll with an SGPA of 3.89/4.00**
(2nd Semester, Spring 2026), focused on systems programming and
cybersecurity. Dark modern one-pager with an animated hero, a flip/drag **signature card**,
honour highlights, a photo frame, **services**, **education & honours**
(with grade percentages), skills with **proficiency percentages**,
**all of my GitHub projects**, an **experience & journey** timeline, **FAQ**, a working
contact form, a **Download CV** button that generates a printable CV from
the portfolio data, and a full **admin panel**.

## ✨ Micro-interactions

This site implements a 20-point micro-interactions design system in original
vanilla CSS/JS (`micro.css`, `micro.js`, `admin-micro.js`) — no libraries:
toggle squash (motion on/off), hold-to-confirm deletes in the admin panel,
magnetic Hire me button, tap pill glide navigation, skeleton handoff while
content loads, button-to-progress on the contact form, origin-aware mobile
menu, expanding project search, velocity tilt on the signature card, liquid
heart appreciation button, shared-element project detail morph, rubber-band
overscroll on horizontal strips, staggered list cascades, spring detent
journey scrubber, directional tab/filter slides, swipeable stacked toasts,
accordion FAQ reveal, copy-to-check contact buttons, parallax hero, and an
undo countdown ring where restoration is real (hidden project cards).
Every effect respects `prefers-reduced-motion`, works by keyboard and touch,
and never fakes progress, undo or counts.

## Projects shown on the site

- **Smart Exam Revision Planner** — live web app that ranks exam topics by priority
- **DSA Concept Simulator** — interactive Java app for learning algorithms visually, plus a live web sorting visualiser at https://dsa-concept-simulator.vercel.app
- **Musk Presents** — live business website with a contact form
- **My Portfolio** — this website
- **C Language — Basics to Advanced** — 15 standalone C programs with clear comments, plus a Student Grade Manager project (menu, search, sorting, file save/load) with a Makefile and 27 automatic tests
- **School Management System** — live school dashboard (students, teachers, classes, attendance, fees, results): https://school-management-system-cma.vercel.app · code: https://github.com/CEOPROFILEOFFICIAL/School-Management-System

## Education & achievements

- 🏆 **Campus Honor Roll** — COMSATS University Islamabad, Abbottabad Campus ·
  SGPA **3.89/4.00 (97.3%)**, 2nd Semester (Spring 2026), BCS programme
- **Intermediate (Pre-Engineering), 2025** — BISE Faisalabad ·
  **989/1200, Grade A+ (82.4%)**
- **Matric (Science Group), 2022** — BISE Faisalabad ·
  **1027/1100, Grade A+ (93.4%)**
- **Spoken English Certificate, 2023** — University of Agriculture,
  Faisalabad (Professional Training & Skill Development Centre)

## Skills

Percentages show proficiency based on coursework and projects:

- **Programming Languages:** C / C++ **85%**, Java **80%**, Python **75%**, JavaScript **75%**
- **Core Computer Science (studied at COMSATS):** Programming Fundamentals (PF) **90%**,
  Data Structures & Algorithms (DSA) **85%**, ICT **85%**,
  Software Engineering (SE) **80%**, DBMS / SQL **80%**
- **Web & Tools:** HTML & CSS **85%**, Git & GitHub **80%**, Vercel & Supabase **75%**,
  UI/UX Design **75%**, React **70%**

## Experience

- **BCS Student, COMSATS Abbottabad** — Campus Honor Roll, SGPA 3.89/4.00 (97.3%)
- **Musk Presents** — live business website with a Supabase-backed contact system
- **CMAWORLD Portfolio** — this site: CV generator, contact monitoring, admin dashboard
- **Smart Exam Revision Planner** — live study tool
- **DSA Concept Simulator** (Java + live web visualiser) · **School Management System** (live dashboard) ·
  **C Language** learning library

Languages: Urdu · English. Currently focused on systems programming,
cybersecurity, DSA problem solving and full-stack web basics.

The site always shows complete content: built-in content renders instantly,
and anything added later through the admin panel (Supabase) is merged in.
So the page never looks empty, even before the database is configured.

## Stack

- **Frontend:** hand-written HTML, CSS and JavaScript (no frameworks)
- **Hosting:** Vercel (static + serverless functions)
- **Database & storage:** Supabase (Postgres `pf_*` tables + Storage bucket `portfolio-images`)
- **Contact:** saves to Supabase `pf_messages` through the `pf-contact`
  Edge Function, so it works with no secret stored in Vercel
- **Admin:** password-protected dashboard at `/admin.html`, connected to
  Supabase through the `pf-admin` Edge Function — no secret stored in Vercel

## Admin panel

Open `/admin.html` on the live site. The dashboard is connected to
Supabase through the `pf-admin` Edge Function, so **no environment
variables or secret keys are needed in Vercel** — the Supabase
service-role key never leaves Supabase.

- **First-time setup** — enter the one-time setup code (sent to the
  owner) and choose your own admin password. Only a salted hash of the
  password is stored, in the private `pf_admin_auth` table. The setup
  code expires after 24 hours and stops working once the password is set.
- **Overview** — dashboard cards for messages, skills, projects, settings.
- **Messages** — read and delete contact-form submissions.
- **Skills** — add, edit, delete skills with percentages, groups and levels.
- **Projects** — add, edit, delete projects (GitHub/live links, status),
  upload a project image (stored in Supabase Storage).
- **Site Settings** — edit hero text, typing roles, bio, about paragraphs,
  facts, tool chips, contact links; also change the admin password.
  Changes go live on the site.

## Security

- **Headers:** strict Content-Security-Policy (scripts only from this
  site, no `unsafe-eval`), HSTS, `nosniff`, clickjacking protection
  (`frame-ancestors 'none'` + `X-Frame-Options: DENY`), restrictive
  Referrer/Permissions policies, `no-store` on admin + API routes.
- **Admin auth:** salted PBKDF2 password hash (600k iterations for new
  passwords), minimum 10-character passwords, global + per-IP
  brute-force lockout, generic error messages, and sessions in an
  `HttpOnly; Secure; SameSite=Strict` cookie that page JavaScript
  cannot read. Logging in or changing the password rotates the
  session secret, invalidating every older token.
- **CSRF/CORS:** mutating API requests must come from the site's own
  origin; Edge Functions only allow the portfolio's own origins.
- **Contact form:** honeypot, validation + length limits, and
  per-IP / per-email rate limiting.
- **Database:** RLS enabled on every `pf_*` table with no public
  policies and no anon/authenticated grants — direct API access is
  denied; only the Edge Functions (service role, inside Supabase)
  can read/write. The image bucket is public-read only, capped at
  4MB and image MIME types, and uploads are signature-checked.
- **Output safety:** all database/user content is HTML-escaped when
  rendered, and only `https://` URLs may become links or images.

## Setup (for a fresh copy)

1. In the Supabase dashboard go to **SQL Editor → New query**, paste
   `supabase/schema.sql` and run it. This creates the `pf_*` tables
   (including private `pf_admin_auth`) with row-level security on.
   The `pf_` prefix keeps them separate from other projects.
2. Deploy both Edge Functions with JWT verification **off** (they do
   their own validation/auth): `supabase/functions/pf-contact` for the
   contact form and `supabase/functions/pf-admin` for the dashboard.
3. Create a public Storage bucket named `portfolio-images` for project
   image uploads.
4. Seed the `pf_admin_auth` row with a one-time setup-code hash and a
   database-generated session secret, and seed skills/projects/settings
   (or add them from the dashboard after first-time setup).
5. Deploy this folder to Vercel. The only optional env var is
   `SUPABASE_URL` (the public project URL); no secret keys are needed.

## Structure

```
├── index.html          # the public site (built-in content + optional database content)
├── styles.css          # dark modern theme
├── script.js           # built-in content, typing, reveals, rendering, form
├── micro.css           # micro-interactions design system styles
├── micro.js            # micro-interactions layer (public site)
├── admin-micro.js      # hold-to-confirm + tab slide (admin)
├── admin.html          # admin panel UI
├── admin.js            # admin panel logic
├── api/
│   ├── content.js      # public content API (no auth)
│   ├── contact.js      # contact form endpoint
│   ├── _pf-admin.js    # shared proxy helper to the pf-admin Edge Function
│   ├── admin-login.js  # login + first-time setup (proxy)
│   ├── admin-content.js# CRUD for settings/skills/projects/messages (proxy)
│   ├── admin-status.js # setup status (booleans only, never secret values)
│   └── admin-upload.js # image upload to Supabase Storage (proxy)
├── profile.jpg         # profile photo (About frame, signature card, og:image)
├── profile.svg         # same photo embedded, fallback for repo-only deploys
└── supabase/
    ├── schema.sql      # pf_* tables (incl. private pf_admin_auth)
    └── functions/
        ├── pf-contact/index.ts  # contact Edge Function
        └── pf-admin/index.ts    # admin auth + CRUD Edge Function
```

---

<div align="center">

**Built by [Chaudhary Muhammad Ahmad](https://github.com/CEOPROFILEOFFICIAL)** · BCS student, COMSATS University Abbottabad · Campus Honor Roll, SGPA 3.89

⭐ If you like this portfolio, consider giving it a star!

</div>

## Open source

All public repositories are listed in the portfolio Open Source section, with a short "How I work" process strip (understand → design → build & test → deploy & document).
