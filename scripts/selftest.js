'use strict';
/**
 * End-to-end smoke test against a running server (default http://localhost:3000).
 *   npm start   (in one terminal)
 *   npm run check
 * Drives real Socket.IO clients through full games, both gimmick modes,
 * quick-play matchmaking, chat/typing relay and the generators.
 * QUICK=1 runs only the rules and sturdiness checks. Against a server started with
 * MIVI_TOKEN_ODDS=1 it also plays a Moose Token game.
 */
const { io } = require('socket.io-client');

const BASE = process.env.BASE || 'http://localhost:3000';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? '  ✔' : '  ✘'} ${msg}`); if (!cond) failures++; };

function client(name) {
  const s = io(BASE, { transports: ['websocket'], forceNew: true });
  const c = { s, name, state: null, events: [], chats: [], typing: [], id: null };
  s.on('state', (st) => { c.state = st; });
  s.on('ev', (ev) => { c.events.push(ev); c.onEv?.(ev); });
  s.on('chat', (m) => c.chats.push(m));
  s.on('typing', (t) => c.typing.push(t));
  c.hints = [];
  s.on('hint', (h) => c.hints.push(h));
  c.emit = (ev, data) => new Promise((res) => s.emit(ev, data, res));
  c.hello = async () => { const r = await c.emit('hello', { name }); c.id = r.profile.id; return r; };
  c.waitEv = (type, ms = 20000, pred = () => true) => new Promise((res, rej) => {
    const found = c.events.find((e) => e.type === type && pred(e) && !e._seen);
    if (found) { found._seen = true; return res(found); }
    const t = setTimeout(() => rej(new Error(`${name}: timeout waiting for ${type}`)), ms);
    const prev = c.onEv;
    c.onEv = (ev) => { prev?.(ev); if (ev.type === type && pred(ev) && !ev._seen) { ev._seen = true; clearTimeout(t); c.onEv = prev; res(ev); } };
  });
  return c;
}

const defCache = new Map();
async function answersFor(catId) {
  if (!defCache.has(catId)) defCache.set(catId, await fetch(`${BASE}/api/category/${encodeURIComponent(catId)}`).then((r) => (r.ok ? r.json() : null)));
  const def = defCache.get(catId);
  if (!def) return [];
  const all = [];
  for (const t of ['kindling', 'trailhead', 'backcountry', 'deepwoods']) for (const a of def.tiers[t] || []) all.push(a.split('|')[0]);
  if (def.golden) all.push(def.golden.answer.split('|')[0]);
  return all;
}

/** Make `c` auto-answer on its turn (until `stopAfter` accepted answers). */
function autoPlay(c, { stopAfter = Infinity, wrongFirst = false } = {}) {
  let answered = 0;
  const used = new Set();
  let catId = null;
  let catDef = null;
  const prev = c.onEv;
  c.onEv = async (ev) => {
    prev?.(ev);
    if (ev.type === 'category') { catId = ev.category.id; used.clear(); catDef = ev.category; }
    if (ev.type === 'accept') used.add(ev.answer.toLowerCase());
    if (ev.type === 'turn' && ev.pid === c.id && answered < stopAfter) {
      const id = catId || c.state?.game?.category?.id;
      let list = id ? await answersFor(id) : [];
      if (!list.length && c.state?.game?.category) {
        // generated categories (leader/echo) aren't fetchable by id — peek via the reveal-less path: use log-free guess
        list = [];
      }
      const pickAns = list.find((a) => !used.has(a.toLowerCase()));
      c.s.emit('typing', { text: (pickAns || 'hmm').slice(0, 3) });
      if (wrongFirst && answered === 0) c.s.emit('submit', { text: 'xyzzy plugh' });
      await sleep(250);
      if (pickAns) { c.s.emit('submit', { text: pickAns }); answered++; }
    }
  };
  return () => answered;
}

/** Rules that need no server: points, bonuses, awards and the Moose Token's odds. */
function paperChecks() {
  console.log('📏 Points and token, on paper');
  const { scoreAnswer, awards } = require('../server/scoring');
  const token = require('../server/token');
  const plain = scoreAnswer({ tier: 'trailhead', elapsedMs: 7000, remainingMs: 5000 });
  ok(plain.total === 30 && !plain.bonuses.length, 'an unhurried Trailhead answer is worth 30');
  const quick = scoreAnswer({ tier: 'deepwoods', elapsedMs: 1200, remainingMs: 9000, streak: 4 });
  ok(quick.total === 90 + 10 + 10, `a quick Deep Woods answer on a 4-streak is worth ${quick.total}`);
  ok(scoreAnswer({ tier: 'golden', streak: 50 }).bonuses[0].pts === 25, 'the streak bonus stops at +25');
  ok(scoreAnswer({ tier: 'kindling', fresh: true }).total === 10, 'an unmapped but common answer earns no Fresh tracks');
  const pack = { tier: 'deepwoods', seen: { kindling: 0, trailhead: 2, backcountry: 1, deepwoods: 1 } };
  ok(!scoreAnswer(pack).pack && scoreAnswer({ ...pack, minRank: 1 }).pack && !scoreAnswer({ ...pack, minRank: 1, packDone: true }).pack, 'Full pack counts only the tiers the mode allows, once');
  const gold = scoreAnswer({ tier: 'golden', natural: 'kindling' });
  ok(gold.total === 150 && gold.meter === 10, 'a token game pays gold but roasts the marshmallow at the normal pace');
  const prizes = awards([
    { id: 'a', name: 'A', tiers: { deepwoods: 2, golden: 0 }, bestStreak: 3, fastestMs: 900, answers: 3, fresh: 0 },
    { id: 'b', name: 'B', tiers: { deepwoods: 1, golden: 0 }, bestStreak: 3, fastestMs: null, answers: 0, fresh: 0 }]);
  ok(prizes.length === 2 && prizes.every((p) => p.pid === 'a'), 'awards go to a clear leader, and ties give none');
  const keep = process.env.MIVI_TOKEN_ODDS;
  delete process.env.MIVI_TOKEN_ODDS;
  ok(token.odds() === 100000, 'the Moose Token is a 1 in 100,000 draw');
  process.env.MIVI_TOKEN_ODDS = '4';
  let hits = 0;
  for (let i = 0; i < 40000; i++) hits += token.draw();
  ok(Math.abs(hits - 10000) < 500, `the draw is fair (${hits} hits in 40,000 at 1 in 4)`);
  if (keep === undefined) delete process.env.MIVI_TOKEN_ODDS; else process.env.MIVI_TOKEN_ODDS = keep;
  console.log('');
}

/** Another answer while the ranger is checking one: played on a real Room, with a ranger whose rulings we hand out. */
async function swapChecks() {
  console.log('🧭 Swapping answers while the ranger checks');
  const { Room } = require('../server/room');
  const { Category } = require('../server/answers');
  const { answerKey } = require('../server/util');
  const rooms = [];
  const setup = (settings = {}) => {
    const evs = [], hints = [], asked = new Map();
    const hub = {
      io: { to: (to) => ({ emit: (name, d) => { if (name === 'ev') evs.push(d); if (name === 'hint') hints.push({ to, ...d }); } }), sockets: { sockets: new Map() } },
      ai: { enabled: false },
      questions: {
        canJudge: () => true,
        judge: (cat, text) => {
          const k = answerKey(text);
          if (!asked.has(k)) { let res; const p = new Promise((r) => { res = r; }); asked.set(k, { p, rule: (v) => { p.settled = v; res(v); return sleep(5); } }); }
          return asked.get(k).p;
        },
        judgedSync: (cat, text) => asked.get(answerKey(text))?.p.settled || null,
      },
    };
    const room = new Room(hub, { code: 'TEST', settings: { mode: 'classic', lives: 3, fuseSec: 10, ...settings } });
    rooms.push(room);
    const join = (id) => room.addHuman({ id, name: id, equipped: {}, rating: 1000 }, { id: 's-' + id, join() {}, emit() {}, data: {} });
    const ann = join('Ann'), bob = join('Bob');
    room.startGame('Ann');
    room.clearAllTimers();
    const g = room.game;
    g.token = null;
    g.category = new Category({ id: 'swap', prompt: 'Name a cheese', golden: { answer: 'Schabziger' }, tiers: { kindling: ['Cheddar', 'Brie', 'Gouda'], trailhead: ['Feta', 'Edam'], backcountry: ['Manchego'], deepwoods: ['Epoisses'] } });
    room.startTurn('Ann');
    const say = (text) => { ann.lastSubmit = 0; room.handleSubmit('Ann', text); return sleep(5); };
    const seen = (type, text) => evs.filter((e) => e.type === type && (text === undefined || e.text === text || e.answer === text)).length;
    return { room, g, evs, hints, asked, ann, bob, say, seen };
  };

  let t = setup();
  await t.say('Wensleydale');
  await t.say('Wensleydale');
  ok(t.g.stage === 'judging' && t.seen('judging') === 1, 'hitting Enter twice on one answer asks the ranger once');
  await t.say('Halloumi');
  ok(t.g.stage === 'judging' && t.g.turn.check.text === 'Halloumi', 'another unmapped answer takes the first one\'s place');
  await t.asked.get(answerKey('Wensleydale')).rule({ valid: true, tier: 'deepwoods' });
  ok(!t.seen('accept') && t.g.turn.pid === 'Ann', 'a late "yes" to the replaced answer changes nothing');
  await t.asked.get(answerKey('Halloumi')).rule({ valid: true, tier: 'backcountry' });
  ok(t.seen('accept', 'Halloumi') === 1 && t.g.turn.pid === 'Bob', 'the new answer is the one that counts');

  t = setup();
  await t.say('Wensleydale');
  await sleep(120);
  const left = t.g.turn.paused;
  await t.say('Cheddar');
  ok(t.seen('accept', 'Cheddar') === 1 && t.g.turn.pid === 'Bob' && t.g.stage === 'turn', 'an answer on the map goes straight in');
  await t.asked.get(answerKey('Wensleydale')).rule({ valid: false });
  ok(!t.seen('reject') && t.g.turn.pid === 'Bob' && left > 9000, 'a late "no" is never heard by the next camper');
  ok(t.ann.fastestMs >= 120, 'time spent thinking of the new answer counts against Quick feet');

  t = setup();
  t.room.relayTyping('Ann', 'Wensleyda');
  await t.say('Wensleydale');
  await sleep(300);
  ok(t.asked.size === 1, 'a half-typed word is not checked once the whole one is in');

  t = setup();
  t.g.usedEntries.add(t.g.category.match('Brie').entry.id);
  await t.say('Wensleydale');
  await t.say('Brie');
  ok(t.seen('reject', 'Brie') === 1 && t.g.stage === 'judging' && t.g.turn.check.text === 'Wensleydale', 'an answer already hiked is refused without costing the running check');
  await t.asked.get(answerKey('Wensleydale')).rule({ valid: true, tier: 'deepwoods' });
  ok(t.seen('accept', 'Wensleydale') === 1, '…and the first answer still counts');

  t = setup();
  for (const a of ['Wensleydale', 'Halloumi', 'Paneer', 'Quark', 'Mizithra']) await t.say(a);
  ok(t.g.stage === 'turn' && !t.g.turn.paused && t.seen('judging') === 3 && t.g.turn.check.text === 'Mizithra', 'swapping can\'t hold the fuse for ever: after three stops it burns while the ranger checks');
  ok(t.hints.some((h) => h.to === 's-Ann' && h.status === 'checking' && h.text === 'Mizithra'), 'the holder is told a check is running even then');
  await t.asked.get(answerKey('Quark')).rule({ valid: true, tier: 'trailhead' });
  ok(!t.seen('accept'), 'swapping works the same with the fuse burning');
  await t.asked.get(answerKey('Mizithra')).rule({ valid: false, why: 'test' });
  ok(t.seen('reject', 'Mizithra') === 1 && !t.g.turn.check, 'the last answer gets its ruling');
  await t.say('Quark');
  ok(t.seen('accept', 'Quark') === 1, 'a replaced answer can be sent again, and the ranger remembers the ruling');

  t = setup();
  await t.say('Wensleydale');
  t.room.relayTyping('Ann', 'Gouda');
  ok(t.hints.at(-1)?.answer === 'Gouda', 'the answer tag keeps working while the ranger checks');
  t.room.relayTyping('Ann', 'Wensleydale');
  ok(t.hints.at(-1)?.status === 'checking', '…and says so when the box holds the answer being checked');
  for (const r of rooms) { r.destroyed = true; r.clearAllTimers(); }
  console.log('');
}

/** Things a browser shouldn't be able to break. */
async function sturdyChecks(tokenOdds) {
  console.log('\n🪵 Sturdiness');
  const S = client('Spruce'), T = client('Tamarack');
  const hi = await S.hello(); await T.hello();
  for (const ev of ['room:settings', 'typing', 'submit', 'chat', 'leader:pick', 'room:kick', 'room:rename', 'room:pack', 'gen:category', 'suggest']) S.s.emit(ev, null);
  const made = await S.emit('room:create', { settings: { mode: 'constructor', gimmick: 'toString', source: '__proto__', lives: 3, fuseSec: 5 } });
  await sleep(200);
  ok(made.ok && S.state?.settings?.mode === 'classic' && S.state.settings.gimmick === 'none', 'null messages and made-up rule names are ignored');
  await T.emit('room:join', { code: made.code });
  // the same camper reconnects on a new socket before the old one is gone
  const S2 = client('Spruce');
  const again = await S2.emit('hello', { name: 'Spruce', token: hi.token });
  S2.id = again.profile.id;
  const elsewhere = new Promise((res) => S.s.once('elsewhere', () => res(true)));
  await S2.emit('room:join', { code: made.code });
  ok(S2.id === S.id && await Promise.race([elsewhere, sleep(1500)]), 'a second tab takes over the seat and the first one is told');
  S.s.close();
  await sleep(500);
  ok(T.state?.players.find((p) => p.id === S.id)?.connected === true, 'the old tab closing does not disconnect the camper');
  // ending during the intro: nothing may start afterwards
  await S2.emit('room:start', {});
  await S2.emit('room:end', {});
  await S2.waitEv('gameover', 3000).catch(() => null);
  await sleep(tokenOdds === 1 ? 7500 : 4000);
  ok(!T.events.some((e) => e.type === 'turn' || e.type === 'category') && T.state?.game?.stage === 'over', 'a game ended during the intro stays ended');
  S2.s.close(); T.s.close();
}

/** Only when the server runs with MIVI_TOKEN_ODDS=1: every game finds the token. */
async function tokenChecks() {
  console.log('\n✨ Moose Token');
  const M = client('Myrtle'), N = client('Nutmeg');
  await M.hello(); await N.hello();
  const room = await M.emit('room:create', { settings: { mode: 'classic', lives: 1, fuseSec: 8 } });
  await N.emit('room:join', { code: room.code });
  await M.emit('room:pack', { pack: { name: 'Colours', categories: [{ prompt: 'Name a colour', golden: { answer: 'Vermilion' }, tiers: { kindling: ['Red', 'Blue', 'Green'], trailhead: ['Teal', 'Pink'], backcountry: ['Maroon'], deepwoods: ['Puce'] } }] } });
  const left = ['Red', 'Blue', 'Green'];
  // the first camper guesses wrong once, then right; after three answers both let the fuse burn
  for (const c of [M, N]) {
    const prev = c.onEv;
    c.onEv = (ev) => {
      prev?.(ev);
      if (ev.type === 'turn' && ev.pid === c.id && left.length) c.s.emit('submit', { text: left.length === 3 ? 'Tuesday' : left.shift() });
      if (ev.type === 'reject' && ev.pid === c.id && ev.text === 'Tuesday') setTimeout(() => c.s.emit('submit', { text: left.shift() }), 300);
    };
  }
  await M.emit('room:start', {});
  const st = await N.waitEv('gamestart', 5000).catch(() => null);
  await sleep(200);
  ok(st?.token?.name && N.state?.game?.token?.pid === st.token.pid, `everyone hears who found it (${st?.token?.name})`);
  const acc = await N.waitEv('accept', 15000).catch(() => null);
  ok(acc?.tier === 'golden' && acc.base === 150, 'a common right answer is a Golden Antler');
  ok(N.events.some((e) => e.type === 'reject' && e.text === 'Tuesday'), 'a wrong answer is still wrong');
  const over = await N.waitEv('gameover', 60000).catch(() => null);
  ok(over?.token && over.results.every((r) => r.unlocks.some((u) => u.id === 'mooseking')), 'everyone in the game keeps the token crown');
  M.s.close(); N.s.close();
}

async function main() {
  console.log(`🦌 New Folder 5 self-test against ${BASE}\n`);
  paperChecks();
  await swapChecks();

  const status = await fetch(`${BASE}/api/status`).then((r) => r.json());
  ok(status.krillion.prompts > 0, `Krillion bank loaded: ${status.krillion.prompts} prompts / ${status.krillion.days} days`);
  ok(status.campfire >= 30, `Campfire Classics loaded: ${status.campfire} categories`);
  const cat = await fetch(`${BASE}/api/catalog`).then((r) => r.json());
  ok(cat.tiers.length === 5 && Object.keys(cat.modes).length >= 6, '5 tiers + 6 modes in catalog');
  if (cat.tokenOdds === 1) await tokenChecks();
  await sturdyChecks(cat.tokenOdds);
  if (process.env.QUICK) return finish();

  // ---------------------------------------------------------- game 1: classic + bot
  console.log('\n🔥 Game 1 — classic, 2 humans + 1 critter bot');
  const A = client('Alder'), B = client('Birch');
  await A.hello(); await B.hello();
  ok(!!A.id && !!B.id && A.id !== B.id, 'two profiles created');
  const created = await A.emit('room:create', { settings: { mode: 'classic', source: 'krillion', lives: 1, fuseSec: 6 } });
  ok(created.ok && /^[A-Z]{4}$/.test(created.code), `room created: ${created.code}`);
  const joined = await B.emit('room:join', { code: created.code });
  ok(joined.ok, 'B joined by code');
  const bad = await B.emit('room:join', { code: 'ZZZZ' });
  ok(!bad.ok, 'bad code rejected: ' + bad.error);
  const bot = await A.emit('room:bot', { action: 'add', level: 'legend' });
  ok(bot.ok, 'critter bot added');
  const notHost = await B.emit('room:start', {});
  ok(!notHost.ok, 'non-host cannot start');
  A.s.emit('chat', { text: 'Who brought the marshmallows?' });
  await sleep(300);
  ok(B.chats.some((m) => m.text === 'Who brought the marshmallows?'), 'chat relayed');

  autoPlay(A, { stopAfter: 3, wrongFirst: true });
  // B never answers → pops & is eliminated (lives 1)
  const start = await A.emit('room:start', {});
  ok(start.ok, 'game started');
  const catEv = await A.waitEv('category', 10000);
  ok(!!catEv.category.prompt, `first category: “${catEv.category.prompt}” (${catEv.category.total} answers)`);
  const rej = await A.waitEv('reject', 40000, (e) => e.pid === A.id).catch(() => null);
  ok(rej && rej.reason === 'unknown', 'wrong guess rejected as not on the map');
  const acc = await B.waitEv('accept', 40000, (e) => e.pid === A.id).catch(() => null);
  ok(!!acc, acc ? `A's answer accepted: ${acc.answer} (${acc.tier}, +${acc.pts})` : 'A answer accepted');
  ok(B.typing.some((t) => t.pid === A.id), 'B saw A typing live');
  const popB = await A.waitEv('pop', 40000, (e) => e.pid === B.id).catch(() => null);
  ok(popB && popB.eliminated, 'B popped and was eliminated');
  ok(Array.isArray(popB?.reveal), `pop revealed ${popB?.reveal?.length} left-over answers`);
  const over = await A.waitEv('gameover', 90000).catch(() => null);
  ok(!!over, over ? `game over — winner: ${over.results.find((r) => r.placement === 1)?.name}` : 'game over');
  ok(over && over.results.length === 3, 'results include all 3 campers');
  await sleep(500);
  A.s.close(); B.s.close();

  // ---------------------------------------------------------- game 2: leader's pick
  console.log("\n🪓 Game 2 — Leader's Pick (special every 2 rounds)");
  const C = client('Cedar'), D = client('Dogwood');
  await C.hello(); await D.hello();
  const r2 = await C.emit('room:create', { settings: { mode: 'classic', gimmick: 'leaderpick', specialEvery: 2, lives: 3, fuseSec: 5, source: 'campfire' } });
  await D.emit('room:join', { code: r2.code });
  autoPlay(C, { stopAfter: 50 });
  await C.emit('room:start', {});
  const special = await C.waitEv('special', 60000).catch(() => null);
  ok(special && special.kind === 'leaderpick' && special.leaderId === C.id, 'special round: C (most lives) gets to carve the sign');
  ok(special && special.totalMs === 40000, `carving time comes from the room rules (${(special?.totalMs || 0) / 1000}s)`);
  const t0 = Date.now();
  C.s.emit('typing', { text: 'Name a type of che' });
  C.s.emit('leader:pick', { text: 'Name a type of cheese' });
  const lcat = await D.waitEv('category', 30000, (e) => e.reason === 'leader').catch(() => null);
  ok(!!lcat, lcat ? `leader category live in ${Date.now() - t0}ms: “${lcat.category.prompt}” (${lcat.category.total} answers, via ${lcat.how})` : 'leader category generated');
  D.s.emit('room:leave', {});
  const over2 = await C.waitEv('gameover', 20000).catch(() => null);
  ok(over2 && over2.winnerId === C.id, 'D forfeits by leaving → C wins');
  C.s.close(); D.s.close();

  // ---------------------------------------------------------- game 3: echo trail
  console.log('\n📣 Game 3 — Echo Trail');
  const E = client('Elm'), F = client('Fir');
  await E.hello(); await F.hello();
  const r3 = await E.emit('room:create', { settings: { mode: 'classic', gimmick: 'echotrail', specialEvery: 2, lives: 3, fuseSec: 5, source: 'krillion' } });
  await F.emit('room:join', { code: r3.code });
  autoPlay(E, { stopAfter: 50 });
  await E.emit('room:start', {});
  const sp3 = await E.waitEv('special', 60000).catch(() => null);
  ok(sp3 && sp3.kind === 'echotrail', `echo round triggered from “${sp3?.from}”`);
  const ecat = await F.waitEv('category', 30000, (e) => e.reason === 'echo').catch(() => null);
  ok(!!ecat, ecat ? `echo category: “${ecat.category.prompt}” (${ecat.category.total} answers, via ${ecat.how})` : 'echo category generated');
  E.s.close(); F.s.close();

  // ---------------------------------------------------------- game 4: custom rules, live hints, trail length
  console.log('\n⚙️ Game 4 — custom rules, live autocorrect hints, trail length');
  const Gk = client('Ginkgo'), Kp = client('Kapok');
  await Gk.hello(); await Kp.hello();
  const rulesPack = { name: 'Rules test', categories: [
    { prompt: 'Name a fruit', golden: { answer: 'Durian' }, tiers: { kindling: ['Apple', 'Banana', 'Orange', 'Grape'], trailhead: ['Mango', 'Kiwi', 'Papaya', 'Peach'], backcountry: ['Lychee', 'Guava'], deepwoods: ['Rambutan'] } },
    { prompt: 'Name a colour', golden: { answer: 'Vermilion' }, tiers: { kindling: ['Red', 'Blue', 'Green', 'Yellow'], trailhead: ['Purple', 'Pink', 'Teal', 'Brown'], backcountry: ['Maroon', 'Indigo'], deepwoods: ['Puce'] } },
  ] };
  const r4R = await Gk.emit('room:create', { settings: { mode: 'classic', lives: 3, fuseSec: 12, trailMax: 2, genTrailMax: 0, tierFloor: 'kindling', moosePath: 'random', pickSec: 999, liveHints: true, revealLeftovers: false } });
  await Kp.emit('room:join', { code: r4R.code });
  await Gk.emit('room:pack', { pack: rulesPack });
  await sleep(300);
  const st4R = Gk.state?.settings || {};
  ok(st4R.trailMax === 2 && st4R.moosePath === 'random' && st4R.tierFloor === 'kindling', 'custom rules saved (trail length 2, random moose path, all tiers count)');
  ok(st4R.pickSec === 90, `out-of-range rules are clamped (pick time 999 → ${st4R.pickSec}s)`);
  const localR = (prompt) => { const d = rulesPack.categories.find((c) => c.prompt === prompt); return d ? Object.values(d.tiers).flat() : []; };
  const used4R = new Set();
  let catNowR = null;
  const answererR = (c, withHints) => {
    const prev = c.onEv;
    c.onEv = async (ev) => {
      prev?.(ev);
      if (ev.type === 'category') { catNowR = ev.category.prompt; used4R.clear(); }
      if (ev.type === 'accept') used4R.add(ev.answer.toLowerCase());
      if (ev.type === 'turn' && ev.pid === c.id) {
        const a = localR(catNowR || c.state?.game?.category?.prompt).find((x) => !used4R.has(x.toLowerCase()));
        if (!a) return;
        if (withHints && !c.hintChecked) {
          c.hintChecked = true;
          c.s.emit('typing', { text: a });
          await sleep(350);
          c.s.emit('typing', { text: a.slice(0, -1) + a.slice(-1).repeat(2) }); // a doubled-letter slip
          await sleep(350);
        }
        c.s.emit('typing', { text: a });
        await sleep(120);
        c.s.emit('submit', { text: a });
      }
    };
  };
  answererR(Gk, true); answererR(Kp, false);
  await Gk.emit('room:start', {});
  const limR = await Gk.waitEv('category', 60000, (e) => e.reason === 'limit').catch(() => null);
  ok(!!limR, limR ? `after 2 answers the moose moved to a fresh trail: “${limR.category.prompt}”` : 'trail length limit moved the moose on');
  ok(Gk.hints.some((h) => h.status === 'match'), 'live hint: exact answer shows ✓ to the holder');
  ok(Gk.hints.some((h) => h.status === 'fuzzy'), 'live hint: a typo shows the autocorrected answer');
  ok(!Kp.hints.some((h) => h.status === 'fuzzy'), 'hints are private to the holder (the other camper never saw the typo hint)');
  Gk.s.close(); Kp.s.close();

  // ---------------------------------------------------------- game 5: every turn is a special round
  console.log('\n🔁 Game 5 — every turn is a special round');
  const Hm = client('Hemlock'), Iw = client('Ironwood');
  await Hm.hello(); await Iw.hello();
  const r5 = await Hm.emit('room:create', { settings: { mode: 'classic', gimmick: 'echotrail', specialEvery: 0, lives: 3, fuseSec: 12 } });
  await Iw.emit('room:join', { code: r5.code });
  await Hm.emit('room:pack', { pack: rulesPack });
  await sleep(300);
  ok(Hm.state?.settings?.specialEvery === 0, 'a special round every turn can be selected');
  let answered5 = false;
  let cat5 = null;
  for (const c of [Hm, Iw]) {
    const prev = c.onEv;
    c.onEv = (ev) => {
      prev?.(ev);
      if (ev.type === 'category') cat5 = ev.category.prompt;
      if (ev.type === 'turn' && ev.pid === c.id && !answered5) {
        const a = localR(cat5 || c.state?.game?.category?.prompt)[0];
        if (a) { answered5 = true; c.s.emit('submit', { text: a }); }
      }
    };
  }
  await Hm.emit('room:start', {});
  const acc5 = await Hm.waitEv('accept', 30000).catch(() => null);
  const sp5 = await Hm.waitEv('special', 5000).catch(() => null);
  ok(!!acc5 && sp5?.kind === 'echotrail', sp5 ? `the accepted answer “${acc5.answer}” started a special round right away (echo of “${sp5.from}”)` : 'an accepted answer starts a special round');
  const after5 = Hm.events.slice(Hm.events.indexOf(acc5)).map((e) => e.type);
  ok(after5.indexOf('special') > 0 && (after5.indexOf('turn') < 0 || after5.indexOf('special') < after5.indexOf('turn')), 'the next camper waits for the special round (no turn starts in between)');
  ok(Hm.state?.game?.specialIn === 0, 'the HUD reports a special round every turn');
  const ecat5 = await Iw.waitEv('category', 30000, (e) => e.reason === 'echo').catch(() => null);
  ok(!!ecat5, ecat5 ? `mid-round echo trail carved: “${ecat5.category.prompt}”` : 'echo category generated mid-round');
  const turn5 = ecat5 ? await Iw.waitEv('turn', 10000, (e) => e.pid === Iw.id).catch(() => null) : null;
  ok(!!turn5, 'play resumes with the next camper on the new trail');
  Hm.s.close(); Iw.s.close();

  // ---------------------------------------------------------- game 6: who carves — take turns
  console.log('\n🔁 Game 6 — Leader\'s Pick, campers take turns carving');
  const Jn = client('Juniper'), Lc = client('Larch');
  await Jn.hello(); await Lc.hello();
  const r6 = await Jn.emit('room:create', { settings: { mode: 'classic', gimmick: 'leaderpick', specialEvery: 0, pickBy: 'rotate', lives: 3, fuseSec: 12 } });
  await Lc.emit('room:join', { code: r6.code });
  await Jn.emit('room:pack', { pack: rulesPack });
  await sleep(300);
  ok(Jn.state?.settings?.pickBy === 'rotate', 'the "take turns" carving rule is saved');
  const pickers = [];
  let cat6 = null;
  const used6 = new Set();
  // carve exact archive prompts (instant), and answer from the live trail's real answer key
  const carve6 = ['Name a dog breed', 'Name any Pokémon', 'Name a Taylor Swift song'];
  for (const c of [Jn, Lc]) {
    const prev = c.onEv;
    c.onEv = async (ev) => {
      prev?.(ev);
      if (ev.type === 'category') { cat6 = ev.category; used6.clear(); }
      if (ev.type === 'accept') used6.add(ev.answer.toLowerCase());
      if (ev.type === 'special' && ev.leaderId === c.id) { pickers.push(ev.leaderId); setTimeout(() => c.s.emit('leader:pick', { text: carve6[(pickers.length - 1) % carve6.length] }), 150); }
      if (ev.type === 'turn' && ev.pid === c.id) {
        const cat = cat6 || c.state?.game?.category;
        const pool = localR(cat?.prompt).length ? localR(cat.prompt) : await answersFor(cat?.id).catch(() => []);
        const a = pool.find((x) => !used6.has(x.toLowerCase()));
        if (a) setTimeout(() => c.s.emit('submit', { text: a }), 120);
      }
    };
  }
  await Jn.emit('room:start', {});
  for (let i = 0; i < 80 && pickers.length < 2; i++) await sleep(250);
  ok(pickers.length >= 2 && pickers[0] !== pickers[1], pickers.length >= 2 ? `two special rounds, two different carvers (${pickers.slice(0, 2).map((id) => (id === Jn.id ? 'Juniper' : 'Larch')).join(' → ')})` : `carver rotation (only ${pickers.length} special round seen)`);
  Jn.s.close(); Lc.s.close();

  // ---------------------------------------------------------- game 7: ending a game
  console.log('\n🌙 Game 7 — ending a game early / after a set number of rounds');
  const Mp = client('Maple'), Ok = client('Oak');
  await Mp.hello(); await Ok.hello();
  const r7 = await Mp.emit('room:create', { settings: { mode: 'classic', lives: 3, fuseSec: 12 } });
  await Ok.emit('room:join', { code: r7.code });
  await Mp.emit('room:pack', { pack: rulesPack });
  await Mp.emit('room:start', {});
  await Mp.waitEv('turn', 15000).catch(() => null);
  const notHost7 = await Ok.emit('room:end', {});
  ok(notHost7 && !notHost7.ok, 'only the host can end the game');
  const endRes = await Mp.emit('room:end', {});
  const over7 = await Ok.waitEv('gameover', 8000).catch(() => null);
  ok(endRes?.ok && !!over7, over7 ? `the host ended it early → results (${over7.tie ? 'shared win' : 'winner ' + (over7.winnerId === Mp.id ? 'Maple' : 'Oak')})` : 'host ends the game early');
  Mp.s.close(); Ok.s.close();
  const Pn = client('Pine'), Qk = client('Quaking');
  await Pn.hello(); await Qk.hello();
  const r7b = await Pn.emit('room:create', { settings: { mode: 'classic', lives: 3, fuseSec: 3, roundLimit: 1 } });
  await Qk.emit('room:join', { code: r7b.code });
  await Pn.emit('room:pack', { pack: rulesPack });
  ok(Pn.state?.settings?.roundLimit === 1, 'game length (1 round) is saved');
  await Pn.emit('room:start', {});
  const over7b = await Pn.waitEv('gameover', 40000).catch(() => null);
  ok(!!over7b && over7b.results.every((x) => x.placement >= 1), over7b ? 'after the last round the game ends on the standings' : 'round limit ends the game');
  Pn.s.close(); Qk.s.close();

  // ---------------------------------------------------------- quick play
  console.log('\n🥾 Quick Trek matchmaking');
  const Q1 = client('Quaking Aspen'), Q2 = client('Quince');
  await Q1.hello(); await Q2.hello();
  const q1 = await Q1.emit('room:quick', {});
  const q2 = await Q2.emit('room:quick', {});
  ok(q1.ok && q2.ok && q1.code === q2.code, `both matched into the same ranked party (${q1.code})`);
  await sleep(400);
  ok(Q1.state?.quick && Q1.state?.autoStartMs > 0, `auto-start countdown running (${Math.round((Q1.state?.autoStartMs || 0) / 1000)}s)`);
  const botTry = await Q1.emit('room:bot', { action: 'add' });
  ok(!botTry.ok, 'no bots allowed in ranked');
  Q1.s.close(); Q2.s.close();

  // ---------------------------------------------------------- duel: one bank, tie when cleared
  console.log('\n⚔️ Duel — one question bank, clear it for a tie');
  const H = client('Hickory'), J = client('Juniper');
  await H.hello(); await J.hello();
  const rd = await H.emit('room:create', { settings: { mode: 'duel', fuseSec: 8 } });
  await J.emit('room:join', { code: rd.code });
  const tiny = { name: 'Tiny trail', categories: [{ prompt: 'Name a primary color', golden: { answer: 'Red' }, tiers: { kindling: ['Blue', 'Yellow'], trailhead: [], backcountry: [], deepwoods: [] } }] };
  const sp = await H.emit('room:pack', { pack: tiny });
  ok(sp.ok, 'duel uses a one-category field guide');
  await sleep(200);
  ok(H.state?.settings?.maxPlayers === 2 && H.state?.settings?.mode === 'duel', 'duel locks the campsite to 2 seats');
  for (const c of [H, J]) {
    const answers = ['Blue', 'Yellow', 'Red'];
    const prev = c.onEv;
    c.onEv = (ev) => { prev?.(ev); if (ev.type === 'turn' && ev.pid === c.id) setTimeout(() => c.s.emit('submit', { text: answers.find((a) => !c.events.some((e) => e.type === 'accept' && e.answer === a)) }), 150); };
  }
  await H.emit('room:start', {});
  const tieOver = await H.waitEv('gameover', 30000).catch(() => null);
  ok(tieOver && tieOver.tie === true && tieOver.results.every((r) => r.placement === 1), 'whole bank hiked → the duel ends in a TIE');
  H.s.close(); J.s.close();

  console.log('\n⚔️ Quick 1v1 matchmaking');
  const D1 = client('Douglas'), D2 = client('Dogwood Jr');
  await D1.hello(); await D2.hello();
  const d1 = await D1.emit('room:quickduel', {});
  const d2 = await D2.emit('room:quickduel', {});
  ok(d1.ok && d2.ok && d1.code === d2.code, `both matched into the same duel (${d1.code})`);
  await sleep(400);
  ok(D1.state?.settings?.mode === 'duel' && D1.state?.autoStartMs > 0 && D1.state.autoStartMs <= 5000, `duel auto-starts in ${Math.round((D1.state?.autoStartMs || 0) / 1000)}s`);
  D1.s.close(); D2.s.close();

  // ---------------------------------------------------------- generators
  console.log('\n🧭 Generators');
  {
    const W = client('Wikiwoods');
    await W.hello();
    const tw = Date.now();
    const g1 = await W.emit('gen:category', { prompt: 'Name a dinosaur', reqId: 'w' });
    const n1 = g1.ok ? Object.values(g1.def.tiers).flat().length + (g1.def.golden ? 1 : 0) : 0;
    ok(g1.ok && n1 > 300 && g1.def.golden, g1.ok ? `“Name a dinosaur” → ${n1} answers via ${g1.how} in ${Date.now() - tw}ms (🦌 golden: ${g1.def.golden?.answer})` : 'dinosaur generation: ' + g1.error);
    if (g1.ok) ok(g1.def.tiers.trailhead.length + g1.def.tiers.backcountry.length > 500, `middle tiers: ${g1.def.tiers.trailhead.length} Trailhead + ${g1.def.tiers.backcountry.length} Backcountry`);
    W.s.close();
  }
  const G = client('Ginkgo');
  await G.hello();
  const tg = Date.now();
  const gen = await G.emit('gen:category', { prompt: 'Name a pizza topping', reqId: 'x' });
  ok(gen.ok, gen.ok ? `category generated in ${Date.now() - tg}ms via ${gen.how}: ${Object.values(gen.def.tiers).flat().length + (gen.def.golden ? 1 : 0)} answers` : 'category generation: ' + gen.error);
  const bankDefs = [];
  G.s.on('bank:category', (d) => bankDefs.push(d.def));
  const done = new Promise((res) => { G.s.on('bank:done', res); G.s.on('bank:error', res); });
  const b = await G.emit('gen:bank', { topic: 'animals', count: 6, reqId: 'y' });
  ok(b.ok, 'topic bank started');
  const bd = await Promise.race([done, sleep(60000)]);
  ok(bd && !bd.error && bankDefs.length >= 3, `topic bank “animals”: ${bankDefs.length} categories (${bankDefs.slice(0, 4).map((d) => d.prompt).join(' / ')}…)`);
  const pack = { name: 'Test Guide', categories: [...bankDefs.slice(0, 3), { prompt: 'Name a primary color', golden: { answer: 'Red' }, tiers: { kindling: ['Blue', 'Yellow'], trailhead: [], backcountry: [], deepwoods: [] } }] };
  const r4 = await G.emit('room:create', { settings: {} });
  const setPack = await G.emit('room:pack', { pack });
  ok(setPack.ok && setPack.count === 4, 'custom field guide applied to room');
  G.s.close();

  finish();
}

function finish() {
  console.log(failures ? `\n❌ ${failures} check(s) failed` : '\n✅ All trails clear!');
  process.exit(failures ? 1 : 0);
}

main().catch((err) => { console.error(err); process.exit(1); });
