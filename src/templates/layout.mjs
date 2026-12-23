// The page shell: <head>, header, footer and the small shared script.
import { esc } from '../lib/html.mjs';
import { crow, go, linkAttrs, dateParts, eventEnd } from './components.mjs';

const NAV = ['programmes', 'events', 'resources', 'writing', 'about'];
const NO_DROPDOWN = ['writing'];

function brand(ctx) {
  const t = ctx.t;
  const word = ctx.hasWordmark
    ? `<img class="brand__wordmark" src="/laish-wordmark.svg" alt="${esc(t.orgName)}" width="112" height="30">`
    : `<span class="brand__words"><span class="brand__name">L<span class="ai">AI</span>SH</span><span class="brand__sub">${esc(t.orgName)}</span></span>`;
  return `<a class="brand" href="${ctx.href('home')}" aria-label="${esc(t.siteShort)}, ${esc(t.orgName)}">${crow('brand__mark')}${word}</a>`;
}

function langSwitch(ctx) {
  const t = ctx.t.langSwitch;
  const other = ctx.alternates;
  return `<nav class="lang" aria-label="${esc(t.label)}">
    <a href="${esc(other.en)}" hreflang="en" lang="en"${ctx.lang === 'en' ? ' aria-current="true"' : ''}><span aria-hidden="true">${t.en}</span><span class="visually-hidden">${t.enFull}</span></a>
    <a href="${esc(other.pt)}" hreflang="pt-PT" lang="pt-PT"${ctx.lang === 'pt' ? ' aria-current="true"' : ''}><span aria-hidden="true">${t.pt}</span><span class="visually-hidden">${t.ptFull}</span></a>
  </nav>`;
}

function navLinks(ctx) {
  return NAV.map((id) => {
    const current = ctx.section === id ? ' aria-current="page"' : '';
    return `<a href="${ctx.href(id)}"${current}>${esc(ctx.t.nav[id])}</a>`;
  }).join('');
}

/** Items for the dropdown under a main menu item: fixed items from site.json plus items from the data. */
function subItems(ctx, id) {
  const S = ctx.t.submenu;
  const items = [...S[id]];
  if (id === 'resources') {
    for (const cat of ctx.data.resources.categories) {
      const n = ctx.data.resources.items.filter((i) => i.category === cat.id).length;
      items.push({ label: cat[ctx.lang].title, text: S.resourcesCount.replace('{n}', n), href: `resources#cat-${cat.id}` });
    }
  }
  if (id === 'events') {
    const ups = ctx.data.events.events.filter((e) => eventEnd(e) > ctx.now).sort((a, b) => eventEnd(a) - eventEnd(b)).slice(0, 3);
    ups.reverse().forEach((next, k) => {
      const p = dateParts(ctx.lang, next.date);
      items.unshift({ label: next[ctx.lang].title, text: `${S.nextEvent}: ${p.weekday} ${p.day} ${p.month}${next.time ? ', ' + next.time : ''}`, href: next.url || 'events#upcoming', featured: true, end: eventEnd(next), hidden: k < ups.length - 1 });
    });
  }
  return items;
}

/** Desktop menu: each item opens a dropdown on hover or keyboard focus. The main link still works on click. */
function navDesktop(ctx) {
  return NAV.map((id) => {
    const current = ctx.section === id ? ' aria-current="page"' : '';
    // Menu items with no dropdown: a plain link.
    if (NO_DROPDOWN.includes(id)) return `<div class="nav__item"><a class="nav__link" href="${ctx.href(id)}"${current}>${esc(ctx.t.nav[id])}</a></div>`;
    const panel = subItems(ctx, id).map((it) => {
      const h = go(ctx, it.href);
      const nextAttrs = it.end ? ` data-next-item data-end="${it.end}"${it.hidden ? ' hidden' : ''}` : '';
      return `<li${nextAttrs}><a class="subnav__link${it.featured ? ' subnav__link--featured' : ''}" href="${esc(h)}"${linkAttrs(h)}><span class="subnav__label">${esc(it.label)}</span><span class="subnav__text">${esc(it.text)}</span></a></li>`;
    }).join('');
    return `<div class="nav__item">
      <a class="nav__link" href="${ctx.href(id)}"${current}>${esc(ctx.t.nav[id])}<svg class="nav__chev" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
      <div class="subnav"><ul class="subnav__list" data-next>${panel}</ul></div>
    </div>`;
  }).join('');
}

