// One function per page. Each returns { title, description, body } for the layout.
import { readFileSync } from 'node:fs';
import { esc, inline, markdown } from '../lib/html.mjs';
import {
  button, tag, sectionTitle, mosaic, panel, newsletterPanel, subscribeForm, mailto,
  eventRow, nextBar, programmeCards, initials, resolveHref, linkAttrs, dateParts, go, eventEnd, untilText, orgLink, venueOf, icon, crow,
} from './components.mjs';

const pad = (n) => String(n).padStart(2, '0');

/** "by Stefan Kujundzic and Bachir Remtula · Fellows, 2026 cohort" (or "LAISH team" when no names). */
function byline(ctx, post) {
  const W = ctx.page('writing');
  const names = (post.authors || []).join(` ${W.and} `);
  const label = post.byline === 'fellows' ? (post.authors.length > 1 ? W.byline.fellows : W.byline.fellow)
    : post.byline === 'team' ? W.byline.team : '';
  if (!names) return label;
  return `${W.by} ${names}${label ? ' · ' + label : ''}`;
}

function hero(ctx, { tagText, title, lede, actions = '', aside = '', top = false, dot = true }) {
  return `<section class="wrap hero${top ? ' hero--top' : ''}">
    <div class="hero__text">
      ${tagText ? tag(tagText, { dot }) : ''}
      <h1 class="display-xl">${inline(title)}</h1>
      ${lede ? `<p class="lede">${inline(lede)}</p>` : ''}
      ${actions}
    </div>
    ${aside ? `<div class="hero__aside">${aside}</div>` : ''}
  </section>`;
}

// Upcoming and past are decided at build time, then again in the browser (see SCRIPT in layout.mjs),
// so an event moves to "Past events" when it ends, even if nobody builds the site again.
function upcoming(ctx) { return ctx.data.events.events.filter((e) => eventEnd(e) > ctx.now).sort((a, b) => eventEnd(a) - eventEnd(b)); }
// Community photos for one page (people.json photos.items, by their page field). Empty string when there are none.
function photosFor(ctx, page) { return ctx.data.people.photos.items.filter((p) => p.page === page); }
function photoRow(ctx, page, limit = 0) {
  const items = photosFor(ctx, page).slice(0, limit || undefined);
  if (!items.length) return '';
  return `<section class="wrap section" aria-label="${esc(ctx.lang === 'pt' ? 'Fotografias' : 'Photos')}"><div class="row photo-row">${items.map((p) => `<figure class="photo photo--img"><img src="${esc(p.src)}" alt="${esc(p[ctx.lang] || '')}" loading="lazy"${p.position ? ` style="object-position: ${esc(p.position)}"` : ''}></figure>`).join('')}</div></section>`;
}
function allByDateDesc(ctx) { return [...ctx.data.events.events].sort((a, b) => eventEnd(b) - eventEnd(a)); }

function eventList(ctx, events, id, limit = 0) {
  const empty = (show) => `<p class="empty" data-upcoming-empty${show ? '' : ' hidden'}>${esc(ctx.t.events.noUpcoming)}</p>`;
  if (!events.length) return empty(true);
  let n = 0;
  // Group by month.
  const groups = [];
  for (const ev of events) {
    const m = ev.date.slice(0, 7);
    let g = groups.find((x) => x.m === m);
    if (!g) groups.push((g = { m, items: [] }));
    g.items.push(ev);
  }
  return `<div id="${id}" data-upcoming${limit ? ` data-limit="${limit}"` : ''}>
    ${groups.map((g) => `<div data-group>
      <p class="label month">${esc(dateParts(ctx.lang, g.m + '-01').monthLong)}</p>
      ${g.items.map((ev) => eventRow(ctx, ev, limit && ++n > limit)).join('\n')}
    </div>`).join('\n')}
  </div>${empty(false)}`;
}

/** Organisation in the logo wall: the logo in the site colour (CSS mask), or the name when there is no logo.
 *  A tag names the role when it is not "affiliate" (for example "Sponsored by"). */
/** Width and height for a logo so all logos carry the same visual weight: same area, whatever their shape.
 *  Reads the proportions from the file (PNG header or SVG viewBox). */
