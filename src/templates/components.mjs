// Reusable pieces of markup. Each function returns an HTML string.
import { esc, inline } from '../lib/html.mjs';

// The crow emblem path, read by build.mjs from src/static/laish-crow.svg.
let CROW_PATH = '';
export function setCrowPath(d) { CROW_PATH = d; }

export function crow(className = '', label = '') {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="${className}" viewBox="0 0 652 586" ${a11y}><g transform="translate(0,586) scale(0.1,-0.1)" fill="currentColor"><path d="${CROW_PATH}"/></g></svg>`;
}

/** Line icons in the style of the crow: one even line, straight segments, lines stop short of each other. 48 x 48. */
const ICONS = {
  hackathon: 'M9 10H39V30H9Z M4 36H44 M19 16L15 20L19 24 M29 16L33 20L29 24',
  politics: 'M6 16L24 6L42 16Z M11 21V35 M19 21V35 M29 21V35 M37 21V35 M6 40H42',
  home: 'M8 22L24 8L40 22 M12 22V40H36V22 M21 40V30H27V40',
  vision: 'M4 24L16 13H32L44 24L32 35H16Z M24 18L30 24L24 30L18 24Z',
  paper: 'M11 5H29L37 13V43H11Z M29 5V13H37 M17 22H31 M17 29H31 M17 36H25',
  conduct: 'M24 5L40 11V25L24 43L8 25V11Z M16 24L22 30L32 18',
  events: 'M7 9H29V25H17L11 31V25H7Z M33 17H41V33H37V39L31 33H21V29',
  courses: 'M4 18L24 10L44 18L24 26Z M12 24.5V32L24 37L36 32V24.5 M44 18V29',
  advising: 'M24 6V42 M17 42H31 M24 11H37L42 16L37 21H24 M24 25H11L6 30L11 35H24',
  international: 'M11 8L15 12L11 16L7 12ZM37 5L41 9L37 13L33 9ZM40 31L44 35L40 39L36 35ZM13 33L17 37L13 41L9 37ZM18.5 11.1L29.5 9.9M37.9 16.5L39.1 27.5M32.5 35.6L20.5 36.4M12.4 29.5L11.6 19.5M16.9 16.7L34.1 30.3',
  outreach: 'M7 19H14L33 9V39L14 29H7Z M39 17L43 14 M39 24H44 M39 31L43 34',
  pipeline: 'M6 42H15V33H24V24H33V15H42 M9 27L25 11 M16 11H25V20',
};
export function icon(name) {
  if (!ICONS[name]) return '';
  return `<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${ICONS[name]}"/></svg>`;
}

