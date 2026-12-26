// New Folder 5: Trading Post, Antler Rack (leaderboard), How to Play, and the end-of-game podium.
import { $$, esc, modal, toast, tierVar, bannerStyle, bannerColor, isSpecialBanner } from './ui.js';
import { sfx } from './sfx.js';
import { stumpSVG } from './art.js';
import { mascotSVG, camperSVG } from './critters.js';
import { mooseSVG } from './moose.js';
import { tokenSVG, rackSVG } from './scene.js';
import { mooseFact } from './moosery.js';
import { app } from './main.js';

const TIERS = ['kindling', 'trailhead', 'backcountry', 'deepwoods', 'golden'];

function reqText(req) {
  if (!req) return 'Free';
  if (req.wins != null) return `🔒 ${req.wins} win${req.wins === 1 ? '' : 's'}`;
  if (req.goldens != null) return `🔒 ${req.goldens} Golden Antlers`;
  if (req.rating != null) return `🔒 ${req.rating} rating`;
  if (req.tokens != null) return '🔒 Moose Token game';
  return '🔒';
}
const camper = (eq, opts = {}) => camperSVG(eq?.mascot, eq?.hat, { scarf: bannerColor(eq?.banner, app.catalog), ...opts });

export function openTradingPost() {
  if (!app.me) return;
  const cos = app.catalog.cosmetics;
  let shelf = 'mascot';
  const m = modal({ title: '🛶 The Trading Post', wide: true });
  const render = () => {
    const me = app.me;
    const eq = me.equipped;
    const un = new Set(me.unlocked);
    const items = cos[shelf].map((it) => {
      const isUn = un.has(shelf + ':' + it.id);
      const sel = eq[shelf] === it.id;
      let art = '';
      if (shelf === 'mascot') art = mascotSVG(it.id, eq.hat);
      else if (shelf === 'hat') art = mascotSVG(eq.mascot, it.id);
      else art = `<div class="swatch ${isSpecialBanner(it.color) ? 'banner-' + it.color : ''}" style="${isSpecialBanner(it.color) ? '' : `background:${it.color}`}"></div>`;
      return `<button class="item ${sel ? 'sel' : ''} ${isUn ? '' : 'locked'}" data-id="${it.id}" aria-pressed="${sel}">${art}<span>${esc(it.name)}</span><span class="lock">${isUn ? (sel ? '✔ Wearing' : 'Wear it') : reqText(it.req)}</span></button>`;
    }).join('');
    const bs = bannerStyle(eq.banner, app.catalog);
    const stat = (n, label) => `<div class="stat"><b>${n.toLocaleString()}</b><span>${label}</span></div>`;
    m.body.innerHTML = `
      <div class="tp-top">
        <div class="tp-preview">${camper(eq)}${stumpSVG()}<div class="plate ${bs.cls}" style="${bs.style}">${esc(me.name)}</div></div>
        <div>
          <h3>${me.rankIcon} ${esc(me.rank)}</h3>
          <div class="tp-stats">
            ${stat(me.rating, `Rating (best ${me.peakRating})`)}${stat(me.wins, 'Wins')}${stat(me.games, 'Campfires')}
            <div class="stat"><b>${me.rankedWins}/${me.rankedGames}</b><span>Ranked wins</span></div>
            ${stat(me.goldens, 'Golden Antlers')}${stat(me.answers, 'Answers hiked')}${stat(me.bestScore, 'Best score')}${me.tokens ? stat(me.tokens, `Moose Token${me.tokens === 1 ? '' : 's'}`) : ''}
          </div>
        </div>
      </div>
      <div class="shelf-tabs seg">
        <button class="${shelf === 'mascot' ? 'sel' : ''}" data-shelf="mascot">🦊 Critters</button>
        <button class="${shelf === 'hat' ? 'sel' : ''}" data-shelf="hat">🎩 Hats</button>
        <button class="${shelf === 'banner' ? 'sel' : ''}" data-shelf="banner">🏳️ Banners</button>
      </div>
      <p class="muted" style="margin:0 0 10px">Win campfires with at least 2 human campers to unlock more. Banners colour your name and your neckerchief.</p>
      <div class="shelf">${items}</div>`;
    $$('[data-shelf]', m.body).forEach((b) => b.addEventListener('click', () => { sfx.click(); shelf = b.dataset.shelf; render(); }));
    $$('.item', m.body).forEach((b) => b.addEventListener('click', async () => {
      if (b.classList.contains('locked')) { sfx.reject(); toast(`Still locked. It takes: ${reqText(cos[shelf].find((x) => x.id === b.dataset.id).req).replace('🔒 ', '')}.`, 'err'); return; }
      sfx.click();
      await app.updateProfile({ equipped: { ...app.me.equipped, [shelf]: b.dataset.id } });
      render();
    }));
  };
  render();
}

