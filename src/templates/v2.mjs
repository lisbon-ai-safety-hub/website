// v2 design: shared pieces, plus the Programmes and Fellowship pages.
// Pages return { title, description, body, v2: true } so the layout uses the v2 header, footer and stylesheet.
import { esc, inline } from '../lib/html.mjs';
import { resolveHref, linkAttrs, dateParts, eventEnd, venueOf, untilText, icon, crow, go, initials, subscribeForm } from './components.mjs';
import { byline } from './pages.mjs';

export const arrow = '<svg class="arw" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/** Title with an optional second, lighter line: ["first", "second"]. */
export function twoTone(lines, tag = 'h2', cls = 'h-display', id = '') {
  const [a, b] = Array.isArray(lines) ? lines : [lines];
  return `<${tag} class="${cls}"${id ? ` id="${id}"` : ''}>${esc(a)}${b ? ` <span class="tone">${esc(b)}</span>` : ''}</${tag}>`;
}

/** Pill button. target: a page id, a link id from site.json, a #anchor or a URL. */
export function btn(ctx, label, target, variant = 'primary') {
  const h = target.startsWith('#') ? target : resolveHref(ctx, target);
  return `<a class="b b--${variant}" href="${esc(h)}"${linkAttrs(h)}>${esc(label)}${arrow}</a>`;
}

/** Section heading: small label, two-tone title, optional link on the right. */
export function head(label, title, id, more = '') {
  return `<div class="sec__head"><div><p class="eyebrow">${esc(label)}</p>${twoTone(title, 'h2', 'h-display', id)}</div>${more}</div>`;
}
export const more = (href, label) => `<a class="more" href="${esc(href)}"${linkAttrs(href)}>${esc(label)}${arrow}</a>`;

/** Dark page header for inner pages: same night green as the home hero, with the flow field glowing through. */
export function pageHero(ctx, { eyebrow, title, lede, status = '', actions = '', aside = '' }) {
  return `<section class="phero${aside ? ' phero--aside' : ''}" aria-labelledby="page-title">
  <div class="wrap phero__inner">
    <div class="phero__text">
      <p class="eyebrow eyebrow--on-dark">${esc(eyebrow)}</p>
      ${twoTone(title, 'h1', 'h-page', 'page-title')}
      ${lede ? `<p class="phero__lede">${esc(lede)}</p>` : ''}
      ${status ? `<p class="status"><span class="status__dot" aria-hidden="true"></span>${esc(status)}</p>` : ''}
      ${actions ? `<div class="hero__actions hero__actions--left">${actions}</div>` : ''}
    </div>
    ${aside}
  </div>
</section>
<div class="flow-band" aria-hidden="true"></div>`;
}

/** Closing band on the flow field, with the newsletter form. */
export function ctaBand(ctx, { title, text = '', actions = '', news = '', button = '', size = 'xl' }) {
  return `<section class="cta" aria-labelledby="cta-title">
  <div class="wrap cta__inner">
    ${crow('cta__crow')}
    ${twoTone(title, 'h2', size === 'xl' ? 'h-display h-display--xl' : 'h-display', 'cta-title')}
    ${text ? `<p class="cta__text">${esc(text)}</p>` : ''}
    ${actions ? `<div class="hero__actions hero__actions--center">${actions}</div>` : ''}
    <div class="cta__news${actions ? '' : ' cta__news--solo'}">
      ${news ? `<p>${esc(news)}</p>` : ''}
      ${subscribeForm(ctx, button || undefined)}
    </div>
  </div>
</section>`;
}

