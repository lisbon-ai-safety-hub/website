// Substack sync: new posts on the LAISH Substack appear on the Writing page by themselves.
//
// At build time we read the Substack feed (lisbonaisafetyhub.substack.com/feed) and add any post that
// is not already in src/data/posts.json. Posts written by hand in posts.json always win, so a post that
// was sorted wrongly can be fixed by adding it there with the right kind, authors and byline.
//
// How a new post is sorted, from the way LAISH posts are written:
//   - starts with "LAISH NEWSLETTER", or its subtitle mentions "AI safety news"  -> newsletter, LAISH team
//   - title contains "Fellowship Reflections"                                   -> reflection, fellows
//   - anything else                                                              -> essay
//   - a first line "by Name" gives the author; the line after it gives the role:
//     "Fellowship participant" / "fellow" -> fellows; "President", "Founder", "LAISH", "team" -> team.
//
// If the feed cannot be reached, the build carries on with posts.json alone.
// SUBSTACK_FEED_FILE=path builds from a saved copy of the feed instead (for previews made offline).

import { readFileSync } from 'node:fs';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#8220': '“', '#8221': '”', '#8216': '‘', '#8217': '’', '#8212': '—', '#8211': '–', '#8230': '…' };
const decode = (s) => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (ENTITIES[e]) return ENTITIES[e];
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return m;
  });
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1]).trim() : '';
};
const stripTags = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** First few text blocks (paragraphs, headings) of a post's HTML. */
function firstBlocks(html, n = 4) {
  const out = [];
  const re = /<(p|h[1-6])(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(html)) && out.length < n) {
    const text = stripTags(m[2]);
    if (text) out.push(text);
  }
  return out;
}

const cleanUrl = (u) => String(u || '').split('?')[0].split('#')[0].replace(/\/$/, '');

export function parseFeed(xml, teamNames = []) {
  const items = xml.split(/<item[\s>]/i).slice(1).map((b) => b.split(/<\/item>/i)[0]);
  return items.map((it) => {
    const title = tag(it, 'title');
    const url = cleanUrl(tag(it, 'link'));
    const date = new Date(tag(it, 'pubDate')).toISOString().slice(0, 10);
    const subtitle = stripTags(tag(it, 'description'));
    const blocks = firstBlocks(tag(it, 'content:encoded'));

    let kind = 'essay';
    if (/^LAISH NEWSLETTER/i.test(blocks[0] || '') || /AI safety news/i.test(subtitle)) kind = 'newsletter';
    else if (/fellowship reflections/i.test(title)) kind = 'reflection';

    const byIdx = blocks.findIndex((b) => /^by\s+\S/i.test(b));
    const authorLine = byIdx >= 0 ? blocks[byIdx] : (/^by\s+\S/i.test(subtitle) ? subtitle : '');
    const authors = authorLine
      ? authorLine.replace(/^by\s+/i, '').split(/\s*(?:,|\band\b|&|\be\b)\s*/).map((s) => s.trim()).filter(Boolean).slice(0, 4)
      : [];
    const role = byIdx >= 0 ? blocks[byIdx + 1] || '' : '';

    let byline = 'unknown';
    if (kind === 'newsletter') byline = 'team';
    else if (kind === 'reflection' || /fellow|participant|cohort/i.test(role)) byline = 'fellows';
    else if (/president|founder|coordinator|team|LAISH/i.test(role)) byline = 'team';
    else if (authors.length && authors.every((a) => teamNames.includes(a))) byline = 'team';

    return { date, kind, title, authors, byline, url, fromFeed: true };
  }).filter((p) => p.title && p.url && p.date);
}

export async function fetchSubstack(feedUrl, teamNames = []) {
  if (!feedUrl) return [];
  try {
    let xml;
    const file = process.env.SUBSTACK_FEED_FILE;
    if (file) xml = readFileSync(file, 'utf8');
    else {
      const res = await fetch(feedUrl, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'LAISH website build' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      xml = await res.text();
    }
    const posts = parseFeed(xml, teamNames);
    console.log(`Substack: ${posts.length} posts in the feed`);
    return posts;
  } catch (err) {
    console.warn(`Substack: could not read the feed (${err.message}). Using posts.json only.`);
    return [];
  }
}

/** Hand-written posts win; feed posts fill in the rest. Newest first. */
export function mergePosts(manual, fromFeed) {
  const have = new Set(manual.map((p) => cleanUrl(p.url)));
  const extra = fromFeed.filter((p) => !have.has(cleanUrl(p.url)));
  return [...manual, ...extra].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
