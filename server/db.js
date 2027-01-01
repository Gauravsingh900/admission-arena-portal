const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const seed = require('../data/seed-data');
const verified = require('../data/verified-updates');

// Persistent storage: if a Railway volume is attached, Railway sets
// RAILWAY_VOLUME_MOUNT_PATH and the DB lives there, surviving redeploys.
const DB_PATH = process.env.DB_PATH
  || (process.env.RAILWAY_VOLUME_MOUNT_PATH
    ? path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, 'portal.db')
    : path.join(__dirname, '..', 'data', 'portal.db'));
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode=WAL;');

db.exec(`
CREATE TABLE IF NOT EXISTS exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  category TEXT NOT NULL, authority TEXT, official_website TEXT, course TEXT, intro TEXT,
  eligibility TEXT, pattern TEXT, syllabus TEXT, counselling TEXT, application_fee TEXT,
  status TEXT DEFAULT 'awaiting', dates TEXT DEFAULT '[]', verification_status TEXT,
  last_verified TEXT, source_note TEXT, source_url TEXT, featured INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS colleges (
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  city TEXT, state TEXT, location TEXT, official_website TEXT, established TEXT, intro TEXT,
  courses TEXT, admission_routes TEXT, eligibility TEXT, fees TEXT, placement TEXT, featured INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS cutoffs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, college_slug TEXT NOT NULL, exam TEXT NOT NULL,
  branch TEXT NOT NULL, closing_rank INTEGER NOT NULL, year INTEGER, round TEXT, category TEXT, quota TEXT
);
CREATE TABLE IF NOT EXISTS enquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, whatsapp TEXT, qualification TEXT, course TEXT,
  exam TEXT, state TEXT, rank TEXT, query TEXT, consent INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS wa_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT, context TEXT, page TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pageviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT, path TEXT, referrer_host TEXT, device TEXT,
  visitor_hash TEXT, day TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, body TEXT, exam_slug TEXT, kind TEXT, published TEXT
);
-- Anonymous conversion events (WhatsApp/call clicks, enquiry success,
-- predictor/finder use). Event + placement + page path only: no names,
-- phone numbers, IPs or query strings are ever stored here.
CREATE TABLE IF NOT EXISTS conversion_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, context TEXT,
  page_path TEXT, day TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

function seedAll(force = false) {
  const count = db.prepare('SELECT COUNT(*) c FROM exams').get().c;
  if (count > 0 && !force) return false;
  if (force) db.exec('DELETE FROM exams; DELETE FROM colleges; DELETE FROM cutoffs; DELETE FROM updates;');
  const insExam = db.prepare(`INSERT INTO exams (slug,name,category,authority,official_website,course,intro,eligibility,pattern,syllabus,counselling,application_fee,status,dates,verification_status,last_verified,source_note,source_url,featured)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const raw of seed.exams) {
    const e = { ...raw, ...(verified.exams[raw.slug] || {}) };
    insExam.run(e.slug, e.name, e.category, e.authority, e.official_website, e.course, e.intro,
      e.eligibility, e.pattern, e.syllabus, e.counselling, e.application_fee, e.status,
      JSON.stringify(e.dates || []), e.verification_status, e.last_verified, e.source_note,
      e.source_url || e.official_website, e.featured || 0);
  }
  const insCol = db.prepare(`INSERT INTO colleges (slug,name,city,state,location,official_website,established,intro,courses,admission_routes,eligibility,fees,placement,featured)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const raw of seed.colleges) {
    const c = { ...raw, ...(verified.colleges[raw.slug] || {}) };
    insCol.run(c.slug, c.name, c.city, c.state, c.location, c.official_website, c.established,
      c.intro, c.courses, c.admission_routes, c.eligibility, c.fees, c.placement, c.featured || 0);
  }
  const insCut = db.prepare('INSERT INTO cutoffs (college_slug,exam,branch,closing_rank,year,round,category,quota) VALUES (?,?,?,?,?,?,?,?)');
  for (const c of seed.cutoffs) insCut.run(c.college_slug, c.exam, c.branch, c.closing_rank, c.year, c.round, c.category, c.quota);
  const insUpd = db.prepare('INSERT INTO updates (title,body,exam_slug,kind,published) VALUES (?,?,?,?,?)');
  for (const u of [...verified.updates, ...seed.updates]) insUpd.run(u.title, u.body, u.exam_slug, u.kind, u.published);
  return true;
}
seedAll(false);
// Sync newly added seed colleges/cutoffs into an existing DB (never overwrite admin edits).
(function syncNew() {
  // Sync newly added seed exams into an existing DB (never overwrite admin edits).
  const insExam = db.prepare(`INSERT OR IGNORE INTO exams (slug,name,category,authority,official_website,course,intro,eligibility,pattern,syllabus,counselling,application_fee,status,dates,verification_status,last_verified,source_note,source_url,featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const raw of seed.exams) {
    const e = { ...raw, ...(verified.exams[raw.slug] || {}) };
    insExam.run(e.slug, e.name, e.category, e.authority, e.official_website, e.course, e.intro,
      e.eligibility, e.pattern, e.syllabus, e.counselling, e.application_fee, e.status,
      JSON.stringify(e.dates || []), e.verification_status, e.last_verified, e.source_note,
      e.source_url || e.official_website, e.featured || 0);
  }
  const insCol = db.prepare(`INSERT OR IGNORE INTO colleges (slug,name,city,state,location,official_website,established,intro,courses,admission_routes,eligibility,fees,placement,featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const raw of seed.colleges) {
    const c = { ...raw, ...(verified.colleges[raw.slug] || {}) };
    insCol.run(c.slug, c.name, c.city, c.state, c.location, c.official_website, c.established, c.intro, c.courses, c.admission_routes, c.eligibility, c.fees, c.placement, c.featured || 0);
  }
  const has = db.prepare('SELECT 1 FROM cutoffs WHERE college_slug=? AND exam=? AND branch=? AND year=?');
  const insCut = db.prepare('INSERT INTO cutoffs (college_slug,exam,branch,closing_rank,year,round,category,quota) VALUES (?,?,?,?,?,?,?,?)');
  for (const c of seed.cutoffs) if (!has.get(c.college_slug, c.exam, c.branch, c.year))
    insCut.run(c.college_slug, c.exam, c.branch, c.closing_rank, c.year, c.round, c.category, c.quota);
  // Narrow corrections for DBs seeded before these fixes (never touches admin data beyond these).
  db.prepare("UPDATE exams SET status='expected' WHERE slug='cat' AND status='announced' AND verification_status LIKE '%Result Awaited%'").run();
  // BITSAT 2027 registration opening revised 21 -> 23 Dec 2026 (official BITS
  // site, verified 22 Dec 2026). Only touches rows still showing the old date.
  const bitsat = verified.exams['bitsat'];
  db.prepare("UPDATE exams SET dates=?, source_note=?, last_verified=? WHERE slug='bitsat' AND dates LIKE '%21 Dec 2026%'")
    .run(JSON.stringify(bitsat.dates), bitsat.source_note, bitsat.last_verified);
  if (!db.prepare("SELECT 1 FROM updates WHERE exam_slug='bitsat' AND published='2026-12-22'").get()) {
    const u = verified.updates.find(x => x.exam_slug === 'bitsat' && x.published === '2026-12-22');
    if (u) db.prepare('INSERT INTO updates (title,body,exam_slug,kind,published) VALUES (?,?,?,?,?)')
      .run(u.title, u.body, u.exam_slug, u.kind, u.published);
  }
  db.prepare("UPDATE exams SET source_note=REPLACE(source_note,'Dates below are','Dates above are') WHERE slug='jee-main'").run();
  // 23 Dec 2026 verified corrections for DBs seeded earlier: CLAT UG
  // counselling on hold, XAT one-day reopening, CMAT extension, CUET PG open.
  for (const slug of ['clat','xat','cmat','cuet-pg']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-23') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified < '2026-12-23')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
    }
  }
  // 24 Dec 2026 verified corrections: CAT 2026 result declared 23 Dec,
  // XAT registration closed / test city 24 Dec, CMAT regular form closed.
  for (const slug of ['cat','xat','cmat']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-24') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified < '2026-12-24')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
    }
  }
  // 25 Dec 2026 verified corrections: XAT admit card available, CMAT late
  // window open, BITSAT form delayed past tentative 23 Dec opening.
  for (const slug of ['xat','cmat','bitsat']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-25') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified < '2026-12-25')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
    }
  }
  // 26 Dec 2026 verified corrections: BITSAT form tentatively by 28 Dec,
  // JEE Main Session 1 withdrawal window 24-28 Dec (80% refund).
  for (const slug of ['bitsat','jee-main']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-26') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified < '2026-12-26')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
    }
  }
  // 27 Dec 2026 verified corrections: CLAT PG counselling registration
  // closes 28 Dec 10 PM (UG hold only), CUET PG 43 papers discontinued +
  // new COQP23 LLB paper (NTA bulletin). My NTA Profile is an update item.
  for (const slug of ['clat','cuet-pg']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-27') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified < '2026-12-27')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
    }
  }
  // 28 Dec 2026 verified corrections: CLAT PG counselling also on hold
  // (Consortium update 26 Dec 2026); BITSAT form not yet live on 28 Dec.
  for (const slug of ['clat','bitsat']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-28') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified < '2026-12-28')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
    }
  }
  // 29 Dec 2026 verified corrections: BITSAT 2027 form live (official BITS
  // First Degree page, posted 28 Dec), JEE Main Session 1 withdrawal closed
  // / city slip 30 Dec, CMAT correction window 29-31 Dec (NTA notice 28 Dec).
  for (const slug of ['bitsat','jee-main','cmat']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-29') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified <= '2026-12-29')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
      console.log('29Dec sync', slug, db.prepare('SELECT last_verified, verification_status FROM exams WHERE slug=?').get(slug));
    }
  }
  // 30 Dec 2026: JEE Main Session 1 city slip due 30 Dec per bulletin but
  // not yet live on jeemain.nta.nic.in when checked ~12:27 PM IST.
  for (const slug of ['jee-main']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-30') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified <= '2026-12-30')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
      console.log('30Dec sync', slug, db.prepare('SELECT last_verified, verification_status FROM exams WHERE slug=?').get(slug));
    }
  }
  // 31 Dec 2026: JEE Main Session 1 city slip released 30 Dec (NTA notice
  // 30 Dec, live late that night); CMAT correction window last day 31 Dec.
  for (const slug of ['jee-main','cmat']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2026-12-31') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified <= '2026-12-31')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
      console.log('31Dec sync', slug, db.prepare('SELECT last_verified, verification_status FROM exams WHERE slug=?').get(slug));
    }
  }
  // 1 Jan 2027: CMAT correction window closed 31 Dec 11:50 PM; next city
  // intimation 21 Jan / admit card 4 Feb / exam 11 Feb (bulletin, tentative).
  for (const slug of ['cmat']) {
    const v = verified.exams[slug];
    if (v && v.last_verified === '2027-01-01') {
      db.prepare(`UPDATE exams SET status=?, verification_status=?, dates=?, source_note=?, source_url=?, last_verified=?,
        application_fee=COALESCE(?,application_fee), counselling=COALESCE(?,counselling)
        WHERE slug=? AND (last_verified IS NULL OR last_verified <= '2027-01-01')`)
        .run(v.status, v.verification_status, JSON.stringify(v.dates||[]), v.source_note, v.source_url, v.last_verified,
             v.application_fee||null, v.counselling||null, slug);
      console.log('1Jan sync', slug, db.prepare('SELECT last_verified, verification_status FROM exams WHERE slug=?').get(slug));
    }
  }
  for (const u of verified.updates.filter(x => x.published === '2027-01-01' || x.published === '2026-12-23' || x.published === '2026-12-24' || x.published === '2026-12-25' || x.published === '2026-12-26' || x.published === '2026-12-27' || x.published === '2026-12-28' || x.published === '2026-12-29' || x.published === '2026-12-30' || x.published === '2026-12-31')) {
    if (!db.prepare('SELECT 1 FROM updates WHERE title=?').get(u.title)) {
      db.prepare('INSERT INTO updates (title,body,exam_slug,kind,published) VALUES (?,?,?,?,?)')
        .run(u.title, u.body, u.exam_slug, u.kind, u.published);
    }
  }
  // Broken official links found in crawl audit (old NTA URLs 404).
  // Techno Main Salt Lake official site (verified live 28 Dec 2026 crawl).
  db.prepare("UPDATE colleges SET official_website='https://technomainsaltlake.ticollege.ac.in' WHERE slug='techno-main-salt-lake' AND official_website='https://technomain.edu.in'").run();
  for (const [slug, oldUrl, newUrl] of [
    ['cmat', 'https://exams.nta.ac.in/CMAT', 'https://cmat.nta.nic.in'],
    ['cuet-pg', 'https://exams.nta.ac.in/CUET-PG', 'https://www.nta.gov.in/exams/cuet-pg/'],
  ]) {
    db.prepare('UPDATE exams SET official_website=?, source_url=CASE WHEN source_url=? THEN ? ELSE source_url END, source_note=REPLACE(source_note,?,?) WHERE slug=?')
      .run(newUrl, oldUrl, newUrl, oldUrl, newUrl, slug);
  }
  // 28 Dec 2026 IEM route clarification: B.Tech only through IEMJEE, not
  // WBJEE counselling; top WBJEE/JEE ranks may only earn tuition waiver.
  const iemSeed = seed.colleges.find(c => c.slug === 'iem-kolkata');
  if (iemSeed) {
    db.prepare("UPDATE colleges SET intro=?, admission_routes=? WHERE slug='iem-kolkata' AND intro NOT LIKE '%tuition waiver%'")
      .run(iemSeed.intro, iemSeed.admission_routes);
  }
})();

module.exports = { db, seedAll };