function header(ctx) {
  const t = ctx.t;
  return `<header class="site-header">
  <div class="wrap site-header__inner">
    ${brand(ctx)}
    <nav class="nav nav--desktop" aria-label="Main">${navDesktop(ctx)}</nav>
    <div class="header-actions">
      ${langSwitch(ctx)}
      <a class="btn btn--primary btn--header" href="${ctx.href('getinvolved')}"${ctx.section === 'getinvolved' ? ' aria-current="page"' : ''}>${esc(t.getInvolved)}</a>
      <details class="menu">
        <summary>${esc(t.menu)}</summary>
        <nav class="menu__panel" aria-label="Main">${navLinks(ctx)}<a href="${ctx.href('getinvolved')}">${esc(t.getInvolved)}</a></nav>
      </details>
    </div>
  </div>
</header>`;
}

function footer(ctx) {
  const t = ctx.t.footer;
  const L = ctx.site.links;
  const col = (title, links) => `<div class="footer-col"><h2>${esc(title)}</h2>${links.map(([label, href, ext]) => `<a href="${esc(href)}"${ext ? ' rel="noopener"' : ''}>${esc(label)}</a>`).join('')}</div>`;
  return `<footer class="site-footer">
  <div class="wrap site-footer__inner">
    <div class="site-footer__about">
      <span class="brand__name" style="font-size: 20px">L<span class="ai">AI</span>SH</span>
      <p class="muted">${esc(t.tagline)}</p>
      <a href="mailto:${esc(ctx.site.email)}">${esc(ctx.site.email)}</a>
    </div>
    <div class="footer-cols">
      ${col(t.explore, [[ctx.t.nav.programmes, ctx.href('programmes')], [t.fellowship, ctx.href('fellowship')], [ctx.t.nav.events, ctx.href('events')], [ctx.t.nav.resources, ctx.href('resources')], [ctx.t.nav.writing, ctx.href('writing')], [ctx.t.nav.about, ctx.href('about')]])}
      ${col(t.connect, [[ctx.t.getInvolved, ctx.href('getinvolved')], [t.contact, ctx.href('contact')], ['Discord', L.discord, 1], ['Instagram', L.instagram, 1], ['LinkedIn', L.linkedin, 1], ['Substack', L.substack, 1]])}
      ${col(t.legal, [[t.privacy, ctx.href('privacy')], [t.conduct, ctx.href('conduct')]])}
    </div>
  </div>
</footer>`;
}