export async function openLeaderboard() {
  const m = modal({ title: '🏆 The Antler Rack', html: '<p class="muted">Counting antlers…</p>' });
  try {
    const list = await fetch('/api/leaderboard').then((r) => r.json());
    const rack = `<div class="rack-top">${rackSVG(true)}</div>`;
    if (!list.length) { m.body.innerHTML = `${rack}<p class="muted" style="text-align:center">The rack is empty. Take a Quick Trek with another camper and hang the first pair.</p>`; return; }
    m.body.innerHTML = `${rack}<p class="muted" style="margin-top:0;text-align:center">Ranked rating from Quick Treks. Everyone starts at 1000.</p><ol class="lb">${list.map((p, i) => `
      <li><span class="place">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>${mascotSVG(p.equipped?.mascot, p.equipped?.hat)}<span><b>${esc(p.name)}</b><br><small class="muted">${p.rankIcon} ${esc(p.rank)}, ${p.wins} win${p.wins === 1 ? '' : 's'} in ${p.rankedGames} ranked</small></span><span class="rt">${p.rating}</span></li>`).join('')}</ol>`;
  } catch { m.body.innerHTML = '<p class="muted">Couldn\'t reach the lodge. Close this and try again.</p>'; }
}

export function openHowTo() {
  const c = app.catalog;
  const tiers = c.tiers.map((t) => `<tr style="--tc:${tierVar(t.key)}"><td>${t.icon} ${esc(t.name)}</td><td>${esc(t.blurb)}</td><td>${t.pts} pts</td></tr>`).join('');
  const modes = Object.values(c.modes).map((m) => `<li><b>${m.icon} ${esc(m.name)}.</b> ${esc(m.desc)}</li>`).join('');
  const gm = Object.entries(c.gimmicks).filter(([k]) => k !== 'none').map(([, g]) => `<li><b>${g.icon} ${esc(g.name)}.</b> ${esc(g.desc)}</li>`).join('');
  const b = c.bonuses || {};
  const bonus = (key, text) => (b[key] ? `<tr><td style="color:inherit">${b[key].icon} ${esc(b[key].name)}</td><td>${text[0]}</td><td>${text[1]}</td></tr>` : '');
  modal({ title: '🧭 How to Play', wide: true, html: `<div class="howto">
    <div class="cast">${camper({ mascot: 'beaver', hat: 'ranger', banner: 'maple' })}${mooseSVG()}${camper({ mascot: 'fox', hat: 'beanie', banner: 'lake' })}</div>
    <p>Two to eight campers sit around the fire. The <b>Mivimoose</b> gallops to whoever's turn it is and starts to puff up. Type an answer that fits the trail sign and hit <b>Enter</b> before it goes <b>POOF</b>. A right answer sends the moose on to the next camper. If it poofs on you, you lose a life 🔥. The last camper standing wins.</p>
    <ul>
      <li><b>Get ready early.</b> The answer box is always open. Enter counts once the moose is at your stump.</li>
      <li><b>No repeats.</b> An answer that has been hiked is gone until the next category.</li>
      <li><b>Spelling is forgiven.</b> Typos, sound-alikes and surnames count. The tag above your box shows how the ranger reads your answer.</li>
      <li><b>Right but not on the map?</b> The moose holds still while the ranger checks. If your answer is right, it counts. Thought of a better one? Type it and hit Enter, and that one goes in instead.</li>
    </ul>
    <h3>Tiers</h3>
    <p>Every category has five tiers. The rarer your answer, the more it's worth. Each trail hides one <b>Golden Antler</b>: obscure, but something a camper could really think of. It's never just the rarest thing on the list.</p>
    <table class="tier-table">${tiers}</table>
    <h3>Bonus points</h3>
    <table class="tier-table">
      ${bonus('quick', ['Answer within 3 seconds of getting the moose (5 seconds earns half).', '+10'])}
      ${bonus('streak', ['From your 3rd good answer in a row without a poof, growing each time.', '+5 to +25'])}
      ${bonus('fresh', ['A right answer the ranger hadn\'t mapped, Backcountry or rarer.', '+15'])}
      ${bonus('shave', ['Answer with under 1.5 seconds left.', '+10'])}
      ${bonus('pack', ['Once a game: answer in every tier up to Deep Woods.', '+50'])}
    </table>
    <p>Points also roast your marshmallow 🍡. When it's done you earn an <b>extra life</b>, up to one more than you started with.</p>
    <div class="token-note">${tokenSVG()}<div><h3>The Moose Token</h3><p>When a game starts, every camper reaches into the bag once. There's a 1 in ${(c.tokenOdds || 100000).toLocaleString()} chance of pulling out the Moose Token. If anyone does, the whole campsite turns gold for everybody, and every right answer is a Golden Antler.</p></div></div>
    <h3>Game modes</h3><ul>${modes}</ul>
    <h3>Gimmicks</h3><ul>${gm}</ul>
    <h3>Where categories come from</h3>
    <ul>
      <li><b>Krillion Dailies.</b> Every daily Krillion prompt since Dive #1, with thousands of tiered answers each.</li>
      <li><b>Campfire Classics.</b> Hand-built camping categories.</li>
      <li><b>My Field Guide.</b> Your own packs. Write categories by hand, or type any category or topic and let the ranger scout it.</li>
    </ul>
    <h3>Ranked games</h3>
    <p><b>Quick Trek</b> matches you into a party of up to 8. <b>1v1 Duel</b> is two campers, one life each and one category for the whole game; name everything on it and it's a tie. Your rating moves with where you place, and wins unlock gear at the Trading Post.</p>
  </div>` });
}

