// Admission Arena portal — search suggestions + FAQ enhancement.
document.querySelectorAll('details.faq').forEach(d => {
  d.addEventListener('toggle', () => { if (d.open) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
});
document.querySelectorAll('[data-search-input]').forEach(input => {
  const form = input.closest('form');
  const box = form.querySelector('[data-search-suggest]');
  let timer, items = [], active = -1;
  const hide = () => { box.hidden = true; active = -1; };
  const escHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const render = () => {
    if (!items.length) { box.innerHTML = '<div class="empty">No match yet — press Search or ask us on WhatsApp.</div>'; }
    else box.innerHTML = items.map((x, i) =>
      `<a href="${escHtml(x.url)}" class="${i === active ? 'active' : ''}"><span><b>${escHtml(x.name)}</b><br><small style="color:#5b6b8c;text-transform:none;letter-spacing:0">${escHtml(x.sub || '')}</small></span><small>${escHtml(x.type)}</small></a>`).join('');
    box.hidden = false;
  };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) return hide();
    timer = setTimeout(async () => {
      try {
        const r = await fetch('/api/search?q=' + encodeURIComponent(q));
        items = (await r.json()).results || [];
        active = -1; render();
      } catch { hide(); }
    }, 180);
  });
  input.addEventListener('keydown', e => {
    if (box.hidden || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, items.length - 1); render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); render(); }
    if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = items[active].url; }
    if (e.key === 'Escape') hide();
  });
  document.addEventListener('click', e => { if (!form.contains(e.target)) hide(); });
  input.addEventListener('focus', () => { if (input.value.trim().length >= 2 && items.length) render(); });
});

// --- Conversion tracking (anonymous) ---
// Sends the event to Google Analytics 4 when GA_MEASUREMENT_ID is set
// (gtag present) and always to the built-in counter at /api/event.
// Only event name, placement and page path are sent — never form values,
// names, phone numbers or search text.
window.aaTrack = function (event, context) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, { event_category: 'conversion', event_label: context || '', page_path: location.pathname });
    }
  } catch (e) { /* analytics must never break the page */ }
  try {
    var payload = JSON.stringify({ event: event, context: context || '', page: location.pathname });
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/event', new Blob([payload], { type: 'application/json' }));
    } else {
      fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(function () {});
    }
  } catch (e) { /* ignore */ }
};
document.addEventListener('click', function (e) {
  var a = e.target.closest ? e.target.closest('a[data-track], a[href^="/wa"], a[href^="tel:"]') : null;
  if (!a) return;
  var event = a.getAttribute('data-track') || (a.getAttribute('href').indexOf('tel:') === 0 ? 'call_click' : 'whatsapp_click');
  window.aaTrack(event, a.getAttribute('data-track-context') || 'site');
});
document.querySelectorAll('form[data-track-form]').forEach(function (form) {
  form.addEventListener('submit', function () {
    window.aaTrack(form.getAttribute('data-track-form'), form.getAttribute('data-track-context') || location.pathname);
  });
});
// Enquiry success landing (/enquiry?done=1): fire GA conversion once per tab.
// The built-in counter records enquiry_submit server-side on POST, so this
// only sends the GA event (via gtag directly, not /api/event, to avoid
// double counting).
if (location.pathname === '/enquiry' && /[?&]done=1\b/.test(location.search)) {
  try {
    if (!sessionStorage.getItem('aa_enquiry_done')) {
      sessionStorage.setItem('aa_enquiry_done', '1');
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'generate_lead', { event_category: 'conversion', event_label: 'enquiry_form', page_path: '/enquiry' });
        window.gtag('event', 'enquiry_submit', { event_category: 'conversion', event_label: 'enquiry_form', page_path: '/enquiry' });
      }
    }
  } catch (e) { /* ignore */ }
}
