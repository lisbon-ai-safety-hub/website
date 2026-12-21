// Home page, v2 design (dark globe hero, quiet sections, flow-field bands).
// Returns { title, description, body, v2: true } for the layout.
import { esc } from '../lib/html.mjs';
import { resolveHref, linkAttrs, dateParts, eventEnd, untilText, venueOf, icon, crow, go, initials } from './components.mjs';
import { arrow, twoTone, btn, ctaBand } from './v2.mjs';


function eventLine(ctx, ev) {
  const p = dateParts(ctx.lang, ev.date);
  const c = ev[ctx.lang];
  const meta = [untilText(ctx, ev), ev.time, venueOf(ctx, ev)].filter(Boolean).join(' · ');
  const h = resolveHref(ctx, ev.url);
  return `<li data-end="${eventEnd(ev)}"><a class="ev" href="${esc(h)}"${linkAttrs(h)}>
    <span class="ev__date"><span class="ev__day">${p.day}</span><span class="ev__mon">${esc(p.month)} · ${esc(p.weekday)}</span></span>
    <span class="ev__title">${esc(c.title)}</span>
    <span class="ev__meta">${esc(meta)}</span>
    <span class="ev__go">${esc(ctx.t.events.attend)}${arrow}</span>
  </a></li>`;
}

