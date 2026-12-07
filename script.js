/* =========================
   Local preview: when a page is opened straight from disk (file://),
   folder links like "product-portfolio/" show a directory listing, and
   root-absolute links like "/" or "/#experience" resolve against the
   filesystem root instead of the site root. Rewrite both to work from
   disk. No effect on GitHub Pages.
   ========================= */
if (location.protocol === 'file:') {
  const depth = /\/blog\/[^/]+\/(index\.html)?$/.test(location.pathname) ? 2
    : /\/(product-portfolio|global-recognition|thought-leadership|testimonials|blog)\/(index\.html)?$/.test(location.pathname) ? 1 : 0;
  const rootPrefix = depth === 0 ? './' : '../'.repeat(depth);
  document.querySelectorAll('a[href]').forEach(a => {
    const raw = a.getAttribute('href');
    if (/^[a-z]+:|^\/\//i.test(raw) || raw.startsWith('#')) return;
    let [path, hash] = raw.split('#');
    if (path.startsWith('/') && !path.startsWith('//')) path = rootPrefix + path.slice(1);
    if (/\/$/.test(path)) path += 'index.html';
    a.setAttribute('href', path + (hash ? '#' + hash : ''));
  });
}

/* =========================
   Navigation: active link + mobile menu
   ========================= */
(function () {
  // Highlight the current page (nav + footer-nav markup stays identical on every page).
  // Covers the brand link, the main nav links and the footer nav links in one pass.
  const norm = p => p.replace(/index\.html$/, '').replace(/\/?$/, '/');
  const here = norm(location.pathname);
  document.querySelectorAll('.site-nav a[href], .footer-nav a[href]').forEach(a => {
    const p = norm(new URL(a.href, location.href).pathname);
    if (p === here) a.setAttribute('aria-current', 'page');
    // Individual posts keep the Blog link highlighted
    else if (/\/blog\/$/.test(p) && here.startsWith(p)) a.setAttribute('aria-current', 'page');
  });

  const nav = document.querySelector('.site-nav');
  if (!nav) return;

  const toggle = nav.querySelector('.nav-toggle');
  const links = nav.querySelector('.nav-links');
  if (!toggle || !links) return;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
  }

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  links.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener('click', e => { if (!nav.contains(e.target)) setOpen(false); });
  window.matchMedia('(min-width: 900px)').addEventListener('change', e => { if (e.matches) setOpen(false); });
})();

/* =========================
   Subtle fade-in on scroll
   ========================= */
(function () {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => io.observe(el));
})();

/* =========================
   Gallery lightbox (Thought Leadership)
   ========================= */
(function () {
  const dialog = document.getElementById('lightbox');
  const buttons = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (!dialog || !buttons.length || typeof dialog.showModal !== 'function') return;

  const img = dialog.querySelector('img');
  const caption = dialog.querySelector('p');
  let index = 0;

  function show(i) {
    index = (i + buttons.length) % buttons.length;
    const thumb = buttons[index].querySelector('img');
    img.src = thumb.currentSrc || thumb.src;
    img.alt = thumb.alt;
    caption.textContent = buttons[index].closest('figure').querySelector('figcaption').textContent;
  }

  buttons.forEach((btn, i) => btn.addEventListener('click', () => { show(i); dialog.showModal(); }));
  dialog.querySelector('.lightbox-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lightbox-nav--prev').addEventListener('click', () => show(index - 1));
  dialog.querySelector('.lightbox-nav--next').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  // Click on the backdrop closes
  dialog.addEventListener('click', e => { if (e.target === dialog || e.target.classList.contains('lightbox-inner')) dialog.close(); });
  dialog.addEventListener('close', () => buttons[index].focus());
})();

/* =========================
   Blog posts: shareable section links, contents highlight
   ========================= */
(function () {
  const body = document.querySelector('.post-body');
  if (!body) return;

  // 1. A "#" button beside every section heading that copies a direct link to it.
  const toast = document.createElement('div');
  toast.className = 'anchor-toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (err) { reject(err); } finally { ta.remove(); }
    });
  }

  const headings = Array.from(body.querySelectorAll('h2[id], h3[id]'));
  headings.forEach(h => {
    const a = document.createElement('a');
    a.className = 'anchor';
    a.href = '#' + h.id;
    a.textContent = '#';
    a.setAttribute('aria-label', 'Copy link to this section: ' + h.textContent.trim());
    a.addEventListener('click', e => {
      const url = location.origin + location.pathname + '#' + h.id;
      history.replaceState(null, '', '#' + h.id);
      if (location.protocol === 'file:') return; // local preview: just jump
      e.preventDefault();
      copy(url).then(() => {
        say('Link to this section copied');
        a.classList.add('is-copied');
        setTimeout(() => a.classList.remove('is-copied'), 2200);
      }, () => say('Press Ctrl+C to copy: ' + url));
    });
    h.appendChild(a);
  });

  // 2. Highlight the section being read in "On this page".
  const links = Array.from(document.querySelectorAll('.toc a[href^="#"]'));
  const byId = new Map(links.map(l => [l.getAttribute('href').slice(1), l]));
  if (!byId.size || !('IntersectionObserver' in window)) return;
  let current = null;
  function mark(id) {
    if (id === current || !byId.has(id)) return;
    current = id;
    links.forEach(l => l.removeAttribute('aria-current'));
    byId.get(id).setAttribute('aria-current', 'true');
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) mark(en.target.id); });
  }, { rootMargin: '-72px 0px -70% 0px' });
  headings.forEach(h => { if (byId.has(h.id)) io.observe(h); });
})();
