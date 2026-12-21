const WA = '918240227815';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const waLink = (ctx, msg) => `/wa?ctx=${encodeURIComponent(ctx)}&msg=${encodeURIComponent(msg)}`;
const waBtn = (ctx, msg, label = 'Chat on WhatsApp', cls = 'btn wa') =>
  `<a class="${cls}" href="${waLink(ctx, msg)}" target="_blank" rel="noopener">💬 ${esc(label)}</a>`;

const STATUS = {
  open: ['Application Open', 'open'], announced: ['Dates Announced', 'announced'],
  awaiting: ['Official Notification Awaited', 'awaiting'], counselling: ['Counselling Ongoing', 'open'],
  closed: ['Registration Closed', 'awaiting'], result: ['Result Declared', 'announced'],
};
const statusBadge = s => { const [t, c] = STATUS[s] || STATUS.awaiting; return `<span class="badge ${c}">${t}</span>`; };

function layout({ title, desc, path = '/', body, schema = '' }) {
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Admission Arena</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(path)}">
<meta property="og:title" content="${esc(title)} | Admission Arena">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%230a1f44'/><text x='50' y='66' font-size='52' text-anchor='middle' fill='white' font-family='Arial' font-weight='bold'>A</text></svg>">
<link rel="stylesheet" href="/css/style.css">
${schema}
</head><body>
<div class="topbar"><div class="wrap"><span>🎓 Your Complete Guide to College Admissions</span>
<span>Admission guidance: <a href="${waLink('topbar','Hello Admission Arena, I need admission guidance.')}">WhatsApp 8240227815</a></span></div></div>
<header class="site"><div class="wrap nav">
<a class="logo" href="/"><span class="logo-badge">AA</span><span>Admission Arena<small>EXAMS • CUTOFFS • COUNSELLING</small></span></a>
<nav>
<a href="/exams">Exams</a><a href="/calendar">Calendar</a><a href="/west-bengal">West Bengal</a>
<a href="/colleges">Colleges</a><a href="/predictor">Predictor</a><a href="/resources">Resources</a>
<a href="/faq">FAQ</a><a href="/enquiry" class="btn small">Get Guidance</a>
</nav></div></header>
<div class="rainbow"></div><main>${body}</main>
<footer class="site"><div class="wrap">
<div class="foot-grid">
<div><h4>Admission Arena</h4><p style="font-size:.93rem">Your Complete Guide to College Admissions. Accurate entrance exam, cutoff, fees and counselling information for students across India — with personal guidance on WhatsApp when you need it.</p>
<p style="margin-top:12px">${waBtn('footer','Hello Admission Arena, I visited your website and need admission guidance.','WhatsApp 8240227815','btn wa small')}</p></div>
<div><h4>Popular Exams</h4><a href="/exams/wbjee">WBJEE</a><a href="/exams/jee-main">JEE Main</a><a href="/exams/neet-ug">NEET UG</a><a href="/exams/cuet-ug">CUET UG</a><a href="/exams/kiitee">KIITEE</a><a href="/exams">All Examinations</a></div>
<div><h4>West Bengal</h4><a href="/west-bengal">WB Admission Portal</a><a href="/colleges">College Directory</a><a href="/predictor">College Predictor</a><a href="/colleges/heritage-institute-of-technology">Heritage Institute</a><a href="/colleges/iem-kolkata">IEM Kolkata</a></div>
<div><h4>Company</h4><a href="/about">About Us</a><a href="/contact">Contact</a><a href="/faq">Student FAQ</a><a href="/privacy">Privacy Policy</a><a href="/disclaimer">Disclaimer</a><a href="/admin">Admin Login</a></div>
</div>
<div class="foot-bottom"><span>© ${new Date().getFullYear()} Admission Arena. Information is verified from official sources; always confirm dates and fees on the official exam/college website.</span>
<span>WhatsApp: 8240227815</span></div>
</div></footer>
<a class="wa-float" href="${waLink('float','Hello Admission Arena, I visited your website and need admission guidance.')}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">💬</a>
<script src="/js/main.js"></script>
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

function collegeCard(c, cseRank) {
  return `<article class="card exam-card cat-engineering">
    <img class="card-img" src="/img/colleges/${c.slug}.jpg" alt="${esc(c.name)} campus" loading="lazy" onerror="this.src='/img/hero/students1.jpg'">
    <div class="pill-row" style="margin:0"><span class="badge cat">${esc(c.city)}, ${esc(c.state)}</span></div>
    <h3><a href="/colleges/${c.slug}">${esc(c.name)}</a></h3>
    <p>${esc(c.intro.slice(0, 130))}…</p>
    ${cseRank ? `<p class="meta">WBJEE 2026 CSE closing rank (Gen, AIQ, R3): <b>${cseRank.toLocaleString('en-IN')}</b></p>` : ''}
    <p style="margin-top:auto"><a class="btn small ghost" href="/colleges/${c.slug}">College Details →</a></p>
  </article>`;
}

const faqBlock = faqs => faqs.map(f =>
  `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');

const faqSchema = faqs => `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faqs.slice(0, 10).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})}</script>`;

const ctaBand = (ctx, heading, text, msg) => `<section class="block"><div class="wrap"><div class="cta-band">
<div><h2>${esc(heading)}</h2><p>${esc(text)}</p></div>
<div>${waBtn(ctx, msg, 'Contact Admission Arena on WhatsApp')}</div></div></div></section>`;

module.exports = { layout, crumbs, examCard, collegeCard, faqBlock, faqSchema, ctaBand, esc, waBtn, waLink, statusBadge, WA };
