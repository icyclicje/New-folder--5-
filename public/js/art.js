// New Folder 5 — shared drawing helpers, antlers, the campfire and the stumps, as SVG.
// (The campers are in critters.js, the moose in moose.js, the landscape, tents, signs and token in scene.js.)
// Style: storybook gouache. Soft gradients lit from the upper left, a warm campfire rim light from the
// lower right, tinted (never black) outlines, eyes with irises and two catch-lights.

let uid = 0;
export const nid = (p) => `${p}${++uid}`;
export const f1 = (n) => +n.toFixed(2);

// ---------------------------------------------------------------- colour helpers
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
export const lite = (c, t = 0.3) => mix(c, '#fff6ea', t);
export const deep = (c, t = 0.4) => mix(c, '#1c0d14', t);
export const RIM = '#ffb36b'; // campfire rim light
export const lin = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
export const rad = (id, stops, cx = '40%', cy = '32%', r = '72%') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
/** Palmate moose antler, local coords: base at (0,0), growing up and to the right. */
export const ANTLER = 'M0 0C3 -3 7 -5 11 -6C10 -10 10 -13 11.5 -16C12.8 -13.5 14 -11.5 15.5 -10.5C15 -17 16.5 -23 20 -27C21 -24 22 -22.5 23.5 -22C24.5 -26.5 27 -30 30.5 -31.5C30.8 -28 31 -26 31.5 -24.5C33.5 -28 36.5 -30 40 -30C39 -27 38.5 -25 38 -23.5C41 -25 44 -25.5 47 -24.5C45 -21.5 43.5 -19.5 41.5 -18.5C44 -18 46.5 -16.5 48 -14.5C44 -11 37 -9 30 -8.5C21 -7.5 12 -4 6 3Z';
export function antlerPair(lx, ly, rx, ry, s = 1, fill = null, line = '#7d6240', tilt = 0) {
  let defs = '';
  if (!fill) { const g = nid('ant'); defs = `<defs>${lin(g, '#fbf0d6', '#cfb383')}</defs>`; fill = `url(#${g})`; }
  const one = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${-tilt})"><path d="${ANTLER}" fill="${fill}" stroke="${line}" stroke-width="${f1(2 / s)}" stroke-linejoin="round"/><path d="M14 -10.5C22 -14 31 -15.5 41 -15" stroke="#fff" stroke-opacity=".45" stroke-width="${f1(1.4 / s)}" fill="none" stroke-linecap="round"/></g>`;
  return defs + one(lx, ly, true) + one(rx, ry, false);
}

// ---------------------------------------------------------------- campfire
export function campfireSVG() {
  const glow = nid('fg'), coal = nid('fc'), bark = nid('fb'), bark2 = nid('fb'), endg = nid('fe'), o = nid('fo'), m = nid('fm'), c = nid('fk'), st = nid('fs'), stB = nid('fs');
  const back = [[18, 89, 8.5], [33, 86, 8], [50, 84.5, 8.5], [70, 84.5, 8.5], [87, 86, 8], [102, 89, 8.5]];
  const front = [[14, 97, 9], [27, 103, 8.5], [43.5, 106, 9.5], [61, 107, 9.5], [78, 106, 9.5], [93.5, 103, 8.5], [106, 97, 8.5]];
  const stone = ([x, y, r], f) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r * 0.64)}" fill="url(#${f})" stroke="#241c1c" stroke-width="1.5"/>`;
  const ends = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="5.8" fill="url(#${endg})" stroke="#2a160c" stroke-width="1.6"/><ellipse cx="${x}" cy="${y}" rx="3" ry="3.6" fill="none" stroke="#a46f3e" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1" fill="#a46f3e"/>`;
  return `<svg class="campfire-svg" viewBox="0 0 120 112" aria-hidden="true">
    <defs>
      ${rad(glow, [[0, '#ffae4a', 0.6], [0.5, '#ff7a2a', 0.18], [1, '#ff7a2a', 0]], '50%', '62%', '50%')}
      ${rad(coal, [[0, '#fff1a8'], [0.35, '#ff9a2e'], [0.7, '#e2461c', 0.7], [1, '#e2461c', 0]], '50%', '50%', '50%')}
      ${lin(bark, '#8a5530', '#4a2914')}${lin(bark2, '#76452a', '#3d210f')}
      ${rad(endg, [[0, '#f3c88f'], [1, '#c9915a']], '50%', '50%', '60%')}
      <linearGradient id="${o}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e2401b"/><stop offset=".6" stop-color="#ff6f22"/><stop offset="1" stop-color="#ff9a3a"/></linearGradient>
      <linearGradient id="${m}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff8a24"/><stop offset="1" stop-color="#ffd24d"/></linearGradient>
      <linearGradient id="${c}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#fffbe6"/></linearGradient>
      ${lin(st, '#d9a785', '#5b5550')}${lin(stB, '#8e7462', '#3e3a38')}
    </defs>
    <ellipse cx="60" cy="68" rx="59" ry="44" fill="url(#${glow})"/>
    <ellipse cx="60" cy="97" rx="48" ry="10" fill="#1c1418" opacity=".55"/>
    ${back.map((s) => stone(s, stB)).join('')}
    <ellipse cx="60" cy="89" rx="26" ry="7" fill="url(#${coal})"/>
    <g class="logs">
      <rect x="22" y="80" width="76" height="12" rx="6" fill="url(#${bark2})" stroke="#2a160c" stroke-width="1.8" transform="rotate(13 60 86)"/>
      <rect x="22" y="80" width="76" height="12" rx="6" fill="url(#${bark})" stroke="#2a160c" stroke-width="1.8" transform="rotate(-13 60 86)"/>
      <path d="M36 84.5 52 81M64 80l16 3.6" stroke="#2f1a0c" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
      ${ends(24.6, 77.6)}${ends(95.4, 77.6)}
    </g>
    <g class="flames">
      <path class="f1" d="M60 90C37 89 33 66 44 51C45 61 50 63 52 56C53 43 59 32 68 20C67 34 76 40 79 50C80 44 82 41 86 38C88 50 87 62 83 72C79 83 71 90 60 90Z" fill="url(#${o})"/>
      <path class="f2" d="M60 90C46 89 44 75 51 65C52 71 56 72 58 66C60 58 62 52 67 45C68 57 76 63 74 74C73 84 67 90 60 90Z" fill="url(#${m})"/>
      <path class="f3" d="M60 90C52 90 50 82 54 76C56 79 59 79 60 74C62 70 63 68 65 65C67 72 69 77 67 82C66 87 64 90 60 90Z" fill="url(#${c})"/>
    </g>
    <g class="embers"><circle cx="50" cy="44" r="1.5" fill="#ffd27a"/><circle cx="71" cy="33" r="1.2" fill="#ffb04a"/><circle cx="58" cy="24" r="1" fill="#ffe6a0"/><circle cx="66" cy="40" r=".9" fill="#ffd27a"/></g>
    ${front.map((s) => stone(s, st)).join('')}
    <g fill="#fff" opacity=".16">${front.map(([x, y, r]) => `<ellipse cx="${f1(x - r * 0.22)}" cy="${f1(y - r * 0.26)}" rx="${f1(r * 0.42)}" ry="${f1(r * 0.15)}"/>`).join('')}</g>
  </svg>`;
}

