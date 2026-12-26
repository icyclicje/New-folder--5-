'use strict';
/**
 * The ranger's brain: categories built and answers refereed by Claude (Opus 5.6 by default).
 *
 * Building a category (generate):
 *  1. "core" (~2–4 s): the tidy prompt, how big the category is, how to split the search, and the answers
 *     people say first. The round is playable as soon as ~12 answers are in.
 *  2. "antler" (runs alongside): picks the Golden Antler. See GOLDEN below; it is the obscure-but-guessable
 *     answer, not the rarest one. A second quick call checks that it's valid, true and fair before it is hidden.
 *  3. "angles": the category is searched from 2–9 different angles at once (for knots: climbing, sailing,
 *     fishing, neckties…). People think in angles, so this finds what players will actually say.
 *  4. Wikidata adds the long tail when the category is exactly one encyclopedia class, Wikipedia lists when it
 *     isn't, and web search when the answers are newer or more niche than Claude can list from memory.
 *  5. "audit": Claude strikes out anything those outside lists got wrong.
 *
 * Refereeing (judge): any answer that isn't on the map is checked live, on every kind of trail.
 *
 * Needs ANTHROPIC_API_KEY. If the key is missing, rejected or out of credit the ranger says so (status())
 * and questions.js falls back to the free sources.
 */
const fs = require('fs');
const path = require('path');
const { Category } = require('./answers');
const { cleanText, polishPrompt, answerKey, wordList } = require('./util');
const { TIER_BY_KEY } = require('./config');
const wikidata = require('./wikidata');
const hunt = require('./hunt');

let Anthropic = null;
try { Anthropic = require('@anthropic-ai/sdk'); Anthropic = Anthropic.default || Anthropic; } catch { /* optional */ }

const int = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
const MODEL = process.env.MIVI_AI_MODEL || 'claude-opus-5-6';
const SLICE_MODEL = process.env.MIVI_AI_SLICE_MODEL || MODEL; // e.g. a cheaper model for the bulk lists
const JUDGE_MODEL = process.env.MIVI_AI_JUDGE_MODEL || MODEL; // e.g. a faster model for live refereeing
// Fast mode exists on Opus 5.5, not on 5.6: asking a model that lacks it is an error, so it's only sent where it works
const FAST = process.env.MIVI_AI_FAST === '1';
const FAST_MODELS = /^claude-opus-5-5\b/;
const USE_FALLBACKS = process.env.MIVI_AI_FALLBACKS !== '0';
const CONCURRENCY = Math.max(2, int(process.env.MIVI_AI_CONCURRENCY, 16));
const WAVES = Math.max(0, int(process.env.MIVI_AI_WAVES, 0)); // extra searches while a trail is in play (the live referee covers the rest)
const READY_AT = 12;
const CACHE_VERSION = 4; // bump when generation quality changes so stale boards are re-scouted
const CACHE_MAX_ENTRIES = 80000; // total answers kept in the notebook on disk

// The definition below comes from measuring ~800 Krillion golden answers against their own lists: they sit
// around the 60th percentile of fame (the Backcountry / Deep Woods border), never at the very bottom.
const SYSTEM = `You are the ranger in New Folder 5, a campfire party game. Players take turns naming ONE valid answer to a category prompt, and answers fewer people would think of score more. You build the answer boards and referee the answers.

TIERS say how readily an answer comes to mind for ordinary English-speaking players. They are not about how rare the thing itself is.
- K (Kindling): the handful nearly everyone says first.
- T (Trailhead): most people would get there within a minute.
- B (Backcountry): fans and well-read people get there; most others nod once they hear it.
- D (Deep Woods): real and checkable, but few people have heard of it.
In most categories the bulk of the answers are T and B. Keep D for the truly obscure.

THE GOLDEN ANTLER is the one hidden jackpot answer in each category. It is obscure but guessable, and it is never simply the rarest item:
- Once revealed it is undeniably right, and the table says "oh, of course!" or "wait, really?".
- A curious, well-read adult has a fair chance of knowing it or reasoning their way to it, yet almost nobody blurts it out.
- It carries one specific, surprising, true fact.
- In a small or familiar category it is the one everybody forgets.
Good ones:
Name a type of pie -> Stargazy pie: Cornish pie with whole fish heads poking up through the crust.
Name an animal native to South America -> Olinguito: Named in 2013, the Americas' first new carnivore since 1978.
Name a sport that has a goalkeeper -> Motoball: Motorcycles chase the ball; only the goalkeeper stays on foot.
Name a form of pay a worker can receive -> Kill fee: What a magazine pays when it cancels a piece it ordered.
Name a famous painting -> Salvator Mundi: Sold for $450 million, then promptly vanished.
Name a Disney villain -> The Coachman: Pinocchio's child-snatcher, who is never punished.
Name a US state -> North Dakota: The one everybody forgets in a name-all-50 challenge.
Bad ones: a numbered moon, a Latin species name, a village, a term only specialists use, or any of the first dozen answers people say.

RULES
- Every answer must be real and must satisfy every word of the prompt. Never invent, stretch the category or include near-misses. Fewer correct answers beat more doubtful ones.
- Use the most common English name ("Garlic", not "Allium sativum"), kept as short as players would type it.
- Aliases are other things players really type for the same answer: short forms, nicknames, regional, brand, former or scientific names. Never plurals or case variants.
- Family-friendly only.
- Follow the requested output format exactly: plain text, one item per line, with no numbering, headings or commentary.`;

