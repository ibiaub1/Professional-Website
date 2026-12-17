// Behaviour for the site. Nothing here is needed to read the page: without JavaScript every section is
// visible and complete. Motion runs only when <html> has the "motion" class (set in <head> unless the
// visitor asked their system for reduced motion).
(() => {
  const root = document.documentElement;
  const motion = root.classList.contains('motion');
  const hasIO = 'IntersectionObserver' in window;

  /* ------------------------------------------------ hero name: one span per letter, for the rise-in */
  let d = 0;
  document.querySelectorAll('[data-split]').forEach((line) => {
    const text = line.textContent;
    line.textContent = '';
    for (const c of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.style.setProperty('--d', d++);
      s.setAttribute('aria-hidden', 'true');
      line.appendChild(s);
    }
  });

  /* ------------------------------------------------ hero name: shrink to fit its column, so no letter is cut off */
  const heroName = document.querySelector('.hero__name');
  const fitName = () => {
    if (!heroName) return;
    heroName.style.fontSize = '';
    const lines = [...heroName.querySelectorAll('.hero__line')];
    const over = Math.max(...lines.map((l) => l.scrollWidth / Math.max(1, l.clientWidth)));
    if (over > 1) heroName.style.fontSize = `${Math.floor((parseFloat(getComputedStyle(heroName).fontSize) / over) * 0.98)}px`;
  };
  fitName();
  if (document.fonts) document.fonts.ready.then(fitName);
  window.addEventListener('resize', fitName, { passive: true });

  /* ------------------------------------------------ ticker: a second copy makes the loop seamless */
  const ticker = document.querySelector('[data-ticker]');
  if (ticker && motion) {
    [...ticker.children].forEach((li) => {
      const c = li.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      ticker.appendChild(c);
    });
  }

  /* ------------------------------------------------ sections glide in as they enter */
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  reveals.forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--rd', `${Math.min(sibs.indexOf(el), 4) * 90}ms`);
  });
  if (motion && hasIO) {
    const rio = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => rio.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  root.classList.add('live');

  /* ------------------------------------------------ header border once the page moves */
  const bar = document.querySelector('[data-bar]');

  /* ------------------------------------------------ section nav: mark the section being read */
  const links = [...document.querySelectorAll('[data-nav] a')];
  const sections = links.map((a) => document.querySelector(a.hash)).filter(Boolean);
  if (hasIO) {
    const seen = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
      const current = sections.find((s) => seen.get(s.id));
      links.forEach((a) => (current && a.hash === `#${current.id}` ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* ------------------------------------------------ mobile menu */
  const menuButton = document.querySelector('[data-menu-button]');
  const menu = document.querySelector('[data-menu]');
  const setMenu = (open) => {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
  };
  menuButton.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuButton.focus(); } });

  /* ------------------------------------------------ key figures: count up once, when first seen */
  const fmt = (n, el) => {
    const dec = Number(el.dataset.decimals || 0);
    const body = n.toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return (el.dataset.prefix || '') + body + (el.dataset.suffix || '');
  };
  const count = (el) => {
    const end = Number(el.dataset.count);
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 1400);
      el.textContent = fmt(end * (1 - Math.pow(1 - k, 4)), el);
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(end, el);
    };
    requestAnimationFrame(step);
  };
  if (motion && hasIO) {
    const fio = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { count(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach((el) => fio.observe(el));
  }

  /* ------------------------------------------------ grade bars: fill once, when first seen */
  document.querySelectorAll('.grade__bar').forEach((b, i) => b.style.setProperty('--i', i));
  const grades = document.querySelector('[data-grades]');
  if (grades && hasIO) {
    new IntersectionObserver(([e], obs) => { if (e.isIntersecting) { grades.classList.add('is-in'); obs.disconnect(); } }, { threshold: 0.2 }).observe(grades);
  } else if (grades) {
    grades.classList.add('is-in');
  }

  /* ------------------------------------------------ hero market line (decorative) */
  const canvas = document.querySelector('[data-chart]');
  const hero = document.querySelector('.hero');
  let chartOn = true;
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, offset = 0, last = 0, t0 = performance.now();
    const ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    };
    // A smooth line that rises across the screen; x is screen position, xw the scrolling world position.
    const value = (x, xw) => 0.18 + 0.42 * (x / w)
      + 0.10 * Math.sin(xw * 0.0042 + ph[0]) + 0.05 * Math.sin(xw * 0.011 + ph[1]) + 0.025 * Math.sin(xw * 0.029 + ph[2]);
    const draw = (reveal) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(141, 176, 255, 0.07)'; ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) { const gy = Math.round((h * i) / 5) + 0.5; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      const end = w * 0.9 * reveal;
      if (end < 2) return;
      const pts = [];
      for (let x = 0; x <= end; x += 6) pts.push([x, h * (1 - value(x, x + offset) * 0.36)]);
      const [ex, ey] = [end, h * (1 - value(end, end + offset) * 0.36)];
      pts.push([ex, ey]);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(242, 196, 107, 0.10)'); grad.addColorStop(1, 'rgba(242, 196, 107, 0)');
      ctx.beginPath(); ctx.moveTo(pts[0][0], h);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(ex, h); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = 'rgba(242, 196, 107, 0.85)'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(242, 196, 107, 0.6)'; ctx.shadowBlur = 12;
      ctx.stroke(); ctx.shadowBlur = 0;
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 500);
      ctx.beginPath(); ctx.arc(ex, ey, 9 + pulse * 6, 0, Math.PI * 2); ctx.fillStyle = `rgba(242, 196, 107, ${0.16 - pulse * 0.1})`; ctx.fill();
      ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fillStyle = '#F2C46B'; ctx.fill();
    };
    size();
    window.addEventListener('resize', () => { size(); if (!motion) draw(1); });
    if (!motion) {
      draw(1);
    } else {
      const frame = (t) => {
        const dt = last ? Math.min(64, t - last) : 16; last = t;
        if (chartOn && !document.hidden) {
          offset += dt * 0.022;
          const k = Math.min(1, (t - t0 - 400) / 2600);
          draw(k <= 0 ? 0 : 1 - Math.pow(1 - k, 3));
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  }
  if (hasIO && hero) {
    new IntersectionObserver(([e]) => { chartOn = e.isIntersecting; hero.classList.toggle('is-off', !e.isIntersecting); }).observe(hero);
    const band = document.querySelector('.ticker');
    if (band) new IntersectionObserver(([e]) => band.classList.toggle('is-off', !e.isIntersecting)).observe(band);
  }

  /* ------------------------------------------------ experience and education ledgers: the rail fills as you read */
  const ledgers = [...document.querySelectorAll('[data-ledger]')].map((el) => ({
    el, fill: el.querySelector('[data-ledger-fill]'), entries: [...el.querySelectorAll('.entry')],
  }));
  const onScrollLedger = () => {
    const reading = window.innerHeight * 0.6;              // the line people read at
    ledgers.forEach(({ el, fill, entries }) => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (reading - r.top) / r.height));
      if (fill) fill.style.setProperty('--p', p.toFixed(4));
      entries.forEach((en) => en.classList.toggle('is-reached', en.getBoundingClientRect().top + 16 < reading));
    });
  };
  if (!motion) ledgers.forEach(({ entries }) => entries.forEach((en) => en.classList.add('is-reached')));

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      bar.classList.toggle('is-scrolled', window.scrollY > 8);
      if (motion) onScrollLedger();
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------ in-page links: a smooth, eased glide to the section */
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  let glide = 0;
  const scrollToEl = (target, hash) => {
    const headerH = bar ? bar.offsetHeight : 0;
    const start = window.scrollY;
    const end = hash === '#top' ? 0 : Math.max(0, target.getBoundingClientRect().top + start - headerH - 16);
    const dist = end - start;
    const done = () => {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    if (!motion || Math.abs(dist) < 2) { window.scrollTo(0, end); done(); return; }
    const dur = Math.min(1500, Math.max(650, Math.abs(dist) * 0.45));
    const t0 = performance.now();
    const id = ++glide;
    const step = (t) => {
      if (id !== glide) return;                         // a newer click took over
      const k = Math.min(1, (t - t0) / dur);
      window.scrollTo(0, start + dist * easeInOut(k));
      if (k < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  };
  const stopGlide = () => { glide++; };
  window.addEventListener('wheel', stopGlide, { passive: true });
  window.addEventListener('touchstart', stopGlide, { passive: true });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hash.length < 2 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const target = a.hash === '#top' ? document.querySelector('#top') : document.querySelector(a.hash);
    if (!target) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    scrollToEl(target, a.hash);
  });

  /* ------------------------------------------------ copy email */
  const copy = document.querySelector('[data-copy]');
  const status = document.querySelector('[data-copy-status]');
  if (copy && navigator.clipboard) {
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
        copy.textContent = 'Copied';
        status.textContent = 'Email address copied';
        setTimeout(() => { copy.textContent = 'Copy address'; status.textContent = ''; }, 2000);
      } catch {
        copy.textContent = 'Select and copy it';
      }
    });
  } else if (copy) {
    copy.hidden = true;
  }
})();