export function home(ctx) {
  const c = ctx.page('home');
  const paths = ctx.page('paths');
  const L = ctx.site.links;
  const people = ctx.data.people;
  const network = [...(people.sponsors || []), ...people.affiliates].filter((o) => o.confirmed && o.logo);
  const ups = ctx.data.events.events.filter((e) => eventEnd(e) > ctx.now).sort((a, b) => eventEnd(a) - eventEnd(b)).slice(0, 6); // a few spare, so the next one moves up when one ends; data-limit shows two

  const body = `
<section class="hero" aria-labelledby="hero-title">
  <div class="globe" data-globe data-src="/globe-points.bin" aria-hidden="true">
    <div class="globe__body"></div>
    <canvas></canvas>
    <div class="globe__pin"><span class="globe__dot"></span><span class="globe__label">${crow('globe__crow')}${esc(c.hero.pin)}</span></div>
  </div>
  <div class="wrap hero__inner">
    <p class="eyebrow eyebrow--on-dark">${esc(c.hero.eyebrow)}</p>
    ${twoTone(c.hero.title, 'h1', 'h-hero', 'hero-title')}
    <p class="hero__lede">${esc(c.hero.lede)}</p>
    <div class="hero__actions">${btn(ctx, c.hero.primary, 'getinvolved', 'primary')}${btn(ctx, c.hero.secondary, 'fellowship', 'ghost')}</div>
  </div>
</section>

<div class="flow-band" aria-hidden="true"></div>


<section class="sec sec--light" aria-labelledby="prog-title">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="eyebrow">${esc(c.programmes.label)}</p>${twoTone(c.programmes.title, 'h2', 'h-display', 'prog-title')}</div>
      <a class="more" href="${ctx.href('programmes')}">${esc(c.programmes.all)}${arrow}</a>
    </div>
    <ul class="prog">${c.programmes.items.map((it, i) => {
      const h = go(ctx, it.href);
      return `<li><a class="prog__card prog__card--${i + 1}" href="${esc(h)}"${linkAttrs(h)}>
        <span class="prog__icon">${icon(it.icon)}</span>
        <span class="prog__status">${esc(it.status)}</span>
        <span class="prog__title">${esc(it.title)}</span>
        <span class="prog__text">${esc(it.text)}</span>
        <span class="prog__cta">${esc(it.cta)}${arrow}</span>
      </a></li>`;
    }).join('')}</ul>
  </div>
</section>

${people.photos.items.filter((p) => p.page === 'home').length ? `<section class="photos" aria-label="${ctx.lang === 'pt' ? 'Fotografias da comunidade' : 'Community photos'}">
  ${people.photos.items.filter((p) => p.page === 'home').slice(0, 3).map((p) => `<figure><img src="${esc(p.src)}" alt="${esc(p[ctx.lang] || '')}" loading="lazy" decoding="async"${p.position ? ` style="object-position: ${esc(p.position)}"` : ''}></figure>`).join('')}
</section>` : ''}

<section class="sec sec--light" aria-labelledby="events-title">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="eyebrow">${esc(c.events.label)}</p>${twoTone(c.events.title, 'h2', 'h-display', 'events-title')}</div>
      <a class="more" href="${ctx.href('events')}">${esc(ctx.t.events.allEvents)}${arrow}</a>
    </div>
    <ul class="evs" data-upcoming data-limit="2">${ups.map((ev) => eventLine(ctx, ev)).join('')}</ul>
    <p class="evs__empty" data-upcoming-empty${ups.length ? ' hidden' : ''}>${esc(c.events.empty)} <a href="${esc(resolveHref(ctx, 'calendar'))}" rel="noopener">${esc(c.events.emptyLink)}</a></p>
  </div>
</section>

<section class="sec sec--mist" aria-labelledby="paths-title">
  <div class="wrap split">
    <div class="split__head">
      <p class="eyebrow">${esc(c.paths.label)}</p>
      ${twoTone(c.paths.title, 'h2', 'h-display', 'paths-title')}
      <a class="b b--dark" href="${ctx.href('getinvolved')}">${esc(c.paths.all)}${arrow}</a>
    </div>
    <ul class="paths">${paths.personas.map((p) => {
      const a = p.actions[0];
      const h = go(ctx, a.href);
      return `<li><a class="path" href="${esc(h)}"${linkAttrs(h)}>
        <span class="path__who">${esc(p.title)}</span>
        <span class="path__do">${esc(a.label)}${arrow}</span>
      </a></li>`;
    }).join('')}</ul>
  </div>
</section>

<section class="sec sec--light" aria-labelledby="adv-title">
  <div class="wrap">
    <div class="sec__head">
      <div><p class="eyebrow">${esc(c.advisors.label)}</p>${twoTone(c.advisors.title, 'h2', 'h-display', 'adv-title')}</div>
      <a class="more" href="${ctx.href('about')}#team">${esc(c.advisors.link)}${arrow}</a>
    </div>
    <ul class="advisors">${people.advisors.map((a) => `<li>
      ${a.photo ? `<img src="${esc(a.photo)}" alt="" width="160" height="160" loading="lazy" decoding="async">` : `<span class="advisors__initials" aria-hidden="true">${esc(initials(a.name))}</span>`}
      <span class="advisors__name">${esc(a.name)}</span>
      <span class="advisors__role">${esc(a[ctx.lang])}</span>
    </li>`).join('')}</ul>
  </div>
</section>

${network.length ? `<section class="network" aria-labelledby="net-title">
  <p class="eyebrow eyebrow--center" id="net-title">${esc(c.network.label)}</p>
  <div class="marquee"><div class="marquee__track">
    ${[0, 1].map((k) => `<ul class="marquee__list"${k ? ' aria-hidden="true"' : ''}>${network.map((o) => `<li><a href="${esc(o.url)}" rel="noopener"${k ? ' tabindex="-1"' : ''}><img src="${esc(o.logo)}" alt="${esc(o.name)}" loading="lazy"></a></li>`).join('')}</ul>`).join('')}
  </div></div>
</section>` : ''}

${ctaBand(ctx, { title: c.cta.title, text: c.cta.text, actions: `${btn(ctx, c.cta.primary, 'getinvolved')}${btn(ctx, c.cta.secondary, 'discord', 'ghost')}`, news: c.cta.newsletter })}
`;
  return { title: c.title, description: c.description, body, v2: true, preload: ['/globe-points.bin'], scripts: ['/globe.js'] };
}
