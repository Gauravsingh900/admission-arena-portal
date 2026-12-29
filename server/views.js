const WA = '918240227815';
const EMAIL = 'gauravsingh03nov@gmail.com';
const emailLink = (label = EMAIL, subject = 'Admission guidance enquiry') =>
  `<a href="mailto:${EMAIL}?subject=${encodeURIComponent(subject)}">${esc(label)}</a>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const waLink = (ctx, msg) => `/wa?ctx=${encodeURIComponent(ctx)}&msg=${encodeURIComponent(msg)}`;
const waBtn = (ctx, msg, label = 'Chat on WhatsApp', cls = 'btn wa') =>
  `<a class="${cls}" href="${waLink(ctx, msg)}" target="_blank" rel="noopener" data-track="whatsapp_click" data-track-context="${esc(ctx)}">💬 ${esc(label)}</a>`;
const callLink = (label = 'Call 8240227815', cls = '') =>
  `<a${cls ? ` class="${cls}"` : ''} href="tel:+918240227815" data-track="call_click" data-track-context="site">📞 ${esc(label)}</a>`;

// Only Admission Arena's own channels are linked anywhere on the portal.
const SOCIALS = [
  ['Instagram — Admission Arena', '@admission.arena', 'https://instagram.com/admission.arena', 'ig'],
  ['YouTube — Admission Arena', '@AdmissionArenaIndia', 'https://youtube.com/@AdmissionArenaIndia', 'yt'],
];
// Explicit width/height on every icon so it can never render full-screen,
// even if a browser serves a stale cached stylesheet.
const socialIcon = kind => kind === 'ig'
  ? '<svg class="social-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.2" cy="6.8" r="1.3" fill="currentColor"/></svg>'
  : '<svg class="social-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2.5" y="5" width="19" height="14" rx="4" fill="currentColor"/><path d="M10 9.5v5l4.5-2.5z" fill="#fff"/></svg>';
const socialLinks = (cls='social-row') => `<div class="${cls}">${SOCIALS.map(([label, handle, url, kind]) =>
  `<a class="social-link ${kind}" href="${url}" target="_blank" rel="noopener" aria-label="${label}" title="${label}">${socialIcon(kind)}<span>${handle}</span></a>`).join('')}</div>`;
const searchForm = (cls='searchbar', placeholder='Search JEE, WBJEE, NEET, KIIT, VIT or any exam / college...') => `
  <form class="${cls} site-search" action="/search" method="get" role="search" autocomplete="off">
    <input name="q" type="text" placeholder="${placeholder}" aria-label="Search examinations and colleges" data-search-input>
    <button class="btn" type="submit">Search</button>
    <div class="search-suggest" data-search-suggest hidden></div>
  </form>`;

const STATUS = {
  open: ['Application Open', 'open'], announced: ['Dates Announced', 'announced'],
  awaiting: ['Official Notification Awaited', 'awaiting'], counselling: ['Counselling Ongoing', 'open'],
  closed: ['Registration Closed', 'awaiting'], result: ['Result Declared', 'announced'],
  expected: ['Tentative / Expected', 'awaiting'],
  held: ['Exam Held', 'announced'],
};
const statusBadge = s => { const [t, c] = STATUS[s] || STATUS.awaiting; return `<span class="badge ${c}">${t}</span>`; };

// Google Analytics 4: set GA_MEASUREMENT_ID (G-XXXXXXXXXX) in Railway env
// after creating the property in Gaurav's Google account; tag appears then.
const GA_ID = /^G-[A-Z0-9]+$/.test(process.env.GA_MEASUREMENT_ID || '') ? process.env.GA_MEASUREMENT_ID : '';
const gaTag = GA_ID ? `<link rel="preconnect" href="https://www.googletagmanager.com"><script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');</script>` : '';