/** Resolve a link target: a page id, a key in site.links, or a full URL. */
export function resolveHref(ctx, target) {
  if (!target) return '#';
  if (target.startsWith('[')) return '#'; // placeholder such as "[Luma link]": fill it in before launch
  if (/^(https?:|mailto:|#|\/)/.test(target)) return target;
  if (ctx.site.links[target]) return resolveHref(ctx, ctx.site.links[target]);
  return ctx.href(target);
}

export function isExternal(href) {
  return /^https?:\/\//.test(href) && !href.startsWith(SITE_ORIGIN());
}
let _origin = '';
export function setOrigin(o) { _origin = o; }
function SITE_ORIGIN() { return _origin || 'https://www.lisbonaisafetyhub.org'; }

export function linkAttrs(href) {
  return isExternal(href) ? ' rel="noopener"' : '';
}

export function button(ctx, { label, href, variant = 'primary', size = '' }) {
  const h = resolveHref(ctx, href);
  return `<a class="btn btn--${variant}${size ? ' btn--' + size : ''}" href="${esc(h)}"${linkAttrs(h)}>${esc(label)}</a>`;
}

export function tag(text, { dot = false, status = false } = {}) {
  return `<span class="tag${status ? ' tag--status' : ''}">${dot ? '<span class="tag__dot" aria-hidden="true"></span>' : ''}${inline(text)}</span>`;
}

export function sectionTitle({ label, title, intro, note, id, level = 2 }) {
  return `<div class="section-title">
    ${label ? `<p class="label">${esc(label)}</p>` : ''}
    <h${level} class="display-l"${id ? ` id="${esc(id)}"` : ''}>${inline(title)}</h${level}>
    ${intro ? `<p class="lede">${inline(intro)}</p>` : ''}
    ${note ? `<p class="section-title__note">${inline(note)}</p>` : ''}
  </div>`;
}

export function mosaic() {
  const t = (c, tri = '') => `<div class="tile tile--${c}${tri ? ' tile--' + tri : ''}"></div>`;
  // 4 x 4 grid: 12 single tiles plus the crow tile (2 x 2).
  return `<div class="mosaic" aria-hidden="true">
    ${t('sage', 'tl')}${t('mist')}${t('accent', 'bl')}${t('ink')}
    ${t('mist')}<div class="tile tile--crow">${crow()}</div>${t('accent')}
    ${t('mist', 'br')}${t('sage', 'tr')}
    ${t('mist')}${t('ink', 'tl')}${t('sage')}${t('accent', 'br')}
  </div>`;
}

/** The dark newsletter / call-to-action panel. */
export function panel({ label, title, text, right }) {
  return `<div class="panel">
    <div class="panel__text">
      <p class="label">${esc(label)}</p>
      <h2 class="display-l">${inline(title)}</h2>
      ${text ? `<p>${inline(text)}</p>` : ''}
    </div>
    ${right}
  </div>`;
}

export function subscribeForm(ctx, buttonLabel) {
  const t = ctx.t.newsletter;
  const id = 'email-' + Math.random().toString(36).slice(2, 7);
  return `<form class="subscribe" action="${esc(ctx.site.links.substackSubscribe)}" method="get">
    <label for="${id}">${esc(t.email)}
      <input id="${id}" type="email" name="email" autocomplete="email" placeholder="you@example.com" required>
    </label>
    <button class="btn btn--on-ink" type="submit">${esc(buttonLabel || t.button)}</button>
    <p class="subscribe__note">${esc(t.note)}</p>
  </form>`;
}

export function newsletterPanel(ctx, overrides = {}) {
  const t = ctx.t.newsletter;
  return panel({
    label: overrides.label || t.label,
    title: overrides.title || t.title,
    text: overrides.text || t.text,
    right: subscribeForm(ctx, overrides.button),
  });
}

export function mailto(ctx, subject) {
  const s = encodeURIComponent(`[LAISH] ${subject}`);
  return `mailto:${ctx.site.email}?subject=${s}`;
}

// ---------- Dates ----------
export function dateParts(lang, iso) {
  const d = new Date(iso + 'T12:00:00Z');
  const locale = lang === 'pt' ? 'pt-PT' : 'en-GB';
  const clean = (s) => s.replace('.', '').replace(/^./, (c) => c.toUpperCase());
  return {
    day: String(d.getUTCDate()).padStart(2, '0'),
    month: clean(new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(d)),
    monthLong: clean(new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)),
    weekday: clean(new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(d)),
    full: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d),
  };
}

// "Until 31 Jan" for events over several days.
export function untilText(ctx, ev) {
  if (!ev.endDate || ev.endDate === ev.date) return '';
  const p = dateParts(ctx.lang, ev.endDate);
  return `${ctx.lang === 'pt' ? 'Até' : 'Until'} ${p.day} ${p.month}`;
}

export function eventRow(ctx, ev, hidden = false, past = false) {
  const p = dateParts(ctx.lang, ev.date);
  const c = ev[ctx.lang];
  const meta = [untilText(ctx, ev), ev.time, venueOf(ctx, ev), ev.free ? ctx.t.events.free : ''].filter(Boolean).join(' · ');
  const href = resolveHref(ctx, ev.url);
  return `<article class="event${past ? ' event--past' : ''}" data-category="${esc(ev.category)}" data-date="${esc(ev.date)}" data-end="${eventEnd(ev)}"${hidden ? ' hidden' : ''}>
    <div class="event__date"><span class="event__day">${p.day}</span><span class="event__when">${esc(p.month)} · ${esc(p.weekday)}</span></div>
    <div class="event__body"><h3 class="event__title">${esc(c.title)}</h3><p class="event__meta">${esc(meta)}</p>${c.summary ? `<p class="event__summary">${esc(c.summary)}</p>` : ''}</div>
    ${past ? '' : `<a class="btn btn--outline" href="${esc(href)}"${linkAttrs(href)}>${esc(ctx.t.events.attend)}<span class="visually-hidden">: ${esc(c.title)}</span></a>`}
  </article>`;
}

export function nextBar(ctx, ev, hidden = false) {
  if (!ev) return '';
  const p = dateParts(ctx.lang, ev.date);
  const c = ev[ctx.lang];
  return `<a class="nextbar" href="${esc(ctx.href('events'))}" data-next-item data-end="${eventEnd(ev)}"${hidden ? ' hidden' : ''}>
    <span class="label">${esc(ctx.t.events.nextUp)}</span>
    <span class="nextbar__date">${p.day} ${esc(p.month)}</span>
    <span class="nextbar__title">${esc(c.title)}</span>
    <span class="muted">${esc(p.weekday)} ${esc(ev.time || '')}${ev.free ? ' · ' + esc(ctx.t.events.free) : ''}</span>
    <span class="btn btn--accent">${esc(ctx.t.events.attend)} →</span>
  </a>`;
}

