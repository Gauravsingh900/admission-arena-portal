const express = require('express');
const path = require('path');
const crypto = require('crypto');
require('./materialize-images');
const { db } = require('./db');
const { layout, crumbs, examCard, collegeCard, faqBlock, faqSchema, breadcrumbSchema, ctaBand, esc, waBtn, callLink, EMAIL, emailLink, statusBadge, searchForm, socialLinks } = require('./views');
const { examFaqs, collegeFaqs, siteFaqs } = require('../data/faqs');
const { landingPages, instituteGuidance, guidanceForExam, guidanceForCollege } = require('../data/landing-pages');

const app = express();
const PORT = process.env.PORT || 5100;
// Basic security headers on every response.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (req.secure || req.get('x-forwarded-proto') === 'https')
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
// Gzip HTML/CSS/JS/JSON/text responses (no extra dependency; zlib is built in).
const zlib = require('zlib');
app.use((req, res, next) => {
  if (!/\bgzip\b/.test(req.get('accept-encoding') || '')) return next();
  const origSend = res.send.bind(res);
  res.send = body => {
    try {
      const type = String(res.getHeader('Content-Type') || '');
      if (typeof body === 'string' && body.length > 1024 && !res.getHeader('Content-Encoding')
          && /(text\/|application\/(json|xml|javascript))/.test(type || 'text/html')) {
        const gz = zlib.gzipSync(body);
        if (gz.length < Buffer.byteLength(body)) {
          // Express would type a Buffer body as application/octet-stream
          // (browser downloads the page), so pin the real type first.
          // HTML routes send a string without setting Content-Type.
          res.setHeader('Content-Type', type || 'text/html; charset=utf-8');
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          res.removeHeader('Content-Length');
          return origSend(gz);
        }
      }
    } catch {}
    return origSend(body);
  };
  next();
});
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '7d' }));

// ---------- Visitor analytics (privacy-friendly, built-in) ----------
// Counts page views + approx unique visitors per day. No cookies, no IP or
// personal data stored: visitor is a one-way hash of day+IP+user-agent that
// changes daily, so nobody can be tracked across days. Bots excluded.
const BOT_UA = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|preview|monitor|uptime|curl|wget|python|headless/i;
app.use((req, res, next) => {
  try {
    const ua = req.get('user-agent') || '';
    if (req.method === 'GET' && !BOT_UA.test(ua)
        && !/^\/(api|admin|wa|favicon|css|js|img|robots|sitemap|llms|site\.webmanifest)/.test(req.path)) {
      const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      const ip = String(req.get('x-forwarded-for') || req.ip || '').split(',')[0].trim();
      const visitor = crypto.createHash('sha256')
        .update(`${day}|${ip}|${ua}|${process.env.ANALYTICS_SALT || 'admission-arena'}`)
        .digest('hex').slice(0, 16);
      let refHost = '';
      try { refHost = new URL(req.get('referer') || '').hostname.replace(/^www\./, ''); } catch {}
      if (refHost.includes('railway.app')) refHost = '';
      const device = /mobile|android|iphone/i.test(ua) ? 'Mobile' : /tablet|ipad/i.test(ua) ? 'Tablet' : 'Desktop';
      db.prepare('INSERT INTO pageviews (path,referrer_host,device,visitor_hash,day) VALUES (?,?,?,?,?)')
        .run(req.path.slice(0, 200), refHost.slice(0, 100), device, visitor, day);
    }
  } catch {}
  next();
});

const CATEGORIES = [
  ['Engineering', '⚙️', 'JEE, WBJEE, BITSAT, VITEEE and state engineering exams'],
  ['Medical', '🩺', 'NEET UG/PG and nursing & allied health entrances'],
  ['University', '🎓', 'CUET and university entrance examinations'],
  ['Management', '💼', 'CAT, XAT, MAT, CMAT, SNAP and other MBA exams'],
  ['Law', '⚖️', 'CLAT, AILET and law entrance examinations'],
  ['Design', '🎨', 'NID, UCEED, NIFT and design entrances'],
  ['Government', '🏛️', 'UPSC, SSC, Banking, Railway and govt exams'],
  ['Diploma', '🛠️', 'Polytechnic, lateral entry and diploma routes'],
];
const allExams = () => db.prepare('SELECT * FROM exams ORDER BY featured DESC, name').all();
const allColleges = () => db.prepare('SELECT * FROM colleges ORDER BY featured DESC, name').all();
const cseRank = slug => db.prepare("SELECT * FROM cutoffs WHERE college_slug=? AND branch LIKE 'CSE%' ORDER BY closing_rank LIMIT 1").get(slug) || db.prepare('SELECT * FROM cutoffs WHERE college_slug=? ORDER BY closing_rank LIMIT 1').get(slug);
const parseDates = e => { try { return JSON.parse(e.dates || '[]'); } catch { return []; } };

// ---------- WhatsApp click tracking ----------
app.get('/wa', (req, res) => {
  db.prepare('INSERT INTO wa_clicks (context,page) VALUES (?,?)').run(String(req.query.ctx || 'site').slice(0, 80), req.get('referer') || '');
  recordConversion('whatsapp_click', String(req.query.ctx || 'site'), pagePathOf(req.get('referer')));
  const msg = encodeURIComponent(req.query.msg || 'Hello Admission Arena, I need admission guidance.');
  res.redirect(`https://wa.me/918240227815?text=${msg}`);
});

// ---------- Conversion events (anonymous, built-in) ----------
// Allowlisted events only; stores event + placement + page path + day.
// No names, phone numbers, IPs, form values or search text, ever.
const CONVERSION_EVENTS = new Set(['whatsapp_click', 'call_click', 'enquiry_submit',
  'predictor_use', 'college_finder_use', 'search_use', 'enquiry_form_view']);
