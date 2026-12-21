// Luma calendar feed → site events.
// The build reads the public iCal feed of the LAISH Luma calendar (free, no API key) and turns each
// Luma event into the same shape as an entry in src/data/events.json, so it is shown in the site's own design.
// The summary is the start of the event description on Luma (from Luma's event data, else the event page).
// An entry in events.json with the same Luma link can replace any of this (category, venue, Portuguese text).
// Date and time always come from Luma.

const LISBON = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Lisbon', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

/** Parse iCal text into a list of { NAME: { value, params } } objects, one per VEVENT. */
export function parseICS(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events = [];
  let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') { if (cur) events.push(cur); cur = null; continue; }
    if (!cur) continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const [name, ...params] = line.slice(0, i).split(';');
    cur[name.toUpperCase()] = { value: line.slice(i + 1), params: params.join(';') };
  }
  return events;
}

const unescape = (s = '') => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

/** An iCal date ("20261208T200000Z" or "20270129") → { date: "YYYY-MM-DD", time: "HH:MM" | "" } in Lisbon time. */
function toLisbon(prop) {
  const v = prop.value.trim();
  const allDay = /^\d{8}$/.test(v);
  if (allDay) return { date: `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`, time: '', allDay: true };
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
  if (!m) return null;
  if (!m[7]) {
    // Local time without "Z": Luma always sends UTC, but take it as Lisbon time if not.
    return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}`, allDay: false };
  }
  const p = Object.fromEntries(LISBON.formatToParts(new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]))).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, allDay: false };
}

const addDays = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);

/** Guess the category from the title. An entry in events.json can set it instead. */
function guessCategory(title) {
  const t = title.toLowerCase();
  if (/film|screening|movie|documentary|cinema/.test(t)) return 'screening';
  if (/discussion|reading group|debate|circle/.test(t)) return 'discussion';
  if (/hackathon/.test(t)) return 'other';
  if (/lecture|talk|workshop|panel|fireside|course/.test(t)) return 'lecture';
  return 'other'; // everything that fits no other category
}

/** The short Luma link (luma.com/abc123) of an event: from the description, else the location. */
function lumaLink(ev) {
  const text = unescape(ev.DESCRIPTION?.value) + ' ' + unescape(ev.LOCATION?.value) + ' ' + (ev.URL?.value || '');
  const short = text.match(/https:\/\/(?:lu\.ma|luma\.com)\/(?!event\/|embed\/|calendar\/|user\/)[A-Za-z0-9-]+/);
  if (short) return short[0].replace('https://lu.ma/', 'https://luma.com/');
  const long = text.match(/https:\/\/(?:lu\.ma|luma\.com)\/event\/[A-Za-z0-9-]+/);
  return long ? long[0].replace('https://lu.ma/', 'https://luma.com/') : '';
}

/** Turn feed text into site events. */
export function lumaEvents(icsText) {
  const out = [];
  for (const ev of parseICS(icsText)) {
    if (!ev.DTSTART || !ev.SUMMARY) continue;
    if ((ev.STATUS?.value || '').toUpperCase() === 'CANCELLED') continue;
    const start = toLisbon(ev.DTSTART);
    if (!start) continue;
    const end = ev.DTEND ? toLisbon(ev.DTEND) : null;
    const title = unescape(ev.SUMMARY.value).trim();
    const loc = unescape(ev.LOCATION?.value || '').trim();
    const item = {
      id: `luma-${start.date}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)}`,
      date: start.date,
      time: '',
      category: guessCategory(title),
      // A real address: show the place name (the part before the first comma). A link: the address is on Luma.
      venue: loc && !/^https?:/.test(loc) ? loc.split(',')[0].trim() : { en: 'Sign up for the location', pt: 'Inscreve-te para saberes o local' },
      url: lumaLink(ev),
      source: 'luma',
      lumaId: ((ev.UID?.value || '') + ' ' + (ev.LOCATION?.value || '') + ' ' + (ev.DESCRIPTION?.value || '')).match(/evt-[A-Za-z0-9]+/)?.[0] || '',
      en: { title, summary: '' },
      pt: { title, summary: '' },
    };
    if (start.allDay) {
      // All-day events: DTEND is the day after the last day.
      const last = end && end.allDay ? addDays(end.date, -1) : start.date;
      if (last > start.date) item.endDate = last;
    } else if (end && end.date === start.date) {
      item.time = `${start.time}-${end.time}`;
    } else if (end && end.date > start.date) {
      item.time = start.time;
      item.endDate = end.date;
    } else {
      item.time = start.time;
    }
    out.push(item);
  }
  return out;
}

const norm = (u = '') => u.trim().toLowerCase().replace('https://lu.ma/', 'https://luma.com/').replace(/[?#].*$/, '').replace(/\/+$/, '');

/**
 * Combine Luma events with the hand-written list.
 * - A hand-written event with the same Luma link: its category, venue, free, en and pt replace Luma's (title and summary
 *   are filled in from Luma when left out). Date and time come from Luma, so a change on Luma shows on the site.
 * - Hand-written events that are not on Luma (for example an online lecture) stay as they are.
 */
export function mergeEvents(manual, fromLuma) {
  const byUrl = new Map(manual.filter((e) => e.url).map((e) => [norm(e.url), e]));
  const used = new Set();
  const merged = fromLuma.map((l) => {
    const m = byUrl.get(norm(l.url));
    if (!m) return l;
    used.add(m);
    const lang = (k) => ({
      title: m[k]?.title || l[k].title,
      summary: m[k]?.summary || l[k].summary,
    });
    return {
      ...l,
      id: m.id || l.id,
      category: m.category || l.category,
      venue: m.venue ?? l.venue,
      free: m.free ?? l.free,
      en: lang('en'),
      pt: { title: m.pt?.title || m.en?.title || l.pt.title, summary: m.pt?.summary || m.en?.summary || l.pt.summary },
    };
  });
  return [...merged, ...manual.filter((e) => !used.has(e))];
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1));
  return ENTITIES[e.toLowerCase()] ?? m;
});

/**
 * A short summary from a Luma event page: its og:description (the start of the description on Luma),
 * cut after the last full sentence so it never ends in the middle of a word.
 */
export function summaryFromPage(html) {
  const tag = html.match(/<meta[^>]+(?:property|name)=["']og:description["'][^>]*>/i)
    || html.match(/<meta[^>]+name=["']description["'][^>]*>/i);
  if (!tag) return '';
  const content = tag[0].match(/content=["']([^"']*)["']/i) || tag[0].match(/content="([^"]*)"/i);
  if (!content) return '';
  let text = decode(content[1]).replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const cut = /(…|\.\.\.)$/.test(text);
  text = text.replace(/(…|\.\.\.)$/, '').trim();
  if (cut) {
    const ends = [...text.matchAll(/[.!?](?=\s|$)/g)];
    if (ends.length) text = text.slice(0, ends[ends.length - 1].index + 1);
    else text = text.replace(/\s+\S*$/, '') + '…';
  }
  return text;
}

/** Plain paragraphs from a Luma description (a ProseMirror document). */
export function mirrorParagraphs(doc) {
  const text = (n) => (n.type === 'text' ? n.text || '' : n.type === 'hard_break' ? ' ' : (n.content || []).map(text).join(''));
  const out = [];
  const walk = (n) => {
    if (!n) return;
    if (n.type === 'paragraph') { const t = text(n).replace(/\s+/g, ' ').trim(); if (t) out.push(t); return; }
    (n.content || []).forEach(walk);
  };
  walk(doc);
  return out;
}

/** A short summary (about two sentences, at most ~280 characters) from a Luma description. */
export function summaryFromMirror(doc, max = 280) {
  const paras = mirrorParagraphs(doc);
  let text = '';
  for (const p of paras) {
    const next = text ? text + ' ' + p : p;
    if (text && next.length > max) break;
    text = next;
    if (text.length >= 120) break;
  }
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const ends = [...head.matchAll(/[.!?](?=\s|$)/g)];
  return ends.length ? head.slice(0, ends[ends.length - 1].index + 1) : head.replace(/\s+\S*$/, '') + '…';
}

/** Fill in summaries from the Luma event pages (a few at a time). A page that cannot be read leaves the summary empty. */
async function addSummaries(list) {
  const todo = list.filter((e) => e.url && !e.en.summary);
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(todo.slice(i, i + 4).map(async (ev) => {
      if (ev.lumaId) {
        try {
          const res = await fetch(`https://api.lu.ma/event/get?event_api_id=${ev.lumaId}`, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'LAISH website build' } });
          if (res.ok) {
            const summary = summaryFromMirror((await res.json()).description_mirror);
            if (summary) { ev.en.summary = summary; ev.pt.summary = summary; return; }
          }
        } catch { /* try the event page below */ }
      }
      try {
        const res = await fetch(ev.url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'LAISH website build' } });
        if (!res.ok) return;
        const summary = summaryFromPage(await res.text());
        if (summary) { ev.en.summary = summary; ev.pt.summary = summary; }
      } catch { /* keep going without a summary */ }
    }));
  }
}

/** Download the feed. Returns [] (and the build goes on with the hand-written list) if Luma cannot be reached. */
export async function fetchLuma(url) {
  if (!url) return [];
  try {
    // LUMA_ICS_FILE: build from a saved copy of the feed instead (for previews made where Luma can't be reached).
    const file = process.env.LUMA_ICS_FILE;
    let text;
    if (file) text = (await import('node:fs')).readFileSync(file, 'utf8');
    else {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'LAISH website build' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      text = await res.text();
    }
    if (!text.includes('BEGIN:VCALENDAR')) throw new Error('not an iCal feed');
    const list = lumaEvents(text);
    await addSummaries(list);
    console.log(`Luma: ${list.length} events from the calendar feed, ${list.filter((e) => e.en.summary).length} with a summary`);
    return list;
  } catch (err) {
    console.warn(`Luma: could not read the calendar feed (${err.message}). Using src/data/events.json only.`);
    return [];
  }
}