const TAG = { K: 'kindling', T: 'trailhead', B: 'backcountry', D: 'deepwoods' };
// how many angles to search and how many answers to ask for from each
const SEARCH = {
  tiny: { angles: 1, per: 60 },
  small: { angles: 3, per: 50 },
  medium: { angles: 6, per: 50 },
  large: { angles: 8, per: 60 },
  huge: { angles: 9, per: 75 },
};

const coreInstr = (p) => `Category: "${p}"

Write these header lines first, then the answers, in exactly this format:
PROMPT: <the category as one clear "Name a/an/something ..." prompt. Fix typos, but keep the player's meaning and every limit they set.>
SIZE: tiny|small|medium|large|huge <how many valid answers exist: under 40, 40-200, 200-1000, 1000-5000, over 5000>
LOOKUP: <class> or <class> | <entity> or none <only if the valid answers are exactly the members of one encyclopedia class, e.g. "dog breed", "film | Pixar", "country | Africa", "painter". Otherwise none.>
WEB: yes|no <yes only if you can't list the answers reliably from memory: events after your training data, one creator's videos, a very small fandom>
ANGLES: <3 to 9 short, different angles separated by " | " that together cover everything players might say, the ordinary ones first; e.g. for knots: everyday and shoelaces | sailing | climbing and rescue | fishing | neckties | decorative>
K: <answer | alias | alias> <5 to 8 of these lines: the answers most people say first>
T: <answer | alias | alias> <14 to 20 of these lines: other answers most people would get to>

If a category is hateful, sexual or cruel to a real private person, write only "REJECT: <short friendly reason>". Silly, tiny, opinion-based and very obscure categories are all welcome.`;

const angleInstr = (p, angle, others, n, board) => `Category: "${p}"

List up to ${n} valid answers from this angle: ${angle}.${others.length ? ` Other rangers are covering: ${others.join('; ')}. Leave those to them.` : ''}
Start with what players are most likely to say, then go deeper: include the clever and lesser-known answers a well-read player would be proud of. Stop when you run out of answers you are sure of.${board ? `\nAlready on the board, so skip them: ${board}` : ''}
One per line and nothing else: TIER|Name|alias|alias   (TIER is T, B or D, judged against the whole category; aliases are optional)`;

const allInstr = (p, n) => `Category: "${p}"

This category is small, so list every valid answer you are sure of, up to ${n}.
One per line and nothing else: TIER|Name|alias|alias   (TIER is K, T, B or D; aliases are optional)`;

const goldInstr = (p) => `Category: "${p}"

Choose the Golden Antler for this category. Consider a wide range of candidates, test each against every part of the golden definition and every word of the category, and drop any whose fact you aren't certain of.
Give your best 4, strongest first, one per line and nothing else:
GOLD|Name|alias; alias|<% of adults who would recognise it once told>|<the fact: one sentence, under 100 characters, that doesn't just restate the category>`;

const webInstr = (p, n) => `Category: "${p}"

This category needs current or niche facts, so search the web first (official pages and channels, Wikipedia lists, fan wikis, charts, databases) and list only answers the results confirm.
Then write up to ${n} answers, one per line and nothing else: TIER|Name|alias|alias   (TIER is K, T, B or D). Use any view counts, sales or chart positions you saw to set the tier. For videos, songs or episodes the name is the exact title.
Finish with one line for the Golden Antler: GOLD|Name|alias; alias|<% of adults who would recognise it once told>|<the fact, under 100 characters>`;

const JUDGE_SYSTEM = `You are the ranger refereeing New Folder 5, a campfire party game. Players name one answer to a category prompt under time pressure. Decide what a fair, well-informed table would accept.

Accept:
- correct answers, however obscure, silly or missing from the board;
- misspellings and phonetic spellings, singular or plural, short forms, surnames, nicknames, brand, regional, translated or former names, and descriptions that clearly point to one valid answer;
- for open-ended or opinion categories ("something red", "an excuse for being late"), anything a reasonable person would nod at.
Reject:
- answers that break any limit in the prompt (place, date, letter, material and so on);
- things merely related to the category, whole groups that aren't themselves an answer, or the category itself;
- gibberish and invented things. If you have never heard of it and it could plausibly be made up, reject it.

Tiers say how readily players think of the answer: kindling (nearly everyone says it first), trailhead (most people get there within a minute), backcountry (fans and well-read people), deepwoods (few have heard of it).`;

const JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    valid: { type: 'boolean' },
    canonical: { type: 'string', description: 'The usual English name. If it is the same thing as an answer on the board, copy the board wording exactly. Empty if invalid.' },
    tier: { type: 'string', enum: ['kindling', 'trailhead', 'backcountry', 'deepwoods'] },
    why: { type: 'string', description: 'If invalid: the reason in under 60 characters, said to the player kindly. If valid: empty.' },
  },
  required: ['valid', 'canonical', 'tier', 'why'],
  additionalProperties: false,
};

const WEB_TOOL = { type: 'web_search_20260318', name: 'web_search' };
const WEB_TOOL_BASIC = { type: 'web_search_20250305', name: 'web_search' }; // for models and platforms without dynamic filtering