function logoSize(path, area = 6000, maxWidth = 210) {
  let r = 3;
  try {
    const buf = readFileSync(new URL(`../static${path}`, import.meta.url));
    if (path.endsWith('.png')) r = buf.readUInt32BE(16) / buf.readUInt32BE(20);
    else {
      const m = buf.toString('utf8', 0, 4000).match(/viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
      if (m) r = Number(m[1]) / Number(m[2]);
    }
  } catch { /* keep the default shape */ }
  const w = Math.min(Math.sqrt(area * r), maxWidth);
  return { w: Math.round(w), h: Math.round(w / r) };
}

// Home "Working with" strip: logos in two equal rows, each logo sized to the same visual weight.
function partnerItem(o) {
  if (!o.logo) return `<li><a class="partner-grid__item partner-grid__name" href="${esc(o.url)}" rel="noopener">${esc(o.name)}</a></li>`;
  const { w, h } = logoSize(o.logo, 3400, 170);
  return `<li><a class="partner-grid__item" href="${esc(o.url)}" rel="noopener" title="${esc(o.name)}"><span class="org-logo__mark" style="--logo: url('${esc(o.logo)}'); width: ${w}px; height: ${h}px"></span><span class="visually-hidden">${esc(o.name)}</span></a></li>`;
}

// Featured (sponsors): a dark tile like the crow tile, with a green triangle in the corner.
function logoCell(o, tag = '', featured = false) {
  const size = o.logo ? logoSize(o.logo) : null;
  const mark = o.logo
    ? `<span class="logo-cell__mark" style="--logo: url('${esc(o.logo)}'); --w: ${size.w}px; --h: ${size.h}px"></span><span class="visually-hidden">${esc(o.name)}</span>`
    : `<span class="logo-cell__name">${esc(o.name)}</span>`;
  return `<li><a class="logo-cell${featured ? ' logo-cell--featured' : ''}" href="${esc(o.url)}" rel="noopener">${tag ? `<span class="logo-cell__tag">${esc(tag)}</span>` : ''}${mark}<span class="logo-cell__arrow" aria-hidden="true">↗</span></a></li>`;
}

/** The triangle's corner comes from the person's name: it looks random but stays the same on every page. */
const CORNERS = ['tl', 'tr', 'br', 'bl'];
function cornerOf(name) {
  let h = (2166136261 ^ 22) >>> 0; // FNV-1a hash; seed 22 gives no repeated corner side by side for the current people
  for (const ch of name) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return CORNERS[(h >>> 16) % 4];
}

/** Fellow quotes: one card at a time, swipe or use the arrows and dots. Photo in a circle, or initials when there is no photo. */
function quotes(r) {
  const list = r.quotes || (r.quote ? [{ text: r.quote, by: r.quoteBy, name: r.quoteBy }] : []);
  if (!list.length) return '';
  const slides = list.map((q, i) => `<figure class="card quote" id="quote-${i + 1}" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${list.length}">
        ${q.photo ? `<img class="quote__photo" src="${esc(q.photo)}" alt="${esc(q.name || '')}" width="160" height="160" loading="lazy">` : `<span class="quote__photo quote__photo--initials" aria-hidden="true">${esc(initials(q.name || q.by))}</span>`}
        <div class="quote__body"><blockquote class="title quote__text">“${inline(q.text)}”</blockquote><figcaption class="muted">${inline(q.by)}</figcaption></div>
      </figure>`).join('');
  if (list.length === 1) return `<div class="quotes">${slides}</div>`;
  return `<div class="quotes" data-quotes aria-roledescription="carousel">
      <div class="quotes__track" tabindex="0">${slides}</div>
      <div class="quotes__nav">
        <button type="button" class="quotes__arrow" data-quotes-prev aria-label="${esc(r.prev)}">←</button>
        <span class="quotes__dots">${list.map((_, i) => `<a class="quotes__dot" href="#quote-${i + 1}" aria-label="${esc(r.quoteLabel)} ${i + 1}"${i === 0 ? ' aria-current="true"' : ''}></a>`).join('')}</span>
        <button type="button" class="quotes__arrow" data-quotes-next aria-label="${esc(r.next)}">→</button>
      </div>
    </div>`;
}

/** Square photo with a mosaic triangle in one corner. The colour rotates: sage, green, ink.
 *  Small photos use sage and green only, because a small dark triangle disappears on dark photos. */
const TRIANGLES = ['sage', 'accent', 'ink'];
function portrait(p, i, sm = false) {
  const size = sm ? 72 : 400;
  const colour = sm ? TRIANGLES[i % 2] : TRIANGLES[i % TRIANGLES.length];
  const inner = p.photo
    ? `<img src="${esc(p.photo)}" alt="" width="${size}" height="${size}" loading="lazy">`
    : `<span aria-hidden="true">${esc(initials(p.name))}</span>`;
  return `<span class="portrait portrait--${colour} portrait--${cornerOf(p.name)}${sm ? ' portrait--sm' : ''}">${inner}</span>`;
}

/** Advisor or volunteer: small square photo, name and one line, aligned at the top. */
function personLine(p, text, i) {
  return `<li class="person-line">${portrait(p, i, true)}<span class="person-line__text"><span class="person-line__name">${esc(p.name)}</span><span class="muted small">${esc(text)}</span></span></li>`;
}

/** Team member: large square photo, name, role, one line and LinkedIn. */
function member(m, lang, i) {
  const t = m[lang];
  const link = m.linkedin ? `<a class="member__link" href="${esc(m.linkedin)}" rel="noopener">LinkedIn<span class="visually-hidden">: ${esc(m.name)}</span> <span aria-hidden="true">↗</span></a>` : '';
  return `<li class="member">${portrait(m, i)}<div class="member__text"><h3 class="title title--sm">${esc(m.name)}</h3><span class="member__role">${esc(t.role)}</span><p class="muted small">${esc(t.text)}</p>${link}</div></li>`;
}

// ------------------------------------------------------------------ Home
export function home(ctx) {
  const c = ctx.page('home');
  const P = ctx.page('programmes');
  const next = upcoming(ctx)[0];
  const stats = ctx.data.people.stats.items;
  const showStats = stats.every((s) => s.value !== null && s.value !== '');
  const partners = [...ctx.data.people.affiliates, ...(ctx.data.people.sponsors || []), ...ctx.data.people.partners].filter((p) => p.confirmed);
  const fellowPosts = ctx.data.posts.posts.filter((p) => p.byline === 'fellows');
  const posts = (fellowPosts.length >= 3 ? fellowPosts : ctx.data.posts.posts).slice(0, 3);
  const W = ctx.page('writing');

  const body = `
${hero(ctx, {
  tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede,
  actions: `<div class="btn-row">${button(ctx, { label: c.hero.primary, href: ctx.href('fellowship') + (c.hero.primaryAnchor || '#notify'), size: 'lg' })}${button(ctx, { label: c.hero.secondary, href: 'discord', variant: 'secondary', size: 'lg' })}</div>`,
  aside: mosaic(),
})}
${next ? `<section class="wrap section--tight-bottom" aria-label="${esc(ctx.t.events.nextUp)}" data-next data-next-empty="hide">${upcoming(ctx).slice(0, 3).map((ev, i) => nextBar(ctx, ev, i > 0)).join('')}</section>` : ''}

${showStats ? `<section class="wrap section section--tight-bottom" aria-label="${esc(c.stats.label)}">
  <div class="stats">${stats.map((s) => `<div class="stat"><span class="stat-value">${esc(s.value)}</span><span class="muted">${esc(s[ctx.lang])}</span></div>`).join('')}</div>
</section>` : ''}

<section class="border-top" aria-labelledby="safety">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.safety.label, title: c.safety.title, id: 'safety' })}
    <div class="row">${c.safety.items.map((it) => `<div class="topline"><p class="label">${esc(it.kicker)}</p><h3 class="title">${esc(it.title)}</h3><p class="muted">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section class="band-card" aria-labelledby="paths">
  <div class="wrap section stack">
    <div class="section-head">${sectionTitle({ label: ctx.page('paths').home.label, title: ctx.page('paths').home.title, intro: ctx.page('paths').home.intro, id: 'paths' })}<a class="link-arrow" href="${ctx.href('getinvolved')}">${esc(ctx.page('paths').home.all)}</a></div>
    <div class="row">${ctx.page('paths').personas.map((p) => { const a = p.actions[0]; const h = go(ctx, a.href); return `<a class="card path" href="${esc(h)}"${linkAttrs(h)}><span class="title">${esc(p.title)}</span><span class="card__text">${esc(p.short)}</span><span class="card__cta">${esc(a.label)} →</span></a>`; }).join('')}</div>
  </div>
</section>

<section class="band-mist" aria-labelledby="why">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.why.label, title: c.why.title, id: 'why' })}
    <div class="row">${c.why.items.map((it, i) => `<div class="card"><span class="index" style="font-size: 40px; line-height: 1">${pad(i + 1)}</span><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section aria-labelledby="programmes">
  <div class="wrap section stack">
    <div class="section-head">${sectionTitle({ label: c.programmes.label, title: c.programmes.title, id: 'programmes' })}<a class="link-arrow" href="${ctx.href('programmes')}">${esc(c.programmes.all)}</a></div>
    ${programmeCards(ctx, P.items, { limit: 5 })}
  </div>
</section>

<section class="band-card" aria-labelledby="events-title">
  <div class="wrap section stack">
    <div class="section-head">${sectionTitle({ label: c.events.label, title: c.events.title, intro: c.events.note, id: 'events-title' })}<a class="link-arrow" href="${ctx.href('events')}">${esc(ctx.t.events.allEvents)}</a></div>
    ${eventList(ctx, upcoming(ctx).slice(0, 4), 'home-events', 3)}
  </div>
</section>

${photoRow(ctx, 'home', 3)}

<section aria-labelledby="writing-title">
  <div class="wrap section stack">
    <div class="section-head">${sectionTitle({ label: c.writing.label, title: c.writing.title, id: 'writing-title' })}<a class="link-arrow" href="${ctx.href('writing')}">${esc(c.writing.all)}</a></div>
    <div class="row">${posts.map((p) => `<a class="card" href="${esc(p.url)}" rel="noopener"><span class="small muted">${esc(W.kinds[p.kind])} · ${esc(dateParts(ctx.lang, p.date).full)}</span><span class="title">${esc(p.title)}</span>${byline(ctx, p) ? `<span class="small muted">${esc(byline(ctx, p))}</span>` : ''}<span class="card__cta">${esc(ctx.t.onSubstack)} →</span></a>`).join('')}</div>
  </div>
</section>

<section class="wrap section section--tight-bottom" aria-labelledby="advisors">
  <div class="stack" style="gap: 24px">
    <div class="section-head">${sectionTitle({ label: ctx.page('paths').advisors.label, title: ctx.page('paths').advisors.title, id: 'advisors' })}<a class="link-arrow" href="${ctx.href('about')}#team">${esc(ctx.page('paths').advisors.link)}</a></div>
    <ul class="people-grid">${ctx.data.people.advisors.map((a, i) => personLine(a, a[ctx.lang], i)).join('')}</ul>
  </div>
</section>

${partners.length ? `<section class="wrap section--tight-bottom" aria-label="${esc(c.network.label)}">
  <p class="label" style="color: var(--muted)">${esc(c.network.label)}</p>
  <ul class="partner-grid" style="--cols: ${Math.ceil(partners.length / 2)}">${partners.map(partnerItem).join('')}</ul>
</section>` : ''}

<section class="wrap section">${newsletterPanel(ctx)}</section>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Programmes
export function programmes(ctx) {
  const c = ctx.page('programmes');
  const body = `
${hero(ctx, { tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede })}
<section class="wrap section--tight-bottom" aria-label="${esc(c.hero.tag)}">${programmeCards(ctx, c.items)}</section>
<section class="band-mist" aria-labelledby="ladder">
  <div class="wrap section stack">${sectionTitle({ label: c.ladder.label, title: c.ladder.title, intro: c.ladder.text, id: 'ladder' })}
  <div>${button(ctx, { label: ctx.page('about').docs.items[0].title, href: 'vision', variant: 'secondary' })}</div></div>
</section>
<section class="wrap section">${newsletterPanel(ctx)}</section>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Fellowship
export function fellowship(ctx) {
  const c = ctx.page('fellowship');
  const byUrl = new Map(ctx.data.posts.posts.map((p) => [p.url, p]));
  // Posts shown under the reflections: the list in fellowship.json, or else every fellowship reflection, oldest first.
  const posts = c.reflections.posts ? c.reflections.posts.map((u) => byUrl.get(u)).filter(Boolean) : ctx.data.posts.posts.filter((p) => p.kind === 'reflection').slice().reverse();
  const kinds = ctx.page('writing').kinds;
  const facts = `<div class="facts"><p class="label" style="padding-bottom: 14px; color: var(--sage)">${esc(c.facts.label)}</p><dl>${c.facts.items.map(([k, v]) => `<div class="facts__row"><dt>${esc(k)}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl></div>`;
  const body = `
${hero(ctx, {
  top: true, tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede,
  actions: `${tag(c.hero.status, { status: true })}<div class="btn-row">${button(ctx, { label: c.hero.primary, href: c.hero.primaryHref || '#notify', size: 'lg' })}${button(ctx, { label: c.hero.secondary, href: '#reflections', variant: 'secondary', size: 'lg' })}</div>`,
  aside: facts,
})}

${c.tracks ? `<section id="tracks" aria-labelledby="tracks-title">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.tracks.label, title: c.tracks.title, intro: c.tracks.intro, id: 'tracks-title' })}
    <div class="row row--wide">${c.tracks.items.map((it) => `<div class="card card--mist" style="padding: 32px; gap: 16px"><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p><ul class="stack small" style="gap: 8px">${(it.points || []).map((x) => `<li>${inline(x)}</li>`).join('')}</ul><div class="btn-row">${button(ctx, { label: it.cta, href: it.href })}</div></div>`).join('')}</div>
    ${c.tracks.note ? `<p class="small muted">${inline(c.tracks.note)}</p>` : ''}
  </div>
</section>` : ''}

<section class="band-mist" aria-labelledby="explore">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.weeks.label, title: c.weeks.title, intro: c.weeks.intro, id: 'explore' })}
    <ol class="row" style="list-style: none; padding: 0; gap: 16px">${c.weeks.items.map((w, i) => `<li class="week${w.guest ? ' week--guest' : ''}"><span class="index">${pad(i + 1)}</span><h3 class="title">${esc(w.title)}</h3><p class="card__text">${esc(w.text)}</p>${w.guest ? `<span class="tag tag--status tag--small">${esc(c.weeks.guest)}</span>` : ''}</li>`).join('')}</ol>
    <p class="small muted">${inline(c.weeks.note)}</p>
  </div>
