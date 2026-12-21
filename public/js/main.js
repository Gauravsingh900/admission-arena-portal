// Admission Arena portal — progressive enhancement only.
document.querySelectorAll('details.faq').forEach(d => {
  d.addEventListener('toggle', () => { if (d.open) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
});
