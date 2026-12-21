# Admission Arena — Entrance Examination & Admission Portal

*Your Complete Guide to College Admissions.*

A full-stack, data-driven educational portal: entrance examination database
(50+ exams), exam calendar, West Bengal admission portal, college directory
with verified WBJEE cutoffs, college finder & predictor, resources library,
student enquiry system, WhatsApp lead generation, admin CMS and SEO.

## Tech stack (pragmatic, no-card deploy friendly)

- **Node.js + Express** server-rendered pages (fast, SEO-friendly, no build step)
- **SQLite** via built-in `node:sqlite` (Node ≥ 22.5) — zero database setup
- Vanilla CSS/JS, mobile-first, navy/white/orange with colourful category accents
- Deploys free on **Railway** (no card) like the Placement Dashboard

## Run locally

```bash
npm install
npm start          # http://localhost:5100
npm run seed       # re-seed exams/colleges/cutoffs from data files
```

Environment variables:

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | Server port | `5100` |
| `ADMIN_PASSWORD` | Admin dashboard password | `change-me` (**change before deploy**) |
| `SESSION_SECRET` | Admin cookie signing secret | dev default (**change before deploy**) |
| `DB_PATH` | SQLite file path | `data/portal.db` |

Admin: `/admin` → login → dashboard (counts, enquiries, WhatsApp clicks),
CRUD for exams and colleges with source URL + last-verified fields.

## Deploy on Railway (no card)

1. Push this folder to a GitHub repository.
2. Railway → New Project → Deploy from GitHub repo.
3. Railway auto-detects Node; start command `npm start`. It sets `PORT`.
4. Add variables: `ADMIN_PASSWORD`, `SESSION_SECRET`.
5. Generate a public domain in Railway → Settings → Networking.
6. Note: Railway free-tier disk is ephemeral — SQLite data (enquiries,
   admin edits) can reset on redeploy. Seed data auto-loads on first boot.
   For permanent data, attach a Railway volume and set `DB_PATH` to it,
   or migrate to Postgres later.
7. After deploy: add the domain to Google Search Console, submit
   `/sitemap.xml`, and put the website link in the Admission Arena Instagram (@admission.arena) and YouTube (@AdmissionArenaIndia) bios.

## Data verification policy (important)

- **Never invent dates or fees.** Exams without a verified official
  notification show **“Official Notification Awaited”** with the official
  website link and last-verified date.
- Verified current-cycle data lives in `data/verified-updates.js` with source
  notes; base records in `data/seed-data.js`. Every exam record carries
  `source_url`, `verification_status` and `last_verified` (visible in admin).
- College fees/placements are shown only where verified from official/NIRF
  sources; otherwise the page says to confirm on the official website.
- Historical cutoffs are labelled with year, round, category and quota and
  are a guide, never a guarantee.
- To update an exam when its notification drops: Admin → Manage Exams →
  Edit → set status, dates JSON, fee, source URL and last-verified date.

## Project structure

```
server/index.js      Routes: home, search, exams, calendar, WB portal,
                     colleges, predictor, resources, FAQ, enquiry, admin, SEO
server/db.js         SQLite schema + seeding
server/views.js      Layout, cards, FAQ, WhatsApp CTAs
data/seed-data.js    Exams, colleges, verified cutoffs, updates
data/verified-updates.js  Current-cycle verified overrides with sources
data/faqs.js         Rich student FAQ generation + site FAQ
data/photo-sources.md     College photo sources
public/css, public/js, public/img (college + hero photos)
screenshots/         Homepage / exam / college / predictor screenshots
```

## Roadmap (next phases)

1. Custom domain + Google Search Console + Analytics; WhatsApp click goals.
2. More verified college data (fees/hostel/placements) and cutoff years;
   JEE Main predictor; branch-wise predictor for all branches.
3. Exam comparison tool, eligibility checker, application tracker (student login).
4. Blog/news publishing from admin; syllabus PDF uploads (official only).
5. Automated official-notification monitoring with admin review queue —
   never auto-publish unverified dates.
6. Postgres migration + persistent storage when traffic/enquiries grow.
