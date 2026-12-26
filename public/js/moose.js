// New Folder 5 — the Mivimoose, the round and slightly inflatable star of the show.
import { nid, lin, rad, RIM } from './art.js';
import { path, solid, ticks, eye, blush } from './critters.js';

/** A big palmate antler growing up and to the right from (0, 0). */
const PALM = [[0, 2], [4, -5], [10.5, -8.5], [12, -15], [9.4, -22.5, 1], [17, -17.5], [19, -26], [18.6, -35, 1], [25.5, -27], [30, -33], [33.6, -41, 1], [37, -31], [42, -35], [48.6, -39.6, 1], [47.4, -29.6], [52, -30], [59.4, -31, 1], [54, -22.5], [57, -19], [61.4, -14.6, 1], [50, -12], [38, -8.6], [27, -7], [15, .5], [6.5, 7]];

/**
 * Three-quarter view, facing left. What makes it a moose: a long face ending in an overhanging bulb of a nose, a
 * shaggy bell under the chin, a humped shoulder with a mane, broad scoop-shaped antlers, and long legs with pale
 * stockings and split hooves. It carries its bedroll, because it's a camp moose.
 * The body group scales with the CSS var --puff; its colour follows --moose-hi / --moose-lo.
 */
export function mooseSVG() {
  const id = (p) => nid('m' + p);
  const body = id('b'), head = id('h'), snout = id('n'), leg = id('l'), far = id('f'), ear = id('r'), iris = id('e'), bl = id('c'), ant = id('a'), antFar = id('d'), scarf = id('w'), roll = id('o'), hoof = id('u');
  const INK = '#2b150c', DARK = '#3f2413';

  const limb = (cls, x, top, bot, back) => {
    const y = (t) => top + (bot - top) * t;
    const pts = [[x - 8, top], [x - 7.4, y(0.3)], [x - 5, y(0.46)], [x - 5.4, y(0.54)], [x - 4, y(0.7)], [x - 5.4, y(0.86)], [x - 5.6, y(0.9)], [x + 5.6, y(0.9)], [x + 5, y(0.86)], [x + 3.8, y(0.7)], [x + 5, y(0.54)], [x + 5, y(0.46)], [x + 7.6, y(0.3)], [x + 8, top]];
    const sock = `<path d="M${x - 10} ${y(0.56)}l3.4 2.6 2.6-3 3 3.4 3-3.4 2.8 3.2 5.2-2.8V${bot}H${x - 10}Z" fill="${back ? '#b39a78' : '#ead0a8'}"/>`;
    return `<g class="leg ${cls}">${solid(pts, `url(#${back ? far : leg})`, INK, { s: 3, r: 1.3, rim: back ? 0 : 0.6, shade: 0.26, marks: sock })}`
      + `<path d="M${x - 0.4} ${bot - 6.4}H${x - 5.4}Q${x - 8} ${bot - 1.6} ${x - 7} ${bot}Q${x - 3} ${bot + 1.2} ${x - 0.4} ${bot}ZM${x + 0.4} ${bot - 6.4}H${x + 5.4}Q${x + 7.6} ${bot - 1.6} ${x + 6.8} ${bot}Q${x + 3} ${bot + 1.2} ${x + 0.4} ${bot}Z" fill="url(#${hoof})" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
  };
  const antler = (x, y, flip, s, fill, back) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${back ? -6 : -12})">${solid(PALM, `url(#${fill})`, '#5b4022', { s: flip ? -4 : 4, r: flip ? -1.4 : 1.4, rim: back ? 0.5 : 0.35, shade: 0.2, w: 1.9, marks: '<path d="M8 -4Q22 -13 26 -22L19.4 -33M24 -17Q31 -23 33 -37M29 -16Q40 -23 47 -37M34 -14Q46 -20 57 -30M38 -12Q48 -15 59 -15" stroke="#8d6a3c" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".42"/><path d="M7 -5Q16 -12 20.6 -20M29 -22Q31 -28 33 -34M40 -25L46 -34" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".6"/>' })}</g>`;

  const BODY = [[60, 72], [66, 57], [75, 46], [81, 38.6, 1], [86.6, 42], [92, 35.4, 1], [97.6, 41], [104.4, 37.4, 1], [108.6, 43.6], [122, 46.4], [135, 54.6], [143.4, 67], [145.6, 82], [141.4, 97], [131, 108.6], [122.6, 113], [118, 119, 1], [111.4, 115.8], [104.6, 121, 1], [98.4, 116.8], [91, 120.6, 1], [85, 116], [72, 111.6], [62, 101.6], [57, 88]];
  const HEAD = [[64, 34.6], [55.6, 39.6], [49.6, 48.6], [42.4, 56], [31.4, 59], [20.6, 64], [13.6, 73.4], [13.6, 84], [19.6, 91.6], [28, 94.6], [39, 95.4], [49, 93], [58, 90.4], [66, 91, 1], [68.4, 86.4], [75.6, 85.4, 1], [78, 78.6], [85.6, 73.4, 1], [85.6, 65], [87.4, 54], [84.4, 43], [75.6, 35.2]];
  const HEADSHADE = [[60, 72], [70, 62], [92, 60], [104, 74], [102, 96], [86, 108], [66, 102]];

  return `<svg class="moose-svg" viewBox="0 0 160 150" overflow="visible" aria-hidden="true">
    <defs>
      <radialGradient id="${body}" cx="38%" cy="16%" r="92%"><stop offset="0" style="stop-color:var(--moose-hi,#9a643b)"/><stop offset="1" style="stop-color:var(--moose-lo,#5a361d)"/></radialGradient>
      ${rad(head, [[0, '#c08555'], [0.5, '#9a643b'], [1, '#6b4226']], '62%', '12%', '95%')}${rad(snout, [[0, '#f0c79c'], [0.6, '#d29f71'], [1, '#a87147']], '38%', '22%', '85%')}
      ${lin(leg, '#7a4b2a', '#4b2c17')}${lin(far, '#4b2c17', '#331c0e')}${lin(hoof, '#54382a', '#1d0f09')}${lin(ear, '#a56d42', '#5e3820')}
      ${lin(ant, '#fff6df', '#cfa86c')}${lin(antFar, '#eedcb6', '#b38c55')}${lin(scarf, '#ff6a52', '#b3271b')}${lin(roll, '#5fae8f', '#2b6a5c')}
      <linearGradient id="${iris}" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="#3a1e0e"/><stop offset=".95" stop-color="#c4803f"/></linearGradient>
      ${rad(bl, [[0, '#ff7f92', 0.6], [1, '#ff7f92', 0]], '50%', '50%', '50%')}
    </defs>
    <ellipse class="m-shadow" cx="97" cy="141" rx="50" ry="6" fill="#000" opacity=".34"/>
    <g class="m-legs">${limb('l2', 83, 94, 136, true)}${limb('l4', 125, 92, 136, true)}${limb('l1', 70, 96, 140.4)}${limb('l3', 114, 96, 140.4)}</g>
    <g class="m-body">
      <g class="m-tail">${solid([[139, 66], [146, 62], [152, 66], [155, 74, 1], [150.6, 75], [150, 81, 1], [144.6, 77.4], [139, 76]], DARK, INK, { s: 2.6, r: 1.2 })}</g>
      ${solid(BODY, `url(#${body})`, INK, { s: 8, r: 2.4, w: 2, marks: `<path d="M56 100Q80 92 104 104Q124 110 140 98V124H56Z" fill="#f3d4a6" opacity=".26"/><path d="M58 76C64 54 78 38 94 36L112 40Q100 48 94 58L88 55 86 65 79 61 77 72 70 68 67 80Z" fill="${DARK}" opacity=".42"/><ellipse cx="116" cy="57" rx="19" ry="7" fill="#fff" opacity=".2" transform="rotate(16 116 57)"/>`
        + ticks('112,72,2.4,4 120,66,2.4,4 129,74,2,5 122,84,2,5 132,88,1,5 114,92,1.6,5 124,99,.6,4 106,84,1.6,5 137,79,1,5', '#2b150c', 0.32, 1.6) + ticks('92,41,-2,6 99,42,-1,6 85,46,-3,6 106,46,.6,6', '#c9905e', 0.55, 1.6) })}
      <g class="m-roll"><path d="M103 44Q107 80 104 118M126 47Q134 80 124 113" stroke="${INK}" stroke-width="5" fill="none"/><path d="M103 44Q107 80 104 118M126 47Q134 80 124 113" stroke="#a5683a" stroke-width="2.6" fill="none"/>
        ${solid([[97, 38], [100, 31], [108, 28.4], [122, 30], [133, 34.6], [137, 41], [135.4, 49], [129, 53], [115, 51], [102, 47.4]], `url(#${roll})`, '#123a34', { s: 3.6, r: 1.5, marks: '<path d="M96 36Q116 32 138 42M97 43Q116 40 136 50" stroke="#fff1cf" stroke-width="2.4" fill="none"/><path d="M96 39.6Q116 36 138 46" stroke="#f2a03c" stroke-width="2" fill="none"/>' })}
        <ellipse cx="131.6" cy="43.6" rx="6" ry="8.6" fill="#cfe8d2" stroke="#123a34" stroke-width="1.7" transform="rotate(14 131.6 43.6)"/><path d="M131.6 43.6q2.4-2.6 2.6 .8t-4 3.4t-2.4-6.2t6-1.8t1.6 8.4" stroke="#2b6a5c" stroke-width="1.5" fill="none" stroke-linecap="round"/>
        <path d="M104 28.8Q107 38 104.4 48.6M125 31Q129 41 125 52.6" stroke="${INK}" stroke-width="4.6" fill="none"/><path d="M104 28.8Q107 38 104.4 48.6M125 31Q129 41 125 52.6" stroke="#c07c45" stroke-width="2.4" fill="none"/><rect x="102.6" y="60" width="7" height="6" rx="1.6" fill="#ffd257" stroke="${INK}" stroke-width="1.3" transform="rotate(4 106 63)"/></g>
      <g class="m-valve"><rect x="137" y="93" width="8" height="5.4" rx="1.8" fill="#ffe2ac" stroke="${INK}" stroke-width="1.6" transform="rotate(-28 141 96)"/><circle cx="145" cy="91.6" r="2.4" fill="#e8b85f" stroke="${INK}" stroke-width="1.4"/></g>
      <path class="m-stretch" d="M112 62q7-6 14 0M124 78q6-5.5 12 0M98 104q7-5 14 0" stroke="#fff" stroke-opacity="0" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    </g>
    <g class="m-scarf"><path d="${path(HEADSHADE)}" fill="#1a0a05" opacity=".3"/>
      ${solid([[59, 82], [68, 90], [82, 89.6], [94, 80], [100.6, 66], [105, 74], [105, 88], [99, 101], [90.6, 115, 1], [77, 107], [65.6, 97]], `url(#${scarf})`, '#4d100b', { s: 4.6, r: 1.6, marks: '<path d="M64 92Q82 100 96 88Q102 81 103 71" stroke="#fff3df" stroke-width="1.7" fill="none" stroke-dasharray="2.4 3" stroke-linecap="round"/><g fill="#fff3df"><circle cx="77" cy="101" r="1.9"/><circle cx="87" cy="99" r="1.9"/><circle cx="96.4" cy="93" r="1.9"/><circle cx="89.6" cy="107" r="1.9"/><circle cx="101" cy="84" r="1.6"/></g>' })}
      ${solid([[97, 63], [103, 60], [108, 64], [116, 62, 1], [113, 69], [117, 76, 1], [108, 73], [101, 73]], `url(#${scarf})`, '#4d100b', { s: 2.4, r: 1.2 })}</g>
    <g class="m-head">
      <g class="m-ear m-ear-far">${solid([[80, 48], [86, 39], [95, 34.6], [106, 33.6, 1], [102, 42], [94, 49], [85, 53]], `url(#${ear})`, INK, { s: 2.8, r: 1.3, marks: '<path d="M83 49Q90 40 103 35.6Q99 44 88 50.6Z" fill="#e2a981"/>' })}</g>
      ${antler(79, 38, false, 0.9, antFar, true)}
      <g class="m-bell">${solid([[55, 86], [53, 96], [54, 105], [52, 112, 1], [57.6, 110], [59, 117, 1], [63, 111], [67.6, 114, 1], [67.6, 106], [71, 97], [73, 86]], '#6b4226', INK, { s: 3.4, r: 1.3, marks: ticks('58,92,-.6,7 63,94,0,8 67.6,92,.4,7 60,102,0,5', '#a87147', 0.8, 1.6) })}</g>
      ${solid(HEAD, `url(#${head})`, INK, { s: 5, r: 1.6, rim: 0.5, shade: 0.2, w: 2, marks: `<path d="M50 44Q56 58 47 68L50 73 44 76 47 82 41 85 44 96H8V56H36Z" fill="url(#${snout})"/><path d="M56 36Q66 33 74 36Q70 46 64.6 57Q58 48 56 36Z" fill="#d79c69" opacity=".4"/>`
        + ticks('80,62,2,5 76,69,1.6,5 70,74,1,5 82,52,1.4,5 63,79,0,5 57,82,-.6,4', '#4b2c17', 0.5, 1.5) })}
      <path d="${path([[60, 38], [57, 31], [60.6, 24, 1], [64, 29], [69, 21.4, 1], [71.6, 28.6], [78, 25.6, 1], [77.6, 33], [80, 38.6], [70, 36.4]])}" fill="#7a4b2a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M60 39.6Q69 35.6 79.4 40L78 43.6H61Z" fill="#a87047"/>
      <ellipse cx="26" cy="66" rx="8.4" ry="3.4" fill="#fff" opacity=".5" transform="rotate(-24 26 66)"/>
      <path d="M19 74.6C16.6 77.6 16.4 82 18.4 83.8C20.8 83.4 22 80.4 21.8 77C21.6 74.8 20.6 73.6 19 74.6ZM33 76.4C29.6 78 28.4 83.4 30.6 86C33.8 86.4 36.6 83 36.6 79.4C36.4 76.6 35 75.4 33 76.4Z" fill="#371a0e"/><path d="M31 85.4Q34.8 84.4 35.8 80" stroke="${RIM}" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>
      <g class="m-mouth"><path d="M21 90Q35 96.6 50.4 86.4" stroke="#4b2413" stroke-width="2.1" fill="none" stroke-linecap="round"/><path d="M48.6 84.2q2.8 .6 3.2 3.4" stroke="#4b2413" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>
      <g class="m-mouth-hot"><path d="M21 88Q35 91.6 50 84.6Q51.6 90.6 46.6 93Q33 97.6 23.4 94Q20.6 92 21 88Z" fill="#fffdf2" stroke="#4b2413" stroke-width="1.8" stroke-linejoin="round"/><path d="M27 89.4l.4 5.4M33 90l.2 5.8M39 89.2l.4 5.6M45 87.2l.8 5.8M22 91.6Q36 95 50 88.6" stroke="#4b2413" stroke-width="1.2" fill="none"/></g>
      <g class="m-ear m-ear-near">${solid([[58, 44], [50, 38], [41, 35.6], [29, 37.6, 1], [35, 44.6], [44, 49.6], [53, 50]], `url(#${ear})`, INK, { s: 2.8, r: 1.2, rim: 0.2, marks: '<path d="M55 46.6Q46 39 32.4 39Q39 46.4 50 48.4Z" fill="#e9b189"/>' })}</g>
      <g class="m-blush">${blush(bl, 70, 55, 79.6, 6)}</g>
      <g class="m-eyes">${eye(56.4, 55, 7.2, iris, { k: 0.76, side: -1, lash: false })}${eye(74.6, 56, 8, iris, { k: 0.88, side: 1, lash: false })}</g>
      <path class="m-brow" d="M50.4 46.2q4.6-4 9.8-2M68.4 45.4q7-4.4 13.4 .6" stroke="#3a1d0e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path class="m-brow-hot" d="M50.6 43.4q5.4 .4 9.6 4M69 46.6q5-4.4 12.4-5" stroke="#3a1d0e" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      ${antler(59, 35.6, true, 0.94, ant)}
      <g class="m-sweat"><path d="M95 36q6 8.4 0 12.2q-6-3.8 0-12.2" fill="#b4e4ff" stroke="#2f6484" stroke-width="1.3"/><path d="M92.8 43.6q.4 2 2 2.4" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>
    </g>
  </svg>`;
}