export function initials(name) {
  return name.split(/\s+/).slice(0, 2).map((p) => p[0]).join('');
}

/** Programme cards: one feature card plus the rest. Used on home and /programmes. */
export function programmeCards(ctx, items, { limit } = {}) {
  const list = limit ? items.slice(0, limit) : items;
  const [feature, ...rest] = list;
  const card = (it, i, mist) => {
    const h = resolveHref(ctx, it.href);
    return `<a class="card${mist ? ' card--mist' : ''}" href="${esc(h)}"${linkAttrs(h)}>
      <span class="card__top"><span class="index small">${String(i + 2).padStart(2, '0')}</span><span class="tag tag--small">${inline(it.status)}</span></span>
      <span class="title">${esc(it.title)}</span>
      <span class="card__text">${esc(it.text)}</span>
      <span class="card__cta">${esc(it.cta)} →</span>
    </a>`;
  };
  const fh = resolveHref(ctx, feature.href);
  return `<div class="row">
    <a class="card card--ink feature" href="${esc(fh)}" style="flex: 2 1 520px">
      <span class="card__top"><span class="index small">01 · ${esc(ctx.t.footer.fellowship)}</span><span class="tag tag--status">${inline(feature.status)}</span></span>
      <span class="stack" style="gap: 12px">
        <span class="display-m">${esc(feature.title)}</span>
        <span class="card__text" style="font-size: 18px">${esc(feature.text)}</span>
      </span>
      <span class="card__cta">${esc(feature.cta)} →</span>
    </a>
    ${rest.map((it, i) => card(it, i, i >= 2)).join('\n')}
  </div>`;
}

/** Resolve a menu or path target: mail:Subject, page#anchor, page id, links key or URL. */
export function go(ctx, target) {
  if (target.startsWith('mail:')) return mailto(ctx, target.slice(5));
  const m = target.match(/^([a-z]+)#(.+)$/);
  if (m) return ctx.href(m[1]) + '#' + m[2];
  return resolveHref(ctx, target);
}

// An event's venue: a plain name, or { en, pt } when it needs translating.
export function venueOf(ctx, ev) {
  const v = ev.venue;
  if (!v) return '';
  return typeof v === 'string' ? v : (v[ctx.lang] || v.en || '');
}

// ---------- Event times (Lisbon) ----------
// The UTC time (ms) of a Lisbon wall-clock time. Handles summer and winter time.
export function lisbonTime(date, h, m) {
  const [y, mo, d] = date.split('-').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, m);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Lisbon', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  const asLisbon = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return guess - (asLisbon - guess);
}

/**
 * When an event ends (UTC ms). After this moment it is no longer "upcoming" or "next", and it shows under "Past events".
 * time "18:00-20:00": ends at 20:00. time "20:00": ends 2 hours after the start. No time: ends at 23:59.
 * endDate "YYYY-MM-DD" (events over several days): ends at 23:59 that day.
 */
export function eventEnd(ev) {
  const t = String(ev.time || '').match(/^(\d{1,2}):(\d{2})(?:\s*-\s*(\d{1,2}):(\d{2}))?$/);
  if (ev.endDate) return lisbonTime(ev.endDate, t && t[3] ? +t[3] : 23, t && t[3] ? +t[4] : 59); // runs over several days
  if (!t) return lisbonTime(ev.date, 23, 59);
  const start = lisbonTime(ev.date, +t[1], +t[2]);
  if (!t[3]) return start + 2 * 3600 * 1000;
  let end = lisbonTime(ev.date, +t[3], +t[4]);
  if (end <= start) end += 24 * 3600 * 1000; // ends after midnight
  return end;
}

// ---------- Organisation link (affiliates, sponsors, partners) ----------
// With a logo: the logo in the site's ink colour (a CSS mask), name kept for screen readers. Without: the name as text.
export function orgLink(o) {
  if (!o.logo) return `<a href="${esc(o.url)}" rel="noopener">${esc(o.name)}</a>`;
  return `<a class="org-logo" href="${esc(o.url)}" rel="noopener" title="${esc(o.name)}"><span class="org-logo__mark" style="--logo: url('${esc(o.logo)}')"><img src="${esc(o.logo)}" alt="" height="36" loading="lazy"></span><span class="visually-hidden">${esc(o.name)}</span></a>`;
}