/** One signal that fires when any of these do (AbortSignal.any needs Node 20). */
function anySignal(...signals) {
  const list = signals.filter(Boolean);
  if (list.length < 2) return list[0];
  if (AbortSignal.any) return AbortSignal.any(list);
  const c = new AbortController();
  for (const s of list) { if (s.aborted) { c.abort(s.reason); break; } s.addEventListener('abort', () => c.abort(s.reason), { once: true }); }
  return c.signal;
}

class Limiter {
  constructor(n) { this.n = n; this.active = 0; this.q = []; }
  run(fn, priority = false) {
    return new Promise((resolve, reject) => {
      const task = () => { this.active++; fn().then(resolve, reject).finally(() => { this.active--; this.next(); }); };
      // urgent work (the first answers, a live ruling) never waits behind another trail's long lists
      if (priority || this.active < this.n) task(); else this.q.push(task);
    });
  }
  next() { while (this.q.length && this.active < this.n) this.q.shift()(); }
}

const textOf = (msg) => { const t = (msg?.content || []).filter((b) => b.type === 'text'); return t.length ? t[t.length - 1].text : ''; };
const allText = (msg) => (msg?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
const stripBullet = (l) => l.replace(/^[\s\-*•]+/, '').replace(/^\d+[.)]\s+/, '').trim();

class AIGen {
  constructor({ dataDir, log = console } = {}) {
    this.log = log;
    this.cacheFile = path.join(dataDir, 'generated.json');
    this.cache = new Map(); // promptKey -> def (AI and Wikidata-generated categories)
    this.judgeCache = new Map();
    this.inflight = new Map();
    this.limiter = new Limiter(CONCURRENCY);
    this.downUntil = 0; // after a rejected key or an outage the free sources take over for a while
    this.trouble = null;
    this.strikes = 0;
    try {
      const raw = JSON.parse(fs.readFileSync(this.cacheFile, 'utf8'));
      for (const d of raw) if ((d.v || 0) >= CACHE_VERSION) this.cache.set(d.key, d);
    } catch { /* none yet */ }
    this._client = null;
  }

  get hasKey() { return !!(Anthropic && (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)); }
  get enabled() { return this.hasKey && Date.now() >= this.downUntil; }

  /** For the lobby and /api/health: is Claude on, and if not, why? */
  status() {
    if (!this.hasKey) return { on: false, model: null, reason: 'No API key: using the free sources.' };
    if (!this.enabled) return { on: false, model: MODEL, reason: this.trouble };
    return { on: true, model: MODEL, reason: null };
  }

  get client() {
    if (!this._client) this._client = new Anthropic({ maxRetries: 2 });
    return this._client;
  }

  _params(extra) {
    const p = { model: MODEL, ...extra };
    const betas = [];
    if (USE_FALLBACKS) { betas.push('server-side-fallback-2026-07-01'); p.fallbacks = 'default'; }
    if (FAST && FAST_MODELS.test(p.model)) p.speed = 'fast';
    if (betas.length) p.betas = betas;
    return p;
  }

  _ok() { this.strikes = 0; this.trouble = null; }

  /** Note what went wrong in words a host can act on, and rest the radio if asking again won't help. */
  _failed(err, signal) {
    if (signal?.aborted) return; // we hung up ourselves
    const is = (name) => Anthropic?.[name] && err instanceof Anthropic[name];
    const down = (secs, reason) => {
      if (this.trouble !== reason) this.log.warn?.(`[ai] ${reason} (${cleanText(err.message || '', 160)}) Using the free sources for ${secs}s.`);
      this.trouble = reason;
      this.downUntil = Date.now() + secs * 1000;
    };
    if (is('AuthenticationError')) down(600, 'Claude rejected the API key.');
    else if (is('PermissionDeniedError')) down(600, `This API key isn't allowed to use ${MODEL}.`);
    else if (is('NotFoundError')) down(600, `The model ${MODEL} wasn't found.`);
    else if (is('BadRequestError')) { if (++this.strikes >= 3) down(300, 'Claude is refusing requests: check credit, data retention and model settings.'); }
    else if (is('RateLimitError')) { if (++this.strikes >= 3) down(20, 'Claude is rate-limiting this key.'); }
    else if (++this.strikes >= 4) down(30, 'Claude is unreachable or too slow to answer.'); // outages, dropped lines, our own time limits
  }

  static promptKey(p) { return answerKey(p).slice(0, 120); }

  // ---------------------------------------------------------------- notebook (cache)
  /** Remember a finished generated category (AI or Wikidata) for instant reuse. */
  remember(category, extra = {}) {
    const key = AIGen.promptKey(category.prompt);
    if (!key || category.size < 4) return;
    this.cache.delete(key); // re-insert as newest
    this.cache.set(key, { key, v: CACHE_VERSION, ...category.toJSON(), total: category.size, generated: true, source: category.source, sourceLabel: category.sourceLabel, ...extra });
    let total = 0;
    for (const d of this.cache.values()) total += d.total || 0;
    while (this.cache.size > 1 && (this.cache.size > 300 || total > CACHE_MAX_ENTRIES)) {
      const [k, d] = this.cache.entries().next().value;
      total -= d.total || 0;
      this.cache.delete(k);
    }
    clearTimeout(this._saveT);
    this._saveT = setTimeout(() => fs.writeFile(this.cacheFile, JSON.stringify([...this.cache.values()]), () => {}), 1000);
    this._saveT.unref?.();
  }

