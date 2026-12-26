'use strict';
/**
 * One shared, polite doorway to the Wikimedia APIs (en.wikipedia.org and www.wikidata.org/w/api.php).
 *
 * Wikimedia allows 10 requests a minute from a client whose User-Agent has no contact details and 200 from one
 * that has them (mediawiki.org/wiki/Wikimedia_APIs/Rate_limits). Going over earns a 429 and a lock-out, and the
 * ranger used to answer that by guessing. So requests are counted here before they are sent:
 *   - every caller draws from the same minute's allowance;
 *   - the last few are kept for `urgent` calls (checking the answer a player just gave);
 *   - when the allowance is gone, callers are told at once and use another source instead of waiting.
 * The query engines (QLever, Wikidata Query Service) and Datamuse are separate services and aren't counted here.
 *
 * Set MIVI_CONTACT to a web address or email for your copy of the game to get the larger allowance.
 */
const CONTACT = String(process.env.MIVI_CONTACT || '').replace(/[\r\n;()]/g, ' ').trim().slice(0, 120);
const UA = `NewFolder5/2.0 (campfire party game; question generator${CONTACT ? '; ' + CONTACT : ''})`;
const PER_MINUTE = CONTACT ? 180 : 9;
const URGENT_RESERVE = CONTACT ? 30 : 3;
const MAX_ACTIVE = 3; // Wikimedia asks for three or fewer at once

let sent = []; // start times within the last minute
let active = 0;
let coolUntil = 0;
const waiting = [];

const left = () => { const t = Date.now() - 60000; while (sent.length && sent[0] <= t) sent.shift(); return PER_MINUTE - sent.length; };
const resting = () => Date.now() < coolUntil;
/** How many more ordinary requests can go out right now. */
const allowance = () => (resting() ? 0 : Math.max(0, left() - URGENT_RESERVE));
/** Tell every caller to leave Wikimedia alone for a while (after a 429). */
function rest(res) {
  const secs = Math.min(300, Math.max(5, parseFloat(res?.headers?.get?.('retry-after')) || 30));
  coolUntil = Math.max(coolUntil, Date.now() + secs * 1000);
}

function pump() {
  while (waiting.length && active < MAX_ACTIVE) {
    const job = waiting.shift();
    active++;
    job.fn().then(job.resolve, job.reject).finally(() => { active--; pump(); });
  }
}

/** GET a Wikimedia API address as JSON. Rejects straight away if this minute's allowance is used up. */
function fetchJSON(url, { ms = 6000, urgent = false } = {}) {
  if (resting()) return Promise.reject(new Error('Wikipedia is resting (rate limit)'));
  if (left() - (urgent ? 0 : URGENT_RESERVE) <= 0) return Promise.reject(new Error('Wikipedia allowance used up for this minute'));
  sent.push(Date.now());
  return new Promise((resolve, reject) => {
    const fn = async () => {
      if (resting()) throw new Error('Wikipedia is resting (rate limit)');
      const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(ms) });
      if (res.status === 429) { rest(res); throw new Error('HTTP 429 (Wikipedia rate limit)'); }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      // MediaWiki also reports trouble inside a "200 OK": that isn't an empty answer, so don't pass it on as one
      const code = j?.error?.code;
      if (code) { if (/ratelimit|maxlag|toomany|readonly/i.test(code)) rest(res); throw new Error(`Wikipedia: ${code}`); }
      return j;
    };
    waiting[urgent ? 'unshift' : 'push']({ fn, resolve, reject });
    pump();
  });
}

module.exports = { UA, CONTACT, PER_MINUTE, fetchJSON, allowance, resting };