const pagePathOf = ref => { try { return new URL(ref || '').pathname.slice(0, 200); } catch { return ''; } };
function recordConversion(event, context, pagePath) {
  try {
    if (!CONVERSION_EVENTS.has(event)) return;
    const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    db.prepare('INSERT INTO conversion_events (event,context,page_path,day) VALUES (?,?,?,?)')
      .run(event, String(context || '').slice(0, 80), String(pagePath || '').split('?')[0].slice(0, 200), day);
  } catch {}
}
app.post('/api/event', (req, res) => {
  const ua = req.get('user-agent') || '';
  const b = req.body || {};
  // WhatsApp clicks are already recorded server-side by /wa; ignore the
  // client copy so they are not double-counted in the built-in stats.
  if (!BOT_UA.test(ua) && b.event !== 'whatsapp_click')
    recordConversion(String(b.event || ''), b.context, b.page);
  res.status(204).end();
});
// Ranking: exact name > name-prefix > word-prefix > name-contains > other-field match.
// Within a tier exams beat colleges (VITEEE/KIITEE before VIT/KIIT college pages),
// UG beats PG (NEET UG before NEET PG), featured beats non-featured.
const searchRank = (q, name, other, isExam, featured) => {
  const n = name.toLowerCase();
  const tier = n === q ? 0 : n.startsWith(q) ? 1
    : n.split(/[^a-z0-9]+/).some(w => w.startsWith(q)) ? 2
    : n.includes(q) ? 3 : other.toLowerCase().includes(q) ? 4 : 99;
  const variant = /\b(UG|Main)\b/.test(name) ? 0 : /\b(PG|Advanced)\b/.test(name) ? 2 : 1;
  return [tier, isExam ? 0 : 1, variant, featured ? 0 : 1, name];
};
const cmpRank = (a, b) => {
  for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a[4].localeCompare(b[4]);
};
app.get('/api/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json({ results: [] });
  const exams = allExams()
    .map(e => ({ name: e.name, sub: e.category + ' exam', type: 'Exam', url: `/exams/${e.slug}`,
      _r: searchRank(q, e.name, `${e.category} ${e.course}`, true, e.featured) }));
  const colleges = allColleges()
    .map(c => ({ name: c.name, sub: `${c.city}, ${c.state}`, type: 'College', url: `/colleges/${c.slug}`,
      _r: searchRank(q, c.name, `${c.city} ${c.state}`, false, c.featured) }));
  const guides = landingPages.map(g => ({ name: g.h1, sub: 'Admission guidance', type: 'Guide', url: g.route,
      _r: searchRank(q, g.h1, `${g.title} consultancy direct admission`, true, 1) }));
  const results = [...exams, ...colleges, ...guides].filter(x => x._r[0] < 99)
    .sort((a, b) => cmpRank(a._r, b._r)).slice(0, 8)
    .map(({ _r, ...x }) => x); // never leak the internal score/rank
  res.json({ results });
});
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'admission-arena-portal' }));
const SITE_BASE = (process.env.SITE_URL || 'https://www.admissionarena.in').replace(/\/$/, '');
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><image href="/img/logo.png" width="100" height="100"/></svg>`;
app.get('/favicon.ico', (req, res) => res.redirect(301, '/img/logo.png'));
app.get('/favicon.svg', (req, res) => res.type('image/svg+xml').set('Cache-Control', 'public, max-age=604800').send(FAVICON_SVG));

// ---------- Homepage ----------
app.get('/', (req, res) => {
  const exams = allExams();
  const upcoming = exams.filter(e => parseDates(e).length).slice(0, 6);
  const featured = exams.filter(e => e.featured).slice(0, 6);
  const updates = db.prepare('SELECT * FROM updates ORDER BY published DESC, id DESC LIMIT 6').all();
  const colleges = allColleges().filter(c => c.state === 'West Bengal' && c.featured).slice(0, 6);
  const famousSlugs = ['kiit-bhubaneswar','vit-vellore','srm-ist','bits-pilani','manipal','nit-trichy'];
  const famous = famousSlugs.map(slug => allColleges().find(c => c.slug === slug)).filter(Boolean);
  let body = `
  <section class="hero"><div class="wrap"><div class="hero-grid"><div>
    <p class="kicker" style="color:#fdba74">Admission Arena</p>
    <h1>Every Entrance Exam. Every Important Update. <span class="hl">One Platform.</span></h1>
    <p class="sub">Discover examination dates, application forms, eligibility, syllabus, results, counselling updates and college admission information.</p>
    ${searchForm('searchbar', 'Search JEE, WBJEE, NEET, KIIT, VIT or any exam / college...')}
    <p class="meta" style="color:#aebfe0;margin-top:10px">Popular: <a href="/exams/wbjee" style="color:#fff">WBJEE</a> • <a href="/exams/jee-main" style="color:#fff">JEE Main</a> • <a href="/exams/neet-ug" style="color:#fff">NEET</a> • <a href="/colleges/kiit-bhubaneswar" style="color:#fff">KIIT</a> • <a href="/colleges/vit-vellore" style="color:#fff">VIT</a> • <a href="/predictor?exam=jee-main" style="color:#fff">JEE Predictor</a></p>
    <div class="hero-cta">
      <a class="btn" href="/exams">Explore Examinations</a>
      <a class="btn ghost" href="/colleges">Find Your College</a>
      ${waBtn('hero', 'Hello Admission Arena, I need admission guidance.', 'Get Admission Guidance')}
    </div>
    <div class="hero-stats">
      <div><b>${exams.length}+</b><span>Examination pages</span></div>
      <div><b>${allColleges().length}</b><span>Colleges listed</span></div>
      <div><b>2026</b><span>Verified WBJEE cutoffs</span></div>
      <div><b>Free</b><span>WhatsApp guidance</span></div>
    </div>
  </div>
  <div class="collage">
    <img src="/img/hero/students1.jpg" alt="College students on campus" width="1200" height="800" fetchpriority="high">
    <img src="/img/hero/heritage.jpg" alt="Heritage Institute of Technology campus" width="1067" height="800" loading="lazy" decoding="async">
    <img src="/img/hero/students2.jpg" alt="Students studying together" width="1199" height="800" loading="lazy" decoding="async">
  </div></div></div></section>

  <section class="block"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">Exam Calendar</p><h2>Upcoming Examinations & Deadlines</h2>
    <p>Only officially announced dates are shown. Where the notification is not out, we say so clearly.</p></div>
    <a class="btn ghost small" href="/calendar">Full Calendar →</a></div>
    <div class="grid c3">${upcoming.map(examCard).join('')}</div>
  </div></section>

  <section class="block alt"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">Browse</p><h2>Explore Exams by Category</h2></div></div>
    <div class="grid c4">${CATEGORIES.map(([name, ico, desc]) => `
      <a class="card cat-card cat-${name.toLowerCase()}" href="/exams?category=${name}">
        <div class="cat-ico">${ico}</div><h3>${name}</h3><p>${desc}</p>
        <p class="meta" style="margin-top:8px"><b>${exams.filter(e => e.category === name).length} exams</b></p></a>`).join('')}
    </div>
  </div></section>

  <section class="block"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">Most Searched</p><h2>Popular Examinations</h2></div>
    <a class="btn ghost small" href="/exams">All Exams →</a></div>
    <div class="grid c3">${featured.map(examCard).join('')}</div>
  </div></section>

  <section class="block alt"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">West Bengal</p><h2>Top WB Engineering Colleges</h2>
    <p>With verified WBJEE 2026 closing ranks, fees and admission routes.</p></div>
    <a class="btn ghost small" href="/west-bengal">WB Portal →</a></div>
    <div class="grid c3">${colleges.map(c => collegeCard(c, cseRank(c.slug))).join('')}</div>
  </div></section>

  ${famous.length ? `<section class="block"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">All India</p><h2>Famous Colleges in India</h2>
    <p>KIIT, VIT, SRM, BITS, Manipal, NITs and IITs — admission routes, fees and cutoffs.</p></div>
    <a class="btn ghost small" href="/colleges">All Colleges →</a></div>
    <div class="grid c3">${famous.map(c => collegeCard(c, cseRank(c.slug))).join('')}</div>
  </div></section>` : ''}

  <section class="block alt"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">Stay Updated</p><h2>Latest Education Updates</h2></div></div>
    <div class="grid c2">${updates.map(u => `<article class="card">
      <div class="pill-row" style="margin:0"><span class="badge cat">${esc(u.kind)}</span><span class="meta">${esc(u.published)}</span></div>
      <h3 style="margin-top:8px">${u.exam_slug ? `<a href="/exams/${u.exam_slug}">${esc(u.title)}</a>` : esc(u.title)}</h3>
      <p>${esc(u.body)}</p></article>`).join('')}</div>
  </div></section>

  <section class="block alt"><div class="wrap"><div class="grid c2" style="align-items:center">
    <div><p class="kicker">Admission Arena</p><h2 style="font-size:1.8rem;color:var(--navy);margin:8px 0">Need Help With Your Admission Journey?</h2>
    <p style="color:var(--muted)">Choosing a college is not just an admission — it is a future decision. Admission Arena assists students and parents with examination selection, college and branch selection, counselling choice filling, eligibility understanding and complete admission procedures, based on verified data: cutoffs, fees, placements and return on investment.</p>
    <p style="margin-top:18px">${waBtn('home-intro', 'Hello Admission Arena, I visited your website and need guidance regarding college admission.', 'Chat on WhatsApp — 8240227815')}
    <a class="btn ghost" href="/enquiry">Fill Enquiry Form</a></p>
    <p style="margin-top:12px;color:var(--muted)">Prefer email? Write to us at ${emailLink()} — WhatsApp is fastest for admission guidance.</p>
    <p style="margin-top:18px;font-weight:700;color:var(--navy)">Follow us for daily admission updates:</p>
    <div style="margin-top:10px">${socialLinks()}</div></div>
    <img src="/img/hero/students3.jpg" alt="Students on a college campus" width="1200" height="800" loading="lazy" decoding="async" style="border-radius:20px;height:320px;width:100%;object-fit:cover">
  </div></div></section>`;
  body += `
  <section class="block"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">Admission Guidance</p><h2>Direct Admission & Consultancy Guidance</h2>
    <p>Honest routes, verified dates and counselling help — no guaranteed-seat promises, ever.</p></div></div>
    <div class="grid c3">
      <article class="card"><h3><a href="/direct-admission-west-bengal">Direct Admission in West Bengal Colleges</a></h3><p>WBJEE, JEE Main, IEMJEE, TNJEE and management-quota routes explained honestly — what is legal, what eligibility applies, and what to avoid.</p><p style="margin-top:auto"><a class="btn small ghost" href="/direct-admission-west-bengal">Read the Guide →</a></p></article>
      <article class="card"><h3><a href="/admission-consultancy-kolkata">Admission Consultancy in Kolkata</a></h3><p>Exam selection, college and branch shortlisting, counselling choice filling and fee clarity for WB and all-India admissions.</p><p style="margin-top:auto"><a class="btn small ghost" href="/admission-consultancy-kolkata">How We Help →</a></p></article>
      <article class="card"><h3>KIIT, VIT & SRM Admission</h3><p>KIITEE, VITEEE and SRMJEEE 2027 applications are open. See phase dates and how admission actually works — no direct-seat shortcuts.</p><p style="margin-top:auto"><a class="btn small ghost" href="/exams/kiitee">KIITEE</a> <a class="btn small ghost" href="/exams/viteee">VITEEE</a> <a class="btn small ghost" href="/exams/srmjeee">SRMJEEE</a></p></article>
    </div>
  </div></section>`;
  const homeFaqs = siteFaqs.slice(0, 5);
  body += `
  <section class="block"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">How We Work</p><h2>How Admission Arena Verifies Information</h2>
    <p>Admission decisions are too important for rumours. This is exactly how the information on this site is checked.</p></div>
    <a class="btn ghost small" href="/about#how-we-verify">About Admission Arena →</a></div>
    <div class="grid c3">
      <article class="card"><h3>Official sources only</h3><p>Exam dates, fees, eligibility and counselling rules are taken from the official exam authority or institute website, linked on every exam page with the date we last verified it.</p></article>
      <article class="card"><h3>Unconfirmed means we say so</h3><p>Where a notification is not out, the page clearly says “Official Notification Awaited” instead of showing a guessed date. Cutoffs are labelled with year, round, category and quota.</p></article>
      <article class="card"><h3>No admission guarantees</h3><p>Previous-year closing ranks are a guide for planning, never a promise of a seat. Admission Arena is an independent guidance platform, not affiliated with any exam authority or college.</p></article>
    </div>
  </div></section>
  <section class="block alt"><div class="wrap" style="max-width:860px">
    <div class="sec-head"><div><p class="kicker">Student Questions</p><h2>Admission Questions, Answered Directly</h2></div>
    <a class="btn ghost small" href="/faq">All FAQs →</a></div>
    ${faqBlock(homeFaqs)}
  </div></section>`;
  res.send(layout({ title: 'Entrance Exams, Cutoffs, Counselling & College Admissions', path: '/',
    desc: 'Admission Arena — every entrance exam, important date, cutoff, fees and counselling update in one platform. JEE, WBJEE, NEET, CUET and West Bengal college admissions with free WhatsApp guidance.',
    body, schema: faqSchema(homeFaqs) }));
});

// ---------- Search (exams, colleges, FAQs) ----------
app.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const exams = allExams().filter(e => !q || `${e.name} ${e.category} ${e.course} ${e.authority}`.toLowerCase().includes(q))
    .sort((a, b) => cmpRank(searchRank(q, a.name, `${a.category} ${a.course}`, true, a.featured),
                             searchRank(q, b.name, `${b.category} ${b.course}`, true, b.featured)));
  const colleges = allColleges().filter(c => !q || `${c.name} ${c.city} ${c.courses}`.toLowerCase().includes(q))
    .sort((a, b) => cmpRank(searchRank(q, a.name, `${a.city} ${a.state}`, false, a.featured),
                             searchRank(q, b.name, `${b.city} ${b.state}`, false, b.featured)));
  let faqs = [];
  if (q) {
    faqs = siteFaqs.filter(f => `${f.q} ${f.a}`.toLowerCase().includes(q));
    for (const e of allExams()) for (const f of examFaqs(e))
      if (`${f.q} ${f.a}`.toLowerCase().includes(q)) faqs.push({ ...f, link: `/exams/${e.slug}`, linkText: e.name });
    for (const c of allColleges()) {
      const cuts = db.prepare('SELECT * FROM cutoffs WHERE college_slug=?').all(c.slug);
      for (const f of collegeFaqs(c, cuts))
        if (`${f.q} ${f.a}`.toLowerCase().includes(q)) faqs.push({ ...f, link: `/colleges/${c.slug}`, linkText: c.name });
    }
    faqs = faqs.slice(0, 12);
  }
  const body = `${crumbs([['Home','/'],['Search']])}
  <section class="block"><div class="wrap">
    <div class="sec-head"><div><h1 style="font-size:1.65rem;color:var(--navy)">Search results ${q ? `for “${esc(req.query.q)}”` : ''}</h1>
    <p>${exams.length} exams • ${colleges.length} colleges • ${faqs.length} answers</p></div></div>
    <div style="margin-bottom:28px">${searchForm('searchbar', 'Search exams, colleges, questions...')}</div>
    ${exams.length ? `<h3 style="color:var(--navy);margin-bottom:14px">Examinations</h3><div class="grid c3">${exams.slice(0,9).map(examCard).join('')}</div>` : ''}
    ${colleges.length ? `<h3 style="color:var(--navy);margin:28px 0 14px">Colleges</h3><div class="grid c3">${colleges.map(c => collegeCard(c, cseRank(c.slug))).join('')}</div>` : ''}
    ${faqs.length ? `<h3 style="color:var(--navy);margin:28px 0 14px">Answers to student questions</h3>${faqs.map(f =>
      `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)} ${f.link ? `<a href="${f.link}">More on ${esc(f.linkText)} →</a>` : ''}</p></details>`).join('')}` : ''}
    ${!exams.length && !colleges.length && !faqs.length ? `<div class="notice">No results found. Try “WBJEE”, “NEET”, “Heritage” — or ask us directly on WhatsApp.</div>
      <p>${waBtn('search-empty', `Hello Admission Arena, I searched for ${req.query.q || ''} on your website and need guidance.`)}</p>` : ''}
  </div></section>`;
  res.send(layout({ noindex: true, title: `Search: ${req.query.q || 'Exams & Colleges'}`, path: '/search', desc: 'Search entrance exams, colleges, cutoffs and student questions on Admission Arena.', body }));
});

// ---------- Exams list ----------
app.get('/exams', (req, res) => {
  const cat = req.query.category || '';
  const status = req.query.status || '';
  let exams = allExams();
  if (cat) exams = exams.filter(e => e.category === cat);
  if (status) exams = exams.filter(e => e.status === status);
  const body = `${crumbs([['Home','/'],['Examinations']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>Entrance Examinations in India</h1>
    <p>Engineering, medical, university, management, law, design, government and diploma entrance exams — eligibility, pattern, syllabus, dates and counselling, verified from official sources.</p>
  </div></div></div>
  <section class="block"><div class="wrap">
    <form class="filters" method="get">
      <select name="category" aria-label="Filter by category"><option value="">All Categories</option>
        ${CATEGORIES.map(([n]) => `<option ${cat === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <select name="status" aria-label="Filter by status"><option value="">All Status</option>
        <option value="open" ${status==='open'?'selected':''}>Application Open</option>
        <option value="announced" ${status==='announced'?'selected':''}>Dates Announced</option>
        <option value="counselling" ${status==='counselling'?'selected':''}>Counselling Ongoing</option>
        <option value="awaiting" ${status==='awaiting'?'selected':''}>Notification Awaited</option>
        <option value="expected" ${status==='expected'?'selected':''}>Tentative / Expected</option></select>
      <button class="btn small" type="submit">Filter</button>
    </form>
    <div class="grid c3">${exams.map(examCard).join('') || '<p>No examinations match this filter.</p>'}</div>
  </div></section>
  ${ctaBand('exams-list', 'Confused which exam to target?', 'Tell us your class, subjects and dream course — we will map the right exams and colleges for you.', 'Hello Admission Arena, I need help choosing the right entrance exam and college.')}`;
  res.send(layout({ title: cat ? `${cat} Entrance Exams` : 'All Entrance Examinations', path: '/exams',
    desc: 'Complete list of Indian entrance examinations — JEE, WBJEE, NEET, CUET, CAT, CLAT and more with dates, eligibility, pattern and counselling.', body }));
});

// ---------- Exam detail ----------
app.get('/exams/:slug', (req, res) => {
  const e = db.prepare('SELECT * FROM exams WHERE slug=?').get(req.params.slug);
  if (!e) return res.status(404).send(layout({ noindex: true, title: 'Not Found', desc: 'Page not found', body: '<section class="block"><div class="wrap"><h1 style="color:var(--navy)">Exam not found</h1><p><a href="/exams">Browse all exams →</a></p></div></section>' }));
  const dates = parseDates(e);
  const guide = instituteGuidance[guidanceForExam(e.slug)];
  const faqs = [...(guide ? guide.faqs : []), ...examFaqs(e)];
  const related = allExams().filter(x => x.category === e.category && x.slug !== e.slug).slice(0, 3);
  const waMsg = `Hello Admission Arena, I need guidance regarding ${e.name} and college admission.`;
  const body = `${crumbs([['Home','/'],['Examinations','/exams'],[e.category, `/exams?category=${e.category}`],[e.name]])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <div class="pill-row"><span class="badge cat">${esc(e.category)}</span>${statusBadge(e.status)}</div>
    <h1>${esc(e.name)} — Dates, Eligibility, Pattern, Syllabus & Counselling</h1>
    <p>${esc(e.course)}</p>
  </div></div></div>
  <div class="wrap"><div class="layout"><article class="prose">
    <h2>About ${esc(e.name)}</h2><p>${esc(e.intro)}</p>
    <h2>Important Dates</h2>
    ${dates.length ? `<div class="table-wrap"><table><tr><th>Event</th><th>Date</th></tr>
      ${dates.map(d => `<tr><td>${esc(d.event)}</td><td><b>${esc(d.date)}</b></td></tr>`).join('')}</table></div>`
      : `<div class="notice"><b>Official Notification Awaited.</b> The current-cycle dates for ${esc(e.name)} have not been officially announced yet (last verified ${esc(e.last_verified)}). We update this page only from the official notification — do not trust dates on unofficial sites.</div>`}
    <p class="meta" style="margin-top:10px">Source: ${esc(e.source_note)} <a href="${esc(e.source_url || e.official_website)}" target="_blank" rel="noopener">Official website ↗</a> • Last verified: ${esc(e.last_verified)}</p>
    <h2>Eligibility Criteria</h2><p>${esc(e.eligibility)}</p>
    <h2>Application Form & Fee</h2>
    <p>Apply online only through the official website: <a href="${esc(e.official_website)}" target="_blank" rel="noopener">${esc(e.official_website)}</a>.</p>
    <p><b>Application fee:</b> ${esc(e.application_fee)}</p>
    <h2>Exam Pattern</h2><p>${esc(e.pattern)}</p>
    <h2>Syllabus</h2><p>${esc(e.syllabus)}</p>
    <p>Download the official syllabus/brochure from the <a href="/resources">Resources Library</a> (official links only).</p>
    <h2>Result & Counselling</h2><p>${esc(e.counselling)}</p>
    ${guide ? `<h2>${esc(guide.heading)}</h2><p>${guide.body}</p><p>Also read: <a href="/direct-admission-west-bengal">Direct Admission in West Bengal</a> • <a href="/admission-consultancy-kolkata">Admission Consultancy in Kolkata</a></p>` : ''}
    <h2>Frequently Asked Questions</h2>${faqBlock(faqs)}
    <div class="disclaimer">Disclaimer: Admission Arena is an independent guidance platform. Examination dates, fees and rules are decided by ${esc(e.authority)} and can change through official notices. Always confirm on the official website before applying or paying any fee.</div>
  </article>
  <aside class="side">
    <div class="card"><h3>Exam Snapshot</h3>
      <div class="fact"><span>Conducted by</span><b>${esc(e.authority)}</b></div>
      <div class="fact"><span>Category</span><b>${esc(e.category)}</b></div>
      <div class="fact"><span>Status</span><b>${esc(e.verification_status)}</b></div>
      <div class="fact"><span>Last verified</span><b>${esc(e.last_verified)}</b></div>
      <div class="fact"><span>Official site</span><b><a href="${esc(e.official_website)}" target="_blank" rel="noopener">Visit ↗</a></b></div>
    </div>
    <div class="card" style="background:linear-gradient(150deg,#0a1f44,#173a7d);color:#fff">
      <h3 style="color:#fff">Need Help With ${esc(e.name)} Admission?</h3>
      <p style="color:#cdd9f2">College shortlisting, counselling choice filling and step-by-step guidance.</p>
      <p style="margin-top:14px">${waBtn('exam-' + e.slug, waMsg, 'Ask on WhatsApp')}</p>
    </div>
    ${related.length ? `<div class="card"><h3>Related Exams</h3>${related.map(r => `<p style="padding:5px 0"><a href="/exams/${r.slug}">${esc(r.name)} →</a></p>`).join('')}</div>` : ''}
  </aside></div></div>`;
  res.send(layout({ title: `${e.name} 2027 — Dates, Application, Eligibility & Counselling`, path: `/exams/${e.slug}`,
    desc: `${e.name} 2027: exam dates, application form, eligibility, pattern and counselling — verified updates on Admission Arena.`,
    body, schema: faqSchema(faqs) + breadcrumbSchema([['Home','/'],['Examinations','/exams'],[e.name]]) }));
});

// ---------- Calendar ----------
app.get('/calendar', (req, res) => {
  const { category = '', status = '', month = '' } = req.query;
  let events = [];
  for (const e of allExams()) for (const d of parseDates(e)) events.push({ ...d, exam: e });
  if (category) events = events.filter(x => x.exam.category === category);
  if (status) events = events.filter(x => x.exam.status === status);
  if (month) events = events.filter(x => x.month === month);
  // Chronological within each month: first day number in the date text
  // ("8–13 Apr" -> 8, "By 1st week of Jan" -> 1, "20, 21, ... Jan" -> 20).
  const eventDay = d => {
    const wk = String(d.date).match(/(\d+)(?:st|nd|rd|th)?\s+week/i);
    if (wk) return (parseInt(wk[1], 10) - 1) * 7 + 1;
    const nums = String(d.date).match(/\d+/g) || [];
    const day = nums.map(Number).find(n => n >= 1 && n <= 31);
    return day || 99;
  };
  events.sort((a, b) => (a.month || '').localeCompare(b.month || '')
    || eventDay(a) - eventDay(b) || a.exam.name.localeCompare(b.exam.name));
  const months = [...new Set(allExams().flatMap(e => parseDates(e).map(d => d.month)))].sort();
  const byMonth = {};
  for (const ev of events) (byMonth[ev.month] ||= []).push(ev);
  const monthName = m => new Date(m + '-02').toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const awaiting = allExams().filter(e => e.status === 'awaiting'
    && (!category || e.category === category)
    && (!status || status === 'awaiting') && !month);
  const body = `${crumbs([['Home','/'],['Exam Calendar']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>Entrance Examination Calendar</h1>
    <p>Application deadlines, exam dates, admit cards, results and counselling — only officially announced dates. Never miss an examination deadline.</p>
  </div></div></div>
  <section class="block"><div class="wrap">
    <form class="filters" method="get">
      <select name="category" aria-label="Filter by category"><option value="">All Categories</option>${CATEGORIES.map(([n]) => `<option ${category===n?'selected':''}>${n}</option>`).join('')}</select>
      <select name="month" aria-label="Filter by month"><option value="">All Months</option>${months.map(m => `<option value="${m}" ${month===m?'selected':''}>${monthName(m)}</option>`).join('')}</select>
      <select name="status" aria-label="Filter by status"><option value="">All Status</option><option value="open" ${status==='open'?'selected':''}>Application Open</option><option value="announced" ${status==='announced'?'selected':''}>Dates Announced</option><option value="counselling" ${status==='counselling'?'selected':''}>Counselling Ongoing</option><option value="expected" ${status==='expected'?'selected':''}>Tentative / Expected</option><option value="awaiting" ${status==='awaiting'?'selected':''}>Notification Awaited</option></select>
      <button class="btn small">Filter</button>
    </form>
    ${Object.keys(byMonth).length ? Object.entries(byMonth).map(([m, evs]) => `
      <h3 class="month-head">📅 ${monthName(m)}</h3>
      <div class="table-wrap"><table class="cal-table"><tr><th>Examination</th><th>Event</th><th>Date</th><th>Status</th></tr>
      ${evs.map(ev => `<tr><td><a href="/exams/${ev.exam.slug}"><b>${esc(ev.exam.name)}</b></a></td><td>${esc(ev.event)}</td><td>${esc(ev.date)}</td><td>${/\(held\)|\(declared\)/i.test(ev.date) ? statusBadge('held') : /expected|tentative/i.test(`${ev.event} ${ev.date}`) ? statusBadge('expected') : statusBadge(ev.exam.status)}</td></tr>`).join('')}
      </table></div>`).join('') : '<div class="notice">No officially announced events match this filter.</div>'}
    <h3 class="month-head">⏳ Official Notification Awaited</h3>
    <p class="meta" style="margin-bottom:14px">These examinations have not published current-cycle dates yet. We will update the calendar only after the official notice.</p>
    <div class="pill-row">${awaiting.map(e => `<a class="badge awaiting" href="/exams/${e.slug}">${esc(e.name)}</a>`).join('')}</div>
  </div></section>
  ${ctaBand('calendar', 'Never Miss an Examination Deadline', 'Message us your target exams on WhatsApp and we will remind you about forms, admit cards and counselling dates.', 'Hello Admission Arena, please remind me about entrance exam deadlines. My target exams are: ')}`;
  res.send(layout({ title: 'Entrance Exam Calendar 2027 — Application, Exam, Result & Counselling Dates', path: '/calendar',
    desc: 'Interactive entrance examination calendar: application deadlines, exam dates, admit cards, results and counselling for JEE, WBJEE, NEET, CUET and more.', body }));
});

// ---------- West Bengal ----------
app.get('/west-bengal', (req, res) => {
  const wbExams = ['wbjee','jenpas-ug','anm-gnm','jelet','jeca','polytechnic-jexpo']
    .map(s => db.prepare('SELECT * FROM exams WHERE slug=?').get(s)).filter(Boolean);
  const colleges = allColleges().filter(c => c.state === 'West Bengal');
  const body = `${crumbs([['Home','/'],['West Bengal']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>West Bengal Admission Portal</h1>
    <p>WBJEE, JENPAS, ANM/GNM, JELET, JECA and polytechnic admissions — plus a complete West Bengal engineering college directory with verified cutoffs and fees.</p>
  </div></div></div>
  <section class="block"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">State Exams</p><h2>West Bengal Entrance Examinations</h2></div></div>
    <div class="grid c3">${wbExams.map(examCard).join('')}</div>
  </div></section>
  <section class="block alt"><div class="wrap">
    <div class="sec-head"><div><p class="kicker">College Directory</p><h2>Engineering Colleges in West Bengal</h2>
    <p>WBJEE 2026 CSE closing ranks shown are Round 3, General, All India quota — a guide, not a guarantee.</p></div>
    <a class="btn ghost small" href="/predictor">Try College Predictor →</a></div>
    <div class="grid c3">${colleges.map(c => collegeCard(c, cseRank(c.slug))).join('')}</div>
  </div></section>
  ${ctaBand('west-bengal', 'Confused About WBJEE Counselling?', 'Choice filling order can decide your college. Get personalised help with your rank, category and budget.', 'Hello Admission Arena, I need guidance regarding WBJEE counselling and engineering college admission.')}`;
  res.send(layout({ title: 'West Bengal Admission Portal — WBJEE, Colleges, Cutoffs & Counselling', path: '/west-bengal',
    desc: 'West Bengal BTech admission guide: WBJEE, JENPAS, JELET, college directory with verified WBJEE 2026 cutoffs, fees and counselling guidance for Kolkata, Howrah and WB students.', body }));
});

// ---------- Colleges ----------
app.get('/colleges', (req, res) => {
  const { q = '', city = '', branch = '', state = '' } = req.query;
  let colleges = allColleges();
  if (q) colleges = colleges.filter(c => c.name.toLowerCase().includes(q.toLowerCase()));
  if (city) colleges = colleges.filter(c => c.city === city);
  if (state) colleges = colleges.filter(c => c.state === state);
  if (branch) colleges = colleges.filter(c => c.courses.toLowerCase().includes(branch.toLowerCase()));
  const cities = [...new Set(allColleges().map(c => c.city))].sort();
  const states = [...new Set(allColleges().map(c => c.state))].sort();
  const body = `${crumbs([['Home','/'],['Colleges']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>College Finder — Famous Colleges in India & West Bengal</h1>
    <p>KIIT, VIT, SRM, BITS, Manipal, LPU, Amity, IITs, NITs and West Bengal colleges. Filter by name, state, city and branch — admission routes, verified fees where available, and historical cutoffs.</p>
  </div></div></div>
  <section class="block"><div class="wrap">
    <form class="filters" method="get" data-track-form="college_finder_use" data-track-context="colleges">
      <input type="text" name="q" value="${esc(q)}" placeholder="College name..." aria-label="College name">
      <select name="state" aria-label="Filter by state"><option value="">All States</option>${states.map(c => `<option ${state===c?'selected':''}>${c}</option>`).join('')}</select>
      <select name="city" aria-label="Filter by city"><option value="">All Cities</option>${cities.map(c => `<option ${city===c?'selected':''}>${c}</option>`).join('')}</select>
      <select name="branch" aria-label="Filter by branch"><option value="">All Branches</option>${['CSE','IT','ECE','Mechanical','Civil','Electrical'].map(b => `<option ${branch===b?'selected':''}>${b}</option>`).join('')}</select>
      <button class="btn small">Find Colleges</button>
      <a class="btn small navy" href="/predictor">Predict by Rank →</a>
    </form>
    <div class="grid c3">${colleges.map(c => collegeCard(c, cseRank(c.slug))).join('') || '<p>No colleges match. Try clearing filters.</p>'}</div>
  </div></section>
  ${ctaBand('colleges', 'Need Help Selecting Your College?', 'Share your rank, branch preference and budget — we will shortlist realistic options for you.', 'Hello Admission Arena, I need help selecting an engineering college.')}`;
  res.send(layout({ title: 'Famous Colleges in India — KIIT, VIT, SRM, BITS, NIT, IIT & WB Colleges', path: '/colleges',
    desc: 'Find famous colleges in India — KIIT, VIT Vellore, SRM, BITS Pilani, Manipal, LPU, Amity, Chandigarh University, IITs, NITs and West Bengal colleges with fees, cutoffs and admission routes.', body }));
});

app.get('/colleges/:slug', (req, res) => {
  const c = db.prepare('SELECT * FROM colleges WHERE slug=?').get(req.params.slug);
  if (!c) return res.status(404).send(layout({ noindex: true, title: 'Not Found', desc: 'College not found', body: '<section class="block"><div class="wrap"><h1 style="color:var(--navy)">College not found</h1><p><a href="/colleges">Browse colleges →</a></p></div></section>' }));
  const cutoffs = db.prepare('SELECT * FROM cutoffs WHERE college_slug=? ORDER BY closing_rank').all(c.slug);
  const guide = instituteGuidance[guidanceForCollege(c.slug)];
  const faqs = [...(guide ? guide.faqs : []), ...collegeFaqs(c, cutoffs)];
  const body = `${crumbs([['Home','/'],['Colleges','/colleges'],[c.name]])}
  <div class="wrap"><img class="college-hero-img" src="/img/colleges/${c.slug}.jpg" alt="${esc(c.name)} campus" width="1200" height="675" fetchpriority="high" onerror="this.src='/img/hero/students1.jpg'">
  <p class="photo-credit">Campus photo: ${esc(c.name)} (source recorded in project photo-sources; confirm latest campus facilities on the official website).</p>
  <div class="page-hero"><div class="wrap">
    <div class="pill-row"><span class="badge cat">${esc(c.city)}, ${esc(c.state)}</span>${c.established ? `<span class="badge announced">Est. ${esc(c.established)}</span>` : ''}</div>
    <h1>${esc(c.name)} — Fees, Cutoff, Branches & Admission</h1>
    <p>${esc(c.location)}</p>
  </div></div></div>
  <div class="wrap"><div class="layout"><article class="prose">
    <h2>About ${esc(c.name)}</h2><p>${esc(c.intro)}</p>
    <h2>Courses & Branches</h2><p>${esc(c.courses)}</p>
    <h2>Admission Routes</h2><p>${esc(c.admission_routes)}</p>
    <h2>Eligibility</h2><p>${esc(c.eligibility)}</p>
    <h2>Fee Structure</h2><p>${esc(c.fees)}</p>
    <h2>Placements</h2><p>${esc(c.placement)}</p>
    <h2>Previous-Year Cutoff</h2>
    ${cutoffs.length ? `<div class="table-wrap"><table><tr><th>Exam</th><th>Branch</th><th>Closing Rank</th><th>Year / Round</th><th>Category / Quota</th></tr>
      ${cutoffs.map(x => `<tr><td>${esc(x.exam)}</td><td>${esc(x.branch)}</td><td><b>${x.closing_rank.toLocaleString('en-IN')}</b></td><td>${x.year} • ${esc(x.round)}</td><td>${esc(x.category)} • ${esc(x.quota)}</td></tr>`).join('')}
      </table></div>
      <div class="disclaimer">Historical closing ranks are a guide for the next cycle, not a guarantee. Actual allotment depends on the current year counselling rules, seats, category and student preferences.</div>`
      : `<div class="notice blue">No verified closing-rank data is published for this college on Admission Arena yet. ${c.slug === 'iem-kolkata' ? 'IEM does not admit through WBJEE counselling, so there is no WBJEE cutoff for IEM.' : 'Check the official counselling data for its admission route or ask us on WhatsApp.'}</div>`}
    ${guide ? `<h2>${esc(guide.heading)}</h2><p>${guide.body}</p><p>Also read: <a href="/direct-admission-west-bengal">Direct Admission in West Bengal</a> • <a href="/admission-consultancy-kolkata">Admission Consultancy in Kolkata</a></p>` : ''}
    <h2>Frequently Asked Questions</h2>${faqBlock(faqs)}
    <div class="disclaimer"><b>How to verify this page:</b> fees, eligibility and admission rules are decided by ${esc(c.name)} and can change by academic year — confirm the current figures on the <a href="${esc(c.official_website)}" target="_blank" rel="noopener">official website ↗</a> before applying or paying any fee.${cutoffs.length ? ` Closing ranks above are historical data (${cutoffs[0].exam} ${cutoffs[0].year}, ${esc(cutoffs[0].round)}, ${esc(cutoffs[0].category)}, ${esc(cutoffs[0].quota)} quota) and are a guide, not a guarantee.` : ''} Admission Arena is independent and not affiliated with this institute.</div>
  </article>
  <aside class="side">
    <div class="card"><h3>College Snapshot</h3>
      <div class="fact"><span>Location</span><b>${esc(c.city)}, ${esc(c.state)}</b></div>
      ${c.established ? `<div class="fact"><span>Established</span><b>${esc(c.established)}</b></div>` : ''}
      <div class="fact"><span>Official site</span><b><a href="${esc(c.official_website)}" target="_blank" rel="noopener">Visit ↗</a></b></div>
    </div>
    <div class="card" style="background:linear-gradient(150deg,#0a1f44,#173a7d);color:#fff">
      <h3 style="color:#fff">Want Admission in ${esc(c.name)}?</h3>
      <p style="color:#cdd9f2">Check your chances with your rank and get counselling guidance.</p>
      <p style="margin-top:14px">${waBtn('college-' + c.slug, `Hello Admission Arena, I need guidance regarding admission in ${c.name}.`, 'Ask on WhatsApp')}</p>
    </div>
  </aside></div></div>`;
  const collegeSchema = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'CollegeOrUniversity', name: c.name,
    url: c.official_website, sameAs: [c.official_website],
    address: { '@type': 'PostalAddress', addressLocality: c.city, addressRegion: c.state, addressCountry: 'IN' },
  })}</script>`;
  const shortName = ({ 'iem-kolkata':'IEM Kolkata', 'vit-vellore':'VIT Vellore', 'kiit-bhubaneswar':'KIIT Bhubaneswar', 'srm-ist':'SRMIST Kattankulathur' })[c.slug] || c.name.split('(')[0].trim();
  res.send(layout({ title: `${shortName} — Admission, Fees, Branches & Cutoff`, path: `/colleges/${c.slug}`,
    desc: `${shortName}, ${c.city}: admission routes, branches, fees, placements and previous-year cutoff with counselling guidance.`,
    body, schema: faqSchema(faqs) + breadcrumbSchema([['Home','/'],['Colleges','/colleges'],[c.name]]) + collegeSchema }));
});

// ---------- Predictor ----------
app.get('/predictor', (req, res) => {
  const examKey = req.query.exam === 'jee-main' ? 'jee-main' : 'wbjee';
  const isJee = examKey === 'jee-main';
  const examName = isJee ? 'JEE Main' : 'WBJEE';
  const rank = parseInt(req.query.rank, 10);
  const branch = req.query.branch || 'CSE';
  const category = req.query.category || 'General';
  let results = null;
  if (rank > 0) {
    results = db.prepare(`SELECT cu.*, co.name college_name, co.city, co.state, co.slug college_slug, co.official_website
      FROM cutoffs cu JOIN colleges co ON co.slug = cu.college_slug
      WHERE cu.exam=? AND cu.branch LIKE ? AND cu.closing_rank >= ?
      ORDER BY cu.closing_rank ASC`).all(examName, branch === 'CSE' ? 'CSE%' : branch, rank);
    if (isJee && branch === 'CSE') {
      const it = db.prepare(`SELECT cu.*, co.name college_name, co.city, co.state, co.slug college_slug, co.official_website
        FROM cutoffs cu JOIN colleges co ON co.slug = cu.college_slug
        WHERE cu.exam='JEE Main' AND cu.branch='Information Technology' AND cu.closing_rank >= ?`).all(rank);
      results = [...results, ...it].sort((a, b) => a.closing_rank - b.closing_rank);
    }
  }
  const dataNote = isJee
    ? 'JoSAA 2025 Round 6 (final) closing ranks, General/Open, Gender-Neutral. NITs: Other State quota. IIITs: All India quota.'
    : 'WBJEE 2026 Round 3 (final) closing ranks, General/Open, All India quota.';
  const body = `${crumbs([['Home','/'],['College Predictor']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>${examName} College Predictor</h1>
    <p>${isJee
      ? 'Enter your JEE Main rank (CRL) to see NITs and IIITs where CSE closed within your range in JoSAA counselling. JEE Advanced rank is separate — IIT admission is through JoSAA with JEE Advanced rank, not JEE Main rank.'
      : 'Enter your WBJEE rank to see West Bengal colleges where the previous-year closing rank was within your range.'}</p>
  </div></div></div>
  <section class="block"><div class="wrap">
    <div class="predictor-tabs">
      <a href="/predictor?exam=wbjee" class="${!isJee ? 'on' : ''}">WBJEE Predictor</a>
      <a href="/predictor?exam=jee-main" class="${isJee ? 'on' : ''}">JEE Main Predictor (NIT / IIIT)</a>
    </div>
    <div class="card" style="max-width:760px">
      <form method="get" data-track-form="predictor_use" data-track-context="${examKey}">
        <input type="hidden" name="exam" value="${examKey}">
        <div class="grid c2">
          <div class="field"><label for="pred-exam">Examination</label><select id="pred-exam" onchange="location.href='/predictor?exam='+this.value">
            <option value="wbjee" ${!isJee ? 'selected' : ''}>WBJEE</option>
            <option value="jee-main" ${isJee ? 'selected' : ''}>JEE Main</option></select></div>
          <div class="field"><label for="pred-rank">Your ${isJee ? 'JEE Main CRL Rank' : 'WBJEE Rank'}</label><input id="pred-rank" type="number" name="rank" min="1" required value="${rank > 0 ? rank : ''}" placeholder="${isJee ? 'e.g. 8000' : 'e.g. 15000'}"></div>
          <div class="field"><label for="pred-category">Your Category (results use General/Open data)</label><select id="pred-category" name="category">${['General','OBC','SC','ST','EWS','TFW'].map(x => `<option ${category===x?'selected':''}>${x}</option>`).join('')}</select>
          <p class="meta">Our verified dataset has General/Open closing ranks only, so every result below is based on General data. For OBC/SC/ST/EWS/TFW the actual closing ranks are usually more relaxed — treat these results as conservative.</p></div>
          <div class="field"><label for="pred-branch">Preferred Branch</label><select id="pred-branch" name="branch">${(isJee ? ['CSE'] : ['CSE','IT','ECE','Electrical','Mechanical','Civil']).map(b => `<option ${branch===b?'selected':''}>${b}</option>`).join('')}</select>
          ${isJee ? '<p class="meta">JEE dataset currently covers CSE (plus IIIT Allahabad IT). Other branches coming soon.</p>' : ''}</div>
        </div>
        <button class="btn" type="submit">Predict Colleges</button>
      </form>
    </div>
    ${isJee ? `<div class="notice blue" style="max-width:760px"><b>JEE Advanced / IIT note:</b> IITs do not admit through JEE Main rank. You must qualify JEE Main, appear in JEE Advanced, and join JoSAA counselling with your JEE Advanced rank. Famous private colleges like <a href="/colleges/kiit-bhubaneswar">KIIT</a>, <a href="/colleges/vit-vellore">VIT</a>, <a href="/colleges/srm-ist">SRM</a> and <a href="/colleges/bits-pilani">BITS</a> admit through their own exams (KIITEE, VITEEE, SRMJEEE, BITSAT) — see their college pages.</div>` : ''}
    ${results !== null ? `<h2 style="color:var(--navy);margin:32px 0 6px">Colleges possible at ${examName} rank ${rank.toLocaleString('en-IN')} (${esc(branch)})</h2>
      <div class="notice" style="max-width:900px"><b>Limited dataset — please read:</b> this predictor only covers the colleges and branches in our verified dataset (${isJee ? 'NIT/IIIT CSE, plus IIIT Allahabad IT, from JoSAA 2025 Round 6' : 'selected West Bengal colleges from WBJEE 2026 Round 3'}). A college missing here does <b>not</b> mean you cannot get it — other colleges, branches, rounds and quotas are not in this dataset yet.</div>
      <p class="meta" style="margin-bottom:16px">Based on ${dataNote} You selected category: <b>${esc(category)}</b>. The closing ranks used are <b>General/Open data for every category</b>${category !== 'General' ? ' — reserved-category (OBC/SC/ST/EWS/TFW) closing ranks are usually higher (more relaxed), so this list is a conservative guide for you, not your exact category cutoff' : ''}. ${isJee ? 'Home State quota closing ranks at NITs are usually higher than Other State.' : ''}</p>
      ${results.length ? `<div class="table-wrap"><table><tr><th>College</th><th>Branch</th><th>Closing Rank</th><th>Year / Round</th><th>Category / Quota</th><th>Location</th><th></th></tr>
        ${results.map(r => `<tr><td><a href="/colleges/${r.college_slug}"><b>${esc(r.college_name)}</b></a></td><td>${esc(r.branch)}</td>
          <td><span class="rank-big" style="font-size:1.1rem">${r.closing_rank.toLocaleString('en-IN')}</span></td>
          <td>${r.year} • ${esc(r.round)}</td><td>${esc(r.category)} • ${esc(r.quota)}</td><td>${esc(r.city)}, ${esc(r.state)}</td>
          <td><a href="${esc(r.official_website)}" target="_blank" rel="noopener">Official site ↗</a></td></tr>`).join('')}
        </table></div>` : '<div class="notice">No college in our verified dataset closed at or above this rank for the selected branch. Options may still exist in other branches, later rounds (CSAB), state counselling or private universities — ask us on WhatsApp.</div>'}
      <div class="disclaimer">Disclaimer: Historical cutoffs are never a guarantee of future admission. Actual allotment depends on the current year counselling rules, seat matrix, category, quota and student preferences.</div>
      <div class="cta-band" style="margin-top:24px"><div><h2>Need Personalised College Selection Assistance?</h2>
      <p>We will build your choice-filling list in the right order for your rank and budget.</p></div>
      <div>${waBtn('predictor-' + examKey, `Hello Admission Arena, my ${examName} rank is ${rank} (${category}) and I want ${branch}. Please help me select colleges.`, 'Contact Admission Arena on WhatsApp')}</div></div>` : ''}
  </div></section>`;
  res.send(layout({ title: `${examName} College Predictor — Colleges by Rank`, path: '/predictor',
    desc: isJee
      ? 'Predict NIT and IIIT colleges by JEE Main rank using JoSAA 2025 Round 6 CSE closing ranks. Free JEE Main college predictor with counselling guidance.'
      : 'Predict West Bengal engineering colleges by WBJEE rank using verified WBJEE 2026 closing ranks. Free college predictor with counselling guidance.', body }));
});

// ---------- Resources ----------
app.get('/resources', (req, res) => {
  const core = ['wbjee','jee-main','jee-advanced','neet-ug','cuet-ug','kiitee','cat','clat','viteee','bitsat']
    .map(s => db.prepare('SELECT * FROM exams WHERE slug=?').get(s)).filter(Boolean);
  const body = `${crumbs([['Home','/'],['Resources']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>Syllabus & Study Material Library</h1>
    <p>Official syllabuses, information brochures and previous-year papers — linked directly from official exam authority websites. No pirated PDFs, ever.</p>
  </div></div></div>
  <section class="block"><div class="wrap">
    <div class="grid c3">${core.map(e => `<article class="card exam-card cat-${e.category.toLowerCase()}">
      <h3>${esc(e.name)}</h3><p>${esc(e.syllabus)}</p>
      <p style="margin-top:auto"><a class="btn small ghost" href="${esc(e.official_website)}" target="_blank" rel="noopener">Official Syllabus / Brochure ↗</a>
      <a class="btn small" href="/exams/${e.slug}">Exam Page</a></p></article>`).join('')}</div>
    <div class="notice blue" style="margin-top:26px"><b>Why official links only?</b> Syllabus and brochure PDFs are copyrighted documents of the exam authorities. Admission Arena links you to the official source so you always get the latest, correct version.</div>
  </div></section>
  ${ctaBand('resources', 'Need a Preparation or Counselling Guide?', 'Tell us your exam and class — we will share a practical study and counselling roadmap.', 'Hello Admission Arena, I need syllabus and preparation guidance for my entrance exam.')}`;
  res.send(layout({ title: 'Syllabus, Brochures & Previous Year Papers — Official Links', path: '/resources',
    desc: 'Official syllabus, information brochures and resources for WBJEE, JEE Main, NEET, CUET, KIITEE, CAT, CLAT and more.', body }));
});

// ---------- FAQ ----------
app.get('/faq', (req, res) => {
  const body = `${crumbs([['Home','/'],['Student FAQ']])}
  <div class="wrap"><div class="page-hero"><div class="wrap">
    <h1>Student FAQ — Admission Questions Answered</h1>
    <p>College selection, documents, fees, management quota, branch choice and more — answered honestly.</p>
  </div></div></div>
  <section class="block"><div class="wrap" style="max-width:860px">${faqBlock(siteFaqs)}
  <p style="margin-top:20px">${waBtn('faq', 'Hello Admission Arena, I have a question about college admission.', 'Still have a question? Ask on WhatsApp')}</p>
  </div></section>`;
  res.send(layout({ title: 'Student FAQ — College Admission Questions Answered', path: '/faq',
    desc: 'Answers to common admission questions: college selection, documents, fees, TFW, management quota, branch choice and counselling.', body, schema: faqSchema(siteFaqs) }));
});

// ---------- Enquiry ----------
// Valid Indian mobile: optional +91 / 91 / 0 prefix, then 10 digits starting 6-9.
const normaliseIndianMobile = v => {
  let d = String(v || '').replace(/[\s()-]/g, '');
  if (d.startsWith('+91')) d = d.slice(3);
  else if (/^91\d{10}$/.test(d)) d = d.slice(2);
  else if (/^0\d{10}$/.test(d)) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
};
function enquiryPage(res, { values = {}, error = '', done = false, status = 200 } = {}) {
  const v = k => esc(values[k] || '');
  const quals = ['Class 10','Class 12','12th Pass','Diploma','Graduate','Other'];
  const body = `${crumbs([['Home','/'],['Enquiry']])}
  <section class="block"><div class="wrap" style="max-width:760px">
    <div class="sec-head"><div><p class="kicker">Free Guidance</p><h1 style="font-size:1.65rem;color:var(--navy)">Student Enquiry Form</h1>
    <p>Fill this form and our counsellor will contact you on WhatsApp. Your details are used only for admission guidance. Prefer email? Write to ${emailLink()}.</p></div></div>
    ${done ? '<div class="success">✅ Thank you! Your enquiry has been saved. We will contact you on WhatsApp shortly. For faster help, message us now.</div>' : ''}
    ${error ? `<div class="error" role="alert">⚠️ ${esc(error)} Your filled details are kept below — please correct and submit again.</div>` : ''}
    <div class="card"><form method="post" action="/enquiry">
      <div class="grid c2">
        <div class="field"><label for="enq-name">Student Name *</label><input id="enq-name" name="name" autocomplete="name" required value="${v('name')}"></div>
        <div class="field"><label for="enq-whatsapp">WhatsApp Number * (10-digit Indian mobile)</label><input id="enq-whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" required pattern="[+0-9 -]{10,15}" title="Enter a valid 10-digit Indian mobile number" placeholder="e.g. 9876543210" value="${v('whatsapp')}"></div>
        <div class="field"><label for="enq-qualification">Current Qualification</label><select id="enq-qualification" name="qualification"><option value="" ${!values.qualification ? 'selected' : ''}>Select qualification</option>${quals.map(q => `<option ${values.qualification === q ? 'selected' : ''}>${q}</option>`).join('')}</select></div>
        <div class="field"><label for="enq-course">Preferred Course</label><input id="enq-course" name="course" placeholder="e.g. B.Tech CSE" value="${v('course')}"></div>
        <div class="field"><label for="enq-exam">Entrance Examination</label><input id="enq-exam" name="exam" placeholder="e.g. WBJEE / JEE Main / NEET" value="${v('exam')}"></div>
        <div class="field"><label for="enq-state">State</label><input id="enq-state" name="state" placeholder="e.g. West Bengal" value="${v('state')}"></div>
        <div class="field"><label for="enq-rank">Rank (if available)</label><input id="enq-rank" name="rank" placeholder="e.g. 15000" value="${v('rank')}"></div>
      </div>
      <div class="field"><label for="enq-query">Your Query</label><textarea id="enq-query" name="query" rows="4" placeholder="Tell us what you need help with...">${v('query')}</textarea></div>
      <div class="field"><label style="font-weight:500"><input type="checkbox" name="consent" value="1" required style="width:auto" ${values.consent ? 'checked' : ''}> I agree that Admission Arena may contact me on WhatsApp regarding admission guidance. See <a href="/privacy">Privacy Policy</a>.</label></div>
      <div style="position:absolute;left:-9999px" aria-hidden="true"><label>Leave this field empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
      <button class="btn" type="submit">Submit Enquiry</button>
      ${waBtn('enquiry', 'Hello Admission Arena, I need admission guidance.', 'Or Chat Directly on WhatsApp', 'btn wa')}
    </form></div>
  </div></section>`;
  res.status(status).send(layout({ title: 'Free Admission Guidance Enquiry', path: '/enquiry',
    desc: 'Submit a free enquiry for BTech, MBBS and university admission guidance. Admission Arena counsellors respond on WhatsApp.', body }));
}
app.get('/enquiry', (req, res) => enquiryPage(res, { done: !!req.query.done }));
app.post('/enquiry', (req, res) => {
  const b = req.body || {};
  if (b.website) return res.redirect('/enquiry?done=1'); // honeypot: silently drop bots
  const values = { name: b.name || '', whatsapp: b.whatsapp || '', qualification: b.qualification || '',
    course: b.course || '', exam: b.exam || '', state: b.state || '', rank: b.rank || '',
    query: b.query || '', consent: b.consent || '' };
  if (!String(b.name || '').trim())
    return enquiryPage(res, { values, status: 400, error: 'Please enter the student name.' });
  const mobile = normaliseIndianMobile(b.whatsapp);
  if (!mobile)
    return enquiryPage(res, { values, status: 400,
      error: 'Please enter a valid 10-digit Indian WhatsApp number (starting with 6, 7, 8 or 9; +91 is optional).' });
  if (!b.consent)
    return enquiryPage(res, { values, status: 400, error: 'Please tick the consent box so we may contact you on WhatsApp.' });
  const enquiry = { name: String(b.name).trim(), whatsapp: mobile, qualification: b.qualification || '',
    course: b.course || '', exam: b.exam || '', state: b.state || '', rank: b.rank || '', query: b.query || '' };
  db.prepare('INSERT INTO enquiries (name,whatsapp,qualification,course,exam,state,rank,query,consent) VALUES (?,?,?,?,?,?,?,?,1)')
    .run(enquiry.name, enquiry.whatsapp, enquiry.qualification, enquiry.course, enquiry.exam, enquiry.state, enquiry.rank, enquiry.query);
  recordConversion('enquiry_submit', 'enquiry_form', '/enquiry');
  // Email backup: hosting disk can reset on redeploy, so every enquiry is also
  // emailed to Admission Arena's inbox where it cannot be lost. Fire-and-forget;
  // a mail failure never blocks the student's submission.
  const backupEmail = 'gaurav90072@gmail.com'; // enquiry backup inbox (public contact email stays in views.js)
  fetch(`https://formsubmit.co/ajax/${backupEmail}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ _subject: `New Admission Arena enquiry: ${enquiry.name} (${enquiry.whatsapp})`,
      _template: 'table', ...enquiry }),
  }).catch(() => {});
  res.redirect('/enquiry?done=1');
});

// ---------- Search-intent landing pages ----------
for (const g of landingPages) {
  app.get(g.route, (req, res) => {
    const body = `${crumbs([['Home','/'],[g.h1]])}
    <div class="wrap"><div class="page-hero"><div class="wrap">
      <h1>${esc(g.h1)}</h1><p>${esc(g.intro)}</p>
      <p style="margin-top:14px">${waBtn('landing-' + g.route.slice(1), `Hello Admission Arena, I need guidance regarding ${g.h1}.`, 'WhatsApp Guidance — 8240227815')}</p>
    </div></div></div>
    <section class="block"><div class="wrap prose" style="max-width:860px">
      ${g.sections.map(([h, items]) => `<h2>${esc(h)}</h2><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`).join('')}
      <h2>Useful Pages</h2>
      <p>${g.links.map(([u, label]) => `<a href="${u}">${esc(label)}</a>`).join(' • ')}</p>
      <h2>Frequently Asked Questions</h2>${faqBlock(g.faqs)}
      <div class="disclaimer">Admission Arena is an independent admission guidance platform based in Kolkata. We never guarantee admission or placement and do not arrange cash-donation seats. Dates, fees and rules are decided by the respective authorities/institutes — confirm on the official website before applying or paying. Information last verified 28 December 2026.</div>
      <p style="margin-top:16px">${waBtn('landing-' + g.route.slice(1), `Hello Admission Arena, I need guidance regarding ${g.h1}.`, 'Chat on WhatsApp — 8240227815')} <a class="btn ghost" href="/enquiry">Fill Enquiry Form</a></p>
    </div></section>`;
    res.send(layout({ title: g.title, path: g.route, desc: g.desc, body,
      schema: faqSchema(g.faqs) + breadcrumbSchema([['Home','/'],[g.h1]]) }));
  });
}

// ---------- Static pages ----------
const simple = (route, title, desc, html) => app.get(route, (req, res) =>
  res.send(layout({ title, path: route, desc, body: `${crumbs([['Home','/'],[title]])}<section class="block"><div class="wrap prose" style="max-width:860px">${html}</div></section>` })));

simple('/about', 'About Admission Arena', 'About Admission Arena — educational consultancy and admission guidance for students across India, with a special focus on West Bengal.',
  `<h1 style="color:var(--navy);font-size:1.8rem;margin-bottom:12px">About Admission Arena</h1>
   <p><b>Admission Arena</b> is an educational consultancy and admission guidance platform. Our tagline says it plainly: <b>Your Complete Guide to College Admissions.</b></p>
   <p>Students visit Admission Arena to find accurate information about entrance examinations, application forms, important dates, eligibility, syllabus, results, counselling and college admissions. When confusion arises — which exam, which college, which branch, how counselling works — our counsellors help personally on WhatsApp.</p>
   <h2>What we help with</h2><ul><li>Examination selection and application guidance</li><li>College and branch selection based on rank, budget and career goals</li><li>Counselling choice filling and seat allotment guidance</li><li>Understanding eligibility, fees and admission procedures</li><li>West Bengal admissions: WBJEE, JENPAS, JELET and college directory</li></ul>
   <h2 id="how-we-verify">How we verify information</h2>
   <p>We never invent examination dates, fees, cutoffs or placements. Exam information comes from the official exam authority website; college fees and placement figures are shown only where verified from official or NIRF sources. Every exam page shows its source link, verification status and last-verified date, and unconfirmed information is clearly marked “Official Notification Awaited”.</p>
   <ul><li><b>Cutoffs:</b> previous-year closing ranks are always labelled with year, round, category and quota. They are a planning guide, not a guarantee — cutoffs move every year.</li>
   <li><b>Corrections:</b> when an official notice changes a date or rule, the page is updated from that notice. If you spot an error, message us on WhatsApp with the official link and we will check it.</li>
   <li><b>Independence:</b> Admission Arena is an independent guidance platform. We are not affiliated with any examination authority, counselling body or college, and we never guarantee admission or placement.</li>
   <li><b>What guidance costs:</b> initial guidance on WhatsApp is free. Any paid service, if applicable, is explained clearly before you decide — no hidden charges, and never pay cash to anyone promising a guaranteed seat.</li></ul>
   <h2>Who Admission Arena helps</h2>
   <p>Our primary focus is West Bengal — Kolkata, Howrah and surrounding areas — including WBJEE, JENPAS and state counselling, alongside all-India exams such as JEE Main, NEET and CUET and well-known private universities. Students from anywhere in India are welcome to ask.</p>
   <p>${waBtn('about', 'Hello Admission Arena, I want to know about your admission guidance.', 'Talk to Admission Arena')}</p>
   <p style="margin-top:12px">WhatsApp / call: ${callLink('8240227815')} · Email: ${emailLink()}</p>`);

simple('/contact', 'Contact Admission Arena', `Contact Admission Arena on WhatsApp at 8240227815 or by email at ${EMAIL} for admission guidance.`,
  `<h1 style="color:var(--navy);font-size:1.8rem;margin-bottom:12px">Contact Us</h1>
   <p>The fastest way to reach Admission Arena is WhatsApp. Share your exam, rank or marks, preferred course and budget for personalised guidance.</p>
   <p>${waBtn('contact', 'Hello Admission Arena, I need admission guidance.', 'WhatsApp: 8240227815')}</p>
   <p style="margin-top:16px"><b>Call:</b> ${callLink('8240227815')}</p>
   <p style="margin-top:16px"><b>Email:</b> ${emailLink()}</p>
   <p style="margin-top:16px">For a faster, useful reply, share: your exam and rank or marks, preferred course and branch, category and domicile state, and your approximate budget. Please do not send passwords, OTPs or payment details to anyone claiming to arrange admission.</p>
   <p style="margin-top:16px">Prefer a form? Use the <a href="/enquiry">Student Enquiry Form</a> and we will contact you.</p>
   <p>Primary service area: West Bengal (Kolkata, Howrah and surrounding areas). Students from all over India are welcome.</p>`);

simple('/privacy', 'Privacy Policy', 'Admission Arena privacy policy — how student enquiry data is used and protected.',
  `<h1 style="color:var(--navy);font-size:1.8rem;margin-bottom:12px">Privacy Policy</h1>
   <p>Admission Arena collects only the information you submit through the enquiry form (name, WhatsApp number, qualification, course preference, examination, state, rank and query) with your consent, solely to provide admission guidance.</p>
   <ul><li>Your data is never sold to third parties.</li><li>We contact you only regarding admission guidance you requested.</li><li>WhatsApp button clicks are counted anonymously for analytics; message content stays between you and us on WhatsApp.</li><li>Website visits are counted anonymously (page, device type, referring site) with no cookies and no IP addresses stored, only to understand which information students need.</li>
   <li>Anonymous conversion events are counted the same way — for example that a WhatsApp button was clicked, the predictor was used, or an enquiry was submitted. These counts store only the event type, button placement, page and date: never your name, phone number, form answers or search text.</li>
   <li>If Google Analytics is enabled on this site, Google may set cookies and process usage data under Google's privacy policy. The built-in anonymous counting described above works without cookies either way.</li><li>You may ask us to delete your enquiry data anytime on WhatsApp or by email at ${emailLink()}.</li></ul>
   <p>External links on this site go to official examination and college websites, which have their own privacy policies.</p>`);

simple('/disclaimer', 'Disclaimer', 'Admission Arena disclaimer — information accuracy, historical cutoffs and no admission guarantee.',
  `<h1 style="color:var(--navy);font-size:1.8rem;margin-bottom:12px">Disclaimer</h1>
   <ul><li>Admission Arena is an independent educational guidance platform, not affiliated with any examination authority or college unless stated.</li>
   <li>Examination dates, fees, eligibility and rules are decided by the respective authorities and may change through official notices. Always confirm on the official website linked on each page.</li>
   <li>Historical cutoff data is labelled with year, round, category and quota and is a guide only — never a guarantee of admission.</li>
   <li>We never guarantee college admission or placements.</li>
   <li>Fee and placement figures are shown only where verified from official/NIRF sources and may change; confirm with the institute before admission.</li></ul>`);

// ---------- SEO ----------
const INDEXNOW_KEY = require('../data/indexnow');
// IndexNow ownership proof: https://www.indexnow.org/documentation
app.get(`/${INDEXNOW_KEY}.txt`, (req, res) => res.type('text/plain').send(INDEXNOW_KEY));
app.get('/robots.txt', (req, res) => res.type('text/plain')
  .send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /wa\nDisallow: /search\nSitemap: ${SITE_BASE}/sitemap.xml\n`));
// llms.txt: a plain-language map of the site for AI answer engines (AEO).
app.get('/llms.txt', (req, res) => res.type('text/plain').send(`# Admission Arena

> Your Complete Guide to College Admissions. Entrance exam dates, eligibility, cutoffs, fees and counselling guidance for students across India, with a West Bengal focus (WBJEE, JENPAS, Kolkata/Howrah colleges). Independent guidance platform; not affiliated with any exam authority or college. No admission or placement is ever guaranteed.

## Accuracy policy
- Exam dates, fees and rules come from official exam authority / institute websites, linked on each page with a last-verified date.
- Unconfirmed information is marked "Official Notification Awaited" instead of showing guessed dates.
- Cutoffs are previous-year closing ranks labelled with year, round, category and quota; they are a guide, not a guarantee.

## Key pages
- [Entrance examinations](${SITE_BASE}/exams): JEE, WBJEE, NEET, CUET, CAT, CLAT and more
- [Exam calendar](${SITE_BASE}/calendar): officially announced application, exam and counselling dates
- [West Bengal portal](${SITE_BASE}/west-bengal): WBJEE and WB college directory with verified cutoffs
- [College finder](${SITE_BASE}/colleges): famous colleges in India and West Bengal
- [College predictor](${SITE_BASE}/predictor): colleges by WBJEE / JEE Main rank from verified closing ranks
- [Direct admission in West Bengal](${SITE_BASE}/direct-admission-west-bengal): WBJEE, JEE Main, IEMJEE, TNJEE and management-quota routes explained honestly; no seat is ever guaranteed
- [Admission consultancy in Kolkata](${SITE_BASE}/admission-consultancy-kolkata): exam selection, college/branch shortlisting and counselling guidance
- [KIIT admission / KIITEE](${SITE_BASE}/exams/kiitee), [VIT admission / VITEEE](${SITE_BASE}/exams/viteee), [SRM admission / SRMJEEE](${SITE_BASE}/exams/srmjeee): 2027 applications open, phase dates and counselling
- [Student FAQ](${SITE_BASE}/faq): direct answers to common admission questions
- [About / how we verify](${SITE_BASE}/about): verification method and independence
- [Contact](${SITE_BASE}/contact): WhatsApp/call 8240227815, email ${EMAIL}
- [Sitemap](${SITE_BASE}/sitemap.xml)
`));
app.get('/sitemap.xml', (req, res) => {
  const base = SITE_BASE; // always absolute https, never the proxy's http
  const lastmod = new Date().toISOString().slice(0, 10);
  const examMod = Object.fromEntries(allExams().map(e =>
    [`/exams/${e.slug}`, /^\d{4}-\d{2}-\d{2}$/.test(e.last_verified || '') ? e.last_verified : lastmod]));
  const urls = ['/', '/exams', '/calendar', '/west-bengal', '/colleges', '/predictor', '/resources', '/faq', '/enquiry', '/about', '/contact', '/privacy', '/disclaimer', ...landingPages.map(g => g.route),
    ...allExams().map(e => `/exams/${e.slug}`), ...allColleges().map(c => `/colleges/${c.slug}`)];
  const prio = u => u === '/' ? '1.0' : landingPages.some(g => g.route === u) ? '0.9' : /^\/(exams|colleges)\//.test(u) ? '0.8' : '0.6';
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${base}${u}</loc><lastmod>${examMod[u] || lastmod}</lastmod><changefreq>${u === '/' || u === '/calendar' ? 'daily' : 'weekly'}</changefreq><priority>${prio(u)}</priority></url>`).join('\n')}\n</urlset>`);
});

// ---------- Admin ----------
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me';
const SECRET = process.env.SESSION_SECRET || 'admission-arena-dev-secret';
const token = () => crypto.createHmac('sha256', SECRET).update('admin').digest('hex');
const isAdmin = req => (req.headers.cookie || '').split(';').some(c => c.trim() === `aa_admin=${token()}`);
const guard = (req, res, next) => isAdmin(req) ? next() : res.redirect('/admin/login');

app.get('/admin/login', (req, res) => res.send(layout({ noindex: true, title: 'Admin Login', desc: 'Admission Arena admin', body: `
  <section class="block"><div class="wrap" style="max-width:440px"><div class="card">
  <h2 style="color:var(--navy);margin-bottom:14px">Admin Login</h2>
  ${req.query.err ? '<div class="error">Wrong password.</div>' : ''}
  <form method="post" action="/admin/login"><div class="field"><label>Password</label>
  <input type="password" name="password" required></div>
  <button class="btn" type="submit">Login</button></form>
  <p class="meta" style="margin-top:12px">Set ADMIN_PASSWORD in environment before deploying. Default for local demo: change-me</p>
  </div></div></section>` })));
app.post('/admin/login', (req, res) => {
  if (req.body.password === ADMIN_PASSWORD) {
    res.setHeader('Set-Cookie', `aa_admin=${token()}; HttpOnly; Path=/; Max-Age=86400; SameSite=Lax`);
    return res.redirect('/admin');
  }
  res.redirect('/admin/login?err=1');
});
app.get('/admin/logout', (req, res) => { res.setHeader('Set-Cookie', 'aa_admin=; HttpOnly; Path=/; Max-Age=0'); res.redirect('/'); });

app.get('/admin', guard, (req, res) => {
  const counts = {
    exams: db.prepare('SELECT COUNT(*) c FROM exams').get().c,
    colleges: db.prepare('SELECT COUNT(*) c FROM colleges').get().c,
    enquiries: db.prepare('SELECT COUNT(*) c FROM enquiries').get().c,
    wa: db.prepare('SELECT COUNT(*) c FROM wa_clicks').get().c,
  };
  const enquiries = db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 20').all();
  const waByCtx = db.prepare('SELECT context, COUNT(*) c FROM wa_clicks GROUP BY context ORDER BY c DESC LIMIT 10').all();
  const convToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const conversions = db.prepare(`SELECT event, context, COUNT(*) c FROM conversion_events
    WHERE day >= date(?, '-29 days') GROUP BY event, context ORDER BY c DESC LIMIT 20`).all(convToday);
  const todayIST = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const pvStats = days => db.prepare(`SELECT COUNT(*) views, COUNT(DISTINCT visitor_hash || day) visitors
    FROM pageviews WHERE day >= date(?, '-' || ? || ' days')`).get(todayIST, days - 1);
  const pvToday = pvStats(1), pv7 = pvStats(7), pv30 = pvStats(30);
  const topPages = db.prepare(`SELECT path, COUNT(*) c FROM pageviews
    WHERE day >= date(?, '-29 days') GROUP BY path ORDER BY c DESC LIMIT 10`).all(todayIST);
  const topRefs = db.prepare(`SELECT referrer_host h, COUNT(*) c FROM pageviews
    WHERE day >= date(?, '-29 days') AND referrer_host <> '' GROUP BY referrer_host ORDER BY c DESC LIMIT 10`).all(todayIST);
  const byDevice = db.prepare(`SELECT device, COUNT(*) c FROM pageviews
    WHERE day >= date(?, '-29 days') GROUP BY device ORDER BY c DESC`).all(todayIST);
  const daily = db.prepare(`SELECT day, COUNT(*) views, COUNT(DISTINCT visitor_hash) visitors
    FROM pageviews GROUP BY day ORDER BY day DESC LIMIT 14`).all();
  res.send(layout({ noindex: true, title: 'Admin Dashboard', desc: 'Admin', body: `<section class="block"><div class="wrap">
    <div class="sec-head"><div><h2>Admin Dashboard</h2><p>Manage examinations, colleges, enquiries and WhatsApp leads.</p></div>
    <div class="admin-bar"><a class="btn small" href="/admin/exams">Manage Exams</a>
    <a class="btn small navy" href="/admin/colleges">Manage Colleges</a>
    <a class="btn small ghost" href="/admin/logout">Logout</a></div></div>
    <div class="grid c4">
      <div class="card stat-card"><b>${counts.exams}</b>Examinations</div>
      <div class="card stat-card"><b>${counts.colleges}</b>Colleges</div>
      <div class="card stat-card"><b>${counts.enquiries}</b>Enquiries</div>
      <div class="card stat-card"><b>${counts.wa}</b>WhatsApp Clicks</div>
    </div>
    <h3 style="color:var(--navy);margin:30px 0 12px">👥 Website Visitors</h3>
    <div class="grid c4">
      <div class="card stat-card"><b>${pvToday.visitors}</b>Visitors Today (${pvToday.views} page views)</div>
      <div class="card stat-card"><b>${pv7.visitors}</b>Visitors Last 7 Days (${pv7.views} views)</div>
      <div class="card stat-card"><b>${pv30.visitors}</b>Visitors Last 30 Days (${pv30.views} views)</div>
      <div class="card stat-card"><b>${byDevice.map(d => `${esc(d.device)} ${d.c}`).join(' · ') || '—'}</b>Device (30 days)</div>
    </div>
    <div class="grid c2" style="margin-top:16px">
      <div class="table-wrap"><table><tr><th>Top Pages (30 days)</th><th>Views</th></tr>
      ${topPages.map(r => `<tr><td>${esc(r.path)}</td><td>${r.c}</td></tr>`).join('') || '<tr><td colspan="2">No visits recorded yet</td></tr>'}</table></div>
      <div class="table-wrap"><table><tr><th>Came From (30 days)</th><th>Views</th></tr>
      ${topRefs.map(r => `<tr><td>${esc(r.h)}</td><td>${r.c}</td></tr>`).join('') || '<tr><td colspan="2">Direct / no referrer yet</td></tr>'}</table></div>
    </div>
    <div class="table-wrap" style="margin-top:16px"><table><tr><th>Day</th><th>Visitors</th><th>Page Views</th></tr>
    ${daily.map(r => `<tr><td>${esc(r.day)}</td><td>${r.visitors}</td><td>${r.views}</td></tr>`).join('') || '<tr><td colspan="3">Counting started — check back tomorrow</td></tr>'}</table></div>
    <p class="meta" style="margin-top:8px">Anonymous counting: no cookies, no IP addresses stored. Counts reset if the server redeploys without a Railway volume.</p>
    <h3 style="color:var(--navy);margin:30px 0 12px">WhatsApp clicks by placement</h3>
    <div class="table-wrap"><table><tr><th>Placement</th><th>Clicks</th></tr>
    ${waByCtx.map(r => `<tr><td>${esc(r.context)}</td><td>${r.c}</td></tr>`).join('') || '<tr><td colspan="2">No clicks yet</td></tr>'}</table></div>
    <h3 style="color:var(--navy);margin:30px 0 12px">🎯 Conversions (last 30 days)</h3>
    <div class="table-wrap"><table><tr><th>Event</th><th>Placement</th><th>Count</th></tr>
    ${conversions.map(r => `<tr><td>${esc(r.event)}</td><td>${esc(r.context || '—')}</td><td>${r.c}</td></tr>`).join('') || '<tr><td colspan="3">No conversion events yet — counting starts with this update</td></tr>'}</table></div>
    <p class="meta" style="margin-top:8px">Anonymous events only (WhatsApp/call clicks, enquiry submitted, predictor/finder use). No student details are stored in these counts. Google Analytics will show the same events once GA_MEASUREMENT_ID is set.</p>
    <h3 style="color:var(--navy);margin:30px 0 12px">Latest Enquiries</h3>
    <div class="table-wrap"><table><tr><th>Name</th><th>WhatsApp</th><th>Course</th><th>Exam</th><th>Rank</th><th>Query</th><th>When</th></tr>
    ${enquiries.map(e => `<tr><td>${esc(e.name)}</td><td><a href="https://wa.me/91${esc(String(e.whatsapp).replace(/\D/g,'').slice(-10))}" target="_blank">${esc(e.whatsapp)}</a></td>
      <td>${esc(e.course)}</td><td>${esc(e.exam)}</td><td>${esc(e.rank)}</td><td>${esc(e.query)}</td><td>${esc(e.created_at)}</td></tr>`).join('') || '<tr><td colspan="7">No enquiries yet</td></tr>'}
    </table></div></div></section>` }));
});

app.get('/admin/exams', guard, (req, res) => {
  const exams = allExams();
  res.send(layout({ noindex: true, title: 'Manage Exams', desc: 'Admin', body: `<section class="block"><div class="wrap">
    <div class="sec-head"><div><h2>Manage Examinations</h2></div><a class="btn small" href="/admin/exams/new">+ Add Exam</a></div>
    <div class="table-wrap"><table><tr><th>Name</th><th>Category</th><th>Status</th><th>Verified</th><th>Source</th><th></th></tr>
    ${exams.map(e => `<tr><td><b>${esc(e.name)}</b></td><td>${esc(e.category)}</td><td>${statusBadge(e.status)}</td>
      <td>${esc(e.last_verified)}</td><td><a href="${esc(e.source_url || e.official_website)}" target="_blank">source ↗</a></td>
      <td><a href="/admin/exams/${e.slug}/edit">Edit</a></td></tr>`).join('')}</table></div>
  </div></section>` }));
});

const examForm = (e = {}) => `<div class="card"><form method="post" action="/admin/exams/save">
  <input type="hidden" name="id" value="${e.id || ''}">
  <div class="grid c2">
    <div class="field"><label>Name *</label><input name="name" required value="${esc(e.name || '')}"></div>
    <div class="field"><label>Slug *</label><input name="slug" required value="${esc(e.slug || '')}" placeholder="e.g. wbjee"></div>
    <div class="field"><label>Category</label><select name="category" aria-label="Filter by category">${CATEGORIES.map(([n]) => `<option ${e.category===n?'selected':''}>${n}</option>`).join('')}</select></div>
    <div class="field"><label>Status</label><select name="status" aria-label="Filter by status">${['awaiting','announced','open','counselling','closed','result','expected'].map(s => `<option ${e.status===s?'selected':''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label>Conducting Authority</label><input name="authority" value="${esc(e.authority || '')}"></div>
    <div class="field"><label>Official Website</label><input name="official_website" value="${esc(e.official_website || '')}"></div>
    <div class="field"><label>Source URL (verification)</label><input name="source_url" value="${esc(e.source_url || '')}"></div>
    <div class="field"><label>Verification Status</label><input name="verification_status" value="${esc(e.verification_status || 'Awaiting Notification')}"></div>
    <div class="field"><label>Last Verified (YYYY-MM-DD)</label><input name="last_verified" value="${esc(e.last_verified || new Date().toISOString().slice(0,10))}"></div>
    <div class="field"><label>Application Fee</label><input name="application_fee" value="${esc(e.application_fee || '')}"></div>
  </div>
  <div class="field"><label>Course / Admission To</label><input name="course" value="${esc(e.course || '')}"></div>
  <div class="field"><label>Introduction</label><textarea name="intro" rows="3">${esc(e.intro || '')}</textarea></div>
  <div class="field"><label>Eligibility</label><textarea name="eligibility" rows="3">${esc(e.eligibility || '')}</textarea></div>
  <div class="field"><label>Exam Pattern</label><textarea name="pattern" rows="3">${esc(e.pattern || '')}</textarea></div>
  <div class="field"><label>Syllabus</label><textarea name="syllabus" rows="2">${esc(e.syllabus || '')}</textarea></div>
  <div class="field"><label>Counselling</label><textarea name="counselling" rows="2">${esc(e.counselling || '')}</textarea></div>
  <div class="field"><label>Important Dates (JSON array: [{"event":"Examination","date":"8 May 2027","month":"2027-05","type":"exam"}])</label>
  <textarea name="dates" rows="3">${esc(e.dates || '[]')}</textarea></div>
  <div class="field"><label>Source Note</label><textarea name="source_note" rows="2">${esc(e.source_note || '')}</textarea></div>
  <button class="btn" type="submit">Save Exam</button>
  ${e.id ? `<button class="btn ghost" type="submit" formaction="/admin/exams/${e.id}/delete" onclick="return confirm('Delete this exam?')">Delete</button>` : ''}
</form></div>`;

app.get('/admin/exams/new', guard, (req, res) => res.send(layout({ noindex: true, title: 'Add Exam', desc: 'Admin',
  body: `<section class="block"><div class="wrap" style="max-width:900px"><h2 style="color:var(--navy);margin-bottom:18px">Add Examination</h2>${examForm()}</div></section>` })));
app.get('/admin/exams/:slug/edit', guard, (req, res) => {
  const e = db.prepare('SELECT * FROM exams WHERE slug=?').get(req.params.slug);
  if (!e) return res.redirect('/admin/exams');
  res.send(layout({ noindex: true, title: 'Edit Exam', desc: 'Admin',
    body: `<section class="block"><div class="wrap" style="max-width:900px"><h2 style="color:var(--navy);margin-bottom:18px">Edit ${esc(e.name)}</h2>${examForm(e)}</div></section>` }));
});
app.post('/admin/exams/save', guard, (req, res) => {
  const b = req.body;
  let dates = '[]'; try { dates = JSON.stringify(JSON.parse(b.dates || '[]')); } catch { dates = '[]'; }
  const vals = [b.slug, b.name, b.category, b.authority, b.official_website, b.course, b.intro, b.eligibility,
    b.pattern, b.syllabus, b.counselling, b.application_fee, b.status, dates, b.verification_status,
    b.last_verified, b.source_note, b.source_url];
  if (b.id) db.prepare(`UPDATE exams SET slug=?,name=?,category=?,authority=?,official_website=?,course=?,intro=?,eligibility=?,pattern=?,syllabus=?,counselling=?,application_fee=?,status=?,dates=?,verification_status=?,last_verified=?,source_note=?,source_url=? WHERE id=?`).run(...vals, b.id);
  else db.prepare(`INSERT INTO exams (slug,name,category,authority,official_website,course,intro,eligibility,pattern,syllabus,counselling,application_fee,status,dates,verification_status,last_verified,source_note,source_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(...vals);
  res.redirect('/admin/exams');
});
app.post('/admin/exams/:id/delete', guard, (req, res) => {
  db.prepare('DELETE FROM exams WHERE id=?').run(req.params.id); res.redirect('/admin/exams');
});

app.get('/admin/colleges', guard, (req, res) => {
  res.send(layout({ noindex: true, title: 'Manage Colleges', desc: 'Admin', body: `<section class="block"><div class="wrap">
    <div class="sec-head"><div><h2>Manage Colleges</h2></div><a class="btn small" href="/admin/colleges/new">+ Add College</a></div>
    <div class="table-wrap"><table><tr><th>Name</th><th>City</th><th></th></tr>
    ${allColleges().map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.city)}</td><td><a href="/admin/colleges/${c.slug}/edit">Edit</a></td></tr>`).join('')}
    </table></div></div></section>` }));
});
const collegeForm = (c = {}) => `<div class="card"><form method="post" action="/admin/colleges/save">
  <input type="hidden" name="id" value="${c.id || ''}">
  <div class="grid c2">
    <div class="field"><label>Name *</label><input name="name" required value="${esc(c.name || '')}"></div>
    <div class="field"><label>Slug *</label><input name="slug" required value="${esc(c.slug || '')}"></div>
    <div class="field"><label>City</label><input name="city" value="${esc(c.city || '')}"></div>
    <div class="field"><label>State</label><input name="state" value="${esc(c.state || 'West Bengal')}"></div>
    <div class="field"><label>Location</label><input name="location" value="${esc(c.location || '')}"></div>
    <div class="field"><label>Official Website</label><input name="official_website" value="${esc(c.official_website || '')}"></div>
    <div class="field"><label>Established</label><input name="established" value="${esc(c.established || '')}"></div>
  </div>
  <div class="field"><label>Introduction</label><textarea name="intro" rows="3">${esc(c.intro || '')}</textarea></div>
  <div class="field"><label>Courses & Branches</label><textarea name="courses" rows="2">${esc(c.courses || '')}</textarea></div>
  <div class="field"><label>Admission Routes</label><textarea name="admission_routes" rows="2">${esc(c.admission_routes || '')}</textarea></div>
  <div class="field"><label>Eligibility</label><textarea name="eligibility" rows="2">${esc(c.eligibility || '')}</textarea></div>
  <div class="field"><label>Fees (verified only)</label><textarea name="fees" rows="2">${esc(c.fees || '')}</textarea></div>
  <div class="field"><label>Placement (verified only)</label><textarea name="placement" rows="2">${esc(c.placement || '')}</textarea></div>
  <button class="btn" type="submit">Save College</button>
  ${c.id ? `<button class="btn ghost" type="submit" formaction="/admin/colleges/${c.id}/delete" onclick="return confirm('Delete this college?')">Delete</button>` : ''}
</form></div>`;
app.get('/admin/colleges/new', guard, (req, res) => res.send(layout({ noindex: true, title: 'Add College', desc: 'Admin',
  body: `<section class="block"><div class="wrap" style="max-width:900px"><h2 style="color:var(--navy);margin-bottom:18px">Add College</h2>${collegeForm()}</div></section>` })));