/** Big quote carousel (works with the shared [data-quotes] script). */
function quoteCarousel(r) {
  const list = r.quotes || [];
  if (!list.length) return '';
  const slides = list.map((q, i) => `<figure class="q" id="quote-${i + 1}" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${list.length}">
      <blockquote class="q__text">${inline(q.text)}</blockquote>
      <figcaption class="q__by">${q.photo ? `<img src="${esc(q.photo)}" alt="" width="112" height="112" loading="lazy">` : `<span class="q__initials" aria-hidden="true">${esc(initials(q.name || q.by))}</span>`}<span>${inline(q.by)}${q.linkedin ? `<a class="coord__link q__link" href="${esc(q.linkedin)}" rel="noopener">LinkedIn<span class="visually-hidden">: ${esc(q.name)}</span>${arrow}</a>` : ''}</span></figcaption>
    </figure>`).join('');
  if (list.length === 1) return `<div class="quotes quotes--v2">${slides}</div>`;
  return `<div class="quotes quotes--v2" data-quotes aria-roledescription="carousel">
    <div class="quotes__track" tabindex="0">${slides}</div>
    <div class="quotes__nav">
      <button type="button" class="quotes__arrow" data-quotes-prev aria-label="${esc(r.prev)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <span class="quotes__dots">${list.map((_, i) => `<a class="quotes__dot" href="#quote-${i + 1}" aria-label="${esc(r.quoteLabel)} ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}></a>`).join('')}</span>
      <button type="button" class="quotes__arrow" data-quotes-next aria-label="${esc(r.next)}">${arrow}</button>
    </div>
  </div>`;
}

const pad = (n) => String(n).padStart(2, '0');

// ------------------------------------------------------------------ Programmes
export function programmes(ctx) {
  const c = ctx.page('programmes');
  const home = ctx.page('home');
  const [featured, ...rest] = c.items;
  const fh = go(ctx, featured.href);
  const body = `
${pageHero(ctx, { eyebrow: c.hero.tag, title: c.hero.title, lede: c.hero.lede })}

<section class="sec sec--light" aria-label="${esc(c.hero.tag)}">
  <div class="wrap">
    <a class="feature" href="${esc(fh)}"${linkAttrs(fh)}>
      <span class="feature__body">
        <span class="prog__icon">${icon('courses')}</span>
        <span class="prog__status">${esc(featured.status)}</span>
        <span class="feature__title">${esc(featured.title)}</span>
        <span class="feature__text">${esc(featured.text)}</span>
        <span class="b b--primary feature__cta">${esc(featured.cta)}${arrow}</span>
      </span>
    </a>
    <ul class="plist">${rest.map((it) => {
      const h = go(ctx, it.href);
      return `<li><a class="plist__row" href="${esc(h)}"${linkAttrs(h)}>
        <span class="plist__status">${esc(it.status)}</span>
        <span class="plist__main"><span class="plist__title">${esc(it.title)}</span><span class="plist__text">${esc(it.text)}</span></span>
        <span class="plist__go">${esc(it.cta)}${arrow}</span>
      </a></li>`;
    }).join('')}</ul>
  </div>
</section>

<section class="sec sec--mist" aria-labelledby="ladder">
  <div class="wrap">
    ${head(c.ladder.label, [c.ladder.title], 'ladder', more(ctx.href('vision'), ctx.page('about').docs.items[0].title))}
    ${c.ladder.text ? `<p class="lead">${esc(c.ladder.text)}</p>` : ''}
    <ol class="steps">${c.ladder.steps.map(([t, x], i) => `<li><span class="steps__n">${pad(i + 1)}</span><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>
  </div>
</section>

${ctaBand(ctx, { title: home.cta.title, text: home.cta.text, actions: `${btn(ctx, home.hero.secondary, 'fellowship')}${btn(ctx, home.cta.secondary, 'discord', 'ghost')}`, news: home.cta.newsletter })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Fellowship
export function fellowship(ctx) {
  const c = ctx.page('fellowship');
  const r = c.reflections;
  const kinds = ctx.page('writing').kinds;
  // Everything the fellows have written, newest first.
  const posts = ctx.data.posts.posts.filter((p) => p.byline === 'fellows');
  const photos = ctx.data.people.photos.items.filter((p) => p.page === 'fellowship');

  const facts = `<aside class="glance" aria-label="${esc(c.facts.label)}">
    <p class="glance__label">${esc(c.facts.label)}</p>
    <dl>${c.facts.items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl>
  </aside>`;

  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: c.hero.title, lede: c.hero.lede, status: c.hero.status,
  actions: `${btn(ctx, c.hero.primary, c.hero.primaryHref || '#tracks')}${btn(ctx, c.hero.secondary, '#reflections', 'ghost')}`,
  aside: facts,
})}

<section id="tracks" class="sec sec--light" aria-labelledby="tracks-title">
  <div class="wrap">
    ${head(c.tracks.label, [c.tracks.title], 'tracks-title')}
    <p class="lead">${esc(c.tracks.intro)}</p>
    <div class="tracks">${c.tracks.items.map((it, i) => `<article class="track track--${i ? 'gov' : 'tech'}">
      <span class="prog__icon">${icon(i ? 'paper' : 'courses')}</span>
      <h3 class="track__title">${esc(it.title)}</h3>
      <p class="track__text">${esc(it.text)}</p>
      <ul class="track__points">${(it.points || []).map((x) => `<li>${inline(x)}</li>`).join('')}</ul>
      ${btn(ctx, it.cta, it.href, i ? 'dark' : 'primary')}
    </article>`).join('')}</div>
    ${c.tracks.note ? `<p class="note">${inline(c.tracks.note)}</p>` : ''}
  </div>
</section>

${photos.length ? `<section class="photos photos--${Math.min(photos.length, 3)}" aria-label="${esc(r.photos)}">
  ${photos.slice(0, 3).map((p) => `<figure><img src="${esc(p.src)}" alt="${esc(p[ctx.lang] || '')}" loading="lazy" decoding="async"${p.position ? ` style="object-position: ${esc(p.position)}"` : ''}></figure>`).join('')}
</section>` : ''}

<section class="sec sec--light" aria-labelledby="explore">
  <div class="wrap">
    ${head(c.weeks.label, [c.weeks.title], 'explore')}
    <p class="lead">${esc(c.weeks.intro)}</p>
    <ol class="steps">${c.weeks.items.map((w, i) => `<li><span class="steps__n">${pad(i + 1)}</span><h3>${esc(w.title)}</h3><p>${esc(w.text)}</p></li>`).join('')}</ol>
    ${c.weeks.note ? `<p class="note">${inline(c.weeks.note)}</p>` : ''}
  </div>
</section>


<section class="sec sec--light" aria-labelledby="after">
  <div class="wrap">
    ${head(c.after.label, [c.after.title], 'after')}
    <div class="aud">${c.audiences.items.map((it) => `<div><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></div>`).join('')}</div>
    <ul class="gains">${c.after.items.map((it) => `<li><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></li>`).join('')}</ul>
  </div>
</section>

<section id="reflections" class="voices" aria-labelledby="fellows">
  <div class="wrap">
    <p class="eyebrow eyebrow--on-dark">${esc(r.label)}</p>
    <h2 class="visually-hidden" id="fellows">${esc(r.title)}</h2>
    ${quoteCarousel(r)}
  </div>
</section>

${posts.length ? `<section class="sec sec--light" aria-labelledby="articles">
  <div class="wrap">
    ${head(ctx.t.nav.writing, [r.articles + '.'], 'articles', more(ctx.href('writing'), ctx.t.nav.writing))}
    <ul class="arts">${posts.map((p) => `<li><a class="art" href="${esc(p.url)}" rel="noopener">
      <span class="art__date">${esc(dateParts(ctx.lang, p.date).full)}</span>
      <span class="art__main"><span class="art__kind">${esc(p.kind === 'reflection' ? r.series : kinds[p.kind] || '')}</span><span class="art__title">${esc(p.title)}</span><span class="art__by">${esc(byline(ctx, p))}</span></span>
      <span class="art__go">${esc(ctx.t.onSubstack)}${arrow}</span>
    </a></li>`).join('')}</ul>
  </div>
</section>` : ''}

<section class="sec sec--mist" aria-labelledby="faq">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${esc(c.faq.label)}</p>${twoTone([c.faq.title], 'h2', 'h-display', 'faq')}</div>
    <div class="faq faq--v2">${c.faq.items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${inline(a)}</p></details>`).join('')}</div>
  </div>
</section>

<div id="notify">${ctaBand(ctx, { title: [c.cta.label, c.cta.title], text: c.cta.text, button: c.cta.button, size: 'm' })}</div>
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Discussion groups
export function discussion(ctx) {
  const c = ctx.page('discussion');
  const fred = ctx.data.people.team.find((p) => p.name === 'Frederico Luz');
  const upcoming = ctx.data.events.events
    .filter((e) => e.category === 'discussion' && eventEnd(e) > ctx.now)
    .sort((a, b) => eventEnd(a) - eventEnd(b));
  const next = upcoming[0];
  const nextHref = next ? resolveHref(ctx, next.url) : 'https://luma.com/user/LAISH';
  const fullDate = (d) => dateParts(ctx.lang, d).full;

  const coordinator = fred ? `<aside class="coord" aria-label="${esc(c.coordinator.label)}">
    <img src="${esc(fred.photo)}" alt="${esc(fred.name)}" width="320" height="320">
    <div class="coord__text">
      <p class="glance__label">${esc(c.coordinator.label)}</p>
      <p class="coord__name">${esc(fred.name)}</p>
      <p class="coord__role">${esc(fred[ctx.lang].role)}</p>
      ${fred.linkedin ? `<a class="coord__link" href="${esc(fred.linkedin)}" rel="noopener">LinkedIn${arrow}</a>` : ''}
    </div>
  </aside>` : '';

  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: c.hero.title, lede: c.hero.lede,
  status: next ? `${c.hero.next}: ${fullDate(next.date)}` : c.hero.none,
  actions: `<a class="b b--primary" href="${esc(nextHref)}" rel="noopener">${esc(c.hero.primary)}${arrow}</a>${btn(ctx, c.hero.secondary, '#past', 'ghost')}`,
  aside: coordinator,
})}