</section>

<section class="wrap section section--tight-bottom stack" aria-labelledby="audiences" style="gap: 28px">
  ${sectionTitle({ label: c.audiences.label, title: c.audiences.title, id: 'audiences' })}
  <div class="row row--wide">${c.audiences.items.map((it) => `<div class="card card--mist" style="padding: 32px"><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p></div>`).join('')}</div>
  ${c.audiences.outreach ? `<p class="muted small">${esc(c.audiences.outreach)}</p>` : ''}
</section>
<section class="wrap section--tight-bottom" aria-label="${esc(c.who.label)}">
  <div class="row row--wide">
    <div class="card" style="padding: 36px; gap: 18px"><p class="label">${esc(c.who.label)}</p><h2 class="display-m">${esc(c.who.title)}</h2><ul class="stack" style="gap: 8px">${c.who.items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul></div>
    <div class="card card--mist" style="padding: 36px; gap: 18px"><p class="label">${esc(c.know.label)}</p><h2 class="display-m">${esc(c.know.title)}</h2><ul class="stack" style="gap: 8px">${c.know.items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul></div>
  </div>
</section>

${photoRow(ctx, 'fellowship')}

<section class="border-top" aria-labelledby="after">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.after.label, title: c.after.title, id: 'after' })}
    <div class="row row--narrow" style="gap: 28px">${c.after.items.map((it) => `<div class="topline"><h3 class="title title--sm">${esc(it.title)}</h3><p class="muted">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section id="reflections" class="band-mist" aria-labelledby="fellows">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.reflections.label, title: c.reflections.title, id: 'fellows' })}
    <div class="row">${posts.map((p) => `<a class="card" href="${esc(p.url)}" rel="noopener"><span class="small muted">${esc(p.kind === 'reflection' ? c.reflections.series : kinds[p.kind] || '')} · ${esc(dateParts(ctx.lang, p.date).full)}</span><span class="title">${esc(p.title)}</span>${byline(ctx, p) ? `<span class="small muted">${esc(byline(ctx, p))}</span>` : ''}<span class="card__cta">${esc(ctx.t.onSubstack)} →</span></a>`).join('')}</div>
    ${quotes(c.reflections)}
  </div>
</section>

<section aria-labelledby="faq">
  <div class="wrap section row" style="gap: 48px">
    <div style="flex: 1 1 300px">${sectionTitle({ label: c.faq.label, title: c.faq.title, id: 'faq' })}</div>
    <div class="faq" style="flex: 2 1 560px">${c.faq.items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${inline(a)}</p></details>`).join('')}</div>
  </div>
