// Scrolls to a guide section without touching the page address, because some tools keep data after the #.
for (const b of document.querySelectorAll('[data-goto]')) {
  b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.goto);
    t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    t.focus({ preventScroll: true });
  });
}