<section class="sec sec--light" aria-labelledby="how">
  <div class="wrap">
    ${head(c.how.label, c.how.title, 'how')}
    <ol class="steps">${c.how.steps.map(([t, x], i) => `<li><span class="steps__n">${pad(i + 1)}</span><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>
  </div>
</section>

<section id="past" class="sec sec--mist" aria-labelledby="past-title">
  <div class="wrap">
    ${head(c.past.label, c.past.title, 'past-title')}
    <ol class="sessions">${c.sessions.slice(0, 3).map((s) => `<li class="session">
      <div class="session__date"><span class="ev__day">${dateParts(ctx.lang, s.date).day}</span><span class="ev__mon">${esc(dateParts(ctx.lang, s.date).month)} ${s.date.slice(0, 4)}</span>${s.attended ? `<span class="session__count">${s.attended} ${esc(c.past.attended)}</span>` : ''}</div>
      <div class="session__main">
        <h3 class="session__title">${esc(s.title)}</h3>
        <p class="session__by">${esc(c.past.by)} ${esc(s.authors)}</p>
        <p class="session__sum">${esc(s.summary)}</p>
        ${s.questions?.length ? `<p class="session__asked">${esc(c.past.asked)}</p><ul class="session__qs">${s.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="session__links">
        ${s.read ? `<a class="more" href="${esc(s.read)}" rel="noopener">${esc(c.past.read)}${arrow}</a>` : ''}
        ${s.luma ? `<a class="more more--quiet" href="${esc(s.luma)}" rel="noopener">${esc(c.past.luma)}${arrow}</a>` : ''}
      </div>
    </li>`).join('')}</ol>
  </div>
</section>

${upcoming.length ? `<section class="sec sec--light" aria-labelledby="up-title">
  <div class="wrap">
    ${head(c.upcoming.label, c.upcoming.title, 'up-title', more(ctx.href('events'), c.upcoming.all))}
    <ul class="evs" data-upcoming data-limit="3">${upcoming.slice(0, 5).map((ev) => {
      const p = dateParts(ctx.lang, ev.date);
      const h = resolveHref(ctx, ev.url);
      const t = ev[ctx.lang].title;
      const generic = /^(discussion group|grupo de discussão)$/i.test(t);
      return `<li data-end="${eventEnd(ev)}"><a class="ev" href="${esc(h)}"${linkAttrs(h)}>
        <span class="ev__date"><span class="ev__day">${p.day}</span><span class="ev__mon">${esc(p.month)} · ${esc(p.weekday)}</span></span>
        <span class="ev__title">${esc(generic ? c.upcoming.tba : t)}</span>
        <span class="ev__meta">${esc([ev.time, venueOf(ctx, ev)].filter(Boolean).join(' · '))}</span>
        <span class="ev__go">${esc(ctx.t.events.attend)}${arrow}</span>
      </a></li>`;
    }).join('')}</ul>
  </div>
</section>` : ''}

${ctaBand(ctx, { title: c.cta.title, text: c.cta.text, actions: `<a class="b b--primary" href="${esc(nextHref)}" rel="noopener">${esc(c.cta.primary)}${arrow}</a>`, size: 'm' })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Events
const FORMAT_ICON = { screening: 'events', discussion: 'paper', lecture: 'courses', other: 'outreach' };

export function events(ctx) {
  const c = ctx.page('events');
  const t = ctx.t.events;
  const cats = t.categories;
  const all = [...ctx.data.events.events].sort((a, b) => eventEnd(a) - eventEnd(b));
  const ups = all.filter((e) => eventEnd(e) > ctx.now);
  const past = all.filter((e) => eventEnd(e) <= ctx.now).reverse();
  const meta = (ev) => [untilText(ctx, ev), ev.time, venueOf(ctx, ev), ev.free ? t.free : ''].filter(Boolean).join(' · ');

  // Next up: a few candidates; the page script shows the first that has not ended.
  const nextCard = ups.length ? `<div class="nextup" data-next data-next-empty="hide">${ups.slice(0, 4).map((ev, i) => {
    const p = dateParts(ctx.lang, ev.date);
    const h = resolveHref(ctx, ev.url);
    return `<a class="nextup__card" href="${esc(h)}"${linkAttrs(h)} data-next-item data-end="${eventEnd(ev)}"${i ? ' hidden' : ''}>
      <span class="glance__label">${esc(c.upcoming.next)}</span>
      <span class="nextup__date"><span class="nextup__day">${p.day}</span><span class="nextup__mon">${esc(p.month)}<br>${esc(p.weekday)}</span></span>
      <span class="nextup__title">${esc(ev[ctx.lang].title)}</span>
      <span class="nextup__meta">${esc(meta(ev))}</span>
      <span class="b b--primary nextup__cta">${esc(t.attend)}${arrow}</span>
    </a>`;
  }).join('')}</div>` : '';

  const row = (ev, isPast) => {
    const p = dateParts(ctx.lang, ev.date);
    const h = resolveHref(ctx, ev.url);
    const s = ev[ctx.lang].summary;
    // A past event links to its Luma page; other links (such as an old meeting link) are left out.
    const link = !isPast || /luma\.com|lu\.ma/.test(h);
    const tag = link ? 'a' : 'div';
    return `<li data-category="${esc(ev.category)}" data-end="${eventEnd(ev)}"><${tag} class="ev ev--full${isPast ? ' ev--past' : ''}${link ? '' : ' ev--nolink'}"${link ? ` href="${esc(h)}"${linkAttrs(h)}` : ''}>
      <span class="ev__date"><span class="ev__day">${p.day}</span><span class="ev__mon">${esc(p.month)} · ${esc(p.weekday)}${isPast ? ` ${ev.date.slice(0, 4)}` : ''}</span></span>
      <span class="ev__title"><span class="ev__cat">${esc(cats[ev.category] || '')}</span>${esc(ev[ctx.lang].title)}</span>
      <span class="ev__meta">${esc(meta(ev))}${s && !isPast ? `<span class="ev__sum">${esc(s)}</span>` : ''}</span>
      <span class="ev__go">${esc(isPast ? 'Luma' : t.attend)}${arrow}</span>
    </${tag}></li>`;
  };

  const photos = ctx.data.people.photos.items.filter((p) => p.page === 'events');
  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: c.hero.title,
  actions: `${btn(ctx, c.hero.primary, 'calendar')}${btn(ctx, c.hero.secondary, 'discord', 'ghost')}`,
  aside: nextCard,
})}

<section id="upcoming" class="sec sec--light" aria-labelledby="upcoming-title">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="eyebrow">${esc(c.upcoming.label)}</p>${twoTone(c.upcoming.title, 'h2', 'h-display', 'upcoming-title')}</div>
      <div class="chips" role="group" aria-label="${esc(c.upcoming.filter)}" data-filter-for="event-list" hidden>
        ${['all', 'screening', 'discussion', 'lecture', 'other'].map((k, i) => `<button class="chip" type="button" data-filter="${k}" aria-pressed="${i === 0}">${esc(cats[k])}</button>`).join('')}
      </div>
    </div>
    <ul id="event-list" class="evs" data-upcoming>${ups.map((ev) => row(ev, false)).join('')}</ul>
    <p class="evs__empty" data-upcoming-empty${ups.length ? ' hidden' : ''}>${esc(c.upcoming.none)}</p>
  </div>
</section>

<section id="formats" class="sec sec--mist" aria-labelledby="formats-title">
  <div class="wrap">
    ${head(c.formats.label, c.formats.title, 'formats-title')}
    <ul class="formats">${ctx.data.events.formats.map((f) => `<li>
      <span class="formats__icon">${icon(FORMAT_ICON[f.category] || 'events')}</span>
      <h3>${esc(f[ctx.lang].title)}</h3>
      <p>${esc(f[ctx.lang].text)}</p>
      ${f.category === 'discussion' ? `<a class="more" href="${ctx.href('discussion')}">${esc(c.formats.more)}${arrow}</a>` : ''}
    </li>`).join('')}</ul>
  </div>