const SITE = 'https://www.admissionarena.in';
const OG_IMAGE = `${SITE}/img/hero/students1.jpg`;
const orgSchema = `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Admission Arena', url: `${SITE}/`,
      logo: `${SITE}/img/logo.png`, email: EMAIL, telephone: '+91-8240227815',
      description: 'Your Complete Guide to College Admissions — entrance exams, cutoffs, fees and counselling guidance for students across India, with a West Bengal focus.',
      areaServed: 'IN', sameAs: SOCIALS.map(x => x[2]),
      contactPoint: { '@type': 'ContactPoint', telephone: '+91-8240227815', email: EMAIL, contactType: 'admissions guidance', areaServed: 'IN', availableLanguage: ['en', 'hi'] } },
    { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Admission Arena', url: `${SITE}/`,
      publisher: { '@id': `${SITE}/#org` }, inLanguage: 'en-IN',
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE}/search?q={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
  ],
})}</script>`;

function layout({ title, desc, path = '/', body, schema = '', noindex = false }) {
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0a1f44">
<meta name="google-site-verification" content="tB8a-nLxkwwIsQ1CwKBG836CgRhJQh5qeDGIXL_ncW0" />
<meta name="google-site-verification" content="VnMUAEmNZ_yowB-_SwlyJZdTLHpLEsxZv67U8CV32so" />
${gaTag}
<title>${esc(title)} | Admission Arena</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">
<link rel="canonical" href="${SITE}${esc(path)}">
<meta property="og:site_name" content="Admission Arena">
<meta property="og:locale" content="en_IN">
<meta property="og:url" content="${SITE}${esc(path)}">
<meta property="og:title" content="${esc(title)} | Admission Arena">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="800">
<meta property="og:image:alt" content="Students on a college campus — Admission Arena">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)} | Admission Arena">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${OG_IMAGE}">
${orgSchema}
<link rel="icon" type="image/png" href="/img/logo.png">
<link rel="shortcut icon" type="image/png" href="/img/logo.png">
<link rel="apple-touch-icon" href="/img/logo.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/css/style.css?v=20261228-checklist">
${schema}
</head><body>
<a class="skip-link" href="#main">Skip to main content</a>
<div class="topbar"><div class="wrap"><span class="topbar-tag">🎓 Your Complete Guide to College Admissions</span>
<span class="topbar-right"><a class="wa-topbtn" href="${waLink('topbar','Hello Admission Arena, I need admission guidance.')}" target="_blank" rel="noopener" data-track="whatsapp_click" data-track-context="topbar">💬 WhatsApp: 8240227815</a>${socialLinks('social-row compact')}</span></div></div>
<header class="site"><div class="wrap nav">
<a class="logo" href="/"><img class="logo-badge logo-img" src="/img/logo.png" alt="Admission Arena logo" width="52" height="52"><span>Admission Arena<small>EXAMS • CUTOFFS • COUNSELLING</small></span></a>
<nav aria-label="Main">
<a href="/exams">Exams</a><a href="/calendar">Calendar</a><a href="/west-bengal">West Bengal</a>
<a href="/colleges">Colleges</a><a href="/predictor">Predictor</a><a href="/resources">Resources</a>
<a href="/faq">FAQ</a><a href="/enquiry" class="btn">Get Guidance</a>
<a class="wa-headerbtn" href="${waLink('header','Hello Admission Arena, I need admission guidance.')}" target="_blank" rel="noopener" data-track="whatsapp_click" data-track-context="header">💬 WhatsApp 8240227815</a>
</nav>${searchForm('searchbar header-search','Search…')}</div></header>
<div class="rainbow"></div><main id="main">${body}</main>
<footer class="site"><div class="wrap">
<div class="foot-grid">
<div><h4 style="display:flex;align-items:center;gap:10px"><img class="logo-img" src="/img/logo.png" alt="Admission Arena logo" width="40" height="40" style="width:40px;height:40px">Admission Arena</h4><p style="font-size:.93rem">Your Complete Guide to College Admissions. Accurate entrance exam, cutoff, fees and counselling information for students across India — with personal guidance on WhatsApp when you need it.</p>
<p style="margin-top:12px">${waBtn('footer','Hello Admission Arena, I visited your website and need admission guidance.','WhatsApp 8240227815','btn wa small')}</p>
<p style="margin-top:10px;font-size:.93rem">✉️ Email: ${emailLink()}<br>${callLink()}</p>
<h4 style="margin-top:20px">Follow Admission Arena</h4>${socialLinks('social-row footer-social')}</div>
<div><h4>Popular Exams</h4><a href="/exams/wbjee">WBJEE</a><a href="/exams/jee-main">JEE Main</a><a href="/exams/neet-ug">NEET UG</a><a href="/exams/cuet-ug">CUET UG</a><a href="/exams/kiitee">KIITEE</a><a href="/exams/viteee">VITEEE</a><a href="/exams/srmjeee">SRMJEEE</a><a href="/exams">All Examinations</a></div>
<div><h4>Colleges & Predictor</h4><a href="/west-bengal">WB Admission Portal</a><a href="/direct-admission-west-bengal">Direct Admission in West Bengal</a><a href="/admission-consultancy-kolkata">Admission Consultancy in Kolkata</a><a href="/colleges">College Directory</a><a href="/predictor">WBJEE Predictor</a><a href="/colleges/kiit-bhubaneswar">KIIT Admission</a><a href="/colleges/vit-vellore">VIT Admission</a><a href="/colleges/srm-ist">SRM Admission</a></div>
<div><h4>Company</h4><a href="/about">About Us</a><a href="/about#how-we-verify">How We Verify Information</a><a href="/contact">Contact</a><a href="/faq">Student FAQ</a><a href="/privacy">Privacy Policy</a><a href="/disclaimer">Disclaimer</a></div>
</div>
<div class="foot-bottom"><span>© ${new Date().getFullYear()} Admission Arena. Information is verified from official sources; always confirm dates and fees on the official exam/college website.</span>
<span>WhatsApp: 8240227815 · Email: ${emailLink()}</span></div>
</div></footer>
<a class="wa-float" href="${waLink('float','Hello Admission Arena, I visited your website and need admission guidance.')}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp" data-track="whatsapp_click" data-track-context="float">💬</a>
<script src="/js/main.js?v=20261228-checklist" defer></script>
</body></html>`;
}

