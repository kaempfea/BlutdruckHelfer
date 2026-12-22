// BlutdruckHelfer – globale UI-Logik (ohne Abhängigkeiten, progressive enhancement)
(() => {
  'use strict';

  /* ---------- Mobile Navigation ---------- */
  const toggle = document.querySelector('[data-menu-toggle]');
  const mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      toggle.querySelector('.sr-only').textContent = open ? 'Menü öffnen' : 'Menü schließen';
      mobileNav.classList.toggle('hidden', open);
    });
  }

  /* ---------- Schriftgröße ---------- */
  const root = document.documentElement;
  document.querySelectorAll('[data-fs-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cur = Number(root.getAttribute('data-fs') || 0);
      const next = Math.min(2, Math.max(0, cur + Number(btn.dataset.fsStep)));
      if (next === 0) root.removeAttribute('data-fs'); else root.setAttribute('data-fs', String(next));
      try { localStorage.setItem('bh-fontsize', String(next)); } catch (e) { /* ignorieren */ }
    });
  });

  /* ---------- Fachbegriff-Tooltips ----------
     Ohne JS: Anzeige per :hover / :focus-within (CSS).
     Mit JS: Klick/Tap schaltet dauerhaft um, Escape schließt, nur einer gleichzeitig offen. */
  const termBtns = [...document.querySelectorAll('.term-btn')];
  const closeAll = (except) => termBtns.forEach((b) => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  const place = (btn) => {
    const pop = document.getElementById(btn.getAttribute('aria-controls'));
    if (!pop) return;
    pop.classList.remove('align-right');
    const r = btn.getBoundingClientRect();
    if (r.left + Math.min(352, window.innerWidth * 0.8) > window.innerWidth - 16) pop.classList.add('align-right');
  };
  termBtns.forEach((btn) => {
    btn.addEventListener('mouseenter', () => place(btn));
    btn.addEventListener('focus', () => place(btn));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = btn.getAttribute('aria-expanded') === 'true';
      closeAll(btn);
      place(btn);
      btn.setAttribute('aria-expanded', String(!open));
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.term')) closeAll(); });
  // WCAG 1.4.13: Popover per Escape ausblendbar, ohne den Fokus zu verlieren
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeAll();
    document.querySelectorAll('.term:hover, .term:focus-within').forEach((t) => t.classList.add('term-dismissed'));
  });
  document.querySelectorAll('.term').forEach((t) => {
    const reset = () => t.classList.remove('term-dismissed');
    t.addEventListener('mouseleave', reset);
    t.addEventListener('focusout', reset);
    t.querySelector('.term-btn')?.addEventListener('click', reset);
  });

  /* ---------- Druck-Buttons ---------- */
  document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => {
    const scope = b.dataset.print;
    if (scope) document.body.setAttribute('data-print-scope', scope);
    window.print();
  }));
  window.addEventListener('afterprint', () => document.body.removeAttribute('data-print-scope'));
})();
