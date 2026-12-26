// New Folder 5: the campsite game view.
import { $, $$, esc, toast, modal, tierVar, bannerStyle, bannerColor } from './ui.js';
import { sfx } from './sfx.js';
import { stumpSVG } from './art.js';
import { mascotSVG, camperSVG } from './critters.js';
import { mooseSVG } from './moose.js';
import { TRACK, rackSVG, tokenSVG } from './scene.js';
import { icon } from './icons.js';
import { mooseFact, mooseLine } from './moosery.js';

const TIER_ICON = { kindling: icon('log'), trailhead: icon('boot'), backcountry: icon('tent'), deepwoods: icon('pine'), golden: icon('antler') };
const LIFE = icon('life');
const LOST = icon('ember');
const TIER_NAME = { kindling: 'Kindling', trailhead: 'Trailhead', backcountry: 'Backcountry', deepwoods: 'Deep Woods', golden: 'Golden Antler' };
const REJECT_TEXT = {
  taken: (e) => `🚫 ${e.by || 'Someone'} already hiked “${e.answer}”.`,
  unknown: (e) => (e.why ? `🧭 “${e.text}”: ${e.why}` : null),
  'too-common': (e) => `🪵 “${e.answer}” is too common to count here. Go rarer!`,
  'judge-error': () => '📡 The radio crackled and the ranger missed that. Toss it again, or try another.',
};
// [icon, colour] confetti sets
const PARTICLES = [['leaf', '#e9a23b'], ['maple', '#ef6a2e'], ['leaf', '#9fd97f'], ['maple', '#d9482f'], ['sparkles', '#ffd36a'], ['feather', '#efe3c8'], ['acorn', '#c48a52']];
const GOLDEN_FX = [['sparkles', '#ffe58a'], ['star', '#ffcf4a'], ['antler', '#ffd66e'], ['sparkles', '#fff3c4']];
const TOKEN_FX = [['token', '#ffe58a'], ['antler', '#ffcf4a'], ['sparkles', '#fff3c4'], ['star', '#ffb52e']];
const DEEP_FX = [['pine', '#9fd97f'], ['leaf', '#4fd3c6'], ['sparkles', '#b9a2ff']];

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const fact = () => `<p class="moose-fact"><b>Moose fact</b>${esc(mooseFact())}</p>`;
const TITLE = document.title;

export class GameView {
  constructor(app) {
    this.app = app;
    this.mounted = false;
    this.seatEls = new Map();
    this.layoutKey = '';
    this.timer = { pid: null, end: 0, total: 1, paused: false, hidden: false, start: 0, turnId: 0 };
    this.lastSec = null;
    this.raf = null;
    this.typingSent = 0;
    this.typingTimer = null;
    this.lastHintAt = 0;
    this.mooseAt = { x: 50, y: 40 };
    this.overlayKey = '';
    this.reveal = null;
    this.genInfo = null;
    this.bound = false;
    $('#moose-inner').innerHTML = mooseSVG();
  }

  get me() { return this.app.me?.id; }
  get state() { return this.app.room; }

  // ------------------------------------------------------------ lifecycle
  mount() {
    this.mounted = true;
    if (!this.bound) this.bind();
    this.loop();
    setTimeout(() => $('#answer-input').focus(), 50);
  }

  unmount() {
    this.mounted = false;
    cancelAnimationFrame(this.raf);
    this.seatEls.clear();
    $('#seats').innerHTML = '';
    this.layoutKey = '';
    this.hideOverlay();
    this.setToken(false);
    $('#tracks').innerHTML = '';
    document.title = TITLE;
  }

  /** Dress (or undress) the whole campsite for a Moose Token game. */
  setToken(on) {
    if (this.tokenOn === on) return;
    this.tokenOn = on;
    document.body.classList.toggle('token', on);
    $('#sign-rack').innerHTML = rackSVG(on);
  }