let resultsModal = null;
export function openResults(ev) {
  resultsModal?.close();
  const top = ev.results.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  const meRes = ev.results.find((r) => r.pid === app.me?.id);
  const podium = order.map((r) => `<div class="step p${r.placement}">${camper(r.equipped)}<div class="block"><b>${esc(r.name)}</b>${['', '1st', '2nd', '3rd'][r.placement] || r.placement}</div></div>`).join('');
  const awards = (ev.awards || []).map((a) => `<div class="award">${a.icon}<span><b>${esc(a.name)}</b><small>${esc(a.player)}, ${esc(a.text)}</small></span></div>`).join('');
  const rows = ev.results.map((r) => {
    const t = r.tiers || {};
    const bar = r.answers ? `<div class="tier-bar" title="${TIERS.filter((k) => t[k]).map((k) => `${t[k]} ${k === 'deepwoods' ? 'Deep Woods' : k === 'golden' ? 'Golden Antler' : k[0].toUpperCase() + k.slice(1)}`).join(', ')}">${TIERS.filter((k) => t[k]).map((k) => `<i style="flex:${t[k]};--tc:${tierVar(k)}"></i>`).join('')}</div>` : '';
    const best = r.best ? `${r.answers} answer${r.answers === 1 ? '' : 's'}, best was ${esc(r.best.text)} for ${r.best.pts}` : 'No answers this time';
    const delta = r.ratingDelta != null ? `<span class="delta ${r.ratingDelta > 0 ? 'up' : r.ratingDelta < 0 ? 'down' : ''}">${r.ratingDelta > 0 ? '+' : ''}${r.ratingDelta} rating, now ${r.rating}</span>` : '';
    return `<li class="${r.pid === app.me?.id ? 'me' : ''}"><span class="place">${r.placement}</span><span><b>${esc(r.name)}</b> ${r.isBot ? '🐾' : ''} ${delta}${bar}<small class="muted">${best}</small></span><span class="total">${r.score.toLocaleString()}<small>${r.bonus ? `${r.bonus} from bonuses` : 'points'}</small></span></li>`;
  }).join('');
  const unlocks = meRes?.unlocks?.length ? `<div class="unlocks">🎁 <b>New at the Trading Post:</b> ${meRes.unlocks.map((u) => esc(u.name)).join(', ')}</div>` : '';
  const winners = ev.results.filter((r) => r.placement === 1);
  const title = ev.tie ? `🤝 ${winners.length > 1 && winners.length < 4 ? `${winners.map((w) => w.name).join(' and ')} tie` : 'A tie'}!` : winners[0] ? `🏆 ${winners[0].name} survives the night!` : '🏕️ The fire burned out';
  resultsModal = modal({ title, html: `
    <div class="podium"><div class="podium-moose">${mooseSVG()}</div>${podium}</div>${awards ? `<div class="awards">${awards}</div>` : ''}
    <ol class="results-list">${rows}</ol>${unlocks}
    <p class="muted" style="text-align:center;margin:12px 0 0">${ev.ranked ? 'Ranked trek, ratings updated. ' : ''}Back to the campsite in a few seconds.</p>
    <p class="moose-fact"><b>Moose fact</b>${esc(mooseFact())}</p>`, onClose: () => { resultsModal = null; } });
  const mine = resultsModal;
  setTimeout(() => { if (resultsModal === mine) mine.close(); }, (ev.resultsMs || 15000) - 300);
}