/** Tree stump seat */
export function stumpSVG() {
  const side = nid('ss'), top = nid('st'), moss = nid('sm');
  return `<svg class="stump-svg" viewBox="0 0 100 52" aria-hidden="true">
    <defs>
      <linearGradient id="${side}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3f2413"/><stop offset=".3" stop-color="#7c4d2b"/><stop offset=".55" stop-color="#8a5a33"/><stop offset="1" stop-color="#3a2011"/></linearGradient>
      ${rad(top, [[0, '#f4d29f'], [0.55, '#ddb078'], [1, '#b98852']], '50%', '45%', '60%')}
      ${lin(moss, '#8cc25e', '#4c7a31')}
    </defs>
    <ellipse cx="50" cy="45.5" rx="43" ry="6" fill="#000" opacity=".32"/>
    <path d="M12 19 13 37Q14 44 22 44L7.5 48.5 26 46.5Q50 51.5 74 46.5L92.5 48.5 78 44Q86 44 87 37L88 19Z" fill="url(#${side})" stroke="#24130a" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 25.5 21.6 41.5M30 27.5 30.4 45M41 28.6v17.6M59 28.6v17.6M70 27.5 69.6 45M79 25.5 78.4 41.5" stroke="#2c180b" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
    <path d="M25 27.5 25.4 36M64.5 29v9M50 29.4v7" stroke="#a87445" stroke-width="1.1" stroke-linecap="round" opacity=".45"/>
    <path d="M12.4 24C14.5 31 20 33.5 24.5 31.5C27 34.5 31.5 34.6 34 31.6L34 27.6Q22 26 12.4 22Z" fill="url(#${moss})" opacity=".92"/>
    <ellipse cx="50" cy="19" rx="38" ry="10.5" fill="url(#${top})" stroke="#24130a" stroke-width="2"/>
    <g fill="none" stroke="#a87845" stroke-width="1.2" opacity=".75"><ellipse cx="50.5" cy="19.2" rx="28" ry="7.4"/><ellipse cx="51" cy="19.4" rx="18" ry="4.6"/><ellipse cx="51.2" cy="19.5" rx="8.5" ry="2.2"/></g>
    <path d="M51 19.5 63 23.5" stroke="#8a5e34" stroke-width="1" stroke-linecap="round" opacity=".6"/>
    <path d="M18 23.5Q50 33.5 82 23.5" stroke="${RIM}" stroke-width="1.6" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="M14 16.5Q22 10 36 9" stroke="#fff" stroke-width="1.4" fill="none" opacity=".25" stroke-linecap="round"/>
  </svg>`;
}
