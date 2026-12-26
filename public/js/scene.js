// New Folder 5: the place: landscape, tents, signs, string lights, the logo and the Moose Token.
// Style: a 1930s park poster at blue hour. Flat overlapping shapes, one warm light source low on the horizon,
// lantern light close by. Characters are in critters.js and moose.js.
import { nid, f1, mix, lin, rad, ANTLER, antlerPair, campfireSVG } from './art.js';

function rng(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
const P = (n) => (typeof n === 'number' ? n.toFixed(0) : n);

// ---------------------------------------------------------------- shapes
/** A stylised layered pine: apex at y-h, base at y. */
function pinePath(x, y, h, w) {
  const T = 5, R = [], L = [];
  for (let t = 1; t <= T; t++) {
    const yy = y - h + h * 0.88 * (t / T), ww = w * (0.24 + 0.76 * (t / T));
    R.push([x + ww, yy]); L.push([x - ww, yy]);
    if (t < T) { R.push([x + ww * 0.45, yy - h * 0.03]); L.push([x - ww * 0.45, yy - h * 0.03]); }
  }
  const tw = Math.max(1.6, w * 0.08), base = y - h * 0.12;
  return 'M' + [[x, y - h], ...R, [x + tw, base], [x + tw, y], [x - tw, y], [x - tw, base], ...L.reverse()].map(([a, b]) => `${P(a)} ${P(b)}`).join('L') + 'Z';
}
/** The moonlit right half of the same tree, for a poster-flat highlight. */
function pineLight(x, y, h, w) {
  let d = '';
  for (let t = 1; t <= 5; t++) {
    const yy = y - h + h * 0.88 * (t / 5), ww = w * (0.24 + 0.76 * (t / 5)), top = yy - h * 0.2;
    d += `M${P(x + ww * 0.1)} ${P(top)}L${P(x + ww * 0.94)} ${P(yy - 1)}L${P(x + ww * 0.36)} ${P(yy - h * 0.035)}Z`;
  }
  return d;
}
function pineRow({ from = -40, to = 1640, n, y, lo, hi, seed, jitter = 12, gap = null, k = 0.3 }) {
  const r = rng(seed);
  let body = '', light = '';
  for (let i = 0; i < n; i++) {
    const x = from + ((to - from) * i) / (n - 1) + r() * 34 - 17, h = lo + r() * (hi - lo), w = h * (k - 0.05 + r() * 0.08), yy = y + r() * jitter;
    if (gap && x > gap[0] && x < gap[1]) continue;
    body += pinePath(x, yy, h, w); light += pineLight(x, yy, h, w);
  }
  return [body, light];
}
const MOOSE_BODY = 'M170 74C173 62 165 53 151 51C138 49.5 126 47 113 39C104 34 94 37 87 44C80 45 73 49 66 55C58 60 45 70 36 79C31 85 33 92 40 92.5C48 93 56 89 63 85C64 91 65.5 97 68 100C71 97 72 92 73 87C79 86 84 88 88 94C91 101 94 108 97 113L95.5 150H102L106 118C109 119 113 119.5 117 119.5L118 150H124.5L127 118C134 117 141 114 146 110C149 115 152 119 154 122C153 131 150 141 149 150H155.5C158 141 161 131 163 122C161 115 160 109 161 103C164 108 167 114 169 120C170 130 169 141 169 150H175.5C177 139 178 128 177 118C174 108 170 98 170 88Z';
/** A moose in profile, facing left, in a 210×155 box; feet at y=150. */
const mooseShape = () => `<path d="${MOOSE_BODY}"/><g transform="translate(73 52) scale(-1.15 1.15) rotate(6)"><path d="${ANTLER}"/></g><g transform="translate(77 51) scale(1.05 1.05) rotate(-10)"><path d="${ANTLER}"/></g><path d="M78 50C84 45 91 43 98 44C94 50 88 53 81 53Z"/>`;

/** One moose track: two long toes and two dewclaws. Centred on 0,0, pointing up. */
export const TRACK = 'M-1.2 6C-6.8 5.5 -7.6 -3 -2.4 -9.5C-.8 -7 -.4 0 -1.2 6ZM1.2 6C6.8 5.5 7.6 -3 2.4 -9.5C.8 -7 .4 0 1.2 6ZM-3.6 9.2a1.7 1.7 0 1 0 .01 0ZM3.6 9.2a1.7 1.7 0 1 0 .01 0Z';

// ---------------------------------------------------------------- the view from camp
export function starsSVG() {
  const r = rng(7);
  let s = '';
  for (let i = 0; i < 120; i++) {
    const x = P(r() * 1600), y = P(r() * r() * 520), z = r();
    s += `<circle class="${z > 0.88 ? 'star' : ''}" style="animation-delay:${(r() * 5).toFixed(2)}s" cx="${x}" cy="${y}" r="${(z * 1.3 + 0.35).toFixed(2)}" fill="${z > 0.8 ? '#ffe9c4' : '#dff3f0'}" opacity="${(0.3 + z * 0.6).toFixed(2)}"/>`;
  }
  for (const [x, y, k] of [[260, 120, 1], [610, 60, 0.8], [905, 128, 0.9], [1330, 70, 1.1], [430, 230, 0.7]]) {
    s += `<path class="star" style="animation-delay:${(x % 5) / 2}s" d="M${x} ${y - 8 * k}Q${x + k} ${y - k} ${x + 8 * k} ${y}Q${x + k} ${y + k} ${x} ${y + 8 * k}Q${x - k} ${y + k} ${x - 8 * k} ${y}Q${x - k} ${y - k} ${x} ${y - 8 * k}Z" fill="#fff6dc"/>`;
  }
  return `<svg class="stars-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${s}</svg>`;
}

/** Full-screen poster (used as an image, so it is painted once): last light behind the peaks, a lake with a wading moose, a lit cabin, pines. */
export function landscapeSVG() {
  // each peak: apex, left foot, right foot, and where its ridge line meets the base
  const peak = (x, y, l, r, base, keel, c, lit, snow) => {
    const kx = x + keel;
    const sn = snow ? (() => {
      const h = base - y, t = snow, lx = x + (l - x) * t, ly = y + h * t, rx = x + (r - x) * t * 0.9, ry = y + h * t * 0.9, mx = x + keel * t;
      return `<path d="M${x} ${y}L${P(lx)} ${P(ly)}L${P(lx + (mx - lx) * 0.35)} ${P(ly - h * 0.07)}L${P(lx + (mx - lx) * 0.62)} ${P(ly + h * 0.06)}L${P(mx)} ${P(ly - h * 0.03)}Z" fill="#ffe2c0"/><path d="M${x} ${y}L${P(mx)} ${P(ly - h * 0.03)}L${P(mx + (rx - mx) * 0.4)} ${P(ry + h * 0.05)}L${P(mx + (rx - mx) * 0.66)} ${P(ry - h * 0.05)}L${P(rx)} ${P(ry)}Z" fill="#8fb1b6"/>`;
    })() : '';
    // spurs: side ridges that step down both faces, each a little darker or lighter than the face behind it
    const h = base - y;
    let spurs = '';
    for (const [side, foot, dark] of [[0, l, true], [1, r, false]]) for (const t of [0.34, 0.56, 0.78]) {
      const px = x + (foot - x) * t, py = y + h * t, bx = px + (kx - px) * (0.42 + t * 0.1), in1 = px + (bx - px) * 0.55;
      spurs += `<path d="M${P(px)} ${P(py)}L${P(in1)} ${P(py + (base - py) * 0.42)}L${P(bx)} ${base}L${P(px + (foot - px) * 0.55)} ${base}Z" fill="${dark ? '#17363f' : '#6e8a86'}" opacity="${dark ? 0.34 : 0.13}"/>`;
    }
    return `<path d="M${l} ${base}L${x} ${y}L${r} ${base}Z" fill="${c}"/><path d="M${l} ${base}L${x} ${y}L${P(kx + (l - x) * 0.05)} ${P(y + h * 0.34)}L${P(kx + 14)} ${P(y + h * 0.62)}L${P(kx - 10)} ${base}Z" fill="${lit}"/>${spurs}<path d="M${l} ${base}L${x} ${y}L${r} ${base}Z" fill="url(#ls-haze)"/>${sn}`;
  };
  const far = [peak(170, 392, -60, 420, 575, 30, '#2b5560', '#4b6a68', 0.26), peak(470, 430, 280, 690, 575, -18, '#27505b', '#466463', 0.2), peak(1330, 372, 1090, 1600, 575, -30, '#2b5560', '#5a706a', 0.3), peak(1560, 432, 1380, 1760, 575, 10, '#27505b', '#466463', 0.2)].join('');
  const hero = peak(800, 268, 470, 1140, 580, 46, '#24505c', '#76786b', 0.36) + peak(985, 352, 800, 1230, 580, -26, '#214954', '#5d6c66', 0.3) + peak(622, 384, 440, 800, 580, 22, '#224b56', '#647068', 0.24);
  const [t1, l1] = pineRow({ n: 74, y: 600, lo: 26, hi: 62, seed: 3, jitter: 4, k: 0.27 });
  const [t2, l2] = pineRow({ n: 34, y: 742, lo: 120, hi: 210, seed: 11, gap: [470, 1130] });
  const [t3, l3] = pineRow({ n: 22, y: 850, lo: 210, hi: 330, seed: 29, gap: [330, 1270] });
  const r = rng(19);
  let ripple = '';
  for (let i = 0; i < 46; i++) {
    const y = 612 + Math.pow(r(), 1.4) * 96, w = 30 + r() * 150, x = 330 + r() * 960;
    ripple += `<rect x="${P(x)}" y="${y.toFixed(1)}" width="${P(w)}" height="${(1 + (y - 612) / 60).toFixed(1)}" rx="1" fill="${r() > 0.45 ? '#ffc98a' : '#0d3440'}" opacity="${(0.12 + r() * 0.26).toFixed(2)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="ls-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06121d"/><stop offset=".2" stop-color="#0b2433"/><stop offset=".4" stop-color="#174453"/><stop offset=".5" stop-color="#4c5f69"/><stop offset=".57" stop-color="#bb7a5c"/><stop offset=".63" stop-color="#ffc07a"/></linearGradient>
      ${rad('ls-sun', [[0, '#ffe2a8', 0.85], [0.35, '#ffb066', 0.4], [1, '#ff9a55', 0]], '50%', '50%', '50%')}
      ${rad('ls-halo', [[0, '#fdf3d8', 0.3], [0.4, '#fdf3d8', 0.08], [1, '#fdf3d8', 0]], '50%', '50%', '50%')}
      ${rad('ls-moon', [[0, '#fffbef'], [1, '#e9dcb8']], '40%', '38%', '65%')}
      <linearGradient id="ls-lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e79a66"/><stop offset=".22" stop-color="#8a6f66"/><stop offset=".6" stop-color="#1d4c59"/><stop offset="1" stop-color="#0c2a35"/></linearGradient>
      <linearGradient id="ls-haze" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#c98a6a" stop-opacity="0"/><stop offset="1" stop-color="#d9976c" stop-opacity=".62"/></linearGradient>
      <linearGradient id="ls-fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf9a" stop-opacity="0"/><stop offset=".6" stop-color="#ffcf9a" stop-opacity=".3"/><stop offset="1" stop-color="#ffcf9a" stop-opacity="0"/></linearGradient>
      ${rad('ls-win', [[0, '#ffd27a', 0.75], [1, '#ffb04a', 0]], '50%', '50%', '50%')}
    </defs>
    <rect width="1600" height="900" fill="url(#ls-sky)"/>
    <g fill="#e8966a" opacity=".4"><path d="M90 452q120-14 250-4q70-10 150 2q-90 10-190 8q-110 6-210-6ZM1010 430q150-18 280-3q90-12 170 3q-120 12-230 8q-120 8-220-8ZM560 490q90-8 170 0q-80 8-170 0Z"/></g>
    <ellipse cx="800" cy="575" rx="760" ry="230" fill="url(#ls-sun)"/>
    <circle cx="1392" cy="142" r="190" fill="url(#ls-halo)"/><circle cx="1392" cy="142" r="36" fill="url(#ls-moon)"/><g fill="#d3c394" opacity=".5"><circle cx="1381" cy="134" r="6"/><circle cx="1403" cy="154" r="4.4"/><circle cx="1401" cy="128" r="2.8"/></g>
    ${far}<rect y="470" width="1600" height="120" fill="url(#ls-fog)"/>${hero}
    <rect y="505" width="1600" height="100" fill="url(#ls-fog)"/>
    <path d="${t1}" fill="#123a40"/><path d="${l1}" fill="#1d4d50"/>
    <rect y="598" width="1600" height="130" fill="url(#ls-lake)"/>
    <g transform="translate(0 1196) scale(1 -1)" opacity=".5"><path d="${t1}" fill="#123a40"/></g>
    ${ripple}
    <g class="ls-cabin" transform="translate(148 0)"><circle cx="404" cy="588" r="60" fill="url(#ls-win)"/><path d="M372 604V580L403 562L434 580V604Z" fill="#241710"/><path d="M364 583L403 558L442 583L438 587L403 565L368 587Z" fill="#3a2417"/><rect x="420" y="558" width="7" height="14" fill="#3a2417"/><rect x="382" y="584" width="10" height="10" fill="#ffd27a"/><rect x="413" y="584" width="10" height="10" fill="#ffd27a"/><rect x="397" y="583" width="11" height="21" fill="#150c07"/><path class="ls-smoke" d="M423 556q-9-14 2-26t-3-28" stroke="#dfe7e4" stroke-opacity=".28" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="378" y="606" width="50" height="3" rx="1.5" fill="#ffd27a" opacity=".5"/><rect x="388" y="613" width="30" height="2.4" rx="1.2" fill="#ffd27a" opacity=".35"/></g>
    <g class="ls-moose"><g fill="#0a1d22" transform="translate(948 531) scale(.72)">${mooseShape()}</g><g fill="#0a1d22" opacity=".42" transform="translate(948 746) scale(.72 -.7)">${mooseShape()}</g><g fill="none" stroke="#ffd9a6" stroke-opacity=".5" stroke-width="1.5"><ellipse cx="1026" cy="639" rx="26" ry="3"/><ellipse cx="1064" cy="640" rx="24" ry="3"/></g></g>
    <g transform="translate(622 640)"><g fill="#0a1d22"><path d="M-62 8Q-34 20 0 20T62 8Q58 30 36 31H-36Q-58 30 -62 8Z"/><path d="M4 20Q2 0 12 -9Q8 -16 -2 -14Q-15 -12 -21 -6Q-24 -1 -19 1Q-9 1 -4 4Q-6 12 -7 20Z"/><path d="M18 20Q22 6 12 -9L2 0V20Z"/><g transform="translate(5 -14)"><g transform="scale(.42)"><path d="${ANTLER}"/></g><g transform="translate(-6 0) scale(-.42 .42)"><path d="${ANTLER}"/></g></g><path d="M30 -20 6 36" stroke="#0a1d22" stroke-width="3" stroke-linecap="round"/><ellipse cx="4" cy="41" rx="4.5" ry="8" transform="rotate(23 4 41)"/></g><path d="M-78 34h50M-14 40h60M66 32h34" stroke="#ffd9a6" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/></g>
    <path d="M0 716Q220 690 440 712T760 722T1120 714Q1390 694 1600 716V900H0Z" fill="#0d2b2a"/>
    <path d="${t2}" fill="#0b2628"/><path d="${l2}" fill="#133638"/>
    <path d="M0 800Q300 762 640 782T1180 778Q1420 764 1600 800V900H0Z" fill="#0a201f"/>
    <path d="${t3}" fill="#071a1b"/><path d="${l3}" fill="#0c2627"/>
    <path d="M0 862Q400 826 800 842T1600 858V900H0Z" fill="#061413"/>
  </svg>`;
}

/** A cow moose and her calf in silhouette, walking left. They cross the far shore now and then. */
export function strollSVG() {
  return `<svg viewBox="0 0 330 156" aria-hidden="true"><g fill="#071a1d"><g class="walk"><path d="${MOOSE_BODY}"/></g><g class="walk late" transform="translate(205 66) scale(.58)"><path d="${MOOSE_BODY}"/></g></g></svg>`;
}

/** Tall dark pines that frame the screen edges, whatever the window's shape. */
export function edgePinesSVG(seed = 5) {
  const r = rng(seed);
  let far = '', near = '', lit = '';
  for (let i = 0; i < 4; i++) far += pinePath(30 + i * 62 + r() * 20, 905, 400 + r() * 190 - i * 60, 74 + r() * 16);
  for (let i = 0; i < 3; i++) { const x = -14 + i * 74 + r() * 14, h = 640 - i * 190 + r() * 40, w = 100 - i * 12; near += pinePath(x, 912, h, w); lit += pineLight(x, 912, h, w); }
  return `<svg viewBox="0 0 420 900" preserveAspectRatio="xMinYMax meet" aria-hidden="true"><path d="${far}" fill="#0a2224"/><path d="${near}" fill="#04100f"/><path d="${lit}" fill="#0a2020"/></svg>`;
}

/** A ragged strip of grass for the bottom edge of anything. Tiles horizontally. */
export function grassSVG(fill = '#0a1d17', light = '#17362a') {
  const r = rng(23);
  let a = 'M0 40', b = '';
  for (let x = 0; x <= 400; x += 5) { const h = 8 + r() * 20, lean = r() * 8 - 4; a += `L${x} 34Q${f1(x + 1 + lean / 2)} ${f1(34 - h / 2)} ${f1(x + 2 + lean)} ${f1(34 - h)}Q${f1(x + 3 + lean / 2)} ${f1(34 - h / 2)} ${x + 4} 34`; if (r() > 0.6) b += `M${x} 40Q${f1(x + lean / 2)} ${f1(36 - h / 2)} ${f1(x + lean)} ${f1(38 - h)}`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 40" width="400" height="40"><path d="${a}L404 40Z" fill="${fill}"/><path d="${b}" stroke="${light}" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
}

// ---------------------------------------------------------------- camp furniture
/** A canvas ridge tent seen from the front, lantern on inside. */
export function tentSVG(c = '#5d6d3c', { open = true } = {}) {
  const l = nid('tl'), d = nid('td'), g = nid('tg');
  return `<svg class="tent-svg" viewBox="0 0 220 160" aria-hidden="true"><defs>${lin(l, mix(c, '#fff3d6', 0.28), c)}${lin(d, mix(c, '#0b1413', 0.18), mix(c, '#0b1413', 0.5))}${rad(g, [[0, '#fff0b8'], [0.45, '#ffb655'], [1, '#b5511f']], '50%', '72%', '75%')}</defs>
    <ellipse cx="112" cy="147" rx="100" ry="9" fill="#000" opacity=".35"/>
    <path d="M92 22 200 40 214 138 150 146Z" fill="url(#${d})" stroke="#1c160e" stroke-width="2.4" stroke-linejoin="round"/><path d="M146 31 178 142M190 39l18 100" stroke="#0b1413" stroke-width="1.6" opacity=".35"/>
    <path d="M92 22 20 146H150Z" fill="url(#${l})" stroke="#1c160e" stroke-width="2.4" stroke-linejoin="round"/>
    ${open ? `<path d="M92 40 58 146H122Z" fill="url(#${g})"/><path d="M92 40 58 146 46 146 88 34ZM92 40 122 146 136 146 96 34Z" fill="${mix(c, '#fff3d6', 0.4)}" stroke="#1c160e" stroke-width="1.8" stroke-linejoin="round"/><circle cx="91" cy="72" r="6" fill="#fffbe0"/><path d="M91 48v18" stroke="#5b2f12" stroke-width="1.6"/><path d="M66 146q4-16 25-16t25 16Z" fill="#7a3517" opacity=".8"/>` : `<path d="M92 24V146" stroke="#1c160e" stroke-width="2"/>`}
    <path d="M92 22 90 6M92 22 6 148M200 40l-2-14M200 40l19 106" stroke="#d9c79c" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <path d="M90 6l16 5-15 6Z" fill="#e8582f" stroke="#1c160e" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
}

/** A pile of split logs with an axe in the chopping block. */
export function woodpileSVG() {
  const bark = nid('wb'), face = nid('wf'), blade = nid('wa');
  const log = (x, y, r, t) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${bark})" stroke="#24130a" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="${r - 4}" fill="url(#${face})"/><g fill="none" stroke="#a5713f" stroke-width="1.2" opacity=".8"><circle cx="${x + 0.6}" cy="${y}" r="${r - 8}"/><circle cx="${x + 1}" cy="${y + 0.5}" r="${r - 12}"/></g><path d="M${x} ${y}l${f1((r - 5) * Math.cos(t))} ${f1((r - 5) * Math.sin(t))}" stroke="#8a5a30" stroke-width="1.3"/>`;
  return `<svg class="prop" viewBox="0 0 196 128" aria-hidden="true"><defs>${lin(bark, '#8a5a33', '#4a2b16')}${rad(face, [[0, '#f0cb95'], [0.7, '#d9a86c'], [1, '#b8854c']], '45%', '40%', '65%')}${lin(blade, '#e8eef0', '#8b99a0')}</defs>
    <ellipse cx="98" cy="119" rx="94" ry="8" fill="#000" opacity=".32"/>
    ${log(24, 100, 18, 0.5)}${log(60, 100, 18, 2.4)}${log(96, 100, 18, 4)}${log(42, 69, 18, 1.2)}${log(78, 69, 18, 5.4)}${log(60, 38, 18, 3.4)}
    <path d="M12 116q10-7 22-1M70 117q14-6 26 0" stroke="#6fa04a" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M128 88h54l3 27q-30 8-60 0Z" fill="url(#${bark})" stroke="#24130a" stroke-width="2.2" stroke-linejoin="round"/><path d="M139 92l-1 23M156 93v24M171 92l1 23" stroke="#2c180b" stroke-width="1.6" opacity=".5"/><ellipse cx="155" cy="88" rx="27" ry="7.5" fill="url(#${face})" stroke="#24130a" stroke-width="2.2"/><ellipse cx="155" cy="88" rx="15" ry="4" fill="none" stroke="#a5713f" stroke-width="1.2"/>
    <path d="M150 82 184 24" stroke="#24130a" stroke-width="8.4" stroke-linecap="round"/><path d="M150 82 184 24" stroke="#d8a866" stroke-width="4.8" stroke-linecap="round"/><path d="M178 34l6-10" stroke="#c43a26" stroke-width="4.8" stroke-linecap="round"/>
    <path d="M158 78 148 87Q136 82 130 66Q142 68 152 64L163 70Z" fill="url(#${blade})" stroke="#24130a" stroke-width="2.2" stroke-linejoin="round"/><path d="M130 66q6 16 18 21" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/></svg>`;
}

/** A packed rucksack, a lit lantern and somebody's boots. */
export function rucksackSVG() {
  const bag = nid('kb'), roll = nid('kr'), glow = nid('kg'), boot = nid('kt'), pl = nid('kp');
  const bootAt = (x) => `<g transform="translate(${x} 0)"><path d="M0 84h17v16q14 2 16 11v5H-1v-16Z" fill="url(#${boot})" stroke="#24130a" stroke-width="2.2" stroke-linejoin="round"/><path d="M-2 116h36v4H-2Z" fill="#2a1a10" stroke="#24130a" stroke-width="1.6"/><path d="M8 90l9 3M8 96l10 3M10 102l11 2" stroke="#f0d9a8" stroke-width="1.7" stroke-linecap="round"/><path d="M-1 84h19v5H-1Z" fill="#d9b98a" stroke="#24130a" stroke-width="1.8"/></g>`;
  return `<svg class="prop" viewBox="0 0 206 130" aria-hidden="true"><defs>${lin(bag, '#5f8a4a', '#345229')}${lin(roll, '#d4573a', '#96301d')}${rad(glow, [[0, '#ffe9a8', 0.75], [1, '#ffb04a', 0]], '50%', '50%', '50%')}${lin(boot, '#a8693a', '#6a3c1c')}<pattern id="${pl}" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 3h12M0 8.500h12" stroke="#2a0f08" stroke-width="1.6" opacity=".4"/><path d="M4 0v12" stroke="#ffe0a0" stroke-width="1.2" opacity=".55"/></pattern></defs>
    <ellipse cx="104" cy="121" rx="96" ry="8" fill="#000" opacity=".32"/>
    <circle cx="30" cy="84" r="46" fill="url(#${glow})"/>
    <path d="M17 60q13-22 26 0" fill="none" stroke="#24130a" stroke-width="2.6"/><path d="M19 62h22l4 9H15Z" fill="#c43a26" stroke="#24130a" stroke-width="2.2" stroke-linejoin="round"/><rect x="17" y="71" width="26" height="32" rx="6" fill="#fff0b4" stroke="#24130a" stroke-width="2.2"/><path class="f3" d="M30 98c-6 0-8-5-5-10 1 2 3 2 3-1 1-4 2-6 4-9 1 5 5 8 4 13-.5 4-3 7-6 7Z" fill="#ff9a35"/><path d="M12 103h36l3 14H9Z" fill="#c43a26" stroke="#24130a" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M70 58Q68 40 92 38h22q24 2 22 20l5 50q0 10-10 10H75q-10 0-10-10Z" fill="url(#${bag})" stroke="#24130a" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M70 58q33 16 66 0l2 16q-35 17-70 0Z" fill="#436a36" stroke="#24130a" stroke-width="2.2" stroke-linejoin="round"/><rect x="82" y="84" width="42" height="26" rx="6" fill="#4d7a3d" stroke="#24130a" stroke-width="2.2"/><path d="M82 93h42" stroke="#24130a" stroke-width="1.8"/>
    <path d="M89 62v22M117 62v22" stroke="#d9b98a" stroke-width="4.5"/><rect x="85.5" y="74" width="7" height="8" rx="1.5" fill="#ffd35c" stroke="#24130a" stroke-width="1.5"/><rect x="113.5" y="74" width="7" height="8" rx="1.5" fill="#ffd35c" stroke="#24130a" stroke-width="1.5"/>
    <rect x="62" y="20" width="82" height="24" rx="12" fill="url(#${roll})" stroke="#24130a" stroke-width="2.4"/><rect x="62" y="20" width="82" height="24" rx="12" fill="url(#${pl})"/><circle cx="74" cy="32" r="7.5" fill="#f0c9a0" stroke="#24130a" stroke-width="1.8"/><path d="M74 28.500a3.5 3.5 0 1 1-3 5" fill="none" stroke="#8a4a2a" stroke-width="1.6"/><path d="M92 20v24M126 20v24" stroke="#d9b98a" stroke-width="4"/>
    ${bootAt(150)}${bootAt(168)}</svg>`;
}

/** String lights hung in swags; stretches to its box (each swag repeats). */
export function lightsSVG(swags = 5) {
  const W = 300 * swags, glow = nid('lg');
  let wire = 'M0 6', bulbs = '';
  const colours = ['#ffe08a', '#ffb357', '#ffe08a', '#ff8d5c', '#ffe08a', '#bfe3a0'];
  for (let i = 0; i < swags; i++) {
    const x0 = i * 300, dip = 34 + (i % 2) * 8;
    wire += `Q${x0 + 150} ${6 + dip * 2} ${x0 + 300} 6`;
    for (let k = 1; k <= 6; k++) {
      const t = k / 7, x = x0 + 300 * t, y = 6 * (1 - t) ** 2 + 2 * t * (1 - t) * (6 + dip * 2) + 6 * t * t, c = colours[(i * 6 + k) % 6];
      bulbs += `<g class="bulb" style="animation-delay:${-((i * 7 + k) % 9) * 0.7}s"><circle cx="${f1(x)}" cy="${f1(y + 13)}" r="17" fill="${c}" opacity=".16"/><rect x="${f1(x - 2.4)}" y="${f1(y + 1)}" width="4.8" height="5" rx="1" fill="#2a1d12"/><path d="M${f1(x - 4.2)} ${f1(y + 11)}a4.6 4.6 0 1 0 8.4 0q-1.4-3-1.7-5h-5q-.3 2-1.7 5Z" fill="${c}"/><circle cx="${f1(x - 1.3)}" cy="${f1(y + 11.5)}" r="1.4" fill="#fff" opacity=".85"/></g>`;
    }
  }
  return `<svg class="lights-svg" viewBox="0 0 ${W} 96" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs>${rad(glow, [[0, '#ffd98a', 0.5], [1, '#ffd98a', 0]])}</defs><path d="${wire}" fill="none" stroke="#120c07" stroke-width="2.2"/>${bulbs}</svg>`;
}

/** Antlers on a bark plaque: sits on top of signs. */
export function rackSVG(gold = false) {
  const p = nid('rp'), g = nid('rg');
  return `<svg class="rack-svg" viewBox="0 0 180 74" aria-hidden="true"><defs>${lin(p, '#8a5a34', '#4c2d17')}${gold ? `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4b8"/><stop offset=".5" stop-color="#ffcb3d"/><stop offset="1" stop-color="#bf7c0c"/></linearGradient>` : ''}</defs>
    ${antlerPair(80, 62, 100, 62, 1.62, gold ? `url(#${g})` : null, gold ? '#7c5206' : '#6e5434', 2)}
    <path d="M90 40C102 40 110 47 110 57C110 66 102 74 90 74C78 74 70 66 70 57C70 47 78 40 90 40Z" fill="url(#${p})" stroke="#24130a" stroke-width="2.2"/><path d="M90 44.5C99.5 44.5 105.5 50 105.5 57C105.5 64 99.5 69.5 90 69.5C80.5 69.5 74.5 64 74.5 57C74.5 50 80.5 44.5 90 44.5Z" fill="none" stroke="#f3dcae" stroke-opacity=".5" stroke-width="1.2" stroke-dasharray="3 3"/>
    <text x="90" y="64" text-anchor="middle" font-family="'National Park', system-ui, sans-serif" font-weight="800" font-size="19" fill="${gold ? '#ffd95c' : '#f7e6bf'}">5</text></svg>`;
}

/** The yellow warning diamond every northern road has. */
export function crossingSVG() {
  return `<svg class="crossing-svg" viewBox="0 0 120 170" aria-hidden="true"><rect x="55" y="96" width="10" height="74" rx="2" fill="#7b828a" stroke="#23282c" stroke-width="2"/><rect x="21" y="19" width="78" height="78" rx="9" transform="rotate(45 60 58)" fill="#f6b91c" stroke="#1d150a" stroke-width="2.4"/><rect x="26" y="24" width="68" height="68" rx="6" transform="rotate(45 60 58)" fill="none" stroke="#1d150a" stroke-width="2.6"/><g fill="#1d150a" transform="translate(24 33) scale(.36)">${mooseShape()}</g></svg>`;
}

// ---------------------------------------------------------------- brand: a folder with antlers
/** The mark: a manila folder that is also a moose. */
export function markSVG() {
  const f = nid('kf'), b = nid('kb'), m = nid('km');
  return `<svg class="mark-svg" viewBox="0 0 64 64" aria-hidden="true"><defs>${lin(b, '#d99a3e', '#b9772a')}${lin(f, '#ffdc8f', '#eeb252')}${lin(m, '#b27a4c', '#86542f')}</defs>
    ${antlerPair(25, 20.5, 39, 20.5, 0.44, '#f7e8c6', '#5f4425', 4)}
    <path d="M9 22.5a4 4 0 0 1 4-4h11.5l4.5 5H51a4 4 0 0 1 4 4V52a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5Z" fill="url(#${b})" stroke="#3a2110" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M9 31a3.5 3.5 0 0 1 3.5-3.5h39A3.5 3.5 0 0 1 55 31V52a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5Z" fill="url(#${f})" stroke="#3a2110" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="22.5" cy="37" r="3.3" fill="#24130a"/><circle cx="41.5" cy="37" r="3.3" fill="#24130a"/><circle cx="23.6" cy="35.9" r="1.1" fill="#fff"/><circle cx="42.6" cy="35.9" r="1.1" fill="#fff"/>
    <path d="M32 38.5c8 0 13 4 13 9.8 0 5.4-5.6 9.2-13 9.2s-13-3.8-13-9.2c0-5.8 5-9.8 13-9.8Z" fill="url(#${m})" stroke="#3a2110" stroke-width="2.2"/><ellipse cx="26.3" cy="46.6" rx="1.9" ry="2.7" fill="#2a160c"/><ellipse cx="37.7" cy="46.6" rx="1.9" ry="2.7" fill="#2a160c"/><path d="M28 53q4 2.2 8 0" stroke="#2a160c" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>`;
}

/**
 * The logo scene: a manila folder stood on its edges as a tent, lantern on, label on the side, antlers on the ridge.
 */
export function folderTentSVG(gold = false) {
  const a = nid('fa'), b = nid('fb'), i = nid('fi'), g = nid('fg'), k = nid('fk');
  const c1 = gold ? ['#fff1b0', '#f2b52c'] : ['#ffe3a3', '#e9ad52'], c2 = gold ? ['#e0a01c', '#a86a0a'] : ['#d4943c', '#a96a26'];
  return `<svg class="folder-tent" viewBox="0 0 460 330" aria-hidden="true"><defs>${lin(a, c1[0], c1[1])}${lin(b, c2[0], c2[1])}${rad(i, [[0, '#fff3c0'], [0.4, '#ffbf5a'], [1, '#a5451a']], '46%', '78%', '80%')}${rad(g, [[0, '#ffbe62', 0.55], [1, '#ffbe62', 0]], '50%', '50%', '50%')}${lin(k, '#fbf0d6', '#cfb383')}</defs>
    <ellipse cx="216" cy="286" rx="220" ry="34" fill="url(#${g})"/><ellipse cx="236" cy="292" rx="196" ry="15" fill="#000" opacity=".34"/>
    <!-- far flap's tab pokes out behind the ridge -->
    <g stroke="#43270f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      ${antlerPair(164, 76, 192, 73, 1.95, `url(#${k})`, '#6e5434', 4)}
      <path d="M178 70 376 52 440 268 252 290Z" fill="url(#${b})"/>
      <path d="M178 70 52 288 252 290Z" fill="url(#${a})"/>
      <path d="M392 108l30-3q8-1 10 7l12 43q2 8-6 9l-30 4" fill="url(#${b})"/>
    </g>
    <path d="M178 104 112 288H214Z" fill="url(#${i})" stroke="#43270f" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M178 104 112 288H86L172 94ZM178 104 214 288H234L182 96Z" fill="${mix(c1[1], '#fff3d6', 0.25)}" stroke="#43270f" stroke-width="3" stroke-linejoin="round"/>
    <path d="M176 118v26" stroke="#5b2f12" stroke-width="2.6"/><path d="M168 144h16l3 5v17l-3 4h-16l-3-4v-17Z" fill="#fffbe0" stroke="#5b2f12" stroke-width="2.6" stroke-linejoin="round"/><circle cx="176" cy="157" r="26" fill="#fff0b0" opacity=".28"/>
    <path d="M122 288q8-34 42-34t42 34Z" fill="#a8412a" stroke="#43270f" stroke-width="2.8"/><path d="M132 274q30-16 64 0M127 283q36-14 74 0" stroke="#ffd9a0" stroke-width="2.2" fill="none" opacity=".6"/>
    <path d="M186 82 372 65" stroke="#fff3d0" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <g transform="matrix(.985 -.09 .27 .963 236 118)"><rect width="150" height="66" rx="5" fill="#fffaf0" stroke="#43270f" stroke-width="3"/><rect x="0" y="0" width="150" height="11" rx="4" fill="#d8432f"/><text x="75" y="35" text-anchor="middle" font-family="'National Park', system-ui, sans-serif" font-weight="800" font-size="22" fill="#2b1a0e">New Folder</text><text x="75" y="58" text-anchor="middle" font-family="'National Park', system-ui, sans-serif" font-weight="800" font-size="22" fill="#d8432f">5</text></g>
    <path d="M178 70 14 296M376 52l78 226" stroke="#e6d3a4" stroke-width="2.6" stroke-linecap="round"/><path d="M14 296l-5-9M454 278l5-8" stroke="#8a5a2f" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
}

// ---------------------------------------------------------------- the Moose Token
export function tokenSVG() {
  const a = nid('ta'), b = nid('tb'), c = nid('tc'), top = nid('tt'), bot = nid('tu');
  let ticks = '';
  for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2; ticks += `M${f1(120 + 112 * Math.cos(t))} ${f1(120 + 112 * Math.sin(t))}L${f1(120 + 117 * Math.cos(t))} ${f1(120 + 117 * Math.sin(t))}`; }
  return `<svg class="token-svg" viewBox="0 0 240 240" aria-hidden="true"><defs>
    <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".28" stop-color="#ffd957"/><stop offset=".55" stop-color="#e79a13"/><stop offset=".78" stop-color="#ffe187"/><stop offset="1" stop-color="#a96507"/></linearGradient>
    <linearGradient id="${b}" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff2b5"/><stop offset=".5" stop-color="#f0ab22"/><stop offset="1" stop-color="#a86307"/></linearGradient>
    ${rad(c, [[0, '#fff6cf'], [0.6, '#ffcf4a'], [1, '#d98d10']], '38%', '30%', '80%')}
    <path id="${top}" d="M32 120A88 88 0 0 1 208 120"/><path id="${bot}" d="M22 120A98 98 0 0 0 218 120"/></defs>
    <circle cx="120" cy="120" r="118" fill="url(#${a})" stroke="#6e4304" stroke-width="3"/><path d="${ticks}" stroke="#7c4d05" stroke-width="2.4" opacity=".7"/>
    <circle cx="120" cy="120" r="108" fill="url(#${b})" stroke="#8a5606" stroke-width="2"/><circle cx="120" cy="120" r="76" fill="url(#${c})" stroke="#8a5606" stroke-width="2.6"/>
    <g font-family="'National Park', system-ui, sans-serif" font-weight="800" fill="#6e4304" text-anchor="middle"><text font-size="21" letter-spacing="6"><textPath href="#${top}" startOffset="50%">MOOSE TOKEN</textPath></text><text font-size="15.5" letter-spacing="3.4"><textPath href="#${bot}" startOffset="50%">ONE IN A HUNDRED THOUSAND</textPath></text></g>
    <g transform="translate(120 128)"><g fill="#a96a08" stroke="#6e4304" stroke-width="1.5" stroke-linejoin="round">
      <g transform="translate(-14 -22) scale(-1.16 1.16)"><path d="${ANTLER}"/></g><g transform="translate(14 -22) scale(1.16)"><path d="${ANTLER}"/></g>
      <path d="M-17 -17C-30 -20 -40 -16 -46 -8C-37 -5 -27 -7 -18 -11ZM17 -17C30 -20 40 -16 46 -8C37 -5 27 -7 18 -11Z"/>
      <path d="M0 -29C12 -29 18 -22 18 -12C18 -2 14 4 15.5 13C18 25 25 30 23 41C21 52 11 56 0 56C-11 56 -21 52 -23 41C-25 30 -18 25 -15.5 13C-14 4 -18 -2 -18 -12C-18 -22 -12 -29 0 -29Z"/></g>
      <path d="M0 -26C-10 -26 -15 -20 -15 -12C-15 -2 -11 4 -13 14C-16 26 -21 31 -20 40" stroke="#ffeaa0" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".85"/>
      <g fill="#5c3703"><circle cx="-9.5" cy="-8" r="2.7"/><circle cx="9.5" cy="-8" r="2.7"/><ellipse cx="-8.5" cy="38" rx="3" ry="4.6"/><ellipse cx="8.5" cy="38" rx="3" ry="4.6"/></g><path d="M-9 48.5Q0 52.5 9 48.5" stroke="#5c3703" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
    <path d="M52 62A92 92 0 0 1 96 32" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".65"/></svg>`;
}

export { campfireSVG };