</section>

<section id="notify" class="wrap section--tight-bottom">${panel({ label: c.cta.label, title: c.cta.title, text: c.cta.text, right: subscribeForm(ctx, c.cta.button) })}</section>
<div style="height: var(--space-14)"></div>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Events
export function events(ctx) {
  const c = ctx.page('events');
  const up = upcoming(ctx);
  const cats = ctx.t.events.categories;
  const t = ctx.t.events;
  // Hero: a carousel with every event, oldest first. It opens on the next event (see SCRIPT in layout.mjs).
  const all = [...ctx.data.events.events].sort((a, b) => eventEnd(a) - eventEnd(b));
  const nextIndex = all.findIndex((ev) => eventEnd(ev) > ctx.now);
  const slide = (ev, i) => {
    const p = dateParts(ctx.lang, ev.date);
    const h = resolveHref(ctx, ev.url);
    const state = eventEnd(ev) <= ctx.now ? 'past' : i === nextIndex ? 'next' : 'later';
    return `<div class="ev-slide" data-slide data-state="${state}" data-end="${eventEnd(ev)}" role="group" aria-roledescription="slide">
      <span class="label"><span data-when="next">${esc(t.nextUp)}</span><span data-when="later">${esc(t.later)}</span><span data-when="past">${esc(t.pastEvent)}</span></span>
      <span style="display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap"><span class="next-card__day">${p.day}</span><span class="next-card__when">${esc(p.month)} · ${esc(p.weekday)} ${esc(ev.time || untilText(ctx, ev))}</span></span>
      <h2 class="next-card__title">${esc(ev[ctx.lang].title)}</h2>
      <p class="next-card__text">${esc(ev[ctx.lang].summary)} ${esc(venueOf(ctx, ev))}</p>
      <a class="btn btn--on-ink ev-slide__cta" href="${esc(h)}"${linkAttrs(h)}>${esc(t.attend)} →<span class="visually-hidden">: ${esc(ev[ctx.lang].title)}</span></a>
    </div>`;
  };
  const nextCard = all.length ? `<div class="ev-carousel" data-carousel>
    <div class="ev-carousel__track" data-track tabindex="0" role="region" aria-roledescription="carousel" aria-label="${esc(ctx.t.events.allEvents)}">${all.map(slide).join('')}</div>
    <div class="ev-carousel__nav" data-nav hidden>
      <span class="ev-carousel__count" data-count aria-hidden="true"></span>
      <button class="ev-carousel__btn" type="button" data-step="-1" aria-label="${esc(t.prevEvent)}">←</button>
      <button class="ev-carousel__btn" type="button" data-step="1" aria-label="${esc(t.nextEvent)}">→</button>
    </div>
  </div>` : '';
  const pastList = allByDateDesc(ctx); // all events; the ones that have not ended yet stay hidden
  const anyPast = pastList.some((ev) => eventEnd(ev) <= ctx.now);
  const body = `
${hero(ctx, {
  tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede,
  actions: `<div class="btn-row">${button(ctx, { label: c.hero.primary, href: 'calendar', size: 'lg' })}${button(ctx, { label: c.hero.secondary, href: 'discord', variant: 'secondary', size: 'lg' })}</div>`,
  aside: nextCard,
})}

<section class="band-card" aria-labelledby="upcoming">
  <div class="wrap section stack" style="gap: 28px">
    <div class="section-head">
      ${sectionTitle({ label: c.upcoming.label, title: c.upcoming.title, id: 'upcoming' })}
      <div class="filters" role="group" aria-label="${esc(c.upcoming.filter)}" data-filter-for="event-list past-list" hidden>
        ${['all', 'screening', 'discussion', 'lecture', 'other'].map((k, i) => `<button class="filter" type="button" data-filter="${k}" aria-pressed="${i === 0}">${esc(cats[k])}</button>`).join('')}
      </div>
    </div>
    ${eventList(ctx, up, 'event-list')}
    ${pastList.length ? `<div id="past-list" class="past-list" data-past${anyPast ? '' : ' hidden'}>
      <h3 class="label">${esc(c.past.label)}</h3>
      <div>${pastList.map((ev) => eventRow(ctx, ev, eventEnd(ev) > ctx.now, true)).join('')}</div>
    </div>` : ''}
  </div>
</section>

<section class="band-mist" aria-labelledby="formats">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.formats.label, title: c.formats.title, intro: c.formats.intro, id: 'formats' })}
    <div class="row row--wide">${ctx.data.events.formats.map((f) => `<div class="card"><span class="tag tag--small">${esc(cats[f.category])}</span><h3 class="title">${esc(f[ctx.lang].title)}</h3><p class="card__text">${esc(f[ctx.lang].text)}</p></div>`).join('')}</div>
  </div>
</section>

${photoRow(ctx, 'events')}

<section class="wrap section">
  <div class="card" style="flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; padding: 36px">
    <div class="stack" style="gap: 8px; max-width: 640px"><h2 class="display-m">${esc(c.suggest.title)}</h2><p class="muted">${esc(c.suggest.text)}</p></div>
    ${button(ctx, { label: c.suggest.button, href: mailto(ctx, 'Events') })}
  </div>
</section>

<section class="wrap section--tight-bottom">${newsletterPanel(ctx)}</section>
<div style="height: var(--space-14)"></div>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Resources
export function resources(ctx) {
  const c = ctx.page('resources');
  const R = ctx.data.resources;
  const body = `
${hero(ctx, { tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede })}
<section class="wrap section--tight-bottom" aria-label="${esc(c.filter)}">
  <div class="filters" role="group" aria-label="${esc(c.filter)}" data-filter-for="resource-list" hidden>
    <button class="filter" type="button" data-filter="all" aria-pressed="true">${esc(c.all)} (${R.items.length})</button>
    ${R.categories.map((cat) => `<button class="filter" type="button" data-filter="${esc(cat.id)}" aria-pressed="false">${esc(cat[ctx.lang].title)} (${R.items.filter((i) => i.category === cat.id).length})</button>`).join('')}
  </div>
</section>
<div id="resource-list">
${R.categories.map((cat, ci) => `<section class="${ci % 2 ? 'band-mist' : ''}" data-group aria-labelledby="cat-${esc(cat.id)}">
  <div class="wrap section stack" style="padding-top: 64px; padding-bottom: 64px">
    ${sectionTitle({ label: pad(ci + 1), title: cat[ctx.lang].title, intro: cat[ctx.lang].text, id: 'cat-' + cat.id })}
    <div class="row row--wide">${R.items.filter((i) => i.category === cat.id).map((it) => `<a class="card resource" href="${esc(it.url)}" rel="noopener" data-category="${esc(cat.id)}"><span class="resource__source">${esc(it.source)}</span><span class="title">${esc(it[ctx.lang].title)}</span><span class="card__text">${esc(it[ctx.lang].text)}</span></a>`).join('')}</div>
  </div>
</section>`).join('\n')}
</div>
<section class="wrap section">
  <div class="card" style="flex-direction: row; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; padding: 36px">
    <div class="stack" style="gap: 8px; max-width: 640px"><h2 class="display-m">${esc(c.suggest.title)}</h2><p class="muted">${esc(c.suggest.text)}</p></div>
    ${button(ctx, { label: c.suggest.button, href: mailto(ctx, 'Resource') })}
  </div>
</section>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Writing
export function writing(ctx) {
  const c = ctx.page('writing');
  const A = ctx.page('about');
  const body = `
${hero(ctx, {
  tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede,
  actions: `<div class="btn-row">${button(ctx, { label: c.hero.primary, href: 'substackSubscribe', size: 'lg' })}${button(ctx, { label: c.hero.secondary, href: mailto(ctx, 'Writing'), variant: 'secondary', size: 'lg' })}</div>`,
})}
<section class="band-card" aria-label="${esc(c.hero.tag)}">
  <div class="wrap section">
    ${ctx.data.posts.posts.map((p) => `<a class="post" href="${esc(p.url)}" rel="noopener"><span class="post__date">${esc(dateParts(ctx.lang, p.date).full)}</span><span class="post__body"><span class="title">${esc(p.title)}</span><span class="post__kind">${esc(c.kinds[p.kind])}${byline(ctx, p) ? ` · ${esc(byline(ctx, p))}` : ''}</span></span></a>`).join('')}
    <p style="padding-top: 24px"><a class="link-arrow" href="${esc(ctx.site.links.substack)}/archive" rel="noopener">${esc(ctx.t.onSubstack)}</a></p>
  </div>
</section>
<section aria-labelledby="docs">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.docs.label, title: c.docs.title, id: 'docs' })}
    <div>${A.docs.items.slice(0, 2).map((d, i) => { const h = resolveHref(ctx, d.href); return `<a class="doc" href="${esc(h)}"${linkAttrs(h)}><span class="index">${pad(i + 1)}</span><span class="title doc__title">${esc(d.title)}</span><span class="doc__text">${esc(d.text)}</span><span aria-hidden="true" class="index">→</span></a>`; }).join('')}</div>
  </div>
</section>
<section class="wrap section--tight-bottom">${newsletterPanel(ctx)}</section>
<div style="height: var(--space-14)"></div>
`;
  return { title: c.title, description: c.description, body };
}

/** Talent pipeline as a staircase of mosaic tiles: level n is a column of n + 1 tiles.
 *  On the focus levels, a green triangle sits on the step: the ramp LAISH builds to the next level. */
function climb(n, focus, focusLabel) {
  let tiles = '';
  for (let c = 0; c < n; c++) {
    for (let k = 0; k <= c; k++) {
      const tread = k === c;
      const colour = c < focus ? 'ink' : tread ? 'sage' : 'mist';
      tiles += `<span class="tile tile--${colour}" data-level="${c}" style="grid-area: ${n - k} / ${c + 1}"></span>`;
    }
    if (c < focus) tiles += `<span class="tile tile--accent tile--br climb__ramp" data-level="${c}" style="grid-area: ${n - c - 1} / ${c + 1}"></span>`;
    // Invisible area over the whole column (gaps and number included), so pointing anywhere in it selects the level.
    tiles += `<span class="climb__hit" data-level="${c}" style="grid-area: 1 / ${c + 1} / ${n + 2} / ${c + 2}"></span>`;
  }
  const axis = Array.from({ length: n }, (_, i) => `<span class="climb__n" data-level="${i}" style="grid-area: ${n + 1} / ${i + 1}">${i}</span>`).join('');
  return `<div class="climb" aria-hidden="true">${tiles}${axis}<span class="climb__focus" style="grid-area: ${n + 2} / 1 / ${n + 3} / ${focus + 1}">${esc(focusLabel)}</span></div>`;
}

/** Icon for each plan in "What is next", in order: courses, hackathons, political outreach, a permanent home. */
const PLAN_ICONS = ['courses', 'hackathon', 'politics', 'home'];

/** Icon for each document on About, by the page it links to. */
const DOC_ICONS = { vision: 'vision', whitepaper: 'paper', conduct: 'conduct' };

/** Theory of change icons, drawn with the home mosaic tiles on a grid of 3 rows. Each cell: "colour" or "colour corner". */
const GLYPHS = [
  // 1. We educate: an open book with a light above it (4 columns)
  ['', 'accent br', 'accent bl', '', 'ink', 'ink bl', 'ink br', 'ink', 'ink', 'ink', 'ink', 'ink'],
  // 2. Talent grows: the ramp from the talent pipeline
  ['', 'accent br', 'ink', 'accent br', 'ink', 'ink', 'ink', 'ink', 'ink'],
  // 3. A community forms: different people in a circle
  ['accent br', 'ink', 'sage bl', 'sage', '', 'accent', 'ink tr', 'accent', 'sage tl'],
  // 4. The world is safer: a shield
  ['ink', 'ink', 'ink', 'ink', 'accent', 'ink', 'ink tr', 'ink', 'ink tl'],
];
function glyph(i) {
  const cells = GLYPHS[i % GLYPHS.length].map((cell) => {
    if (!cell) return '<span></span>';
    const [colour, corner] = cell.split(' ');
    return `<span class="tile tile--${colour}${corner ? ' tile--' + corner : ''}"></span>`;
  }).join('');
  const cols = GLYPHS[i % GLYPHS.length].length / 3;
  return `<span class="glyph" style="--cols: ${cols}" aria-hidden="true">${cells}</span>`;
}

// ------------------------------------------------------------------ About
export function about(ctx) {
  const c = ctx.page('about');
  const P = ctx.data.people;
  const confirmedPartners = P.partners.filter((p) => p.confirmed);
  const confirmedSponsors = (P.sponsors || []).filter((p) => p.confirmed);
  const body = `
${hero(ctx, {
  tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede,
  actions: `<div class="btn-row">${button(ctx, { label: c.hero.primary, href: '#team', size: 'lg' })}${button(ctx, { label: c.hero.secondary, href: 'vision', variant: 'secondary', size: 'lg' })}</div>`,
  aside: photosFor(ctx, 'about')[0] ? `<figure class="photo photo--img" style="min-height: 420px"><img src="${esc(photosFor(ctx, 'about')[0].src)}" alt="${esc(photosFor(ctx, 'about')[0][ctx.lang] || '')}"></figure>` : mosaic(),
})}

<section class="band-mist" aria-labelledby="mission">
  <div class="wrap section row" style="gap: 56px">
    <div class="stack" style="flex: 1 1 480px; gap: 18px">
      <p class="label">${esc(c.mission.label)}</p>
      <h2 class="display-l" id="mission">${esc(c.mission.title)}</h2>
      ${c.mission.paras.map((p) => `<p class="muted">${inline(p)}</p>`).join('')}
    </div>
    <div style="flex: 1 1 420px">
      <p class="label" style="padding-bottom: 10px">${esc(c.mission.whyLabel)}</p>
      ${c.mission.why.map((w, i) => `<div class="numbered"><span class="index">${pad(i + 1)}</span><div><h3 class="title title--sm">${esc(w.title)}</h3><p class="muted">${esc(w.text)}</p></div></div>`).join('')}
    </div>
  </div>
</section>

<section aria-labelledby="change">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.change.label, title: c.change.title, id: 'change' })}
    <ol class="row row--narrow" style="list-style: none; padding: 0">${c.change.items.map((it, i) => `<li class="card change-card"><span class="change-card__top">${glyph(i)}<span class="index">${pad(i + 1)}</span></span><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p></li>`).join('')}</ol>
  </div>
</section>

<section aria-labelledby="pipeline">
  <div class="wrap section stack" style="padding-top: 0">
    ${sectionTitle({ label: c.pipeline.label, title: c.pipeline.title, intro: c.pipeline.intro, note: c.pipeline.source, id: 'pipeline' })}
    <div class="climb-wrap">
      ${climb(c.pipeline.levels.length, 3, 'LAISH')}
      <ol class="levels">${c.pipeline.levels.map(([t, d], i) => `<li class="levels__item${i <= 2 ? ' levels__item--focus' : ''}" data-level="${i}" style="--row: ${c.pipeline.levels.length - i}"><span class="levels__row"><span class="levels__num">${i}</span><span class="levels__text"><span class="levels__name">${esc(t)}</span><span class="muted small">${esc(d)}</span></span></span>${i <= 2 ? `<span class="visually-hidden">(${esc(c.pipeline.focus)})</span>` : ''}</li>`).join('')}</ol>
    </div>
  </div>
</section>

<section class="border-top" aria-labelledby="do">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.do.label, title: c.do.title, id: 'do' })}
    <ul class="do-grid">${c.do.items.map((it) => `<li class="do-item"><span class="do-item__icon">${icon(it.icon)}</span><span class="do-item__text"><h3 class="title title--sm">${esc(it.title)}</h3><p class="muted">${esc(it.text)}</p></span></li>`).join('')}</ul>
  </div>
</section>

<section id="team" class="band-card" aria-labelledby="team-title">
  <div class="wrap section stack" style="gap: 48px">
    ${sectionTitle({ label: c.team.label, title: c.team.title, id: 'team-title' })}
    <ul class="team-grid">${P.team.map((m, i) => member(m, ctx.lang, i)).join('')}</ul>
    <div class="people-group">
      <h3 class="label">${esc(c.team.advisors)}</h3>
      <ul class="people-grid">${P.advisors.map((a, i) => personLine(a, a[ctx.lang], i)).join('')}</ul>
    </div>
    <div class="people-group">
      <h3 class="label">${esc(c.team.volunteers)}</h3>
      <ul class="people-grid">${P.volunteers.map((v, i) => personLine(v, v[ctx.lang], i)).join('')}</ul>
    </div>
  </div>
</section>

<section aria-labelledby="network">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.network.label, title: c.network.title, intro: c.network.text, id: 'network' })}
    <ul class="logo-wall">${[
      ...P.affiliates.filter((a) => a.confirmed).map((o) => logoCell(o)),
      ...confirmedPartners.map((o) => logoCell(o, c.network.partners)),
      ...confirmedSponsors.map((o) => logoCell(o, c.network.sponsors, true)),
    ].join('')}</ul>
  </div>
</section>

<section class="band-mist" aria-labelledby="next">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.next.label, title: c.next.title, id: 'next' })}
    <div class="room" data-grow>
      <ul class="plan">
        <li class="plan__seed"><span class="plan__crow">${crow()}</span><span class="plan__today">${esc(c.next.today)}</span></li>
        ${c.next.items.map((it, i) => `<li class="plan__room plan__room--${'abcd'[i]}" style="--i: ${i}"><span class="plan__icon">${icon(PLAN_ICONS[i])}</span><div class="plan__head"><h3 class="plan__title">${esc(it.title)}</h3><span class="plan__n">${pad(i + 1)}</span></div><p class="plan__text">${esc(it.text)}</p></li>`).join('')}
        <li class="plan__lot plan__lot--1" aria-hidden="true"></li><li class="plan__lot plan__lot--2" aria-hidden="true"></li><li class="plan__lot plan__lot--3" aria-hidden="true"></li>
      </ul>
    </div>
  </div>
</section>

<section aria-labelledby="docs">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.docs.label, title: c.docs.title, id: 'docs' })}
    <ul class="sheets">${c.docs.items.map((d, i) => { const h = resolveHref(ctx, d.href); return `<li style="--i: ${i}"><a class="sheet" href="${esc(h)}"${linkAttrs(h)}><span class="sheet__n">${pad(i + 1)}</span>${icon(DOC_ICONS[d.href] || 'paper')}<span class="title sheet__title">${esc(d.title)}</span><span class="sheet__text">${esc(d.text)}</span><span class="sheet__read">${esc(c.docs.read)} <span aria-hidden="true">→</span></span></a></li>`; }).join('')}</ul>
  </div>
</section>

<section class="wrap section--tight-bottom">${panel({ label: c.cta.label, title: c.cta.title, text: c.cta.text, right: `<a class="btn btn--on-ink btn--lg" href="${ctx.href('contact')}">${esc(c.cta.button)}</a>` })}</section>
<div style="height: var(--space-14)"></div>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Contact
export function contact(ctx) {
  const c = ctx.page('contact');
  const L = ctx.site.links;
  const body = `
${hero(ctx, { tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede })}
<section class="wrap section--tight-bottom" aria-labelledby="topics">
  <div class="stack" style="gap: 24px">
    <div class="section-title"><h2 class="label" id="topics">${esc(c.topicsLabel)}</h2><p class="muted small">${esc(c.topicsHint)}</p></div>
    <div class="row">${c.topics.map((tp) => `<a class="card topic" href="${esc(mailto(ctx, tp.subject))}"><span class="title">${esc(tp.title)}</span><span class="card__text">${esc(tp.text)}</span><span class="card__cta">${esc(ctx.site.email)} →</span></a>`).join('')}</div>
    <div class="copybox">
      <span class="muted small">${esc(c.direct)}</span>
      <a class="copybox__email" href="mailto:${esc(ctx.site.email)}">${esc(ctx.site.email)}</a>
      <button class="btn btn--secondary" type="button" data-copy="${esc(ctx.site.email)}" data-copied="${esc(ctx.t.copied)}" hidden>${esc(ctx.t.copy)}</button>
    </div>
    <div class="names" style="padding-top: 8px"><span class="muted small" style="font-weight: 600">${esc(c.social)}</span>
      <a href="${esc(L.discord)}" rel="noopener">Discord</a><a href="${esc(L.instagram)}" rel="noopener">Instagram</a><a href="${esc(L.linkedin)}" rel="noopener">LinkedIn</a><a href="${esc(L.substack)}" rel="noopener">Substack</a>
    </div>
    <p class="muted small">${esc(c.independent)}</p>
  </div>
</section>
<section class="border-top" aria-labelledby="faq">
  <div class="wrap section row" style="gap: 48px">
    <div style="flex: 1 1 300px">${sectionTitle({ label: c.faq.label, title: c.faq.title, id: 'faq' })}</div>
    <div class="faq" style="flex: 2 1 560px">${c.faq.items.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${inline(a)}</p></details>`).join('')}</div>
  </div>
</section>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Long text pages
function docPage(ctx, { label, title, md, extra = '' }) {
  return `
<section class="wrap hero" style="padding-bottom: 24px">
  <div class="hero__text"><p class="label">${esc(label)}</p><h1 class="display-xl">${esc(title)}</h1></div>
</section>
<section class="wrap" style="padding-bottom: 96px">
  <div class="prose">${markdown(md)}</div>
  ${extra}
</section>`;
}

export function vision(ctx) {
  const L = ctx.page('legal');
  return { title: `${L.visionTitle} · LAISH`, description: ctx.page('about').docs.items[0].text, body: docPage(ctx, { label: L.visionLabel, title: L.visionTitle, md: ctx.doc('vision') }) };
}

export function conduct(ctx) {
  const L = ctx.page('legal');
  const extra = `<div class="copybox" style="max-width: 760px; margin-top: 24px"><span class="title" style="flex: 1 1 260px">${esc(L.report)}</span>${button(ctx, { label: L.reportButton, href: mailto(ctx, 'Code of conduct') })}</div>`;
  return { title: `${L.conductTitle} · LAISH`, description: ctx.page('about').docs.items[2].text, body: docPage(ctx, { label: L.conductLabel, title: L.conductTitle, md: ctx.doc('code-of-conduct'), extra }) };
}

export function privacy(ctx) {
  const L = ctx.page('legal');
  return { title: `${L.privacyTitle} · LAISH`, description: L.privacyTitle, body: docPage(ctx, { label: L.privacyLabel, title: L.privacyTitle, md: ctx.doc('privacy') }) };
}

export function notFound(ctx) {
  const c = ctx.page('notfound');
  const body = `<section class="wrap hero">
    <div class="hero__text"><p class="label">404</p><h1 class="display-xl">${esc(c.heading)}</h1><p class="lede">${esc(c.text)}</p>
    <div class="btn-row">${button(ctx, { label: c.home, href: ctx.href('home'), size: 'lg' })}</div></div>
    <div class="hero__aside">${mosaic()}</div>
  </section>`;
  return { title: c.title, description: c.text, body };
}

// ------------------------------------------------------------------ White paper
export function whitepaper(ctx) {
  const c = ctx.page('whitepaper');
  const S = [
    ['overview', c.overview.title], ['significance', c.significance.title], ['strategy', c.strategy.title],
    ['target', c.target.title], ['theory', c.theory.title], ['involved', c.involved.title],
  ];
  const facts = `<div class="facts"><p class="label" style="padding-bottom: 14px; color: var(--sage)">${esc(c.facts.label)}</p><dl>${c.facts.items.map(([k, v]) => `<div class="facts__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`;
  const head = (id, i) => `<p class="label">${pad(i + 1)}</p><h2 class="display-l" id="${id}">${esc(S[i][1])}</h2>`;
  const paras = (list) => list.map((p) => `<p>${inline(p)}</p>`).join('');
  const original = resolveHref(ctx, 'whitePaper');
  const body = `
${hero(ctx, { top: true, tagText: c.tag, title: c.heading, lede: '', aside: facts,
  actions: `<nav class="toc" aria-label="${esc(c.toc)}"><p class="label" style="color: var(--muted); width: 100%">${esc(c.toc)}</p>${S.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</nav>` })}

<section class="band-card" aria-labelledby="overview">
  <div class="wrap section stack" style="gap: 20px">${head('overview', 0)}<div class="wp-lede">${paras(c.overview.paras)}</div></div>
</section>

<section aria-labelledby="significance">
  <div class="wrap section stack" style="gap: 20px">${head('significance', 1)}<div class="wp-prose">${paras(c.significance.paras)}</div></div>
</section>

<section class="band-mist" aria-labelledby="strategy">
  <div class="wrap section stack" style="gap: 28px">${head('strategy', 2)}
    <div class="row row--wide">${c.strategy.items.map((it) => `<div class="card" style="padding: 32px"><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section aria-labelledby="target">
  <div class="wrap section stack" style="gap: 20px">${head('target', 3)}<div class="wp-prose">${paras(c.target.paras)}</div></div>
</section>

<section class="border-top" aria-labelledby="theory">
  <div class="wrap section stack" style="gap: 28px">${head('theory', 4)}
    <ol class="row row--narrow" style="list-style: none; padding: 0">${c.theory.steps.map((s, i) => `<li class="card${i === 3 ? ' card--ink' : ''}"><span class="index" style="font-size: 32px; line-height: 1">${i + 1}</span><p class="${i === 3 ? '' : 'card__text'}" style="font-size: 17px">${esc(s)}</p></li>`).join('')}</ol>
  </div>
</section>

<section class="wrap section--tight-bottom" aria-labelledby="involved">
  <div class="panel" style="align-items: center">
    <div class="panel__text"><p class="label">${pad(6)}</p><h2 class="display-l" id="involved">${esc(c.involved.title)}</h2>${paras(c.involved.paras)}</div>
    <div class="btn-row" style="flex: 0 1 auto">
      <a class="btn btn--on-ink" href="${ctx.href('fellowship')}">${esc(c.involved.buttons.fellowship)}</a>
      <a class="btn btn--outline" style="color: var(--on-ink); border-color: var(--on-ink)" href="${esc(ctx.site.links.substackSubscribe)}" rel="noopener">${esc(c.involved.buttons.newsletter)}</a>
      <a class="btn btn--outline" style="color: var(--on-ink); border-color: var(--on-ink)" href="${esc(mailto(ctx, 'Getting involved'))}">${esc(c.involved.buttons.contact)}</a>
    </div>
  </div>
</section>

<section class="wrap section" aria-label="${esc(c.original.title)}">
  <a class="doc" href="${esc(original)}"${linkAttrs(original)}>
    <span class="label" style="width: 80px">${esc(c.original.label)}</span>
    <span class="title doc__title">${esc(c.original.title)}</span>
    <span class="doc__text">${esc(c.original.text)}</span>
    <span aria-hidden="true" class="index">↗</span>
  </a>
</section>
`;
  return { title: c.title, description: c.description, body };
}

// ------------------------------------------------------------------ Get involved
export function getInvolved(ctx) {
  const c = ctx.page('paths');
  const action = (a, i) => {
    const h = go(ctx, a.href);
    return `<a class="path-action${i === 0 ? ' path-action--main' : ''}" href="${esc(h)}"${linkAttrs(h)}>${esc(a.label)}<span aria-hidden="true">→</span></a>`;
  };
  const body = `
${hero(ctx, { tagText: c.page.tag, title: c.page.heading, lede: c.page.lede,
  actions: `<nav class="toc" aria-label="${esc(c.page.toc)}">${c.personas.map((p) => `<a href="#${p.id}">${esc(p.title)}</a>`).join('')}</nav>`,
  aside: mosaic() })}

${c.personas.map((p, i) => `<section class="${i % 2 ? 'band-mist' : 'band-card'}" aria-labelledby="${p.id}">
  <div class="wrap section row" style="gap: 32px 56px; padding-top: 64px; padding-bottom: 64px">
    <div class="stack" style="flex: 1 1 420px; gap: 14px">
      <p class="label">${pad(i + 1)}</p>
      <h2 class="display-m" id="${p.id}">${esc(p.title)}</h2>
      <p class="muted" style="font-size: 18px; max-width: 560px">${esc(p.text)}</p>
    </div>
    <div class="path-actions" style="flex: 1 1 380px">${p.actions.map(action).join('')}</div>
  </div>
</section>`).join('\n')}

<section aria-labelledby="volunteer">
  <div class="wrap section stack">
    ${sectionTitle({ label: c.volunteer.label, title: c.volunteer.title, intro: c.volunteer.text, id: 'volunteer' })}
    <div class="row row--narrow">${c.volunteer.roles.map((r) => `<div class="card"><h3 class="title">${esc(r.title)}</h3><p class="card__text">${esc(r.text)}</p></div>`).join('')}</div>
    <p class="small muted">${inline(c.volunteer.note)}</p>
    <div>${button(ctx, { label: c.volunteer.button, href: mailto(ctx, 'Volunteering') })}</div>
  </div>
</section>

<section class="wrap section--tight-bottom" aria-labelledby="elsewhere">
  ${panel({ label: 'Portugal', title: c.elsewhere.title, text: c.elsewhere.text, right: `<div class="btn-row"><a class="btn btn--on-ink" href="${esc(ctx.site.links.discord)}" rel="noopener">${esc(c.elsewhere.discord)}</a><a class="btn btn--outline" style="color: var(--on-ink); border-color: var(--on-ink)" href="${esc(mailto(ctx, 'Start a group'))}">${esc(c.elsewhere.group)}</a></div>` }).replace('<h2 class="display-l">', '<h2 class="display-l" id="elsewhere">')}
</section>

<section class="wrap section">
  <p class="title" style="text-align: center">${esc(c.questions.text)} <a href="${ctx.href('contact')}">${esc(c.questions.link)} →</a></p>
</section>
`;
  return { title: c.page.title, description: c.page.description, body };
}

// ------------------------------------------------------------------ Strategic Program (research pods)
export function strategic(ctx) {
  const c = ctx.page('strategic');
  const facts = `<div class="facts"><p class="label" style="padding-bottom: 14px; color: var(--sage)">${esc(c.facts.label)}</p><dl>${c.facts.items.map(([k, v]) => `<div class="facts__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`;
  const form = resolveHref(ctx, 'contributorForm');
  let n = 0;
  const pod = (p) => `<div class="card" style="padding: 32px">
      <span class="index small">${pad(++n)}</span>
      <h4 class="title">${esc(p.title)}</h4>
      <dl class="stack" style="gap: 12px; margin: 0">
        <div><dt class="label">${esc(c.pods.problem)}</dt><dd class="card__text" style="margin: 4px 0 0">${esc(p.problem)}</dd></div>
        <div><dt class="label">${esc(c.pods.mission)}</dt><dd class="card__text" style="margin: 4px 0 0">${esc(p.mission)}</dd></div>
        <div><dt class="label">${esc(c.pods.output)}</dt><dd style="margin: 4px 0 0; font-weight: 600">${esc(p.output)}</dd></div>
      </dl>
    </div>`;
  const body = `
${hero(ctx, { top: true, tagText: c.hero.tag, title: c.hero.title, lede: c.hero.lede, aside: facts,
  actions: `<div class="btn-row"><a class="btn btn--primary btn--lg" href="${esc(form)}"${linkAttrs(form)}>${esc(c.hero.primary)}</a>${button(ctx, { label: c.hero.secondary, href: '#pods', variant: 'secondary', size: 'lg' })}</div>` })}

<section class="band-card" aria-labelledby="why">
  <div class="wrap section stack" style="gap: 28px">${sectionTitle({ label: c.why.label, title: c.why.title, intro: c.why.intro, id: 'why' })}
    <div class="row row--wide">${c.why.items.map((it) => `<div class="card card--mist" style="padding: 32px"><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section aria-labelledby="pods">
  <div class="wrap section stack" style="gap: 40px">${sectionTitle({ label: c.pods.label, title: c.pods.title, intro: c.pods.intro, id: 'pods' })}
    ${c.pods.pillars.map((pl) => `<div class="stack" style="gap: 20px">
      <div class="stack" style="gap: 8px"><h3 class="display-m">${esc(pl.title)}</h3><p class="muted" style="font-size: 18px; max-width: 760px">${esc(pl.text)}</p></div>
      <div class="row row--wide">${pl.pods.map(pod).join('')}</div>
    </div>`).join('')}
  </div>
</section>

<section class="band-mist" aria-labelledby="how">
  <div class="wrap section stack" style="gap: 28px">${sectionTitle({ label: c.how.label, title: c.how.title, id: 'how' })}
    <div class="row row--narrow">${c.how.items.map((it) => `<div class="card" style="padding: 28px"><h3 class="title">${esc(it.title)}</h3><p class="card__text">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section aria-labelledby="dates">
  <div class="wrap section stack" style="gap: 24px">${sectionTitle({ label: c.dates.label, title: c.dates.title, note: c.dates.note, id: 'dates' })}
    <div class="table-wrap" style="max-width: 760px"><table><thead><tr>${c.dates.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${c.dates.rows.map(([a, b]) => `<tr><td><strong>${esc(a)}</strong></td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
  </div>
</section>

<section class="border-top" aria-labelledby="goals">
  <div class="wrap section stack" style="gap: 28px">${sectionTitle({ label: c.goals.label, title: c.goals.title, intro: c.goals.intro, id: 'goals' })}
    <div class="row row--narrow">${c.goals.items.map((it, i) => `<div class="card${i === 2 ? ' card--ink' : ''}"><span class="label">${esc(it.title)}</span><span class="display-m">${esc(it.value)}</span><p class="${i === 2 ? '' : 'card__text'}">${esc(it.text)}</p></div>`).join('')}</div>
  </div>
</section>

<section class="wrap section--tight-bottom" aria-labelledby="join">
  <div class="panel" style="align-items: center">
    <div class="panel__text"><p class="label">${esc(c.join.label)}</p><h2 class="display-l" id="join">${esc(c.join.title)}</h2><p>${esc(c.join.text)}</p></div>
    <div class="btn-row" style="flex: 0 1 auto">
      <a class="btn btn--on-ink" href="${esc(form)}"${linkAttrs(form)}>${esc(c.join.form)}</a>
      <a class="btn btn--outline" style="color: var(--on-ink); border-color: var(--on-ink)" href="${esc(mailto(ctx, 'Strategic Program partnership'))}">${esc(c.join.contact)}</a>
    </div>
  </div>
</section>

<section class="wrap section" aria-labelledby="sources">
  <h2 class="label" id="sources" style="margin-bottom: 12px">${esc(c.sources.label)}</h2>
  <ul class="muted" style="margin: 0; padding-left: 20px; font-size: 15px">${c.sources.items.map(([t, u]) => `<li><a href="${esc(u)}"${linkAttrs(u)}>${esc(t)}</a></li>`).join('')}</ul>
</section>
`;
  return { title: c.title, description: c.description, body };
}