export const SCRIPT = `
(function () {
  // Events: data-end is the end time (UTC ms). An event that has ended leaves the upcoming lists and "Next up",
  // and shows under "Past events", even if the site was not built again since.
  var now = Date.now();
  var ended = function (el) { return Number(el.getAttribute('data-end')) <= now; };
  document.querySelectorAll('[data-upcoming]').forEach(function (list) {
    var limit = Number(list.getAttribute('data-limit')) || 0, shown = 0;
    list.querySelectorAll('[data-end]').forEach(function (el) {
      var show = !ended(el) && (!limit || shown < limit);
      if (show) shown++;
      el.hidden = !show;
    });
    list.querySelectorAll('[data-group]').forEach(function (g) { g.hidden = !g.querySelector('[data-end]:not([hidden])'); });
    var empty = list.nextElementSibling;
    if (!shown) { list.hidden = true; if (empty && empty.hasAttribute('data-upcoming-empty')) empty.hidden = false; }
  });
  document.querySelectorAll('[data-past]').forEach(function (box) {
    var any = false;
    box.querySelectorAll('[data-end]').forEach(function (el) { el.hidden = !ended(el); if (!el.hidden) any = true; });
    box.hidden = !any;
  });
  // "Next event" (Home bar, Events page, menu): show the first event that has not passed yet.
  document.querySelectorAll('[data-next]').forEach(function (box) {
    var items = box.querySelectorAll('[data-next-item]');
    if (!items.length) return;
    var shown = null;
    items.forEach(function (el) {
      var keep = !shown && !ended(el);
      if (keep) shown = el;
      el.hidden = !keep;
    });
    if (!shown && box.getAttribute('data-next-empty') === 'hide') box.hidden = true;
  });
  // Filter buttons: <div data-filter-for="listId otherListId"> with <button data-filter="cat">.
  // An upcoming list keeps hiding events that have ended; a past list (data-past) shows only those.
  document.querySelectorAll('[data-filter-for]').forEach(function (bar) {
    var lists = bar.getAttribute('data-filter-for').split(' ').map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!lists.length) return;
    bar.hidden = false;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      var cat = btn.getAttribute('data-filter');
      bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      lists.forEach(function (list) {
        var pastList = list.hasAttribute('data-past'), any = false;
        list.querySelectorAll('[data-category]').forEach(function (item) {
          var timeOk = !item.hasAttribute('data-end') || (pastList ? ended(item) : !(ended(item) && list.hasAttribute('data-upcoming')));
          item.hidden = !timeOk || !(cat === 'all' || item.getAttribute('data-category') === cat);
          if (!item.hidden) any = true;
        });
        list.querySelectorAll('[data-group]').forEach(function (g) {
          g.hidden = !g.querySelector('[data-category]:not([hidden])');
        });
        if (pastList) list.hidden = !any;
      });
    });
  });
  // Events hero: a carousel with every event. It opens on the next event; the arrows, a swipe or a scroll move between events.
  document.querySelectorAll('[data-carousel]').forEach(function (box) {
    var track = box.querySelector('[data-track]'), nav = box.querySelector('[data-nav]');
    var slides = [].slice.call(track.querySelectorAll('[data-slide]'));
    if (!slides.length) return;
    var first = -1;
    slides.forEach(function (s, i) {
      var past = ended(s);
      if (!past && first < 0) first = i;
      s.setAttribute('data-state', past ? 'past' : first === i ? 'next' : 'later');
    });
    var prev = nav.querySelector('[data-step="-1"]'), fwd = nav.querySelector('[data-step="1"]'), count = nav.querySelector('[data-count]');
    var smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    var current = function () { return Math.round(track.scrollLeft / track.clientWidth); };
    var update = function () {
      var i = current();
      prev.disabled = i <= 0;
      fwd.disabled = i >= slides.length - 1;
      count.textContent = (i + 1) + ' / ' + slides.length;
      slides.forEach(function (s, k) { s.inert = k !== i; });
    };
    var go = function (i, animate) { track.scrollTo({ left: i * track.clientWidth, behavior: animate && smooth ? 'smooth' : 'auto' }); };
    var wait = null, at = 0;
    track.addEventListener('scroll', function () { clearTimeout(wait); wait = setTimeout(function () { at = current(); update(); }, 80); }, { passive: true });
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]');
      if (b && !b.disabled) go(current() + Number(b.getAttribute('data-step')), true);
    });
    window.addEventListener('resize', function () { go(at, false); });
    nav.hidden = slides.length < 2;
    at = first < 0 ? slides.length - 1 : first;
    go(at, false);
    update();
  });
  // Menu dropdowns: Esc closes the open one (WCAG 1.4.13).
  document.querySelectorAll('.nav__item').forEach(function (item) {
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { item.classList.add('nav__item--closed'); item.querySelector('.nav__link').focus(); }
    });
    item.addEventListener('mouseleave', function () { item.classList.remove('nav__item--closed'); });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) item.classList.remove('nav__item--closed'); });
  });
  // Talent pipeline (About): the first time the chart is in view, light each level on its own (0 to 5),
  // then add them up (0, then 0 and 1 ... up to 0 to 5), then blink all levels like a screen that boots.
  // Pointing at the chart stops it. No animation with reduced motion.
  document.querySelectorAll('.climb-wrap').forEach(function (wrap) {
    var chart = wrap.querySelector('.climb');
    if (!chart || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var els = wrap.querySelectorAll('[data-level]');
    var n = wrap.querySelectorAll('.levels__item').length;
    var steps = [], timer = null, i;
    for (i = 0; i < n; i++) steps.push([i, i, 70]);
    for (i = 0; i < n; i++) steps.push([0, i, 60]);
    [[1, 0, 90], [0, n - 1, 70], [1, 0, 70], [0, n - 1, 400]].forEach(function (s) { steps.push(s); });
    var light = function (from, to) {
      els.forEach(function (el) { var l = Number(el.getAttribute('data-level')); el.classList.toggle('is-lit', l >= from && l <= to); });
    };
    var stop = function () {
      clearTimeout(timer);
      wrap.classList.remove('is-playing');
      els.forEach(function (el) { el.classList.remove('is-lit'); });
      wrap.removeEventListener('pointermove', stop);
    };
    var run = function (k) {
      if (k === steps.length) { stop(); return; }
      light(steps[k][0], steps[k][1]);
      timer = setTimeout(function () { run(k + 1); }, steps[k][2]);
    };
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      wrap.addEventListener('pointermove', stop);
      timer = setTimeout(function () { wrap.classList.add('is-playing'); run(0); }, 150);
    }, { threshold: 0.6 });
    io.observe(chart);
  });
  // About, "What is next": the blocks snap on one after another when the section is 70% up the screen
  // (class is-built, timing in CSS). Scrolling back below resets them. No animation with reduced motion.
  (function () {
    var rooms = [].slice.call(document.querySelectorAll('[data-grow]'));
    if (!rooms.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var queued = false;
    rooms.forEach(function (el) { el.setAttribute('data-building', ''); });
    var update = function () {
      queued = false;
      var vh = window.innerHeight;
      rooms.forEach(function (el) {
        var top = el.getBoundingClientRect().top;
        if (top <= vh * 0.7) el.classList.add('is-built');
        else if (top >= vh) el.classList.remove('is-built');
      });
    };
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();
  // About, documents: the sheets drop onto the "table" one by one the first time they come into view.
  document.querySelectorAll('.sheets').forEach(function (list) {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (list.getBoundingClientRect().top < window.innerHeight * 0.85) return; // already on screen: no animation
    list.setAttribute('data-reveal', '');
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      list.classList.add('is-in');
    }, { threshold: 0.3 });
    io.observe(list);
  });
  // Copy buttons.
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.hidden = !navigator.clipboard;
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(function () {
        var old = btn.textContent; btn.textContent = btn.getAttribute('data-copied');
        setTimeout(function () { btn.textContent = old; }, 1600);
      });
    });
  });
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // v2 header: see-through over the hero, solid once the page scrolls.
  var top = document.querySelector('.top[data-overlay]');
  if (top) {
    var onScroll = function () { top.classList.toggle('is-solid', window.scrollY > 24); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  // Fellow quotes: arrows and dots move the row one card at a time; dots follow swipes.
  document.querySelectorAll('[data-quotes]').forEach(function (box) {
    var track = box.querySelector('.quotes__track');
    var dots = Array.prototype.slice.call(box.querySelectorAll('.quotes__dot'));
    var count = dots.length;
    var current = function () { return Math.round(track.scrollLeft / track.clientWidth); };
    var go = function (i) { i = (i + count) % count; track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
    var mark = function () { var c = current(); dots.forEach(function (d, i) { if (i === c) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); };
    box.querySelector('[data-quotes-prev]').addEventListener('click', function () { go(current() - 1); });
    box.querySelector('[data-quotes-next]').addEventListener('click', function () { go(current() + 1); });
    dots.forEach(function (d, i) { d.addEventListener('click', function (e) { e.preventDefault(); go(i); }); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    });
    var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(mark, 60); }, { passive: true });
  });
  // FAQ: one answer open at a time, opening and closing smoothly.
  document.querySelectorAll('.faq').forEach(function (faq) {
    var items = Array.prototype.slice.call(faq.querySelectorAll('details'));
    var isOpen = function (d) { return d.open && !d._closing; };
    var slide = function (d, open) {
      if (calm || !d.animate) { d.open = open; return; }
      var summary = d.querySelector('summary');
      var start = d.offsetHeight;
      if (d._anim) d._anim.cancel();
      d._closing = !open;
      if (open) d.open = true;
      var end = open ? d.scrollHeight + (d.offsetHeight - d.clientHeight) : summary.offsetHeight + (d.offsetHeight - d.clientHeight);
      d.style.overflow = 'hidden';
      var a = d.animate({ height: [start + 'px', end + 'px'] }, { duration: 280, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
      d._anim = a;
      a.onfinish = function () { d._anim = null; d._closing = false; d.style.overflow = ''; if (!open) d.open = false; };
      a.oncancel = function () { d._anim = null; d.style.overflow = ''; };
    };
    items.forEach(function (d) {
      d.querySelector('summary').addEventListener('click', function (e) {
        e.preventDefault();
        var open = !isOpen(d);
        if (open) items.forEach(function (o) { if (o !== d && isOpen(o)) slide(o, false); });
        slide(d, open);
      });
    });
  });
})();
`;