const crumbs = items => `<div class="wrap crumbs">${items.map((i, idx) =>
  idx === items.length - 1 ? esc(i[0]) : `<a href="${i[1]}">${esc(i[0])}</a> › `).join('')}</div>`;

function examCard(e) {
  const dates = JSON.parse(e.dates || '[]');
  const next = dates[0];
  return `<article class="card exam-card cat-${e.category.toLowerCase()}">
    <div class="pill-row" style="margin:0"><span class="badge cat">${esc(e.category)}</span>${statusBadge(e.status)}</div>
    <h3><a href="/exams/${e.slug}">${esc(e.name)}</a></h3>
    <p>${esc(e.course)}</p>
    ${next ? `<p class="meta"><b>${esc(next.event)}:</b> ${esc(next.date)}</p>`
           : `<p class="meta"><b>Dates:</b> Official Notification Awaited</p>`}
    <p class="meta">Conducted by ${esc(e.authority)}</p>
    <p style="margin-top:auto"><a class="btn small ghost" href="/exams/${e.slug}">View Details →</a></p>
  </article>`;
}

function collegeCard(c, cse) {
  return `<article class="card exam-card cat-engineering">
    <img class="card-img" src="/img/colleges/${c.slug}.jpg" alt="${esc(c.name)} campus" width="800" height="450" loading="lazy" decoding="async" onerror="this.src='/img/hero/students1.jpg'">
    <div class="pill-row" style="margin:0"><span class="badge cat">${esc(c.city)}, ${esc(c.state)}</span></div>
    <h3><a href="/colleges/${c.slug}">${esc(c.name)}</a></h3>
    <p>${esc(c.intro.slice(0, 130))}…</p>
    ${cse ? `<p class="meta">${esc(cse.exam)} ${cse.year} ${esc(cse.branch)} closing rank (${esc(cse.category)}, ${esc(cse.quota)}): <b>${cse.closing_rank.toLocaleString('en-IN')}</b></p>` : ''}
    <p style="margin-top:auto"><a class="btn small ghost" href="/colleges/${c.slug}">College Details →</a></p>
  </article>`;
}

const faqBlock = faqs => faqs.map(f =>
  `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');

const faqSchema = faqs => `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faqs.slice(0, 10).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})}</script>`;

const breadcrumbSchema = items => `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((i, idx) => ({ '@type': 'ListItem', position: idx + 1, name: i[0],
    ...(i[1] ? { item: `${SITE}${i[1]}` } : {}) })),
})}</script>`;

const ctaBand = (ctx, heading, text, msg) => `<section class="block"><div class="wrap"><div class="cta-band">
<div><h2>${esc(heading)}</h2><p>${esc(text)}</p></div>
<div>${waBtn(ctx, msg, 'Contact Admission Arena on WhatsApp')}</div></div></div></section>`;

module.exports = { layout, crumbs, examCard, collegeCard, faqBlock, faqSchema, breadcrumbSchema, ctaBand, esc, waBtn, waLink, callLink, statusBadge, WA, EMAIL, emailLink, searchForm, socialLinks, SOCIALS };