app.get('/admin/colleges/:slug/edit', guard, (req, res) => {
  const c = db.prepare('SELECT * FROM colleges WHERE slug=?').get(req.params.slug);
  if (!c) return res.redirect('/admin/colleges');
  res.send(layout({ noindex: true, title: 'Edit College', desc: 'Admin',
    body: `<section class="block"><div class="wrap" style="max-width:900px"><h2 style="color:var(--navy);margin-bottom:18px">Edit ${esc(c.name)}</h2>${collegeForm(c)}</div></section>` }));
});
app.post('/admin/colleges/save', guard, (req, res) => {
  const b = req.body;
  const vals = [b.slug, b.name, b.city, b.state, b.location, b.official_website, b.established, b.intro, b.courses, b.admission_routes, b.eligibility, b.fees, b.placement];
  if (b.id) db.prepare(`UPDATE colleges SET slug=?,name=?,city=?,state=?,location=?,official_website=?,established=?,intro=?,courses=?,admission_routes=?,eligibility=?,fees=?,placement=? WHERE id=?`).run(...vals, b.id);
  else db.prepare(`INSERT INTO colleges (slug,name,city,state,location,official_website,established,intro,courses,admission_routes,eligibility,fees,placement) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(...vals);
  res.redirect('/admin/colleges');
});
app.post('/admin/colleges/:id/delete', guard, (req, res) => {
  db.prepare('DELETE FROM colleges WHERE id=?').run(req.params.id); res.redirect('/admin/colleges');
});

app.use((req, res) => res.status(404).send(layout({ noindex: true, title: 'Page Not Found', desc: 'Not found',
  body: '<section class="block"><div class="wrap"><h1 style="color:var(--navy)">Page not found</h1><p><a href="/">Go to homepage →</a></p></div></section>' })));

if (require.main === module) app.listen(PORT, '0.0.0.0', () => console.log(`Admission Arena portal on http://localhost:${PORT}`));
module.exports = app;
