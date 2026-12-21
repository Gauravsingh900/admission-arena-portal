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