  cachedList() {
    return [...this.cache.values()].map((d) => ({ id: d.id, prompt: d.prompt, total: d.total }));
  }

  getCached(prompt) {
    const d = this.cache.get(AIGen.promptKey(polishPrompt(prompt))) || this.cache.get(AIGen.promptKey(prompt));
    return d ? new Category({ ...d, generated: true, sourceLabel: d.sourceLabel || 'Ranger notebook' }) : null;
  }

  // ---------------------------------------------------------------- asking Claude
  /** Stream plain lines into onLine. Lines that arrived before a cut-off still count. Returns the final message. */
  _streamLines(instr, { maxTokens, onLine, signal, priority = false, model = MODEL, effort = 'low', ms = 60000, tools, messages, system = SYSTEM }) {
    return this.limiter.run(async () => {
      if (signal?.aborted) return null;
      const sig = anySignal(signal, AbortSignal.timeout(ms));
      let buf = '';
      const flush = (last) => {
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) { const line = stripBullet(buf.slice(0, nl)); buf = buf.slice(nl + 1); if (line) onLine(line); }
        if (last && buf.trim()) { onLine(stripBullet(buf)); buf = ''; }
      };
      try {
        const stream = this.client.beta.messages.stream(this._params({
          model,
          max_tokens: maxTokens,
          // the same rules open every request, so after the first one they're read from the prompt cache
          system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
          output_config: { effort },
          messages: messages || [{ role: 'user', content: instr }],
          ...(tools ? { tools } : {}),
        }), { signal: sig });
        stream.on('text', (delta) => { buf += delta; flush(false); });
        const msg = await stream.finalMessage();
        // a line cut off by the token limit is half an answer: drop it
        flush(msg.stop_reason !== 'max_tokens');
        if (msg.stop_reason === 'refusal') throw Object.assign(new Error('The ranger would rather not map that one.'), { declined: true });
        this._ok();
        return msg;
      } catch (err) { if (!err.declined) this._failed(err, signal); throw err; }
    }, priority);
  }

  /** One JSON answer. Resends once if the output was cut short or didn't match the schema. */
  async _json(instr, schema, { system = SYSTEM, effort = 'low', maxTokens = 3000, signal, ms = 12000, model = MODEL } = {}) {
    for (let attempt = 0; ; attempt++) {
      let msg;
      try {
        msg = await this.client.beta.messages.create(this._params({
          model,
          max_tokens: maxTokens * (attempt + 1),
          system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
          output_config: { effort, format: { type: 'json_schema', schema } },
          messages: [{ role: 'user', content: instr }],
        }), { signal: anySignal(signal, AbortSignal.timeout(ms)) });
        this._ok();
      } catch (err) { this._failed(err, signal); throw err; }
      if (msg.stop_reason === 'refusal') throw Object.assign(new Error('The ranger would rather not.'), { declined: true });
      if (msg.stop_reason === 'end_turn' || msg.stop_reason === 'stop_sequence') {
        try { return JSON.parse(textOf(msg)); } catch { /* resend */ }
      }
      if (attempt) throw new Error(`Unusable reply (${msg.stop_reason})`);
    }
  }

  // ---------------------------------------------------------------- building a category
  /**
   * Generate a category on the fly. Returns { category, ready, done, abort, how }.
   *  - ready: resolves once the round is playable (~12 answers, or all of a tiny category)
   *  - done:  resolves when the full search is finished
   * `speculative`: someone is still typing. Only the cheap first calls are made until the category is really wanted
   * (a second, ordinary call for the same prompt joins the same job and lets the full search go ahead).
   */
  generate(rawPrompt, { onProgress, speculative = false } = {}) {
    const prompt = polishPrompt(rawPrompt);
    const key = AIGen.promptKey(prompt);
    const cached = this.cache.get(key);
    if (cached) {
      const category = new Category({ ...cached, generated: true });
      return { category, ready: Promise.resolve(category), done: Promise.resolve(category), abort() {}, how: 'cache' };
    }
    const running = this.inflight.get(key);
    if (running) {
      if (!speculative && running.taken) return this._share(running, onProgress); // another campfire is on this very trail
      if (onProgress) running.listeners.add(onProgress);
      if (!speculative) running.commit();
      return running;
    }

    const controller = new AbortController();
    const signal = controller.signal;
    const category = new Category({ id: 'ai-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), prompt, source: 'ai', sourceLabel: 'Ranger-mapped', generated: true, complete: false });
    category.sources = new Set(['ai']);
    // Claude's sense of what comes to mind sets the tiers; outside lists only add answers it missed, and never as easy ones
    category.respectTiers = true;
    category.addFloor = 'backcountry';
    const fromClaude = new Set(); // entry ids Claude itself listed (these skip the audit)
    const listeners = new Set(onProgress ? [onProgress] : []);
    const live = () => !signal.aborted && category.active !== false;

    let rejectReason = null, promptSeen = false, size = null, angles = null, lookup = null, needWeb = hunt.needsWeb(prompt), launched = false;
    if (needWeb) category.web = true;
    const tasks = [];
    let readyResolve, readyReject, isReady = false;
    const ready = new Promise((res, rej) => { readyResolve = res; readyReject = rej; });
    const markReady = () => { if (!isReady && !rejectReason) { isReady = true; readyResolve(category); } };
    let committed, commitDone;
    const commitP = new Promise((r) => { commitDone = r; });
    const commit = () => { if (!committed) { committed = true; job.taken = true; commitDone(); } };

    let lastProgress = 0;
    const progress = (force) => {
      if (!isReady && promptSeen && category.size >= READY_AT) markReady();
      const now = Date.now();
      if (force || now - lastProgress > 150) { lastProgress = now; for (const f of listeners) { try { f(category); } catch { /* a closed room */ } } }
    };
    const put = (tier, raw) => {
      if (!tier || !raw || raw.length > 160) return null;
      const e = category.add(raw, tier);
      if (e) fromClaude.add(e.id);
      progress();
      return e;
    };
    const warn = (what, err) => { if (!signal.aborted) this.log.warn?.(`[ai] ${what} failed for "${prompt}": ${err.message}`); };
    const answerLine = (line) => {
      const parts = line.split('|').map((s) => s.trim());
      const tier = TAG[parts[0].toUpperCase().replace(/[^A-Z]/g, '')];
      if (!tier || parts.length < 2) return null;
      // only the first pass sees the whole category, so only it says what everyone says first
      return put(tier === 'kindling' ? 'trailhead' : tier, parts.slice(1).filter(Boolean).join('|'));
    };

    // ---- the first answers
    const coreLine = (line) => {
      const m = /^(PROMPT|REJECT|SIZE|LOOKUP|WEB|ANGLES|K|T|B|D)\s*[:|]\s*(.+)$/i.exec(line);
      if (!m) return;
      const tag = m[1].toUpperCase(), val = m[2].trim();
      if (tag === 'PROMPT') { category.setPrompt(polishPrompt(val) || category.prompt); promptSeen = true; }
      else if (tag === 'REJECT') { rejectReason = cleanText(val, 140); controller.abort(); readyReject(Object.assign(new Error(rejectReason), { declined: true })); }
      else if (tag === 'SIZE') { const s = val.toLowerCase().match(/tiny|small|medium|large|huge/); size = s ? s[0] : 'medium'; }
      else if (tag === 'LOOKUP') lookup = /^none\b/i.test(val) ? null : cleanText(val.replace(/<.*$/, ''), 80);
      else if (tag === 'WEB') { if (/^yes/i.test(val)) needWeb = category.web = true; }
      else if (tag === 'ANGLES') { angles = val.split('|').map((s) => cleanText(s, 80)).filter(Boolean).slice(0, 9); launch(); }
      else put(TAG[tag], val);
      progress();
    };
    const core = (async () => {
      const go = (effort, maxTokens) => this._streamLines(coreInstr(prompt), { maxTokens, effort, onLine: coreLine, signal, priority: true, ms: 40000 });
      try {
        const msg = await go('low', 8000);
        if (category.size >= 4 || rejectReason) return msg;
      } catch (err) {
        if (err.declined || signal.aborted || !this.enabled) throw err;
        warn('first pass', err);
      }
      return go('medium', 16000); // thin or interrupted: one more try, thinking harder, before anyone falls back to guessing
    })();

    // ---- the Golden Antler
    const goldCands = [];
    const goldLine = (line) => {
      const p = line.split('|').map((s) => s.trim());
      if (!/^gold/i.test(p[0]) || !p[1] || p[1].length > 80) return false;
      const fact = cleanText(p.slice(4).join(' ') || '', 160);
      goldCands.push({ name: cleanText(p[1], 80), aliases: (p[2] || '').split(/[;,]/).map((s) => cleanText(s, 60)).filter((s) => s && !/^(none|n\/a|-)$/i.test(s)), pct: parseFloat(String(p[3]).replace(/[^\d.]/g, '')), fact });
      return true;
    };
    const antler = (async () => {
      await this._streamLines(goldInstr(prompt), { maxTokens: 12000, effort: 'medium', onLine: goldLine, signal, priority: true, ms: 60000 });
      return this._placeGolden(category, goldCands, fromClaude, signal);
    })().catch((err) => { warn('golden antler', err); return false; });
    tasks.push(antler);

    // ---- the full search
    const web = () => {
      category.web = true;
      return this.webHunt(prompt, { signal, onAnswer: (line) => { if (answerLine(line)) { category.sources.add('web'); if (category.size >= READY_AT) promptSeen = true; } }, onGold: goldLine })
        .then((n) => { this.log.info?.(`[ai] web search found ${n} for "${prompt}"`); return n; })
        .catch((err) => { warn('web search', err); return 0; });
    };
    const outside = async () => {
      // Wikidata, if Claude named the exact class; what comes back must overlap with what Claude knows, or it's the wrong sense of the word
      if (lookup) {
        const vet = async (items) => {
          await Promise.race([core.catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
          let hits = 0;
          for (const it of items) if (category.match(it.name || it.label, { typo: 'off' }) && ++hits >= 2) return true;
          return false;
        };
        const job = wikidata.generate(prompt, { into: category, goldenOwner: false, hint: lookup, vet, onProgress: () => { category.sources.add('wikidata'); progress(); } });
        signal.addEventListener('abort', () => job.abort(), { once: true });
        if (await job.done.then(() => true, () => false)) return;
      }
      if (['tiny', 'small', 'medium'].includes(size) && live()) {
        await hunt.listsInto(category, category.prompt, () => { category.sources.add('wikipedia'); progress(); }).catch(() => 0);
      }
    };
    const search = (angle, others, n, board) => this._streamLines(angle ? angleInstr(category.prompt, angle, others, n, board) : allInstr(category.prompt, n), {
      maxTokens: n * 14 + 6000, onLine: answerLine, signal, model: SLICE_MODEL, ms: 75000,
    }).catch((err) => warn(angle ? `search (${angle})` : 'search', err));
    const launch = () => {
      if (launched) return;
      launched = true;
      tasks.push((async () => {
        await commitP; // someone may still be typing: don't pay for the full search yet
        if (!live()) return;
        const plan = SEARCH[size] || SEARCH.medium;
        const list = plan.angles === 1 ? [null] : (angles || []).slice(0, plan.angles);
        if (!list.length) list.push(null);
        const jobs = list.map((a) => search(a, list.filter((x) => x !== a), plan.per));
        if (needWeb) jobs.push(web());
        jobs.push(outside());
        await Promise.allSettled(jobs);
        // optional extra searches for whatever the first pass missed, while the trail is still in play
        for (let w = 0; w < WAVES && live() && size !== 'tiny'; w++) {
          const board = category.entries.map((e) => e.name).slice(0, 500).join(', ');
          await Promise.allSettled(list.map((a) => (live() ? search(a, [], plan.per, board) : null)));
        }
        if (live()) await this._audit(category, fromClaude, signal).catch((err) => warn('audit', err));
      })());
    };

    const settleCore = core.then(() => {
      promptSeen = true;
      launch();
      if (category.size >= 4) markReady(); // a small category is still a category ("Name a Beatle")
    }, (err) => { if (rejectReason) throw err; warn('first pass', err); promptSeen = true; if (category.size >= 4) { launch(); markReady(); } else throw err; });
    settleCore.then(async () => {
      if (isReady || rejectReason) return;
      // Claude couldn't list enough from memory: look on the web before giving up
      await commitP;
      await web();
      if (category.size >= 4) markReady(); else readyReject(new Error('There aren\'t enough answers to that one.'));
    }).catch((err) => { if (!isReady) readyReject(err); });

    const done = (async () => {
      await ready;
      await settleCore.catch(() => {});
      let seen = 0;
      while (seen < tasks.length) { const batch = tasks.slice(seen); seen = tasks.length; await Promise.allSettled(batch); }
      if (goldCands.length && !category.goldenEntry() && live()) await this._placeGolden(category, goldCands, fromClaude, signal).catch(() => {});
      category.complete = true;
      this.inflight.delete(key);
      if (!signal.aborted && category.size >= 4) this.remember(category);
      progress(true);
      return category;
    })();
    done.catch(() => { this.inflight.delete(key); });
    ready.catch(() => { controller.abort(); this.inflight.delete(key); });

    const job = { category, ready, done, commit, taken: false, listeners, abort: () => { controller.abort(); this.inflight.delete(key); }, how: 'ai' };
    this.inflight.set(key, job);
    if (!speculative) commit();
    else setTimeout(() => { if (!committed) job.abort(); }, 90000).unref?.(); // typed, then changed their mind
    return job;
  }

  /** Two campfires asking for the same trail at once each get their own copy (claimed answers must not mix). */
  _share(running, onProgress) {
    const copy = (c, into) => {
      if (!into) return new Category({ ...c.toJSON(), id: c.id + '-b' + Math.random().toString(36).slice(2, 5), generated: true, complete: c.complete, sourceLabel: c.sourceLabel });
      for (const e of c.entries) if (e.tier !== 'golden') into.add([e.name, ...e.aliases].join('|'), e.tier);
      const g = c.goldenEntry();
      if (g && !into.goldenEntry()) into.add([g.name, ...g.aliases].join('|'), 'golden', g.note, 'claude');
      into.complete = true;
      onProgress?.(into);
      return into;
    };
    const job = { category: null, abort() {}, how: 'ai' };
    job.ready = running.ready.then((c) => (job.category = copy(c)));
    job.done = job.ready.then((mine) => running.done.then((c) => copy(c, mine), () => mine));
    job.ready.catch(() => {});
    job.done.catch(() => {});
    return job;
  }

  /**
   * Hide the Golden Antler: the strongest candidate that is right, true, fair, not already claimed and not one
   * of the answers everyone says. A fresh look catches the odd wrong fact before a table reads it out.
   */
  async _placeGolden(category, cands, fromClaude, signal) {
    const find = (c) => [c.name, ...c.aliases].map((n) => category.match(n, { typo: 'off' })?.entry).find(Boolean);
    const open = cands.filter((c) => { const e = find(c); return !(e && (category.isClaimed?.(e) || e.tier === 'kindling')); });
    if (!open.length || signal?.aborted) return false;
    let order = open;
    try {
      const r = await this._json(`Category: "${category.prompt}"

Proposed Golden Antlers, best first:
${open.map((c, i) => `${i + 1}. ${c.name}: ${c.fact}`).join('\n')}

Check each one independently. "valid": it satisfies every word of the category. "true_fact": you are confident the fact is accurate. "fair": it fits the golden definition, so not a usual answer, and not something only a specialist could name.`, {
        type: 'object',
        properties: { checks: { type: 'array', items: { type: 'object', properties: { n: { type: 'integer' }, valid: { type: 'boolean' }, true_fact: { type: 'boolean' }, fair: { type: 'boolean' } }, required: ['n', 'valid', 'true_fact', 'fair'], additionalProperties: false } } },
        required: ['checks'],
        additionalProperties: false,
      }, { signal, ms: 25000, maxTokens: 6000 });
      const by = new Map((r.checks || []).map((c) => [c.n, c]));
      const score = (i) => { const c = by.get(i + 1); return !c ? 1 : !c.valid ? -1 : (c.true_fact ? 2 : 0) + (c.fair ? 1 : 0); };
      order = open.map((c, i) => ({ c, s: score(i), i })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s || a.i - b.i)
        .map((x) => (by.get(x.i + 1) && !by.get(x.i + 1).true_fact ? { ...x.c, fact: '' } : x.c)); // never read out a doubtful fact
    } catch (err) { if (signal?.aborted) throw err; /* the first look already asked for certainty */ }
    for (const c of order) {
      let e = find(c);
      if (e && category.isClaimed?.(e)) continue; // someone got there while we were checking
      if (!e) { e = category.add([c.name, ...c.aliases].join('|'), 'deepwoods'); }
      if (!e) continue;
      fromClaude.add(e.id);
      for (const a of c.aliases) category.addAlias(e, a);
      if (category.offerGolden(e, 'claude', c.fact)) return true;
    }
    return false;
  }

  /** Strike out answers that outside lists got wrong (a country in a list of goat breeds, a film's working title…). */
  async _audit(category, fromClaude, signal) {
    const outside = category.entries.filter((e) => !fromClaude.has(e.id) && e.tier !== 'golden' && !category.isClaimed?.(e));
    if (outside.length < 3) return 0;
    const batch = outside.slice(0, 350);
    const r = await this._json(`Category: "${category.prompt}"

These answers came from outside lists and may include mistakes. Give the numbers of the ones that clearly do NOT satisfy the category: wrong kind of thing, a group or article title rather than an answer, or not family-friendly. An answer you simply haven't heard of is fine, so leave it out of the list.
${batch.map((e, i) => `${i + 1}. ${e.name}`).join('\n')}`, {
      type: 'object', properties: { wrong: { type: 'array', items: { type: 'integer' } } }, required: ['wrong'], additionalProperties: false,
    }, { signal, ms: 45000, maxTokens: 8000, model: SLICE_MODEL });
    const wrong = new Set((r.wrong || []).map((n) => batch[n - 1]).filter((e) => e && !category.isClaimed?.(e)));
    // mostly wrong? then the list itself was the wrong one
    if (wrong.size > batch.length * 0.4) for (const e of outside) if (!category.isClaimed?.(e)) wrong.add(e);
    category.remove(wrong);
    if (wrong.size) this.log.info?.(`[ai] audit removed ${wrong.size} of ${outside.length} outside answers from "${category.prompt}"`);
    return wrong.size;
  }

  /**
   * Deep search with Claude's web search tool, for categories Claude can't list reliably from memory: a YouTube
   * channel's videos, this year's releases, small fandoms. Returns how many answers it found.
   */
  async webHunt(prompt, { signal, onAnswer, onGold, max = 120, maxUses = 5 } = {}) {
    let tool = { ...WEB_TOOL, max_uses: maxUses };
    const messages = [{ role: 'user', content: webInstr(prompt, max) }];
    let found = 0;
    const onLine = (line) => { if (line.includes('|') && !onGold?.(line)) { found++; onAnswer?.(line); } };
    for (let turn = 0; turn < 5 && !signal?.aborted; turn++) {
      let msg;
      try {
        msg = await this._streamLines(null, { maxTokens: 20000, onLine, signal, priority: true, effort: 'low', ms: 120000, tools: [tool], messages });
      } catch (err) {
        if (err?.status === 400 && tool.type === WEB_TOOL.type) { tool = { ...WEB_TOOL_BASIC, max_uses: maxUses }; continue; } // an older model or platform
        throw err;
      }
      // a long server-side search pauses; send it back as it is and it picks up where it left off
      if (msg?.stop_reason !== 'pause_turn') break;
      messages.push({ role: 'assistant', content: msg.content });
    }
    return found;
  }

  // ---------------------------------------------------------------- refereeing
  /** Names worth showing the referee: the ones that look like this answer, plus the usual ones. */
  static nearby(category, answer, max = 45) {
    const words = wordList(answer).filter((w) => w.length >= 3).map((w) => w.slice(0, 5));
    const near = [], usual = [];
    for (const e of category.entries || []) {
      if (near.length < 25 && words.some((w) => [e.name, ...e.aliases].some((n) => wordList(n).some((x) => x.startsWith(w) || w.startsWith(x.slice(0, 5)) && x.length >= 4)))) near.push(e.name);
      else if (usual.length < max && TIER_BY_KEY[e.tier].rank < 2) usual.push(e.name);
    }
    return [...near, ...usual].slice(0, max);
  }

  /**
   * Is an answer that isn't on the map right? Returns { valid, canonical, tier, why }.
   * Throws if Claude couldn't be asked, so that a dropped line is never mistaken for a wrong answer.
   */
  async judge(category, answer) {
    const said = cleanText(answer, 80);
    const ck = AIGen.promptKey(category.prompt) + '::' + answerKey(said);
    const hit = this.judgeCache.get(ck);
    if (hit) return hit;
    const board = AIGen.nearby(category, said);
    const r = await this._json(`Category: "${category.prompt}"
Player's answer: "${said}"
Some answers on the board: ${board.join('; ') || '(none)'}`, JUDGE_SCHEMA, { system: JUDGE_SYSTEM, model: JUDGE_MODEL, maxTokens: 3000, ms: 9000 });
    const out = r.valid ? { valid: true, canonical: cleanText(r.canonical, 80) || said, tier: TIER_BY_KEY[r.tier] ? r.tier : 'backcountry' } : { valid: false, definite: true, why: cleanText(r.why, 90) };
    this._keep(ck, out);
    return out;
  }

  /** Web-checked referee for live or niche trails, when Claude's memory alone says no. ~3–8 s. */
  async webJudge(category, answer) {
    const said = cleanText(answer, 80);
    const ck = 'web::' + AIGen.promptKey(category.prompt) + '::' + answerKey(said);
    const hit = this.judgeCache.get(ck);
    if (hit) return hit;
    const messages = [{ role: 'user', content: `Category: "${category.prompt}"\nPlayer's answer: "${said}"\n\nSearch the web to check it. Finish with exactly one line: "VALID|<canonical name>|<kindling, trailhead, backcountry or deepwoods>" or "INVALID|<reason in under 60 characters>".` }];
    let tool = { ...WEB_TOOL, max_uses: 2 }, msg = null;
    const signal = AbortSignal.timeout(20000);
    for (let turn = 0; turn < 3; turn++) {
      try {
        msg = await this.client.beta.messages.create(this._params({ model: JUDGE_MODEL, max_tokens: 6000, system: JUDGE_SYSTEM, tools: [tool], output_config: { effort: 'low' }, messages }), { signal });
      } catch (err) {
        if (err?.status === 400 && tool.type === WEB_TOOL.type) { tool = { ...WEB_TOOL_BASIC, max_uses: 2 }; continue; }
        this._failed(err); throw err;
      }
      if (msg.stop_reason !== 'pause_turn') break;
      messages.push({ role: 'assistant', content: msg.content });
    }
    const text = allText(msg);
    const m = [...text.matchAll(/(?:^|\n)\W*(IN)?VALID\s*\|\s*([^|\n]+)(?:\|\s*(\w+))?/gi)].pop();
    if (!m) throw new Error('No ruling from the web check');
    const out = m[1] ? { valid: false, definite: true, why: cleanText(m[2], 90) } : { valid: true, canonical: cleanText(m[2], 80), tier: TIER_BY_KEY[(m[3] || '').toLowerCase()] ? m[3].toLowerCase() : 'backcountry', by: 'web' };
    this._keep(ck, out);
    return out;
  }

  _keep(ck, out) {
    this.judgeCache.set(ck, out);
    while (this.judgeCache.size > 4000) this.judgeCache.delete(this.judgeCache.keys().next().value);
  }

  // ---------------------------------------------------------------- writing prompts
  /** Echo Trail: a category that branches off the last answer. */
  async chainPrompt(prevPrompt, lastAnswer, signal) {
    const last = cleanText(lastAnswer, 60);
    const r = await this._json(`The previous category was "${cleanText(prevPrompt, 140)}" and the last answer was "${last}".
Write the next category so that it branches off that answer in a way everyone at the table will follow, such as "Pizza" to "Name a pizza topping", or "Barn owl" to "Name an animal that hunts at night".
Pick something ordinary players can answer: at least 40 valid answers, from obvious to obscure. Don't make "${last}" itself the category's only subject if that would be too narrow.`, {
      type: 'object', properties: { prompt: { type: 'string', description: 'Starts with "Name". Under 90 characters.' } }, required: ['prompt'], additionalProperties: false,
    }, { signal, ms: 9000 });
    const p = polishPrompt(r.prompt);
    if (!p || p.length < 8) throw new Error('No echo prompt');
    return p;
  }

  /** The category list for a whole field guide on one topic. */
  async planPrompts(topic, count, signal) {
    const r = await this._json(`Write ${count} category prompts about "${topic}" for the game. Each starts with "Name", has at least 30 correct answers from obvious to obscure, is clear about what counts, and comes at the topic from a different angle (people, places, things, events, works, terms and so on). Family-friendly.`, {
      type: 'object', properties: { prompts: { type: 'array', items: { type: 'string' } } }, required: ['prompts'], additionalProperties: false,
    }, { signal, ms: 45000, maxTokens: 8000 });
    const prompts = [...new Set((r.prompts || []).map((p) => polishPrompt(p)).filter(Boolean))];
    if (!prompts.length) throw new Error('The ranger could not plan that topic.');
    return prompts.slice(0, count);
  }
}

module.exports = { AIGen, MODEL };