export function layout(ctx, out) {
  return out.v2 ? layoutV2(ctx, out) : layoutV1(ctx, out);
}

function layoutV1(ctx, { title, description, body, ogType = 'website' }) {
  const t = ctx.t;
  const canonical = ctx.site.siteUrl + ctx.alternates[ctx.lang];
  const desc = description || t.defaultDescription;
  const htmlLang = ctx.lang === 'pt' ? 'pt-PT' : 'en';
  return `<!doctype html>
<html lang="${htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${ctx.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonical)}">`}
${ctx.draft && !ctx.noindex ? '<meta name="robots" content="noindex">' : ''}
${ctx.noindex ? '' : `<link rel="alternate" hreflang="en" href="${esc(ctx.site.siteUrl + ctx.alternates.en)}">
<link rel="alternate" hreflang="pt-PT" href="${esc(ctx.site.siteUrl + ctx.alternates.pt)}">
<link rel="alternate" hreflang="x-default" href="${esc(ctx.site.siteUrl + ctx.alternates.en)}">`}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(t.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
${ctx.hasShareImage ? `<meta property="og:image" content="${esc(ctx.site.siteUrl)}/laish-share-globe.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${esc(t.orgName)}">` : ''}
<meta property="og:locale" content="${ctx.lang === 'pt' ? 'pt_PT' : 'en_GB'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f4f7f4">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ctx.hasTouchIcon ? '<link rel="apple-touch-icon" href="/apple-touch-icon.png">' : ''}
${ctx.hasFont ? '<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>' : ''}
<link rel="stylesheet" href="/site.css?v=${ctx.cssVersion}">
</head>
<body>
<a class="skip-link" href="#main">${esc(t.skip)}</a>
${ctx.draft ? `<div class="draft">${esc(t.draftNotice)}</div>` : ''}
${header(ctx)}
<main id="main">
${body}
</main>
${footer(ctx)}
<script>${SCRIPT}</script>
</body>
</html>
`;
}

// ------------------------------------------------------------------ v2 shell
// Used by pages that return v2: true (so far: Home). Other pages keep the v1 shell until they are redesigned.

function brandV2(ctx) {
  const t = ctx.t;
  return `<a class="top__brand" href="${ctx.href('home')}" aria-label="${esc(t.siteShort)}, ${esc(t.orgName)}">${crow('top__crow')}<span class="top__word" aria-hidden="true"></span></a>`;
}

function headerV2(ctx) {
  const t = ctx.t;
  const other = ctx.alternates;
  const lang = ctx.lang === 'en'
    ? `<a class="top__lang" href="${esc(other.pt)}" hreflang="pt-PT" lang="pt-PT"><span aria-hidden="true">PT</span><span class="visually-hidden">${esc(t.langSwitch.ptFull)}</span></a>`
    : `<a class="top__lang" href="${esc(other.en)}" hreflang="en" lang="en"><span aria-hidden="true">EN</span><span class="visually-hidden">${esc(t.langSwitch.enFull)}</span></a>`;
  return `<header class="top" data-overlay>
  <div class="wrap top__inner">
    ${brandV2(ctx)}
    <nav class="nav nav--desktop top__nav" aria-label="Main">${navDesktop(ctx)}</nav>
    <div class="top__actions">
      ${lang}
      <a class="b b--primary b--sm" href="${ctx.href('getinvolved')}">${esc(t.getInvolved)}</a>
      <details class="top__menu">
        <summary><span class="visually-hidden">${esc(t.menu)}</span><span class="burger" aria-hidden="true"></span></summary>
        <nav class="top__panel" aria-label="Main">${navLinks(ctx)}<a href="${ctx.href('getinvolved')}">${esc(t.getInvolved)}</a></nav>
      </details>
    </div>
  </div>
