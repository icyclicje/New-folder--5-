'use strict';
/**
 * The Moose Token. When a game starts, every camper reaches into the bag once with a 1 in 100,000 chance of finding it.
 * If anyone does, the whole game turns gold: a special look for everybody, and every right answer is a Golden Antler.
 *
 * The draw happens on the server with a cryptographic random number; nothing a browser sends can influence it.
 * MIVI_TOKEN_ODDS changes the odds for the whole server (1 = every game), which is how to preview and test it.
 */
const { randomInt } = require('crypto');

const DEFAULT_ODDS = 100000;
function odds() {
  const n = parseInt(process.env.MIVI_TOKEN_ODDS, 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 1e9) : DEFAULT_ODDS;
}
const draw = () => randomInt(odds()) === 0;

module.exports = { draw, odds, DEFAULT_ODDS };
