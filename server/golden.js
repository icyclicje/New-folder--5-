'use strict';
/**
 * Choosing a Golden Antler without Claude: obscure but guessable, with a good story.
 *
 * Measured on ~800 Krillion goldens against their own answer lists: a golden is typically about 0.6× as famous as
 * the middle of the Backcountry (between 0.3× and 1.1×), so around the Backcountry / Deep Woods border. It is almost
 * never the least famous thing on the list, which is what nobody could guess. Among the answers in that band, the one
 * whose encyclopedia entry has the best story wins.
 */
const { cleanText } = require('./util');
const wm = require('./wikimedia');

const WP = 'https://en.wikipedia.org/w/api.php';
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const shuffled = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Candidates in the golden band. `items`: [{ fame, tier, … }], fame on any scale where more is more famous. */
function band(items, { min = 0, max = 18 } = {}) {
  const mid = median(items.filter((x) => x.tier === 'backcountry').map((x) => x.fame)) || median(items.map((x) => x.fame));
  if (!mid) return [];
  const pool = items.filter((x) => (x.tier === 'backcountry' || x.tier === 'deepwoods') && x.fame >= min);
  for (const [lo, hi] of [[0.3, 1.1], [0.2, 1.6], [0.08, 3]]) {
    const hit = pool.filter((x) => x.fame >= mid * lo && x.fame <= mid * hi);
    if (hit.length >= 3) return shuffled(hit).slice(0, max);
  }
  return [...pool].sort((a, b) => b.fame - a.fame).slice(0, max);
}

const HOOKS = [
  [/\b(only|first|last|oldest|largest|smallest|tallest|longest|shortest|rarest|deadliest|heaviest|fastest|slowest|loudest|highest|deepest|most expensive)\b/i, 3],
  [/\b(named (after|for)|name (comes|means|derives)|nicknamed|known as the|so called|literally)\b/i, 2.5],
  [/\b(despite|although|even though|instead|rather than|unlike|contrary|mistaken|hoax|myth|legend|folklore|cursed|haunted|ghost)\b/i, 2],
  [/\b(banned|illegal|stolen|lost|secret|murder|executed|vanished|disappeared|extinct|rediscovered|poison|venom|explod|accident|shipwreck|bankrupt)\w*/i, 2],
  [/\b(invented|discovered|record|world's|national|royal|queen|king|president|napoleon|nasa|olympic)\b/i, 1],
  [/\b\d{3,4}\b/, 0.5],
];
const DULL = /\b(census|municipality|population of|may refer|iucn|is a (?:genus|species) of|taxonom|subfamil|et al|described by|born (?:in|on)|stub)\b/i;

/** The best sentence of an article's introduction to read out, and how good a story it is. */
function bestFact(extract, name) {
  const text = String(extract || '').replace(/\s*\([^()]*\)/g, '').replace(/\s+/g, ' ');
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z"“])/).slice(0, 8);
  let best = { fact: '', score: 0 };
  sentences.forEach((raw, i) => {
    const s = raw.trim();
    if (s.length < 30 || s.length > 170) return;
    let score = i === 0 ? 0.5 : 1; // the first sentence is usually just a definition
    for (const [re, w] of HOOKS) if (re.test(s)) score += w;
    if (DULL.test(s)) score -= 2.5;
    if (/^(it|they|he|she|this|these|its|their|his|her)\b/i.test(s)) score += 0.3; // reads naturally right after the answer
    if (s.length > 130) score -= 0.7;
    if (score > best.score) best = { fact: s, score };
  });
  if (!best.fact && sentences[0]) best = { fact: cleanText(sentences[0], 160), score: 0.2 };
  return { ...best, fact: cleanText(best.fact, 180), name };
}

/**
 * Pick the best story among candidates [{ title, … }]. One Wikipedia request; if there's none to spare this minute,
 * the first candidate wins without a fact. Returns { pick, fact } or null.
 */
async function pickStory(cands) {
  const list = cands.filter((c) => c.title).slice(0, 18);
  if (!list.length) return cands.length ? { pick: cands[0], fact: '' } : null;
  let pages = [];
  const back = new Map();
  try {
    const j = await wm.fetchJSON(`${WP}?${new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, prop: 'extracts|pageviews', exintro: 1, explaintext: 1, exlimit: 20, pvipdays: 30, redirects: 1, titles: list.map((c) => c.title).join('|') })}`, { ms: 6000 });
    pages = j.query?.pages || [];
    for (const x of [...(j.query?.normalized || []), ...(j.query?.redirects || [])]) back.set(x.to, back.get(x.from) || x.from);
  } catch { return { pick: list[0], fact: '' }; }
  let best = null;
  for (const pg of pages) {
    const c = list.find((x) => x.title === pg.title || x.title === back.get(pg.title));
    if (!c || pg.missing) continue;
    const vals = Object.values(pg.pageviews || {}).filter(Number.isFinite);
    const views = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) * 30 : 0;
    const f = bestFact(pg.extract, pg.title);
    // guessable: a few hundred to a few tens of thousands of people look it up each month
    const reach = views ? -Math.abs(Math.log10(views) - 3.5) * 1.2 : -2;
    const score = f.score + reach;
    if (!best || score > best.score) best = { pick: c, fact: f.fact, score, views };
  }
  return best || { pick: list[0], fact: '' };
}

module.exports = { band, pickStory, bestFact };