</section>

${photos.length ? `<section class="photos photos--${Math.min(photos.length, 3)}" aria-label="${esc(c.past.label)}">
  ${photos.slice(0, 3).map((p) => `<figure><img src="${esc(p.src)}" alt="${esc(p[ctx.lang] || '')}" loading="lazy" decoding="async"${p.position ? ` style="object-position: ${esc(p.position)}"` : ''}></figure>`).join('')}
</section>` : ''}


<section class="sec sec--mist sec--slim" aria-labelledby="suggest">
  <div class="wrap suggest">
    <div><h2 class="suggest__title" id="suggest">${esc(c.suggest.title)}</h2><p class="suggest__text">${esc(c.suggest.text)}</p></div>
    <a class="b b--dark" href="${esc(go(ctx, 'mail:Events'))}">${esc(c.suggest.button)}${arrow}</a>
  </div>
</section>

${ctaBand(ctx, { title: ctx.page('home').cta.title, text: ctx.page('home').cta.text, actions: `${btn(ctx, ctx.page('home').cta.primary, 'getinvolved')}${btn(ctx, ctx.page('home').cta.secondary, 'discord', 'ghost')}`, news: ctx.page('home').cta.newsletter })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Resources
const RES_ICON = { courses: 'courses', europe: 'international', technical: 'pipeline', governance: 'politics', communities: 'outreach' };

export function resources(ctx) {
  const c = ctx.page('resources');
  const R = ctx.data.resources;
  const [first] = R.items; // the first item (our own fellowship coursework) is the featured starting point
  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: c.hero.title,
  actions: '',
  aside: first ? `<a class="nextup__card" href="${esc(first.url)}" rel="noopener">
    <span class="glance__label">${esc(c.start.label)}</span>
    <span class="nextup__title">${esc(first[ctx.lang].title)}</span>
    <span class="nextup__meta">${esc(first[ctx.lang].text)}</span>
    <span class="b b--primary nextup__cta">${esc(c.start.cta)}${arrow}</span>
  </a>` : '',
})}

<nav class="jump" aria-label="${esc(c.jump)}">
  <div class="wrap jump__inner">
    <span class="jump__label">${esc(c.jump)}</span>
    ${R.categories.map((cat) => `<a class="chip" href="#cat-${esc(cat.id)}">${esc(cat[ctx.lang].title)} <span class="chip__n">${R.items.filter((i) => i.category === cat.id).length}</span></a>`).join('')}
  </div>
</nav>

