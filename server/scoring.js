'use strict';
/**
 * What an answer is worth. The tier is most of it; small bonuses reward playing well as well as knowing things.
 *
 *   Quick feet     answered within 3 s of getting the moose: +10 (within 5 s: +5)
 *   Hot trail      from the 3rd good answer in a row without a poof: +5, growing by 5 up to +25
 *   Fresh tracks   a right answer the ranger hadn't mapped, Backcountry or deeper: +15
 *   Close shave    answered with under 1.5 s left on the fuse: +10
 *   Full pack      once a game, for having answered in every regular tier that counts: +50
 */
const { TIER_BY_KEY } = require('./config');

const BONUS = {
  quick: { name: 'Quick feet', icon: '⚡' },
  streak: { name: 'Hot trail', icon: '🔥' },
  fresh: { name: 'Fresh tracks', icon: '🐾' },
  shave: { name: 'Close shave', icon: '😅' },
  pack: { name: 'Full pack', icon: '🎒' },
};
const REGULAR = ['kindling', 'trailhead', 'backcountry', 'deepwoods'];

/**
 * tier: the tier the answer scores as · natural: its tier on the map (differs only in a Moose Token game)
 * streak: good answers in a row, this one included · seen: this camper's answers per tier so far, this one included
 */
function scoreAnswer({ tier, natural = tier, elapsedMs = Infinity, remainingMs = Infinity, streak = 1, fresh = false, seen = null, packDone = false, minRank = 0 }) {
  const base = TIER_BY_KEY[tier].pts;
  const bonuses = [];
  const add = (key, pts) => bonuses.push({ key, name: BONUS[key].name, icon: BONUS[key].icon, pts });
  if (elapsedMs <= 3000) add('quick', 10); else if (elapsedMs <= 5000) add('quick', 5);
  if (remainingMs <= 1500 && elapsedMs > 5000) add('shave', 10);
  if (streak >= 3) add('streak', Math.min(25, (streak - 2) * 5));
  if (fresh && TIER_BY_KEY[natural].rank >= 2) add('fresh', 15);
  const need = REGULAR.filter((t) => TIER_BY_KEY[t].rank >= minRank);
  const pack = !packDone && !!seen && need.every((t) => seen[t] > 0);
  if (pack) add('pack', 50);
  const extra = bonuses.reduce((a, b) => a + b.pts, 0);
  // the marshmallow roasts on what the answer is really worth, so a token game can't hand out endless lives
  return { base, bonuses, total: base + extra, meter: TIER_BY_KEY[natural].pts + extra, pack };
}

/** A few friendly prizes for the results screen. players: [{ id, name, tiers, bestStreak, fastestMs, bonus, answers }] */
function awards(players) {
  const out = [];
  const give = (icon, name, score, text) => {
    const top = players.map((p) => [score(p), p]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]);
    if (!top.length || (top[1] && top[1][0] === top[0][0])) return; // nobody, or a tie
    out.push({ pid: top[0][1].id, player: top[0][1].name, icon, name, text: text(top[0][1]) });
  };
  give('🌲', 'Deepest Explorer', (p) => (p.tiers?.deepwoods || 0) + (p.tiers?.golden || 0), (p) => { const n = (p.tiers.deepwoods || 0) + (p.tiers.golden || 0); return `${n} Deep Woods ${n === 1 ? 'answer' : 'answers'} or better`; });
  give('🔥', 'Hottest Trail', (p) => (p.bestStreak >= 3 ? p.bestStreak : 0), (p) => `${p.bestStreak} good answers in a row`);
  give('⚡', 'Quickest Draw', (p) => (Number.isFinite(p.fastestMs) && p.answers >= 2 ? 1e6 - p.fastestMs : 0), (p) => `${(p.fastestMs / 1000).toFixed(1)} s for one answer`);
  give('🐾', 'Trail Maker', (p) => p.fresh || 0, (p) => `${p.fresh} right ${p.fresh === 1 ? 'answer' : 'answers'} the ranger hadn't mapped`);
  return out;
}

module.exports = { scoreAnswer, awards, BONUS };