</header>`;
}

function footerV2(ctx) {
  const t = ctx.t.footer;
  const L = ctx.site.links;
  const col = (title, links) => `<div class="foot__col"><h2>${esc(title)}</h2><ul>${links.map(([label, href, ext]) => `<li><a href="${esc(href)}"${ext ? ' rel="noopener"' : ''}>${esc(label)}</a></li>`).join('')}</ul></div>`;
  return `<footer class="foot">
  <div class="wrap foot__inner">
    <div class="foot__about">
      ${brandV2(ctx)}
      <p>${esc(t.tagline)}</p>
      <a href="mailto:${esc(ctx.site.email)}">${esc(ctx.site.email)}</a>
    </div>
    ${col(t.explore, [[ctx.t.nav.programmes, ctx.href('programmes')], [t.fellowship, ctx.href('fellowship')], [ctx.t.nav.events, ctx.href('events')], [ctx.t.nav.resources, ctx.href('resources')], [ctx.t.nav.writing, ctx.href('writing')], [ctx.t.nav.about, ctx.href('about')]])}
    ${col(t.connect, [[ctx.t.getInvolved, ctx.href('getinvolved')], [t.contact, ctx.href('contact')], ['Discord', L.discord, 1], ['Instagram', L.instagram, 1], ['LinkedIn', L.linkedin, 1], ['Substack', L.substack, 1]])}
    ${col(t.legal, [[t.privacy, ctx.href('privacy')], [t.conduct, ctx.href('conduct')]])}
  </div>
  <div class="wrap foot__base"><span>© ${new Date(ctx.now).getUTCFullYear()} ${esc(ctx.t.orgName)}</span></div>