${R.categories.map((cat, ci) => `<section id="cat-${esc(cat.id)}" class="sec ${ci % 2 ? 'sec--mist' : 'sec--light'} sec--res" aria-labelledby="cat-${esc(cat.id)}-title">
  <div class="wrap split">
    <div class="split__head">
      <span class="formats__icon">${icon(RES_ICON[cat.id] || 'paper')}</span>
      <p class="eyebrow res__n">${pad(ci + 1)}</p>
      <h2 class="h-display res__title" id="cat-${esc(cat.id)}-title">${esc(cat[ctx.lang].title)}</h2>
      <p class="res__intro">${esc(cat[ctx.lang].text)}</p>
    </div>
    <ul class="res">${R.items.filter((i) => i.category === cat.id).map((it) => `<li><a class="res__row" href="${esc(it.url)}" rel="noopener">
      <span class="res__source">${esc(it.source)}</span>
      <span class="res__name">${esc(it[ctx.lang].title)}</span>
      <span class="res__text">${esc(it[ctx.lang].text)}</span>
      <svg class="res__ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11L11 5M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a></li>`).join('')}</ul>
  </div>
</section>`).join('\n')}

<section class="sec sec--light sec--slim" aria-labelledby="suggest">
  <div class="wrap suggest">
    <div><h2 class="suggest__title" id="suggest">${esc(c.suggest.title)}</h2><p class="suggest__text">${esc(c.suggest.text)}</p></div>
    <a class="b b--dark" href="${esc(go(ctx, 'mail:Resource'))}">${esc(c.suggest.button)}${arrow}</a>
  </div>
</section>

${ctaBand(ctx, { title: ctx.page('home').cta.title, text: ctx.page('home').cta.text, actions: `${btn(ctx, ctx.page('home').cta.primary, 'getinvolved')}${btn(ctx, ctx.page('home').cta.secondary, 'discord', 'ghost')}`, news: ctx.page('home').cta.newsletter })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Writing
const DOC_ICON = { vision: 'vision', whitepaper: 'paper', conduct: 'conduct' };

export function writing(ctx) {
  const c = ctx.page('writing');
  const A = ctx.page('about');
  const posts = ctx.data.posts.posts; // newest first
  const [latest] = posts;
  const kindsUsed = [...new Set(posts.map((p) => p.kind))];
  const kindLabel = (p) => c.kinds[p.kind] || '';
  const writeHref = go(ctx, 'mail:Writing');

  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: c.hero.title,
  actions: `${btn(ctx, c.hero.primary, 'substackSubscribe')}${btn(ctx, c.hero.secondary, writeHref, 'ghost')}`,
  aside: latest ? `<a class="nextup__card" href="${esc(latest.url)}" rel="noopener">
    <span class="glance__label">${esc(c.latest)} · ${esc(kindLabel(latest))}</span>
    <span class="nextup__title">${esc(latest.title)}</span>
    <span class="nextup__meta">${esc([dateParts(ctx.lang, latest.date).full, byline(ctx, latest)].filter(Boolean).join(' · '))}</span>
    <span class="b b--primary nextup__cta">${esc(ctx.t.onSubstack)}${arrow}</span>
  </a>` : '',
})}

<section class="sec sec--light" aria-labelledby="list-title">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="eyebrow">${esc(c.list.label)}</p>${twoTone(c.list.title, 'h2', 'h-display', 'list-title')}</div>
      <div class="chips" role="group" aria-label="${esc(c.list.filter)}" data-filter-for="post-list" hidden>
        <button class="chip" type="button" data-filter="all" aria-pressed="true">${esc(c.list.all)}</button>
        ${kindsUsed.map((k) => `<button class="chip" type="button" data-filter="${esc(k)}" aria-pressed="false">${esc(c.kinds[k] || k)}</button>`).join('')}
      </div>
    </div>
    <ul id="post-list" class="arts">${posts.map((p) => `<li data-category="${esc(p.kind)}"><a class="art" href="${esc(p.url)}" rel="noopener">
      <span class="art__date">${esc(dateParts(ctx.lang, p.date).full)}</span>
      <span class="art__main"><span class="art__kind">${esc(kindLabel(p))}</span><span class="art__title">${esc(p.title)}</span>${byline(ctx, p) ? `<span class="art__by">${esc(byline(ctx, p))}</span>` : ''}</span>
      <span class="art__go">${esc(ctx.t.onSubstack)}${arrow}</span>
    </a></li>`).join('')}</ul>
    <p class="note">${more(ctx.site.links.substack + '/archive', c.list.archive)}</p>
  </div>
</section>

<section id="docs" class="sec sec--mist" aria-labelledby="docs-title">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${esc(c.docs.label)}</p>${twoTone([c.docs.title], 'h2', 'h-display', 'docs-title')}</div>
    <ul class="res">${A.docs.items.slice(0, 2).map((d) => { const h = resolveHref(ctx, d.href); return `<li><a class="res__row res__row--doc" href="${esc(h)}"${linkAttrs(h)}>
      <span class="formats__icon">${icon(DOC_ICON[d.href] || 'paper')}</span>
      <span class="res__name">${esc(d.title)}</span>
      <span class="res__text">${esc(d.text)}</span>
      <svg class="res__ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a></li>`; }).join('')}</ul>
  </div>
</section>

${ctaBand(ctx, { title: c.cta.title, text: c.cta.text, actions: `${btn(ctx, c.hero.secondary, writeHref)}${btn(ctx, c.hero.primary, 'substackSubscribe', 'ghost')}`, size: 'm' })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ About
const PLAN_ICON = ['courses', 'hackathon', 'politics', 'home'];

export function about(ctx) {
  const c = ctx.page('about');
  const P = ctx.data.people;
  const logos = [
    ...P.affiliates.filter((a) => a.confirmed && a.logo).map((o) => ({ ...o, tag: '' })),
    ...P.partners.filter((a) => a.confirmed && a.logo).map((o) => ({ ...o, tag: c.network.partners })),
    ...(P.sponsors || []).filter((a) => a.confirmed && a.logo).map((o) => ({ ...o, tag: c.network.sponsors })),
  ];
  const levels = c.pipeline.levels;
  const FOCUS = 3; // levels 0 to 2

  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: c.hero.title,
  actions: `${btn(ctx, c.hero.primary, '#team')}${btn(ctx, c.hero.secondary, 'vision', 'ghost')}`,
})}

<section id="mission" class="sec sec--light" aria-labelledby="mission-title">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${esc(c.mission.label)}</p>${twoTone([c.mission.title], 'h2', 'h-display', 'mission-title')}</div>
    <div class="prose">${c.mission.paras.map((x) => `<p>${inline(x)}</p>`).join('')}</div>
  </div>
  <div class="wrap">
    <p class="eyebrow why__label">${esc(c.mission.whyLabel)}</p>
    <ul class="facts facts--why">${c.mission.why.map((w, i) => `<li><span class="facts__n">${pad(i + 1)}</span><h3>${esc(w.title)}</h3><p>${esc(w.text)}</p></li>`).join('')}</ul>
  </div>
</section>

<section class="sec sec--mist" aria-labelledby="change">
  <div class="wrap">
    ${head(c.change.label, c.change.title, 'change')}
    <ol class="steps">${c.change.items.map((it, i) => `<li><span class="steps__n">${pad(i + 1)}</span><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></li>`).join('')}</ol>
  </div>
</section>

<section class="sec sec--light" aria-labelledby="pipeline">
  <div class="wrap">
    ${head(c.pipeline.label, c.pipeline.title, 'pipeline')}
    <p class="lead">${inline(c.pipeline.intro)}</p>
    <ol class="ladder" style="--n: ${levels.length}">${levels.map(([t, x], i) => `<li class="ladder__step${i < FOCUS ? ' ladder__step--focus' : ''}" style="--i: ${i}">
      <span class="ladder__bar" aria-hidden="true">${i < FOCUS ? `<span class="ladder__crow">${crow()}</span>` : ''}</span>
      <span class="ladder__n">${i}</span>
      <span class="ladder__name">${esc(t)}</span>
      <span class="ladder__text">${esc(x)}</span>
      ${i < FOCUS ? `<span class="visually-hidden">(${esc(c.pipeline.focus)})</span>` : ''}
    </li>`).join('')}</ol>
    <p class="note"><span class="ladder__key" aria-hidden="true"></span>${esc(c.pipeline.focus)} · ${inline(c.pipeline.source)}</p>
  </div>
</section>


<section id="team" class="sec sec--mist" aria-labelledby="team-title">
  <div class="wrap">
    ${head(c.team.label, c.team.title, 'team-title')}
    <ul class="team">${P.team.map((m) => `<li class="member2">
      ${m.photo ? `<img src="${esc(m.photo)}" alt="" width="400" height="400" loading="lazy" decoding="async">` : `<span class="member2__initials" aria-hidden="true">${esc(initials(m.name))}</span>`}
      <h3 class="member2__name">${esc(m.name)}</h3>
      <p class="member2__role">${esc(m[ctx.lang].role)}</p>
      <p class="member2__text">${esc(m[ctx.lang].text)}</p>
      ${m.linkedin ? `<a class="coord__link member2__link" href="${esc(m.linkedin)}" rel="noopener">LinkedIn<span class="visually-hidden">: ${esc(m.name)}</span>${arrow}</a>` : ''}
    </li>`).join('')}</ul>
    <p class="eyebrow advisors__label">${esc(c.team.advisors)}</p>
    <ul class="advisors">${P.advisors.map((a) => `<li>
      ${a.photo ? `<img src="${esc(a.photo)}" alt="" width="160" height="160" loading="lazy" decoding="async">` : `<span class="advisors__initials" aria-hidden="true">${esc(initials(a.name))}</span>`}
      <span class="advisors__name">${esc(a.name)}</span>
      <span class="advisors__role">${esc(a[ctx.lang])}</span>
    </li>`).join('')}</ul>
  </div>
</section>

<section id="network" class="sec sec--light" aria-labelledby="network-title">
  <div class="wrap">
    ${head(c.network.label, c.network.title, 'network-title')}
    <p class="lead">${esc(c.network.text)}</p>
    <ul class="logos">${logos.map((o) => `<li><a href="${esc(o.url)}" rel="noopener" title="${esc(o.name)}"><img src="${esc(o.logo)}" alt="${esc(o.name)}" loading="lazy"></a>${o.tag ? `<span class="logos__tag">${esc(o.tag)}</span>` : ''}</li>`).join('')}</ul>
  </div>
</section>

<section class="voices" aria-labelledby="next">
  <div class="wrap">
    <p class="eyebrow eyebrow--on-dark">${esc(c.next.label)}</p>
    ${twoTone(c.next.title, 'h2', 'h-display h-display--on-dark', 'next')}
    <ol class="plans">
      <li class="plans__today">${crow('plans__crow')}<span>${esc(c.next.today)}</span></li>
      ${c.next.items.map((it, i) => `<li><span class="formats__icon formats__icon--dark">${icon(PLAN_ICON[i] || 'home')}</span><span class="steps__n">${pad(i + 1)}</span><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></li>`).join('')}
    </ol>
  </div>
</section>

<section id="docs" class="sec sec--light" aria-labelledby="docs-title">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${esc(c.docs.label)}</p>${twoTone(c.docs.title, 'h2', 'h-display', 'docs-title')}</div>
    <ul class="res">${c.docs.items.map((d) => { const h = resolveHref(ctx, d.href); return `<li><a class="res__row res__row--doc" href="${esc(h)}"${linkAttrs(h)}>
      <span class="formats__icon">${icon(DOC_ICON[d.href] || 'paper')}</span>
      <span class="res__name">${esc(d.title)}</span>
      <span class="res__text">${esc(d.text)}</span>
      <svg class="res__ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a></li>`; }).join('')}</ul>
  </div>
</section>

${ctaBand(ctx, { title: [c.cta.label + '.', c.cta.title], text: c.cta.text, actions: `${btn(ctx, c.cta.button, 'contact')}${btn(ctx, ctx.page('home').cta.secondary, 'discord', 'ghost')}`, size: 'm' })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Vision (About › Vision)
// Built from src/content/docs/vision.<lang>.md: each "# Heading" is a section. Edit the text there.
// The first section is set as one large statement, a section with a table becomes the pipeline staircase,
// and the last section ("The future") goes on the dark band. All others are plain text.
function mdSections(md) {
  return md.split(/^# /m).filter((s) => s.trim()).map((chunk) => {
    const [title, ...rest] = chunk.split('\n');
    return { title: title.trim(), body: rest.join('\n').trim() };
  });
}
const mdTable = (body) => body.split('\n').filter((l) => /^\|/.test(l.trim()) && !/^\|\s*-/.test(l.trim()))
  .slice(1).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
const mdList = (body) => body.split('\n').filter((l) => /^\s*-\s+/.test(l)).map((l) => {
  const m = l.replace(/^\s*-\s+/, '').match(/^\*\*(.+?):?\*\*:?\s*(.*)$/);
  return m ? { title: m[1].replace(/:$/, ''), text: m[2] } : { title: '', text: l.replace(/^\s*-\s+/, '') };
});
const mdParas = (body) => body.split(/\n\s*\n/).filter((p) => p.trim() && !/^\s*[-|]/.test(p.trim()));

export function vision(ctx) {
  const L = ctx.page('legal');
  const A = ctx.page('about');
  const W = ctx.page('whitepaper');
  const secs = mdSections(ctx.doc('vision'));
  const ids = secs.map((s) => s.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const last = secs.length - 1;

  const contents = `<aside class="glance" aria-label="${esc(ctx.lang === 'pt' ? 'Nesta página' : 'On this page')}">
    <p class="glance__label">${esc(ctx.lang === 'pt' ? 'Nesta página' : 'On this page')}</p>
    <ol class="toc2">${secs.map((s, i) => `<li><a href="#${ids[i]}"><span class="steps__n">${pad(i + 1)}</span>${esc(s.title)}</a></li>`).join('')}</ol>
  </aside>`;

  const section = (s, i) => {
    const id = ids[i];
    const n = `<p class="eyebrow">${pad(i + 1)}</p>`;
    if (i === 0) {
      return `<section id="${id}" class="sec sec--light" aria-labelledby="${id}-t">
  <div class="wrap">
    ${n}<h2 class="visually-hidden" id="${id}-t">${esc(s.title)}</h2>
    <p class="eyebrow vis__label">${esc(s.title)}</p>
    ${mdParas(s.body).map((p) => `<p class="h-statement vis__statement">${inline(p)}</p>`).join('')}
  </div>
</section>`;
    }
    if (/^\s*\|/m.test(s.body)) {
      const rows = mdTable(s.body);
      const paras = mdParas(s.body);
      return `<section id="${id}" class="sec sec--mist" aria-labelledby="${id}-t">
  <div class="wrap">
    <div class="sec__head"><div>${n}<h2 class="h-display" id="${id}-t">${esc(s.title)}</h2></div></div>
    ${paras[0] ? `<p class="lead">${inline(paras[0])}</p>` : ''}
    <ol class="ladder" style="--n: ${rows.length}">${rows.map(([lvl, name, ex], k) => `<li class="ladder__step${k < 3 ? ' ladder__step--focus' : ''}" style="--i: ${k}">
      <span class="ladder__bar" aria-hidden="true">${k === 2 ? `<span class="ladder__crow">${crow()}</span>` : ''}</span>
      <span class="ladder__n">${esc(lvl)}</span>
      <span class="ladder__name">${esc(name)}</span>
      <span class="ladder__text">${esc(ex)}</span>
    </li>`).join('')}</ol>
    ${paras.slice(1).map((p) => `<p class="note vis__after"><span class="ladder__key" aria-hidden="true"></span>${inline(p)}</p>`).join('')}
  </div>
</section>`;
    }
    if (i === last && mdList(s.body).length) {
      const paras = mdParas(s.body);
      return `<section id="${id}" class="sec sec--light" aria-labelledby="${id}-t">
  <div class="wrap">
    <div class="sec__head"><div>${n}<h2 class="h-display" id="${id}-t">${esc(s.title)}</h2></div></div>
    ${paras.map((p) => `<p class="lead lead--dark">${inline(p)}</p>`).join('')}
    <ol class="plans plans--4 plans--light">${mdList(s.body).map((it, k) => `<li><span class="formats__icon">${icon(PLAN_ICON[k] || 'home')}</span><span class="steps__n">${pad(k + 1)}</span><h3>${esc(it.title)}</h3><p>${inline(it.text)}</p></li>`).join('')}</ol>
  </div>
</section>`;
    }
    const list = mdList(s.body);
    const alt = i % 2 ? 'sec--mist' : 'sec--light';
    return `<section id="${id}" class="sec ${alt}" aria-labelledby="${id}-t">
  <div class="wrap split">
    <div class="split__head">${n}<h2 class="h-display" id="${id}-t">${esc(s.title)}</h2></div>
    <div>
      ${mdParas(s.body).length ? `<div class="prose">${mdParas(s.body).map((p) => `<p>${inline(p)}</p>`).join('')}</div>` : ''}
      ${list.length ? `<ul class="res vis__list">${list.map((it) => `<li><div class="res__row"><span class="res__name">${esc(it.title)}</span><span class="res__text">${inline(it.text)}</span></div></li>`).join('')}</ul>` : ''}
    </div>
  </div>
</section>`;
  };

  const body = `
${pageHero(ctx, {
  eyebrow: `${ctx.t.nav.about} · ${L.visionTitle}`,
  title: ctx.lang === 'pt' ? ['A nossa visão para', 'a segurança da IA em Portugal.'] : ['Our vision for', 'AI safety in Portugal.'],
  actions: `${btn(ctx, ctx.t.nav.about, 'about', 'ghost')}${btn(ctx, W.heading ? A.docs.items[1].title : 'White paper', 'whitepaper', 'ghost')}`,
  aside: contents,
})}

${secs.map(section).join('\n')}

${ctaBand(ctx, { title: [A.cta.label + '.', A.cta.title], text: A.cta.text, actions: `${btn(ctx, A.cta.button, 'contact')}${btn(ctx, ctx.page('home').cta.secondary, 'discord', 'ghost')}`, size: 'm' })}
`;
  return { title: `${L.visionTitle} · LAISH`, description: A.docs.items[0].text, body, v2: true };
}

// ------------------------------------------------------------------ White paper (About › White paper)
const WP_ICON = ['courses', 'events', 'advising', 'paper'];

export function whitepaper(ctx) {
  const c = ctx.page('whitepaper');
  const S = [
    ['overview', c.overview.title], ['significance', c.significance.title], ['strategy', c.strategy.title],
    ['target', c.target.title], ['theory', c.theory.title], ['involved', c.involved.title],
  ];
  const original = resolveHref(ctx, 'whitePaper');
  const n = (i) => `<p class="eyebrow">${pad(i + 1)}</p>`;
  const prose = (list) => `<div class="prose">${list.map((p) => `<p>${inline(p)}</p>`).join('')}</div>`;
  const facts = `<aside class="glance" aria-label="${esc(c.facts.label)}">
    <p class="glance__label">${esc(c.facts.label)}</p>
    <dl>${c.facts.items.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </aside>`;

  const body = `
${pageHero(ctx, {
  eyebrow: c.tag, title: [c.heading],
  actions: `<a class="b b--primary" href="${esc(original)}" rel="noopener">${esc(c.original.title)}${arrow}</a>${btn(ctx, ctx.page('legal').visionTitle, 'vision', 'ghost')}`,
  aside: facts,
})}

<nav class="jump" aria-label="${esc(c.toc)}">
  <div class="wrap jump__inner">
    <span class="jump__label">${esc(c.toc)}</span>
    ${S.map(([id, t], i) => `<a class="chip" href="#${id}"><span class="chip__n">${pad(i + 1)}</span> ${esc(t)}</a>`).join('')}
  </div>
</nav>

<section id="overview" class="sec sec--light sec--res" aria-labelledby="overview-t">
  <div class="wrap">
    ${n(0)}<h2 class="visually-hidden" id="overview-t">${esc(S[0][1])}</h2>
    <p class="eyebrow vis__label">${esc(S[0][1])}</p>
    ${c.overview.paras.map((p) => `<p class="h-statement vis__statement">${inline(p)}</p>`).join('')}
  </div>
</section>

<section id="significance" class="sec sec--mist sec--res" aria-labelledby="significance-t">
  <div class="wrap split">
    <div class="split__head">${n(1)}<h2 class="h-display" id="significance-t">${esc(S[1][1])}</h2></div>
    ${prose(c.significance.paras)}
  </div>
</section>

<section id="strategy" class="sec sec--light sec--res" aria-labelledby="strategy-t">
  <div class="wrap">
    <div class="sec__head"><div>${n(2)}<h2 class="h-display" id="strategy-t">${esc(S[2][1])}</h2></div></div>
    <ul class="wp-strat">${c.strategy.items.map((it, i) => `<li>
      <span class="formats__icon">${icon(WP_ICON[i] || 'paper')}</span>
      <h3>${esc(it.title)}</h3>
      <p>${esc(it.text)}</p>
    </li>`).join('')}</ul>
  </div>
</section>

<section id="target" class="sec sec--mist sec--res" aria-labelledby="target-t">
  <div class="wrap split">
    <div class="split__head">${n(3)}<h2 class="h-display" id="target-t">${esc(S[3][1])}</h2></div>
    ${prose(c.target.paras)}
  </div>
</section>

<section id="theory" class="sec sec--light sec--res" aria-labelledby="theory-t">
  <div class="wrap">
    <div class="sec__head"><div>${n(4)}<h2 class="h-display" id="theory-t">${esc(S[4][1])}</h2></div></div>
    <ol class="steps">${c.theory.steps.map((s, i) => `<li><span class="steps__n">${pad(i + 1)}</span><p class="steps__big">${esc(s)}</p></li>`).join('')}</ol>
  </div>
</section>

<section id="involved" class="voices sec--res" aria-labelledby="involved-t">
  <div class="wrap">
    <p class="eyebrow eyebrow--on-dark">${pad(6)}</p>
    <h2 class="h-display h-display--on-dark" id="involved-t">${esc(S[5][1])}</h2>
    <div class="prose prose--dark">${c.involved.paras.map((p) => `<p>${inline(p)}</p>`).join('')}</div>
    <div class="hero__actions hero__actions--left">${btn(ctx, c.involved.buttons.fellowship, 'fellowship')}${btn(ctx, c.involved.buttons.newsletter, 'substackSubscribe', 'ghost')}${btn(ctx, c.involved.buttons.contact, go(ctx, 'mail:White paper'), 'ghost')}</div>
  </div>
</section>

<section class="sec sec--light sec--slim" aria-label="${esc(c.original.title)}">
  <div class="wrap">
    <ul class="res"><li><a class="res__row res__row--doc" href="${esc(original)}" rel="noopener">
      <span class="formats__icon">${icon('paper')}</span>
      <span class="res__name">${esc(c.original.title)}</span>
      <span class="res__text">${esc(c.original.text)}</span>
      <svg class="res__ext" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11L11 5M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a></li></ul>
  </div>
</section>
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ Code of conduct
// Built from src/content/docs/code-of-conduct.<lang>.md. Text before the first "# Heading" is the intro.
// Lists under "Expected behaviour" get ticks, lists under "Unacceptable behaviour" get crosses.
export function conduct(ctx) {
  const L = ctx.page('legal');
  const md = ctx.doc('code-of-conduct');
  const firstHead = md.search(/^# /m);
  const intro = firstHead > 0 ? md.slice(0, firstHead).trim() : '';
  const secs = mdSections(firstHead >= 0 ? md.slice(firstHead) : md);
  const introParas = intro.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const updated = introParas.find((p) => /^(last updated|última atualização)/i.test(p)) || '';
  const lede = introParas.filter((p) => p !== updated);
  const reportHref = go(ctx, 'mail:Code of conduct');

  const listClass = (title) => /unacceptable|inaceit/i.test(title) ? 'ticks ticks--cross' : /expected|esperad/i.test(title) ? 'ticks' : 'ticks ticks--plain';
  const renderBody = (s) => {
    const blocks = s.body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    return blocks.map((b) => /^\s*-\s+/.test(b)
      ? `<ul class="${listClass(s.title)}">${b.split('\n').filter((l) => /^\s*-\s+/.test(l)).map((l) => `<li>${inline(l.replace(/^\s*-\s+/, ''))}</li>`).join('')}</ul>`
      : `<div class="prose"><p>${inline(b)}</p></div>`).join('');
  };

  const body = `
${pageHero(ctx, {
  eyebrow: L.conductLabel, title: [L.conductTitle],
  lede: lede[0] || '',
  status: updated,
  aside: `<a class="nextup__card" href="${esc(reportHref)}">
    <span class="glance__label">${esc(L.report)}</span>
    <span class="nextup__title">${esc(ctx.site.email)}</span>
    <span class="nextup__meta">${esc(ctx.lang === 'pt' ? 'Ou fala com alguém da organização num evento.' : 'Or speak to an organiser at an event.')}</span>
    <span class="b b--primary nextup__cta">${esc(L.reportButton)}${arrow}</span>
  </a>`,
})}

${secs.map((s, i) => `<section class="sec ${i % 2 ? 'sec--mist' : 'sec--light'} sec--conduct" aria-labelledby="coc-${i}">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${pad(i + 1)}</p><h2 class="h-display coc__title" id="coc-${i}">${esc(s.title)}</h2></div>
    <div class="coc__body">${renderBody(s)}</div>
  </div>
</section>`).join('\n')}

<section class="sec sec--light sec--slim" aria-labelledby="report">
  <div class="wrap suggest">
    <div><h2 class="suggest__title" id="report">${esc(L.report)}</h2><p class="suggest__text">${esc(ctx.site.email)}</p></div>
    <a class="b b--dark" href="${esc(reportHref)}">${esc(L.reportButton)}${arrow}</a>
  </div>
</section>
`;
  return { title: `${L.conductTitle} · LAISH`, description: ctx.page('about').docs.items[2].text, body, v2: true };
}

// ------------------------------------------------------------------ Privacy notice
// Built from src/content/docs/privacy.<lang>.md, like the Code of conduct.
// A list whose items all read "Label: value" becomes a two-column table (e.g. how long we keep data);
// a list of short names becomes a row of tags (e.g. the services we use).
function renderDocBody(s, listClass = 'ticks ticks--plain') {
  const blocks = s.body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((b) => {
    if (!/^\s*-\s+/.test(b)) return `<div class="prose"><p>${inline(b)}</p></div>`;
    const items = b.split('\n').filter((l) => /^\s*-\s+/.test(l)).map((l) => l.replace(/^\s*-\s+/, '').trim());
    const kv = items.map((x) => x.match(/^([^:*]{2,60}):\s+(.+)$/));
    if (kv.every(Boolean)) {
      return `<dl class="kv">${kv.map((m) => `<div><dt>${inline(m[1])}</dt><dd>${inline(m[2])}</dd></div>`).join('')}</dl>`;
    }
    if (items.every((x) => x.length <= 48 && !/[.;]$/.test(x))) {
      return `<ul class="tags">${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`;
    }
    return `<ul class="${listClass}">${items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>`;
  }).join('');
}

export function privacy(ctx) {
  const L = ctx.page('legal');
  const md = ctx.doc('privacy');
  const firstHead = md.search(/^# /m);
  const intro = firstHead > 0 ? md.slice(0, firstHead).trim() : '';
  const secs = mdSections(firstHead >= 0 ? md.slice(firstHead) : md);
  const pt = ctx.lang === 'pt';
  const mail = go(ctx, 'mail:Privacy');

  const body = `
${pageHero(ctx, {
  eyebrow: L.privacyLabel, title: [L.privacyTitle],
  status: intro.split('\n')[0] || '',
  aside: `<a class="nextup__card" href="${esc(mail)}">
    <span class="glance__label">${esc(pt ? 'Perguntas sobre os teus dados?' : 'Questions about your data?')}</span>
    <span class="nextup__title">${esc(ctx.site.email)}</span>
    <span class="nextup__meta">${esc(pt ? 'Respondemos no prazo de um mês.' : 'We reply within one month.')}</span>
    <span class="b b--primary nextup__cta">${esc(pt ? 'Escreve-nos' : 'Write to us')}${arrow}</span>
  </a>`,
})}

${secs.map((s, i) => `<section class="sec ${i % 2 ? 'sec--mist' : 'sec--light'} sec--conduct" aria-labelledby="pv-${i}">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${pad(i + 1)}</p><h2 class="h-display coc__title" id="pv-${i}">${esc(s.title)}</h2></div>
    <div class="coc__body">${renderDocBody(s)}</div>
  </div>
</section>`).join('\n')}
`;
  return { title: `${L.privacyTitle} · LAISH`, description: L.privacyTitle, body, v2: true };
}

// ------------------------------------------------------------------ Contact and FAQ
export function contact(ctx) {
  const c = ctx.page('contact');
  const L = ctx.site.links;
  const socials = [['Discord', L.discord], ['Instagram', L.instagram], ['LinkedIn', L.linkedin], ['Substack', L.substack]];
  const body = `
${pageHero(ctx, {
  eyebrow: c.hero.tag, title: [c.hero.title],
  actions: `${btn(ctx, c.faq.label, '#faq', 'ghost')}`,
  aside: `<div class="nextup__card mailcard">
    <span class="glance__label">${esc(c.direct)}</span>
    <a class="nextup__title mailcard__email" href="mailto:${esc(ctx.site.email)}">${esc(ctx.site.email)}</a>
    <span class="nextup__meta">${esc(c.hero.lede.split('. ').slice(-1)[0])}</span>
    <span class="mailcard__actions">
      <a class="b b--primary" href="mailto:${esc(ctx.site.email)}">${esc(ctx.lang === 'pt' ? 'Enviar email' : 'Send an email')}${arrow}</a>
      <button class="b b--ghost" type="button" data-copy="${esc(ctx.site.email)}" data-copied="${esc(ctx.t.copied)}" hidden>${esc(ctx.t.copy)}</button>
    </span>
    <span class="mailcard__social"><span>${esc(c.social)}</span>${socials.map(([n, h]) => `<a href="${esc(h)}" rel="noopener">${n}</a>`).join('')}</span>
  </div>`,
})}


<section id="faq" class="sec sec--mist" aria-labelledby="faq-title">
  <div class="wrap split">
    <div class="split__head"><p class="eyebrow">${esc(c.faq.label)}</p>${twoTone([c.faq.title], 'h2', 'h-display', 'faq-title')}</div>
    <div class="faq faq--v2">${c.faq.items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${inline(a)}</p></details>`).join('')}</div>
  </div>
</section>

${ctaBand(ctx, { title: ctx.page('home').cta.title, text: ctx.page('home').cta.text, actions: `${btn(ctx, ctx.page('home').cta.primary, 'getinvolved')}${btn(ctx, ctx.page('home').cta.secondary, 'discord', 'ghost')}`, news: ctx.page('home').cta.newsletter })}
`;
  return { title: c.title, description: c.description, body, v2: true };
}

// ------------------------------------------------------------------ 404
export function notFound(ctx) {
  const c = ctx.page('notfound');
  const pt = ctx.lang === 'pt';
  const links = [
    ['programmes', ctx.t.nav.programmes], ['fellowship', pt ? 'Fellowship' : 'Fellowship'], ['events', ctx.t.nav.events],
    ['resources', ctx.t.nav.resources], ['writing', ctx.t.nav.writing], ['about', ctx.t.nav.about], ['contact', pt ? 'Contacto' : 'Contact'],
  ];
  const body = `
<section class="phero phero--404" aria-labelledby="page-title">
  <div class="wrap phero__inner">
    <div class="phero__text">
      <p class="eyebrow eyebrow--on-dark">404</p>
      ${twoTone([c.heading, c.text], 'h1', 'h-page', 'page-title')}
      <div class="hero__actions hero__actions--left">${btn(ctx, c.home, 'home')}</div>
    </div>
    <nav class="glance" aria-label="${esc(pt ? 'Páginas' : 'Pages')}">
      <p class="glance__label">${esc(pt ? 'Ou experimenta' : 'Or try')}</p>
      <ul class="toc2">${links.map(([id, label]) => `<li><a href="${ctx.href(id)}">${esc(label)}</a></li>`).join('')}</ul>
    </nav>
  </div>
</section>
<div class="flow-band" aria-hidden="true"></div>
`;
  return { title: c.title, description: c.text, body, v2: true };
}