  bind() {
    this.bound = true;
    new ResizeObserver(() => { if (this.mounted) this.placeSeats(); }).observe($('#arena'));
    const input = $('#answer-input');
    input.addEventListener('input', () => { this.sendTyping(); if (!input.value.trim()) this.setHint(null); });
    $('#answer-form').addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
    $$('.sidebar .tab').forEach((t) => t.addEventListener('click', () => {
      sfx.click();
      $$('.sidebar .tab').forEach((x) => x.classList.toggle('active', x === t));
      $$('.sidebar .tab-body').forEach((b) => b.classList.toggle('active', b.id === 'tab-' + t.dataset.tab));
    }));
    $('#sidebar-toggle').addEventListener('click', () => { sfx.click(); $('#sidebar').classList.remove('open'); });
    $('#hud').addEventListener('click', (e) => { if (e.target.closest('[data-radio]')) { sfx.click(); $('#sidebar').classList.toggle('open'); } });
    // type anywhere → goes into the answer box
    document.addEventListener('keydown', (e) => {
      if (!this.mounted || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if ($('#modal-root').children.length) return;
      if (e.key.length === 1 || e.key === 'Backspace') this.focusAnswer();
    });
  }

  focusAnswer() {
    const inp = $('#answer-input');
    if (document.activeElement !== inp) inp.focus({ preventScroll: true });
    const n = inp.value.length;
    try { if (inp.selectionStart === 0 && inp.selectionEnd === 0 && n) inp.setSelectionRange(n, n); } catch { /* ignore */ }
  }

  /** Live autocorrect / ranger preview under the answer box (holder only). */
  onHint(h) {
    if (!this.isMyTurn()) return this.setHint(null);
    const cur = $('#answer-input').value;
    if (h?.text && !same(h.text, cur) && this.hint && same(this.hint.text, cur)) return; // late news about an earlier version of the text
    if (!h || h.status === 'none' || (h.text && !same(h.text, cur))) return this.setHint(null);
    this.setHint(h);
    if (h.start) this.markSent(h.text); // a check with the fuse still burning
  }

  setHint(h) {
    this.hint = h;
    const el = $('#answer-hint');
    if (!el) return;
    if (!h) { el.className = 'answer-hint'; el.innerHTML = ''; return; }
    const txt = {
      match: () => `✓ <b>${esc(h.answer)}</b>`,
      fuzzy: () => `✨ Autocorrect → <b>${esc(h.answer)}</b>`,
      verified: () => `🧭 Ranger verified <b>${esc(h.answer)}</b>`,
      // sent: it's in, and this line is the only place that says another answer can still replace it
      checking: () => (h.sent ? `🧭 Checking <b>${esc(h.text)}</b>. ${innerWidth < 520 ? 'Got another? Send it!' : 'Got another? Type it and hit Enter'}` : '🧭 Ranger checking…'),
      taken: () => `🚫 <b>${esc(h.answer)}</b> already hiked${h.by ? ' by ' + esc(h.by) : ''}`,
      banned: () => `🪵 <b>${esc(h.answer)}</b> is too common to count here`,
    }[h.status];
    if (!txt) return this.setHint(null);
    if (h.sent) $$('#toasts .err').forEach((t) => t.remove()); // old news about the last answer, and it would cover this
    el.className = 'answer-hint show ' + h.status;
    el.innerHTML = txt();
  }

  isMyTurn() {
    const g = this.state?.game;
    return !!g && (g.stage === 'turn' || g.stage === 'judging') && g.turn?.pid === this.me;
  }

  sendTyping(force = false) {
    if (!this.isMyTurn()) return;
    const now = performance.now();
    clearTimeout(this.typingTimer);
    const emit = () => { this.typingSent = performance.now(); this.app.socket.emit('typing', { text: $('#answer-input').value }); };
    if (force || now - this.typingSent > 60) emit();
    else this.typingTimer = setTimeout(emit, 60);
  }

  submit() {
    const input = $('#answer-input');
    const text = input.value.trim();
    if (!text) return;
    const g = this.state?.game;
    if (!this.isMyTurn()) {
      if (performance.now() - this.lastHintAt > 1500) {
        this.lastHintAt = performance.now();
        toast('✋ Hold that answer until the moose reaches your stump.');
      }
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
      return;
    }
    // (while the ranger is checking an answer, a different one takes its place)
    this.sendTyping(true);
    this.app.socket.emit('submit', { text });
  }

  /** The ranger is checking what's in the box: mark it, so typing another idea replaces it. */
  markSent(text) {
    const inp = $('#answer-input');
    if (document.activeElement === inp && same(inp.value, text)) inp.select();
  }

  /** The ruling is in: back to a plain caret, so a typo can be fixed with one keystroke. */
  unmarkSent() {
    const inp = $('#answer-input'), n = inp.value.length;
    if (document.activeElement === inp && n && inp.selectionStart === 0 && inp.selectionEnd === n) inp.setSelectionRange(n, n);
  }

  // ------------------------------------------------------------ state render
  update(s) {
    if (!this.mounted || !s.game) {
      if (s.phase === 'ended' && !s.game) return;
    }
    const g = s.game;
    if (!g) return;
    this.setToken(!!g.token);
    this.renderSeats(s);
    this.renderSign(g);
    this.renderHud(s);
    this.renderMe(s);
    this.renderLog(g);
    this.renderOverlay(s);
    // timer resync
    if (g.turn) {
      const t = this.timer;
      const remainLocal = t.end - performance.now();
      if (t.turnId !== g.turn.id || Math.abs(remainLocal - g.turn.remainingMs) > 350 || t.paused !== g.turn.paused) {
        this.setTimer(g.turn.pid, g.turn.id, g.turn.remainingMs, g.turn.totalMs, g.turn.hidden, g.turn.paused, t.turnId !== g.turn.id);
      }
      if (g.stage === 'turn' || g.stage === 'judging') this.moveMooseTo(g.turn.pid);
    }
    if (g.stage === 'intro' || g.stage === 'picking' || g.stage === 'generating') this.moveMooseHome();
    const bar = $('#answer-bar');
    const mine = this.isMyTurn();
    bar.classList.toggle('myturn', mine);
    bar.classList.toggle('wait', !mine);
    const meP = s.players.find((p) => p.id === this.me);
    bar.classList.toggle('spectating', !meP || meP.spectator || (!meP.alive && g.stage !== 'over'));
    const narrow = innerWidth < 520;
    $('#answer-input').placeholder = !meP || meP.spectator ? (narrow ? 'Watching. You join next game' : 'Watching from the treeline. You\'ll join the next game')
      : !meP.alive ? (narrow ? 'You\'re out. Cheer them on!' : 'You\'re out of the woods. Cheer from the ghost log!')
      : mine ? (narrow ? 'Your turn! Type and hit Enter' : 'Your turn! Type an answer and hit Enter')
      : (narrow ? 'Get an answer ready…' : 'Get an answer ready, the moose is coming…');
  }

  /** Where each camper sits, as an angle: you at the bottom, everyone else clockwise from there. */
  angles(order) {
    const mine = Math.max(0, order.indexOf(this.me));
    const spread = order.length === 6 ? 0.23 : 0; // six leaves two to a side, one right above the other: draw them apart
    return new Map(order.map((pid, i) => { const a = Math.PI / 2 + ((i - mine) * 2 * Math.PI) / order.length; return [pid, a + spread * Math.sin(2 * a)]; }));
  }

  /** Fit the ring of stumps, and the fire inside it, to whatever room the clearing has right now. */
  placeSeats() {
    const arena = $('#arena'), aw = arena.clientWidth, ah = arena.clientHeight;
    const order = [...this.seatEls.keys()];
    if (!order.length || !aw || !ah) return;
    const pct = (px, of) => (px / of) * 100;
    const mineEl = this.seatEls.get(this.me) || this.seatEls.get(order[0]);
    let seatW = Math.round(Math.max(58, Math.min(124, aw * 0.17, ah * 0.2)));
    let h, hMine, top, bottom;
    for (let i = 0; i < 4; i++) {
      arena.style.setProperty('--seat-w', seatW + 'px');
      h = Math.max(...[...this.seatEls.values()].map((el) => el.offsetHeight)); hMine = mineEl.offsetHeight;
      top = pct(h * 0.58 + 38, ah); bottom = 100 - pct(hMine * 0.42 + 5, ah); // 38: room for a speech bubble
      // in a full ring on a short screen, one camper's hat would cover the points of the camper behind: sit smaller
      const spare = ((bottom - top) / 100) * ah * (order.length === 6 ? 0.66 : 0.7) - h;
      if (order.length < 6 || spare >= -4 || seatW <= 58) break;
      seatW = Math.max(58, Math.round(seatW + spare * 0.55));
    }
    arena.style.setProperty('--moose-w', Math.round(Math.max(88, Math.min(176, seatW * 1.5))) + 'px');
    const cy = (top + bottom) / 2, ry = (bottom - top) / 2, rx = Math.min(40, 50 - pct(seatW / 2 + 10, aw));
    this.positions = new Map();
    for (const [pid, a] of this.angles(order)) {
      const p = { x: 50 + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
      this.positions.set(pid, p);
      const el = this.seatEls.get(pid);
      el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.style.zIndex = Math.round(p.y / 10);
      el.classList.toggle('east', p.x > 52); // everyone holds their marshmallow toward the fire
    }
    // the fire burns between your ears and whoever sits opposite
    const floor = (bottom / 100) * ah - hMine * 0.58, ceil = order.length % 2 ? 0 : (top / 100) * ah + h * 0.42;
    const fireW = Math.max(64, Math.min(140, aw * 0.24, (floor - ceil) * 1.15));
    arena.style.setProperty('--fire-w', fireW + 'px');
    arena.style.setProperty('--fire-y', Math.max(ceil + fireW * 0.42, floor - fireW * 0.42) + 'px');
    const g = this.state?.game;
    this.mooseAt = { x: -1, y: -1 };
    if (g?.turn && (g.stage === 'turn' || g.stage === 'judging')) this.moveMooseTo(g.turn.pid); else this.moveMooseHome();
  }

  renderSeats(s) {
    const g = s.game;
    const cat = this.app.catalog;
    const key = g.order.join(',') + '|' + this.me;
    const seats = $('#seats');
    const seatsAreNew = key !== this.layoutKey;
    if (seatsAreNew) {
      this.layoutKey = key;
      seats.innerHTML = '';
      this.seatEls.clear();
      for (const pid of g.order) {
        const el = document.createElement('div');
        el.className = 'seat' + (pid === this.me ? ' mine' : '');
        el.dataset.pid = pid;
        el.innerHTML = `<div class="bubble last hidden"></div><div class="bubble typing hidden"></div>
          <div class="stump"><svg class="ring hidden" viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg>
          <span class="crown hidden">${icon('crown')}</span><span class="ghost">${icon('ghost')}</span><span class="mascot-slot"></span>${stumpSVG()}</div>
          <div class="plate"></div><div class="seat-row"><div class="lives"></div><span class="pts-tag"></span><span class="streak-tag hidden"></span></div><div class="wrongs"></div>`;
        seats.appendChild(el);
        this.seatEls.set(pid, el);
      }
    }
    const byId = new Map(s.players.map((p) => [p.id, p]));
    for (const pid of g.order) {
      const p = byId.get(pid);
      const el = this.seatEls.get(pid);
      if (!p || !el) continue;
      const slot = el.querySelector('.mascot-slot');
      const look = Object.values(p.equipped).join('/');
      if (slot.dataset.look !== look) { slot.dataset.look = look; slot.innerHTML = camperSVG(p.equipped.mascot, p.equipped.hat, { scarf: bannerColor(p.equipped.banner, cat) }); }
      el.classList.toggle('dead', !p.alive);
      el.classList.toggle('off', !p.connected || p.left);
      el.classList.toggle('active', !!g.turn && g.turn.pid === pid && (g.stage === 'turn' || g.stage === 'judging'));
      const plate = el.querySelector('.plate');
      const bs = bannerStyle(p.equipped.banner, cat);
      plate.className = `plate ${bs.cls} ${pid === this.me ? 'me' : ''}`;
      plate.setAttribute('style', bs.style);
      plate.textContent = `${p.isBot ? '🐾 ' : ''}${p.name}${p.left ? ' (left)' : !p.connected ? ' 📡' : ''}`;
      plate.title = `${p.name} · ${p.score} pts`;
      // lives
      let lives = '';
      for (let i = 0; i < p.maxLives; i++) lives += `<span class="life ${i < p.lives ? '' : 'lost'}">${i < p.lives ? LIFE : LOST}</span>`;
      el.querySelector('.lives').innerHTML = p.alive ? lives : `<small>#${p.placement ?? '–'}</small>`;
      // the marshmallow on their stick browns as they get closer to an extra life
      const goal = s.settings.extraLifeGoal;
      slot.style.setProperty('--roast', s.settings.extraLives ? (p.lives >= p.maxLives ? 1 : Math.min(1, p.meter / goal)).toFixed(2) : '0');
      el.querySelector('.pts-tag').textContent = `${p.score.toLocaleString()} pts`;
      const streak = el.querySelector('.streak-tag');
      if (streak.dataset.n !== String(p.streak)) { // re-adding the text replays its little pop
        streak.dataset.n = String(p.streak);
        streak.classList.toggle('hidden', !(p.streak >= 3));
        streak.textContent = `×${p.streak}`;
        streak.title = `Hot trail: ${p.streak} good answers in a row`;
      }
      // last answer bubble
      const last = el.querySelector('.bubble.last');
      const typingVisible = !el.querySelector('.bubble.typing').classList.contains('hidden');
      if (p.lastAnswer && !typingVisible) {
        last.classList.remove('hidden');
        last.style.setProperty('--tc', tierVar(p.lastAnswer.tier));
        last.innerHTML = `${TIER_ICON[p.lastAnswer.tier] || ''}${esc(p.lastAnswer.text)}`;
      } else last.classList.add('hidden');
      // wrong guesses
      const isTurn = g.turn?.pid === pid && (g.stage === 'turn' || g.stage === 'judging');
      el.querySelector('.wrongs').innerHTML = isTurn ? (p.wrong || []).map((w) => `<span class="${w.reason === 'taken' ? 'taken' : w.reason === 'too-common' ? 'toocommon' : ''}">${esc(w.text)}</span>`).join('') : '';
      // crown for leader's pick
      // the crown marks the leader; when campers take turns carving, an axe marks whoever carves next
      const crown = el.querySelector('.crown');
      const badge = g.nextPicker ? 'axe' : 'crown';
      if (crown.dataset.badge !== badge) { crown.dataset.badge = badge; crown.innerHTML = icon(badge); crown.title = badge === 'axe' ? 'Carves the next trail sign' : 'In the lead'; }
      crown.classList.toggle('hidden', !(((g.nextPicker || g.leaderId) === pid) && p.alive));
      if (!isTurn) this.hideTyping(pid);
    }
    if (seatsAreNew) this.placeSeats();
  }

  renderSign(g) {
    const c = g.category;
    const mode = this.app.catalog.modes[this.state.settings.mode];
    if (!c) { $('#cat-prompt').textContent = g.stage === 'intro' ? 'Gathering firewood…' : '…'; $('#cat-src').textContent = ''; $('#tier-chips').innerHTML = ''; return; }
    if (this.signId !== c.id || $('#cat-prompt').textContent !== c.prompt) {
      this.signId = c.id;
      $('#cat-prompt').textContent = c.prompt;
      const sign = $('#trail-sign');
      sign.classList.remove('swing'); void sign.offsetWidth; sign.classList.add('swing');
    }
    $('#cat-src').innerHTML = `${esc(c.sourceLabel || c.source)}${c.total ? `: <b class="count-tick">${c.total.toLocaleString()}</b> answers` : ''}${c.complete === false ? ' <span class="scouting"><span class="spin">🧭</span> and still scouting</span>' : ''}`;
    const minIdx = ['kindling', 'trailhead', 'backcountry', 'deepwoods', 'golden'].indexOf(g.minTier || mode.minTier || 'kindling');
    $('#tier-chips').innerHTML = ['kindling', 'trailhead', 'backcountry', 'deepwoods', 'golden'].map((t, i) =>
      `<span class="tier-chip ${i < minIdx ? 'banned' : ''}" data-t="${t}" style="--tc:${tierVar(t)}" title="${TIER_NAME[t]}: ${this.pts(t)} points">${TIER_ICON[t]} <span class="lbl">${TIER_NAME[t]}</span> <span class="n">${(c.counts?.[t] ?? 0).toLocaleString()}</span></span>`).join('');
  }

  pts(tier) { return this.app.catalog.tiers.find((t) => t.key === tier)?.pts ?? ''; }

  renderHud(s) {
    const g = s.game;
    const cat = this.app.catalog;
    const mode = cat.modes[s.settings.mode];
    const lim = s.settings.roundLimit;
    let html = g.token ? `<span class="pill token-pill">🪙 Moose Token! Every right answer is golden</span>` : '';
    html += `<span class="pill">${mode.icon} ${esc(mode.name)}, round <b>${g.round}</b>${lim && !g.duel ? ` of ${lim}` : ''}</span>`;
    if (s.settings.gimmick !== 'none') {
      const gm = cat.gimmicks[s.settings.gimmick];
      const n = g.specialIn;
      const every = s.settings.specialEvery;
      const label = every === 0 ? '<b>every turn</b>' : every === 1 ? '<b>every round</b>' : n === 0 ? 'now!' : `in <b>${n}</b> round${n === 1 ? '' : 's'}`;
      html += `<span class="pill">${gm.icon} ${esc(gm.name)} ${label}${g.echoFrom && s.settings.gimmick === 'echotrail' ? `, echoing “${esc(g.echoFrom)}”` : ''}</span>`;
    }
    if (g.ranked) html += '<span class="pill">🏅 <b>Ranked</b></span>';
    if (g.duel) html += `<span class="pill duel-pill" title="Name every answer on the trail and it's a tie">⚔️ <b>${g.remaining ?? '?'}</b> answers left${g.category?.complete === false ? ' and still scouting' : ''}</span>`;
    else html += `<span class="pill">🗺️ <b>${g.used}</b> answers hiked${g.trailLeft != null ? `, new trail in <b>${g.trailLeft}</b>` : ''}</span>`;
    html += '<button class="pill hud-radio" data-radio>📻 Radio & Trail Log</button>';
    // the host can call it a night (not in ranked games, which play to the last camper)
    if (s.hostId === this.me && !g.ranked && !s.quick && g.stage !== 'over') html += '<button class="pill hud-end" data-endgame title="End the game now. Most lives wins, then most points">🌙 End game</button>';
    $('#hud').innerHTML = html;
    $('#hud [data-endgame]')?.addEventListener('click', () => this.confirmEnd());
    // the same option in the sidebar, which no overlay covers (intro, a long Leader's Pick)
    const canEnd = s.hostId === this.me && !g.ranked && !s.quick && g.stage !== 'over';
    $('#sidebar-foot').classList.toggle('hidden', !canEnd);
    const eb = $('#btn-endgame');
    if (eb && !eb.dataset.bound) { eb.dataset.bound = '1'; eb.addEventListener('click', () => this.confirmEnd()); }
  }

  confirmEnd() {
    sfx.click();
    const m = modal({ title: 'End the game?', html: `<p class="muted" style="margin-top:0">Everyone still standing is ranked by lives, then points. Campers dead level on both share the win.</p>
      <div class="fg-row" style="justify-content:flex-end"><button class="btn btn-ghost" data-keep>Keep playing</button><button class="btn btn-fire" data-end>🌙 End game</button></div>` });
    m.body.querySelector('[data-keep]').addEventListener('click', () => { sfx.click(); m.close(); });
    m.body.querySelector('[data-end]').addEventListener('click', () => {
      sfx.click();
      this.app.socket.emit('room:end', {}, (res) => { if (res && !res.ok && res.error) toast(res.error, 'err'); });
      m.close();
    });
  }

  renderMe(s) {
    const p = s.players.find((x) => x.id === this.me);
    const el = $('#me-status');
    if (!p) { el.innerHTML = ''; return; }
    let lives = '';
    for (let i = 0; i < p.maxLives; i++) lives += `<span class="life ${i < p.lives ? '' : 'lost'}">${i < p.lives ? LIFE : LOST}</span>`;
    const goal = s.settings.extraLifeGoal;
    const meter = s.settings.extraLives && p.alive
      ? `<div class="me-meter" title="Fill it for an extra life">🍡 ${p.lives >= p.maxLives ? 'Fully roasted' : `${p.meter}/${goal}`}<div class="meter ${p.lives >= p.maxLives ? 'max' : ''}"><i style="width:${Math.min(100, (p.meter / goal) * 100)}%"></i></div></div>` : '';
    el.innerHTML = `${mascotSVG(p.equipped.mascot, p.equipped.hat)}<div><div class="me-lives">${p.spectator ? '👀' : p.alive ? lives : '👻'}<span class="me-score">${p.score.toLocaleString()} pts</span>${p.streak >= 3 ? `<span class="streak-tag" title="Hot trail: ${p.streak} good answers in a row">×${p.streak}</span>` : ''}</div>${meter}</div>`;
  }

  renderLog(g) {
    const ol = $('#trail-log');
    const items = g.log.slice().reverse().map((l) =>
      `<li style="--tc:${tierVar(l.tier)}"><span>${TIER_ICON[l.tier]} <b>${esc(l.text)}</b><small>${esc(l.name)}, ${TIER_NAME[l.tier]}</small></span><b class="pts">+${l.pts}</b></li>`);
    let html = '';
    if (g.category) html += `<li class="log-head">🪧 ${esc(g.category.prompt)}</li>`;
    html += items.join('') || '<li class="muted" style="border:0;background:none">No answers on this trail yet.</li>';
    if (this.reveal && this.reveal.prompt !== g.category?.prompt) {
      html += `<li class="log-head">🔦 Nobody found these (${esc(this.reveal.prompt)})</li>` + this.reveal.items.map((r) =>
        `<li class="reveal" style="--tc:${tierVar(r.tier)}"><span>${TIER_ICON[r.tier]} ${esc(r.text)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span><small>${TIER_NAME[r.tier]}</small></li>`).join('');
    }
    ol.innerHTML = html;
  }

  // ------------------------------------------------------------ overlays
  showOverlay(key, html, bare = false) {
    const ov = $('#stage-overlay');
    let fresh = false;
    if (this.overlayKey !== key) {
      this.overlayKey = key;
      ov.innerHTML = bare ? html : `<div class="overlay-card paper">${html}</div>`;
      fresh = true;
    }
    ov.classList.add('show');
    return { ov, fresh };
  }
  hideOverlay() { this.overlayKey = ''; const ov = $('#stage-overlay'); ov.classList.remove('show'); ov.innerHTML = ''; }

  renderOverlay(s) {
    const g = s.game;
    const byId = new Map(s.players.map((p) => [p.id, p]));
    if (g.stage === 'intro') {
      if (g.token) {
        this.showOverlay('intro-token', `<div class="token-found"><div class="rays"></div><div class="coin">${tokenSVG()}</div>
          <h2>${g.token.pid === this.me ? 'You found' : `${esc(g.token.name)} found`} a Moose Token!</h2>
          <p>That was a 1 in ${(this.tokenOdds || this.app.catalog.tokenOdds).toLocaleString()} pull. The whole campsite is golden now, and every right answer is a Golden Antler.</p>
          <div class="count" id="intro-count"></div></div>`, true);
        return;
      }
      this.showOverlay('intro', `<div class="big">Lighting the campfire…</div><div class="count" id="intro-count">3</div><div class="muted">Type an answer whenever you like. Enter counts once the moose reaches you.</div>${fact()}`);
      return;
    }
    if (g.stage === 'picking' && g.special) {
      const leader = byId.get(g.special.leaderId);
      if (g.special.leaderId === this.me) {
        const by = this.state.settings.pickBy;
        const { fresh } = this.showOverlay('pick-me-' + (this.pickRound = g.round), `<div class="big">🪓 ${by === 'rotate' ? 'Your turn to carve!' : by === 'random' ? 'The ranger picked you!' : 'You have the most lives!'}</div>
          <p class="muted">Carve any category onto the trail sign and the ranger will scout it.</p>
          <form id="pick-form" class="fg-row"><input id="pick-input" maxlength="90" placeholder="e.g. Name a pizza topping" autocomplete="off"><button class="btn btn-fire" type="submit">Carve it 🪓</button></form>
          <div class="suggest-chips" id="pick-sugg"></div>
          <div class="timer-bar"><i id="pick-timer"></i></div>`);
        if (fresh) {
          const inp = $('#pick-input');
          setTimeout(() => inp.focus(), 50);
          const chips = (list) => {
            const box = $('#pick-sugg');
            if (!box) return; // the sign was carved while the suggestions were on their way
            box.innerHTML = list.map((x) => `<button type="button" data-p="${esc(x)}">${esc(x)}</button>`).join('');
            $$('#pick-sugg [data-p]').forEach((b) => b.addEventListener('click', () => { sfx.chop(); this.app.socket.emit('leader:pick', { text: b.dataset.p }); }));
          };
          chips(g.special.suggestions || []);
          let st = null;
          const send = (text) => { if (text.trim().length >= 3) { sfx.chop(); this.app.socket.emit('leader:pick', { text: text.trim() }); } };
          inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(inp.value); } });
          inp.addEventListener('input', () => {
            this.app.socket.emit('typing', { text: inp.value });
            clearTimeout(st);
            st = setTimeout(() => {
              if (inp.value.trim().length < 2) return chips(g.special?.suggestions || []);
              this.app.socket.emit('suggest', { q: inp.value }, (list) => chips((list || []).map((x) => x.prompt).slice(0, 6)));
            }, 220);
          });
          $('#pick-form').addEventListener('submit', (e) => { e.preventDefault(); send(inp.value); });
        }
        this.pickDeadline = performance.now() + (g.special.remainingMs || 0);
        this.pickTotal = g.special.totalMs || 40000;
      } else {
        this.showOverlay('pick-' + g.special.leaderId, `<div class="big">🪓 ${esc(leader?.name || 'The leader')} is carving the next trail sign…</div>
          <div class="carving" id="carving"><span id="carving-text"></span><span class="caret"></span></div>
          <div class="timer-bar"><i id="pick-timer"></i></div><p class="muted">${{ rotate: "Leader's Pick: everyone takes a turn carving.", random: "Leader's Pick: a random camper carves each time." }[this.state.settings.pickBy] || "Leader's Pick: the camper in the lead names the category."}</p>`);
        this.pickDeadline = performance.now() + (g.special.remainingMs || 0);
        this.pickTotal = g.special.totalMs || 40000;
      }
      return;
    }
    if (g.stage === 'generating' && g.special) {
      const { ov } = this.showOverlay('gen-' + (g.special.generating || ''), `<div class="scout"><div class="moose running flip"><div class="moose-inner">${mooseSVG()}</div></div></div>
        <div class="big">${g.special.type === 'echotrail' ? `📣 “${esc(g.special.from || '')}” echoes…` : '🌲 Scouting the trail…'}</div>
        <p class="muted" id="gen-prompt">${esc(g.special.generating || '')}</p>
        <div class="gen-count" id="gen-count">0</div><div class="muted">answers found. The round starts as soon as there are enough.</div>
        <div class="gen-tiers" id="gen-tiers"></div><div class="muted gen-meta" id="gen-meta"></div>${fact()}`);
      this.onGenProgress(this.genInfo || { count: 0, counts: {} }); // draw the (empty) tier columns right away
      return ov;
    }
    this.hideOverlay();
  }

  onGenProgress(d) {
    this.genInfo = d;
    const c = $('#gen-count');
    if (!c) return;
    c.textContent = (d.count ?? 0).toLocaleString();
    if (d.prompt) $('#gen-prompt').textContent = d.prompt;
    const counts = d.counts || {};
    const max = Math.max(1, ...Object.values(counts));
    // live tier columns: watch the middle tiers fill up
    $('#gen-tiers').innerHTML = ['kindling', 'trailhead', 'backcountry', 'deepwoods', 'golden'].map((t) =>
      `<div class="gen-col" style="--tc:${tierVar(t)}"><i style="height:${Math.max(4, ((counts[t] || 0) / max) * 100)}%"></i><b>${(counts[t] || 0).toLocaleString()}</b><span>${TIER_ICON[t]}</span></div>`).join('');
    const SRC = { ai: '🧭 AI ranger', wikidata: '🌐 Wikidata', wikipedia: '📒 Wikipedia', web: '🌐 web search', approx: '🧭 closest match' };
    const src = (d.sources || []).map((s) => SRC[s] || s).join(' + ');
    const meta = $('#gen-meta');
    if (meta) meta.textContent = `${src ? src + ', ' : ''}${d.ms ? (d.ms / 1000).toFixed(1) + 's' : ''}`;
  }

  // ------------------------------------------------------------ typing
  onTyping({ pid, text, carving }) {
    if (carving) { const el = $('#carving-text'); if (el) el.textContent = text; return; }
    if (pid === this.me) return;
    const el = this.seatEls.get(pid);
    if (!el) return;
    const b = el.querySelector('.bubble.typing');
    b.classList.remove('hidden', 'judging');
    b.innerHTML = `${esc(text)}<span class="caret"></span>`;
    el.querySelector('.bubble.last').classList.add('hidden');
  }

  /** Take down "Ranger checking…" once the ranger is done (whatever is typed since stays up). */
  hideChecking(pid) {
    const b = this.seatEls.get(pid)?.querySelector('.bubble.typing.judging');
    if (b) { b.classList.remove('judging'); b.classList.add('hidden'); }
  }

  hideTyping(pid) {
    const el = this.seatEls.get(pid);
    if (!el) return;
    el.querySelector('.bubble.typing').classList.add('hidden');
  }

  // ------------------------------------------------------------ timer + moose
  setTimer(pid, turnId, remainingMs, totalMs, hidden, paused, isNew) {
    this.timer = { pid, turnId, end: performance.now() + remainingMs, total: totalMs, hidden, paused: !!paused, start: isNew ? performance.now() : this.timer.start, remainingAtPause: remainingMs };
    this.lastSec = null;
  }

  seatPos(pid) { return this.positions?.get(pid); }

  /**
   * The moose stands beside the active stump, facing its camper. In a full ring there may be no room right next to
   * them, so it takes the nearest spot that covers nobody else (and stays out of the fire).
   */
  moveMooseTo(pid) {
    const p = this.seatPos(pid);
    if (!p) return;
    const arena = $('#arena'), aw = arena.clientWidth || 1000, ah = arena.clientHeight || 600;
    const mw = $('#moose').offsetWidth || 120, mh = mw * 0.94;
    const px = (q) => ({ x: (q.x / 100) * aw, y: (q.y / 100) * ah });
    const box = (id) => { const el = this.seatEls.get(id), c = px(this.positions.get(id)), w = el.offsetWidth, h = el.offsetHeight; return [c.x - w / 2, c.y - h * 0.58, c.x + w / 2, c.y + h * 0.42]; };
    const overlap = (m, b) => Math.max(0, Math.min(m[2], b[2]) - Math.max(m[0], b[0])) * Math.max(0, Math.min(m[3], b[3]) - Math.max(m[1], b[1])) / (mw * mh);
    const me = px(p), seatW = this.seatEls.get(pid)?.offsetWidth || 100;
    const others = [...this.seatEls.keys()].filter((id) => id !== pid).map(box), own = box(pid);
    const fw = parseFloat(arena.style.getPropertyValue('--fire-w')) || 100, fy = parseFloat(arena.style.getPropertyValue('--fire-y')) || ah / 2;
    const fire = [aw / 2 - fw / 2, fy - fw / 2, aw / 2 + fw / 2, fy + fw / 2];
    const inner = Math.abs(p.x - 50) < 3 ? (p.y > 50 ? -1 : 1) : p.x < 50 ? 1 : -1;
    const near = seatW * 0.5 + mw * 0.5, footY = me.y + seatW * 0.42;
    let best = null;
    for (const side of [inner, -inner]) for (let far = 0; far <= aw * 0.3; far += 18) for (const dy of [0, -0.3, 0.3, -0.6, 0.6]) {
      const x = me.x + side * (near + far), y = Math.min(ah - 6, Math.max(mh * 0.84, footY + dy * mh));
      if (x - mw / 2 < 0 || x + mw / 2 > aw) continue;
      const m = [x - mw * 0.46, y - mh * 0.8, x + mw * 0.46, y + mh * 0.12];
      const cost = others.reduce((n, b) => n + overlap(m, b), 0) * 5 + overlap(m, fire) * 2.5 + overlap(m, own) * 5 + far / 260 + Math.abs(dy) * 0.35 + (side === inner ? 0 : 0.15);
      if (!best || cost < best.cost) best = { cost, x, y, side };
    }
    if (!best) best = { x: Math.max(mw / 2, Math.min(aw - mw / 2, me.x + inner * near)), y: footY, side: inner };
    this.placeMoose((best.x / aw) * 100, (best.y / ah) * 100, best.side > 0 ? 'left' : 'right');
  }

  /** Between turns the moose waits beside the fire. */
  moveMooseHome() { this.placeMoose(innerWidth < 820 ? 26 : 35, 60, 'right'); }

  placeMoose(x, y, face) {
    const m = $('#moose');
    if (Math.abs(x - this.mooseAt.x) < 0.5 && Math.abs(y - this.mooseAt.y) < 0.5) return;
    m.classList.toggle('flip', x > this.mooseAt.x);
    m.classList.add('running');
    if (this.mooseAt.x >= 0) this.leaveTracks(this.mooseAt, { x, y });
    clearTimeout(this.runT);
    this.runT = setTimeout(() => {
      m.classList.remove('running');
      if (face) m.classList.toggle('flip', face === 'right'); // turn to face the camper once arrived
    }, 460);
    this.mooseAt = { x, y };
    m.style.left = x + '%';
    m.style.top = y + '%';
  }

  /** The Mivimoose has opinions. */
  say(mood) {
    const el = $('#moose-say'), text = mooseLine(mood);
    if (!text) return;
    el.textContent = text;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => el.classList.remove('show'), 1700);
  }

  /** Hoof prints along the way from one stump to the next. */
  leaveTracks(a, b) {
    const box = $('#tracks'), w = box.clientWidth, h = box.clientHeight;
    const dx = ((b.x - a.x) / 100) * w, dy = ((b.y - a.y) / 100) * h, len = Math.hypot(dx, dy);
    if (len < 60) return;
    const n = Math.min(12, Math.floor(len / 34)), turn = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    for (let i = 1; i < n; i++) {
      const t = i / n, side = i % 2 ? 7 : -7; // left hoof, right hoof
      const el = document.createElement('i');
      el.className = 'track';
      el.style.cssText = `left:${(a.x + ((dx * t - (dy / len) * side) / w) * 100).toFixed(2)}%;top:${(a.y + ((dy * t + (dx / len) * side) / h) * 100).toFixed(2)}%;transform:rotate(${turn.toFixed(0)}deg);animation-delay:${(t * 0.38).toFixed(2)}s`;
      el.style.opacity = '0';
      el.innerHTML = `<svg viewBox="-9 -11 18 24"><path d="${TRACK}"/></svg>`;
      box.appendChild(el);
      setTimeout(() => el.remove(), 7600);
    }
    while (box.children.length > 60) box.firstChild.remove();
  }

  setTimerText(key) {
    if (this.timerKey === key) return;
    this.timerKey = key;
    $('#moose-timer').innerHTML = key === 'paused' ? icon('compass') : esc(key);
  }

  loop() {
    if (!this.mounted) return;
    this.raf = requestAnimationFrame(() => this.loop());
    const g = this.state?.game;
    const m = $('#moose');
    const timerEl = $('#moose-timer');
    if (!g) return;
    // intro countdown
    if (g.stage === 'intro') {
      const c = $('#intro-count');
      if (c) {
        const left = Math.max(0, (this.introEnd || 0) - performance.now());
        const n = Math.ceil(left / 1000);
        if (c.dataset.n !== String(n)) { c.dataset.n = String(n); c.innerHTML = n ? String(n) : icon('fire'); if (n > 0) sfx.drum(n === 1); }
      }
    }
    // leader pick timer bar
    const pt = $('#pick-timer');
    if (pt && this.pickDeadline) pt.style.transform = `scaleX(${Math.max(0, (this.pickDeadline - performance.now()) / this.pickTotal)})`;

    const active = g.turn && (g.stage === 'turn' || g.stage === 'judging');
    if (!active) {
      m.style.setProperty('--puff', '0');
      m.classList.remove('danger', 'critical');
      if (this.mooseTinted) { this.mooseTinted = false; m.style.removeProperty('--moose-hi'); m.style.removeProperty('--moose-lo'); }
      this.setTimerText('');
      for (const el of this.seatEls.values()) el.querySelector('.ring').classList.add('hidden');
      return;
    }
    const t = this.timer;
    const remaining = t.paused ? t.remainingAtPause : Math.max(0, t.end - performance.now());
    let puff;
    if (t.hidden) {
      const el = (performance.now() - t.start) / 1000;
      puff = Math.min(0.9, 0.12 + 0.75 * (1 - Math.exp(-el / 7))) + Math.sin(performance.now() / 180) * 0.04;
      this.setTimerText('?');
      timerEl.classList.remove('hot');
    } else {
      puff = 1 - remaining / t.total;
      const secs = Math.ceil(remaining / 1000);
      this.setTimerText(t.paused ? 'paused' : String(secs));
      timerEl.classList.toggle('hot', remaining < 3000);
      m.classList.toggle('danger', remaining < 3000 && !t.paused);
      m.classList.toggle('critical', remaining < 1200 && !t.paused);
    }
    // each of these redraws the whole moose, so about 20 times a second is plenty
    const now = performance.now();
    if (!this.mooseTinted || now - (this.moosePaintedAt || 0) >= 48) {
      this.moosePaintedAt = now;
      m.style.setProperty('--puff', puff.toFixed(3));
      // chocolate brown at rest → flushed red when it's about to poof
      const r = Math.round(154 + 101 * puff), gg = Math.round(100 - 8 * puff), b = Math.round(59 + 11 * puff);
      m.style.setProperty('--moose-hi', `rgb(${r},${gg},${b})`);
      m.style.setProperty('--moose-lo', `rgb(${Math.round(90 + 110 * puff)},${Math.round(54 - 14 * puff)},${Math.round(29 + puff)})`);
      this.mooseTinted = true;
    }
    // ring on active seat
    for (const [pid, el] of this.seatEls) {
      const ring = el.querySelector('.ring');
      if (pid !== t.pid || t.hidden) { ring.classList.add('hidden'); continue; }
      ring.classList.remove('hidden');
      ring.classList.toggle('hot', remaining < 3000);
      ring.querySelector('.fg').setAttribute('stroke-dashoffset', String(100 - (remaining / t.total) * 100));
    }
    // ticking
    if (!t.paused) {
      const sec = t.hidden ? Math.floor((performance.now() - t.start) / 1000) : Math.ceil(remaining / 1000);
      if (sec !== this.lastSec) {
        if (this.lastSec !== null) {
          const urgent = !t.hidden && sec <= 3;
          sfx.tick(urgent);
          if (urgent && t.pid === this.me) sfx.heartbeat();
        }
        this.lastSec = sec;
      }
    }
  }

  // ------------------------------------------------------------ events
  arenaPoint(pid) {
    const p = this.seatPos(pid);
    return p ? { x: p.x, y: p.y - 6 } : { x: 50, y: 40 };
  }

  floatText(pid, html, tier) {
    const pt = this.arenaPoint(pid);
    const el = document.createElement('div');
    el.className = 'float-pts';
    el.style.cssText = `left:${pt.x}%;top:${pt.y}%;--tc:${tierVar(tier)}`;
    el.innerHTML = html;
    $('#fx').appendChild(el);
    setTimeout(() => el.remove(), 1900);
  }

  cheer(pid) {
    const el = this.seatEls.get(pid);
    if (!el) return;
    el.classList.remove('cheer'); void el.offsetWidth; el.classList.add('cheer');
    setTimeout(() => el.classList.remove('cheer'), 1500); // the hop is over sooner, the happy face stays on a little
  }

  burst(x, y, n = 26, set = PARTICLES) {
    const fx = $('#fx');
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      const ang = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 160;
      p.style.cssText = `left:${x}%;top:${y}%;--dx:${Math.cos(ang) * dist}px;--dy:${Math.sin(ang) * dist - 30}px;--rot:${Math.random() * 720 - 360}deg;--life:${0.8 + Math.random() * 0.7}s`;
      const [name, colour] = set[Math.floor(Math.random() * set.length)];
      p.style.color = colour;
      p.innerHTML = icon(name);
      fx.appendChild(p);
      setTimeout(() => p.remove(), 1600);
    }
  }

  handleEvent(ev) {
    const s = this.state;
    switch (ev.type) {
      case 'gamestart':
        this.introEnd = performance.now() + (ev.introMs || 3000);
        this.tokenOdds = ev.odds;
        this.reveal = null;
        this.mooseAt = { x: -1, y: -1 };
        this.moveMooseHome();
        if (ev.token) sfx.token(); else sfx.crackle(8, 0.2);
        break;
      case 'category':
        sfx.newCategory();
        this.genInfo = null;
        $('#answer-input').value = ''; // whatever is in the box was meant for the last sign
        this.setHint(null);
        for (const pid of this.seatEls.keys()) this.hideTyping(pid);
        if (ev.reason === 'leader') toast(`🪓 ${ev.by || 'The leader'} carved “${ev.category.prompt}”`, 'good');
        if (ev.reason === 'echo') toast(`📣 “${ev.from}” echoed into: ${ev.category.prompt}`, 'good');
        break;
      case 'turn': {
        const mine = ev.pid === this.me;
        this.setTimer(ev.pid, ev.turnId, ev.remainingMs, ev.totalMs, ev.hidden, false, true);
        this.moveMooseTo(ev.pid);
        this.setHint(null);
        sfx.hooves();
        document.title = mine ? `Your turn! | ${TITLE}` : TITLE; // so a camper in another tab notices
        if (mine) {
          sfx.yourTurn();
          const inp = $('#answer-input');
          const chat = $('#chat-input');
          // don't yank focus away from a half-written radio message
          if (!(document.activeElement === chat && chat.value.trim())) this.focusAnswer();
          if (inp.value.trim()) this.sendTyping(true);
        } else sfx.turn();
        break;
      }
      case 'resume':
        this.hideChecking(ev.pid);
        this.setTimer(ev.pid, ev.turnId, ev.remainingMs, ev.totalMs, this.timer.hidden, false, false);
        break;
      case 'judging': {
        const el = this.seatEls.get(ev.pid);
        if (el) { const b = el.querySelector('.bubble.typing'); b.classList.remove('hidden'); b.classList.add('judging'); b.textContent = `🧭 Ranger checking “${ev.text}”…`; }
        this.timer.paused = true;
        this.timer.remainingAtPause = Math.max(0, this.timer.end - performance.now());
        if (ev.pid === this.me) {
          if (same($('#answer-input').value, ev.text)) this.setHint({ status: 'checking', text: ev.text, sent: true });
          this.markSent(ev.text);
        }
        break;
      }
      case 'accept': {
        this.hideTyping(ev.pid);
        sfx.accept(ev.tier);
        this.cheer(ev.pid);
        this.floatText(ev.pid, `+${ev.pts}<small>${TIER_ICON[ev.tier]} ${TIER_NAME[ev.tier]}</small>${(ev.bonuses || []).map((b) => `<em>${b.icon} ${esc(b.name)} +${b.pts}</em>`).join('')}`, ev.tier);
        const pt = this.arenaPoint(ev.pid);
        const inToken = !!s?.game?.token;
        const has = (k) => (ev.bonuses || []).some((b) => b.key === k);
        this.say(ev.tier === 'golden' ? 'golden' : has('shave') ? 'shave' : ev.tier === 'deepwoods' ? 'deepwoods' : ev.streak >= 5 && has('streak') ? 'streak' : '');
        if (ev.tier === 'deepwoods' || ev.tier === 'golden') this.burst(pt.x, pt.y, 14, inToken ? TOKEN_FX : ev.tier === 'golden' ? GOLDEN_FX : DEEP_FX);
        // in a token game everything is golden, so the big banner is kept for the trail's own Golden Antler
        if (ev.tier === 'golden' && (!inToken || ev.note !== undefined)) {
          const who = s?.players.find((p) => p.id === ev.pid);
          const el = document.createElement('div');
          el.className = 'golden-banner';
          el.innerHTML = `<b>🦌 Golden Antler! 🦌</b>${esc(who?.name || '')} found “${esc(ev.answer)}”${ev.note ? `<i>${esc(ev.note)}</i>` : ''}`;
          $('#fx').appendChild(el);
          setTimeout(() => el.remove(), 4300);
        }
        if (ev.lifeGained) { setTimeout(() => { sfx.extraLife(); this.floatText(ev.pid, '+1 🔥 life!', 'golden'); }, 500); }
        if (ev.pid === this.me) {
          const inp = $('#answer-input');
          // only clear what was submitted — keep anything typed since (pre-typing the next one)
          if (!inp.value.trim() || inp.value.trim().toLowerCase() === String(ev.typed || '').trim().toLowerCase()) inp.value = '';
          this.setHint(null);
          inp.classList.add('good');
          setTimeout(() => inp.classList.remove('good'), 400);
          if (ev.fresh) toast(`🧭 “${ev.answer}” wasn't on the map. The ranger checked, and it counts!`, 'good');
          else if (ev.fuzzy) toast(`✨ Read “${ev.typed}” as ${ev.answer}`, 'good');
        }
        break;
      }
      case 'reject': {
        sfx.reject(ev.reason);
        this.say(ev.reason);
        if (ev.pid === this.me) {
          const inp = $('#answer-input');
          inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
          // keep the text so a typo can be fixed with one keystroke
          this.unmarkSent();
          if (this.hint?.status === 'checking' && same(this.hint.text, ev.text)) this.setHint(null);
          const msg = REJECT_TEXT[ev.reason]?.(ev);
          if (msg) toast(msg, 'err');
        }
        break;
      }
      case 'pop': {
        const m = $('#moose');
        m.classList.remove('danger', 'critical');
        m.classList.add('poof');
        sfx.poof();
        const stage = $('#stage');
        stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
        const x = this.mooseAt.x, y = this.mooseAt.y - 6;
        this.burst(x, y, 34);
        const pt = document.createElement('div');
        pt.className = 'poof-text';
        pt.style.cssText = `left:${x}%;top:${y}%`;
        pt.textContent = 'POOF!';
        $('#fx').appendChild(pt);
        setTimeout(() => pt.remove(), 1400);
        this.hideTyping(ev.pid);
        if (ev.eliminated) setTimeout(() => sfx.howl(), 650);
        if (ev.pid === this.me) toast(ev.eliminated ? `💥 Your moose popped and you're out, in place ${ev.placement}.` : `💥 POOF! You lost a life (${ev.lives} left).`, 'err');
        this.reveal = { prompt: ev.prompt, items: ev.reveal || [] };
        setTimeout(() => {
          m.classList.remove('poof');
          this.mooseAt = { x: -1, y: -1 };
          this.moveMooseHome();
          m.classList.add('reform');
          setTimeout(() => m.classList.remove('reform'), 700);
        }, 900);
        if (s?.game) this.renderLog(s.game);
        break;
      }
      case 'forfeit': {
        const who = s?.players.find((p) => p.id === ev.pid);
        if (who) toast(`🎒 ${who.name} hiked home early.`);
        break;
      }
      case 'special':
        if (ev.kind === 'leaderpick') sfx.chop(); else sfx.echo();
        break;
      case 'generating':
        this.genInfo = null;
        break;
      case 'gameover': {
        const won = ev.winnerId === this.me;
        if (won) sfx.win(); else sfx.lose();
        this.app.openResults(ev);
        break;
      }
      case 'lobby':
        break;
      default:
    }
  }
}
