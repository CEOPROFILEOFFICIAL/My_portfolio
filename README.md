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
[LinkedIn](https://www.linkedin.com/in/ch-m-ahmad-98756a383)

My personal portfolio website. I am a BCS student at **COMSATS University
Abbottabad**, on the **Campus Honor Roll with an SGPA of 3.89/4.00**
(2nd Semester, Spring 2026), focused on systems programming and
cybersecurity. Dark modern one-pager with an animated hero, a flip/drag **signature card**,
honour highlights, a photo frame, **services**, **education & honours**
(with grade percentages), skills with **proficiency percentages**,
**all of my GitHub projects**, an **experience & journey** timeline, **FAQ**, a working
contact form, a **Download CV** button that generates a printable CV from
the portfolio data, and a full **admin panel**.

## Projects shown on the site

- **Smart Exam Revision Planner** — live web app that ranks exam topics by priority
- **DSA Concept Simulator** — interactive Java app for learning algorithms visually
- **Musk Presents** — live business website with a contact form
- **My Portfolio** — this website
- **C Language — Basics to Advanced** — 15 standalone C programs with clear comments
- **School Management System** — object-oriented design project (private repository)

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
- **Web & Tools:** HTML & CSS **85%**, Git & GitHub **80%**, Vercel & Supabase **75%**

## Experience

- **BCS Student, COMSATS Abbottabad** — Campus Honor Roll, SGPA 3.89/4.00 (97.3%)
- **Musk Presents** — live business website with a Supabase-backed contact system
- **CMAWORLD Portfolio** — this site: CV generator, contact monitoring, admin dashboard
- **Smart Exam Revision Planner** — live study tool
- **DSA Concept Simulator** (Java) · **School Management System** (OOP, private) ·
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
- **Admin:** password-protected panel at `/admin.html`

## Admin panel

Open `/admin.html` on the live site and log in with the admin password
(`ADMIN_PASSWORD` env var). From there you can:

- **Overview** — dashboard cards for messages, skills, projects and settings,
  plus a clear setup notice if the environment variables below are missing.
- **Site Settings** — edit hero text, typing roles, bio, about paragraphs,
  facts, tool chips, contact email / GitHub / location. Changes go live instantly.
- **Skills** — add, edit, delete skills with proficiency bars.
- **Projects** — add, edit, delete projects, upload a project image
  (stored in Supabase Storage).
- **Messages** — read and delete contact-form submissions.

## Setup

### 1. Database (one-time)

In the Supabase dashboard go to **SQL Editor → New query**, paste the contents
of `supabase/schema.sql` and run it. This creates the `pf_messages`,
`pf_site_settings`, `pf_skills` and `pf_projects` tables with row-level
security enabled (only the secret key / Edge Function can access them).
The `pf_` prefix keeps them separate from other projects in the same
Supabase project. Deploy `supabase/functions/pf-contact` as an Edge
Function (JWT verification off — it validates input itself) so the
contact form can save messages without any Vercel secret.

### 2. Environment variables (Vercel)

In the Vercel project go to **Settings → Environment Variables** and add:

| Name                  | Value                                              |
| --------------------- | -------------------------------------------------- |
| `SUPABASE_URL`        | Project URL, e.g. `https://xyzcompany.supabase.co` |
| `SUPABASE_SECRET_KEY` | The secret API key (`sb_secret_…`)                 |
| `ADMIN_PASSWORD`      | Your chosen admin-panel password                   |

These are only needed for the **admin panel** (editing content and reading
messages). The public site and contact form already work without them.
Never paste the secret key or admin password into chat or code — add them
only in the Vercel dashboard. Redeploy after adding them.

### 3. Seed content

After the tables exist, the site pulls all content from the database.
Seed it via the admin panel, or ask your assistant to seed it for you.

### 4. Deploy

Push to the connected GitHub repo — Vercel deploys automatically. Or deploy
the folder directly with the Vercel CLI / MCP server.

## Structure

```
├── index.html          # the public site (built-in content + optional database content)
├── styles.css          # dark modern theme
├── script.js           # built-in content, typing, reveals, rendering, form
├── admin.html          # admin panel UI
├── admin.js            # admin panel logic
├── api/
│   ├── content.js      # public content API (no auth)
│   ├── contact.js      # contact form endpoint
│   ├── admin-login.js  # issues signed admin tokens
│   ├── admin-content.js# CRUD for settings/skills/projects/messages (token auth)
│   ├── admin-status.js # setup status (booleans only, never secret values)
│   └── admin-upload.js # image upload to Supabase Storage (token auth)
└── supabase/
    ├── schema.sql      # pf_* tables
    └── functions/pf-contact/index.ts  # contact Edge Function
```

---

<div align="center">

**Built by [Chaudhary Muhammad Ahmad](https://github.com/CEOPROFILEOFFICIAL)** · BCS student, COMSATS University Abbottabad · Campus Honor Roll, SGPA 3.89

⭐ If you like this portfolio, consider giving it a star!

</div>
