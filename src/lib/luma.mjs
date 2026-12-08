// Luma calendar feed → site events.
// The build reads the public iCal feed of the LAISH Luma calendar (free, no API key) and turns each
// Luma event into the same shape as an entry in src/data/events.json, so it is shown in the site's own design.
// An entry in events.json with the same Luma link adds to or replaces the text from Luma
// (category, venue, Portuguese title, summaries). Date and time always come from Luma.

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
  if (/lecture|talk|workshop|panel|fireside|hackathon|course/.test(t)) return 'lecture';
  return 'social';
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
      summary: m[k]?.summary ?? l[k].summary,
    });
    return {
      ...l,
      id: m.id || l.id,
      category: m.category || l.category,
      venue: m.venue ?? l.venue,
      free: m.free ?? l.free,
      en: lang('en'),
      pt: { title: m.pt?.title || m.en?.title || l.pt.title, summary: m.pt?.summary ?? m.en?.summary ?? '' },
    };
  });
  return [...merged, ...manual.filter((e) => !used.has(e))];
}

/** Download the feed. Returns [] (and the build goes on with the hand-written list) if Luma cannot be reached. */
export async function fetchLuma(url) {
  if (!url) return [];
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'LAISH website build' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text.includes('BEGIN:VCALENDAR')) throw new Error('not an iCal feed');
    const list = lumaEvents(text);
    console.log(`Luma: ${list.length} events from the calendar feed`);
    return list;
  } catch (err) {
    console.warn(`Luma: could not read the calendar feed (${err.message}). Using src/data/events.json only.`);
    return [];
  }
}