</footer>`;
}

function layoutV2(ctx, { title, description, body, ogType = 'website', preload = [], scripts = [] }) {
  const t = ctx.t;
  const canonical = ctx.site.siteUrl + ctx.alternates[ctx.lang];
  const desc = description || t.defaultDescription;
  const htmlLang = ctx.lang === 'pt' ? 'pt-PT' : 'en';
  return `<!doctype html>
<html lang="${htmlLang}" class="v2">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${ctx.noindex || ctx.draft ? '<meta name="robots" content="noindex">' : ''}
${ctx.noindex ? '' : `<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="en" href="${esc(ctx.site.siteUrl + ctx.alternates.en)}">
<link rel="alternate" hreflang="pt-PT" href="${esc(ctx.site.siteUrl + ctx.alternates.pt)}">
<link rel="alternate" hreflang="x-default" href="${esc(ctx.site.siteUrl + ctx.alternates.en)}">`}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(t.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
${ctx.hasShareImage ? `<meta property="og:image" content="${esc(ctx.site.siteUrl)}/laish-share-globe.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${esc(t.orgName)}">` : ''}
<meta property="og:locale" content="${ctx.lang === 'pt' ? 'pt_PT' : 'en_GB'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b1410">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${ctx.hasTouchIcon ? '<link rel="apple-touch-icon" href="/apple-touch-icon.png">' : ''}
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
${preload.map((p) => `<link rel="preload" href="${p}" as="fetch" crossorigin>`).join('\n')}
<link rel="stylesheet" href="/v2.css?v=${ctx.cssVersionV2}">
</head>
<body>
<a class="skip-link" href="#main">${esc(t.skip)}</a>
${ctx.draft ? `<div class="draft">${esc(t.draftNotice)}</div>` : ''}
${headerV2(ctx)}
<main id="main">
${body}
</main>
${footerV2(ctx)}
<script>${SCRIPT}</script>
${scripts.map((s) => `<script src="${s}?v=${ctx.cssVersionV2}" defer></script>`).join('\n')}
</body>
</html>
`;
}
