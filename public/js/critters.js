// New Folder 5 — the campers and their hats, drawn as SVG.
// Every critter has its own silhouette, coat, expression and camp outfit. They sit turned a little to the right,
// towards the fire, so faces are shifted that way and the right edge of everything catches firelight.
import { nid, f1, mix, lite, deep, lin, rad, RIM, antlerPair } from './art.js';

const DUSK = '#2a1236'; // what shadows are tinted with

// ---------------------------------------------------------------- drawing kit
/** Closed outline through points: [x, y] is smooth, [x, y, 1] is the tip of a tuft of fur. */
export function path(pts) {
  const n = pts.length, P = (i) => pts[(i + n) % n];
  const tan = (i) => [(P(i + 1)[0] - P(i - 1)[0]) / 6, (P(i + 1)[1] - P(i - 1)[1]) / 6];
  let d = `M${f1(P(0)[0])} ${f1(P(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const a = P(i), b = P(i + 1), dx = b[0] - a[0], dy = b[1] - a[1];
    const ta = a[2] ? [dx * 0.25, dy * 0.25] : tan(i), tb = b[2] ? [dx * 0.3 - dy * 0.08, dy * 0.3 + dx * 0.08] : tan(i + 1);
    d += `C${f1(a[0] + ta[0])} ${f1(a[1] + ta[1])} ${f1(b[0] - tb[0])} ${f1(b[1] - tb[1])} ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + 'Z';
}
/** Both sides of a shape from its right half ([distance from the middle, y, tip?], top to bottom). */
const sym = (half, far = 0.97, cx = 50) => [...half.map(([x, y, t]) => [cx + x * far, y, t]), ...half.filter(([x]) => x > 0).reverse().map(([x, y, t]) => [cx - x, y, t])];
export const moved = (pts, dx, dy) => pts.map(([x, y, t]) => [x + dx, y + dy, t]);

/** A shape with an inked outline (heavier low on the right), dusk shading and a rim of firelight. */
export function solid(pts, fill, ink, { marks = '', shade = 0.24, rim = 0.75, s = 5.5, r = 1.8, w = 1.7 } = {}) {
  const c = nid('k'), d = path(pts);
  return `<clipPath id="${c}"><path d="${d}"/></clipPath><path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" transform="translate(.5 .6)"/><path d="${d}" fill="${fill}"/>`
    + `<g clip-path="url(#${c})">${marks}<path d="${d}${path(moved(pts, -s, -s * 0.75))}" fill="${DUSK}" fill-rule="evenodd" opacity="${shade}"/>`
    + `<path d="${d}${path(moved(pts, -r, -r * 0.35))}" fill="${RIM}" fill-rule="evenodd" opacity="${rim}"/></g>`
    + `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round"/>`;
}
/** Little strokes of fur: "x,y,dx,dy x,y,dx,dy …" */
export const ticks = (list, color, op = 0.5, w = 1.2) => `<path d="${list.trim().split(/\s+/).map((t) => { const [x, y, dx, dy] = t.split(',').map(Number); return `M${x} ${y}q${f1(dx * 0.35 - dy * 0.12)} ${f1(dy * 0.55)} ${dx} ${dy}`; }).join('')}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none" opacity="${op}"/>`;
/** A limb: a round tube with a lit upper side. */
const tube = (d, w, fill, ink) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${ink}" stroke-width="${f1(w + 3.4)}"/><path d="${d}" stroke="${fill}" stroke-width="${w}"/><path d="${d}" stroke="${DUSK}" stroke-opacity=".17" stroke-width="${f1(w * 0.42)}" transform="translate(${f1(w * 0.2)} ${f1(w * 0.24)})"/><path d="${d}" stroke="#fff" stroke-opacity=".2" stroke-width="${f1(w * 0.24)}" transform="translate(${f1(-w * 0.2)} ${f1(-w * 0.2)})"/></g>`;
const mirror = (svg) => `${svg}<g transform="matrix(-1 0 0 1 100 0)">${svg}</g>`;

// ---------------------------------------------------------------- the cast
const CAST = {
  fox:     { fur: '#f2822f', hi: '#ffb066', lo: '#d05a1b', light: '#fff4e2', dark: '#4b2a26', nose: '#2a1a18', iris: ['#7a4310', '#ffc04a'], sock: '#4b2a26', bean: '#d98a78', wear: 'vest', left: 'mug' },
  raccoon: { fur: '#9fa2b2', hi: '#c9ccd8', lo: '#707386', light: '#f8f6f2', dark: '#2d2c39', nose: '#1f1e27', iris: ['#5b3518', '#d89a52'], sock: '#3a3946', bean: '#8d8a9c', wear: 'tee', left: 'rest' },
  beaver:  { fur: '#a4683c', hi: '#cf9762', lo: '#74452a', light: '#efcfa6', dark: '#4b2c1a', nose: '#2f1b14', iris: ['#4a260f', '#b97a40'], sock: '#6b4027', bean: '#c08a68', wear: 'dungarees', left: 'mug' },
  bunny:   { fur: '#f5eee4', hi: '#ffffff', lo: '#d3c3b2', light: '#fffdf9', dark: '#8d7767', nose: '#ef8398', iris: ['#5a3422', '#c98a5e'], sock: '#f5eee4', bean: '#f5a9b6', wear: 'sweater', left: 'rest' },
  frog:    { fur: '#83cf55', hi: '#bdee8a', lo: '#4d9d3b', light: '#ecf9c2', dark: '#2d6529', nose: '#2f6a2a', iris: ['#8a5a0c', '#ffd35a'], sock: '#83cf55', bean: '#f3c25c', wear: 'raincoat', left: 'rest' },
  owl:     { fur: '#dba866', hi: '#f6d29a', lo: '#a9743b', light: '#fff9ec', dark: '#74492a', nose: '#f0c08a', iris: ['#2a1712', '#8a5636'], sock: '#eaa63e', bean: '#b9741c', wear: 'ranger', left: 'wing' },
  bear:    { fur: '#74503b', hi: '#a37556', lo: '#4c3022', light: '#e3bf94', dark: '#33201a', nose: '#1d1210', iris: ['#3a1e0e', '#a8693a'], sock: '#573826', bean: '#d39c80', wear: 'flannel', left: 'mug' },
  otter:   { fur: '#91633f', hi: '#bd8d64', lo: '#613f29', light: '#f7e5c9', dark: '#3b251a', nose: '#241612', iris: ['#3a1f10', '#a06a3c'], sock: '#6b4630', bean: '#c99b7e', wear: 'lifevest', left: 'wave' },
  skunk:   { fur: '#413b52', hi: '#6e6685', lo: '#26222f', light: '#fdfbff', dark: '#1d1925', nose: '#f29ab0', iris: ['#4a2a78', '#c79bff'], sock: '#322d3f', bean: '#a493bd', wear: 'hoodie', left: 'mug' },
  wolf:    { fur: '#8d9aae', hi: '#c6cfdc', lo: '#5b6679', light: '#f7f9fb', dark: '#39414f', nose: '#1b1e26', iris: ['#1f5f8c', '#9be4ff'], sock: '#5b6679', bean: '#8d97a8', wear: 'anorak', left: 'rest' },
  lynx:    { fur: '#dfb173', hi: '#f8dcaa', lo: '#ab7b43', light: '#fff8ea', dark: '#2e231d', nose: '#d27a68', iris: ['#4a6a12', '#d2f06a'], sock: '#d2a467', bean: '#c08a76', wear: 'nordic', left: 'mug' },
  moose:   { fur: '#925f3b', hi: '#c08a5c', lo: '#5f3a22', light: '#d5a87c', dark: '#2c1910', nose: '#2c1910', iris: ['#3a1e0e', '#a8693a'], sock: '#2c1910', bean: '#5a3a26', wear: 'ranger', left: 'mug' },
};

// right halves of the heads
const HEADS = {
  fox: [[0, 27], [14, 29], [25, 36.5], [30, 48], [31, 57], [40, 63.5, 1], [32, 67], [35.5, 74, 1], [26, 75.5], [26.5, 81.5, 1], [16, 84], [7, 89], [0, 90.5]],
  raccoon: [[0, 28], [16, 29.5], [27, 38], [31, 50], [33, 58], [42, 65, 1], [33, 69], [36, 77, 1], [26.5, 78], [24, 84, 1], [13, 86.5], [5, 89.5], [0, 90]],
  beaver: [[0, 28], [15, 29.5], [25, 37], [29.5, 49], [33, 60], [33.5, 71], [28, 81.5], [16, 88.5], [0, 90.5]],
  bunny: [[0, 30], [14, 32], [24, 40], [28, 52], [31, 62], [31.5, 70], [34, 76, 1], [26, 80], [16, 87.5], [0, 90]],
  frog: [[0, 38], [14, 38], [28, 42], [36, 53], [39, 65], [34, 78], [20, 87.5], [0, 90]],
  owl: [[0, 26], [17, 28.5], [29, 38], [34, 52], [33.5, 67], [26, 81], [13, 89], [0, 91]],
  bear: [[0, 28], [16, 29.5], [27.5, 38], [32, 51], [34, 60], [38.5, 67, 1], [33, 70.5], [34.5, 77.5, 1], [26, 81], [15, 88.5], [0, 90.5]],
  otter: [[0, 30], [17, 31], [28, 39], [32.5, 51], [34.5, 63], [33, 75], [25, 84.5], [13, 89.5], [0, 90.5]],
  skunk: [[0, 28], [15, 29.5], [25.5, 38], [29.5, 50], [31.5, 60], [37, 67, 1], [31.5, 70], [33.5, 77, 1], [25, 80], [14, 88], [0, 90.5]],
  wolf: [[0, 27], [14, 29], [25.5, 37], [30.5, 48], [32, 56], [43, 61, 1], [34, 66], [40, 74, 1], [30, 76], [31, 84, 1], [19, 85], [8, 89.5], [0, 91]],
  lynx: [[0, 27], [14, 29], [25, 37], [30, 48], [32, 57], [41, 66, 1], [33.5, 69], [40, 80, 1], [30, 79], [31, 90, 1], [20, 85.5], [9, 88.5], [0, 90]],
  moose: [[0, 26], [14, 28], [23, 35], [27, 46], [27.5, 57], [26, 68], [22, 78], [12, 86], [0, 88]],
};

// ---------------------------------------------------------------- faces
const INK = '#1c100f';
/** One eye: lash line, lit iris, pupil, a big catch-light and a spark of the fire. lid lowers the upper eyelid (0–1). */
export function eye(x, y, r, id, { k = 0.86, side = -1, lid = 0, lidFill = '', lash = true } = {}) {
  const w = r * k, top = y - r + 2 * r * lid;
  const cover = lid ? `<path d="M${f1(x - w - 1)} ${f1(top + r * 0.1)}C${f1(x - w * 0.9)} ${f1(y - r * 1.5)} ${f1(x + w * 0.9)} ${f1(y - r * 1.5)} ${f1(x + w + 1)} ${f1(top + r * 0.1)}Q${f1(x)} ${f1(top - r * 0.22)} ${f1(x - w - 1)} ${f1(top + r * 0.1)}Z" fill="${lidFill}"/><path d="M${f1(x - w - 0.8)} ${f1(top + r * 0.1)}Q${f1(x)} ${f1(top - r * 0.22)} ${f1(x + w + 0.8)} ${f1(top + r * 0.1)}" stroke="${INK}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`
    : `<path d="M${f1(x - w * 1.02)} ${f1(y - r * 0.36)}Q${f1(x - w * 0.5)} ${f1(y - r * 1.12)} ${f1(x)} ${f1(y - r * 1.1)}T${f1(x + w * 1.02)} ${f1(y - r * 0.36)}" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const flick = lash ? `<path d="M${f1(x + side * w * 0.95)} ${f1(y - r * 0.42)}q${f1(side * r * 0.24)} ${f1(-r * 0.06)} ${f1(side * r * 0.42)} ${f1(-r * 0.34)}" stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` : '';
  return `<ellipse cx="${x}" cy="${y}" rx="${f1(w)}" ry="${f1(r)}" fill="${INK}"/><ellipse cx="${x}" cy="${f1(y + r * 0.06)}" rx="${f1(w * 0.86)}" ry="${f1(r * 0.87)}" fill="url(#${id})"/>`
    + `<ellipse cx="${f1(x + w * 0.05)}" cy="${f1(y - r * 0.04)}" rx="${f1(w * 0.5)}" ry="${f1(r * 0.55)}" fill="#120909"/>${cover}${flick}`
    + `<ellipse cx="${f1(x - w * 0.3)}" cy="${f1(y - r * 0.32 + r * lid * 0.9)}" rx="${f1(r * 0.31)}" ry="${f1(r * 0.29)}" fill="#fff"/><circle cx="${f1(x + w * 0.4)}" cy="${f1(y + r * 0.44)}" r="${f1(r * 0.15)}" fill="#ffe0b0"/>`;
}
/** The pair, plus the shut happy pair they swap with when the camper cheers. */
function eyes(id, y, { gap = 13, r = 7, cx = 52.3, ink = INK, ...o } = {}) {
  const l = f1(cx - gap), q = f1(cx + gap * 0.95), h = (x, w) => `M${f1(x - w)} ${f1(y + 2.4)}Q${f1(x)} ${f1(y - r * 0.95)} ${f1(x + w)} ${f1(y + 2.4)}`;
  return `<g class="c-eyes">${eye(l, y, r, id, { ...o, side: -1 })}${eye(q, y, r, id, { ...o, side: 1, k: (o.k || 0.86) * 0.95 })}</g><path class="c-happy" opacity="0" d="${h(l, r * 0.85)}${h(q, r * 0.8)}" stroke="${ink}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
}
const brow = (c, y, { cx = 52.3, gap = 13, w = 5, tilt = 0, lift = 2.6, sw = 2.1, op = 0.85 } = {}) => `<path d="M${f1(cx - gap - w)} ${f1(y + tilt)}q${w} ${f1(-lift - tilt / 2)} ${2 * w} ${f1(-tilt * 0.6)}M${f1(cx + gap * 0.95 + w * 0.95)} ${f1(y + tilt)}q${f1(-w * 0.95)} ${f1(-lift - tilt / 2)} ${f1(-1.9 * w)} ${f1(-tilt * 0.6)}" stroke="${c}" stroke-width="${sw}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
export const blush = (id, y = 69, l = 29.5, q = 73, rx = 6) => `<ellipse cx="${l}" cy="${y}" rx="${rx}" ry="${f1(rx * 0.62)}" fill="url(#${id})"/><ellipse cx="${q}" cy="${y}" rx="${f1(rx * 0.9)}" ry="${f1(rx * 0.6)}" fill="url(#${id})"/>`;
function nose(x, y, w, h, c) {
  return `<path d="M${f1(x - w)} ${f1(y - h * 0.35)}C${f1(x - w)} ${f1(y - h * 1.05)} ${f1(x + w)} ${f1(y - h * 1.05)} ${f1(x + w)} ${f1(y - h * 0.35)}C${f1(x + w)} ${f1(y + h * 0.35)} ${f1(x + w * 0.35)} ${f1(y + h * 0.8)} ${x} ${f1(y + h * 0.8)}C${f1(x - w * 0.35)} ${f1(y + h * 0.8)} ${f1(x - w)} ${f1(y + h * 0.35)} ${f1(x - w)} ${f1(y - h * 0.35)}Z" fill="${c}"/>`
    + `<ellipse cx="${f1(x - w * 0.25)}" cy="${f1(y - h * 0.4)}" rx="${f1(w * 0.45)}" ry="${f1(h * 0.2)}" fill="#fff" opacity=".6"/><path d="M${f1(x + w * 0.5)} ${f1(y + h * 0.35)}q${f1(w * 0.3)} ${f1(-h * 0.2)} ${f1(w * 0.35)} ${f1(-h * 0.5)}" stroke="${RIM}" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".7"/>`;
}
/** The soft bump of a muzzle, with its own shadow underneath. */
const muzzle = (id, x, y, rx, ry, ink) => `<ellipse cx="${f1(x + 0.8)}" cy="${f1(y + ry * 0.34)}" rx="${f1(rx * 1.02)}" ry="${f1(ry * 0.86)}" fill="${DUSK}" opacity=".2"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/><path d="M${f1(x + rx * 0.98)} ${f1(y - ry * 0.1)}A${rx} ${ry} 0 0 1 ${f1(x + rx * 0.15)} ${f1(y + ry * 0.99)}" stroke="${RIM}" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".6"/><path d="M${f1(x - rx * 0.7)} ${f1(y + ry * 0.72)}Q${x} ${f1(y + ry * 1.22)} ${f1(x + rx * 0.7)} ${f1(y + ry * 0.72)}" stroke="${ink}" stroke-width="1" fill="none" stroke-linecap="round" opacity=".45"/>`;
const smile = (x, y, w, c, d = 3.6) => `<path d="M${x} ${f1(y - 3.4)}V${y}M${f1(x - w)} ${f1(y - 0.6)}Q${f1(x - w * 0.55)} ${f1(y + d)} ${x} ${y}Q${f1(x + w * 0.55)} ${f1(y + d)} ${f1(x + w)} ${f1(y - 0.6)}" stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
/** An open, laughing mouth. */
const laugh = (x, y, w, h, c, extra = '') => `<path d="M${f1(x - w)} ${y}Q${x} ${f1(y + 2)} ${f1(x + w)} ${y}C${f1(x + w * 0.95)} ${f1(y + h * 0.75)} ${f1(x + w * 0.5)} ${f1(y + h)} ${x} ${f1(y + h)}C${f1(x - w * 0.5)} ${f1(y + h)} ${f1(x - w * 0.95)} ${f1(y + h * 0.75)} ${f1(x - w)} ${y}Z" fill="#5d1d24" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M${f1(x - w * 0.58)} ${f1(y + h * 0.78)}Q${x} ${f1(y + h * 0.28)} ${f1(x + w * 0.58)} ${f1(y + h * 0.78)}Q${x} ${f1(y + h * 1.08)} ${f1(x - w * 0.58)} ${f1(y + h * 0.78)}Z" fill="#f2868a"/>${extra}`;
const whiskers = (c, y = 71, op = 0.75) => `<path d="M36 ${y}Q28 ${y - 3} 19 ${y - 2.4}M36 ${y + 3}Q28 ${y + 2} 20 ${y + 5}M69 ${y}Q77 ${y - 3} 86 ${y - 2.4}M69 ${y + 3}Q77 ${y + 2} 85 ${y + 5}" stroke="${c}" stroke-width="1" fill="none" stroke-linecap="round" opacity="${op}"/>`;
/** A cowlick on a bare head. */
const cowlick = (fill, ink, x = 50, y = 28, s = 1) => // (drawn behind the head, which hides its roots)
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-8 5C-10 -2 -7 -7 -1.5 -10C-2 -6.5 -.8 -5 1.4 -4.6C2.6 -7.6 5.4 -9.4 9 -9C6.4 -6.6 6.8 -2 8 4Z" fill="${fill}" stroke="${ink}" stroke-width="${f1(1.7 / s)}" stroke-linejoin="round"/>`;

/** What makes each face: marks sit on the fur under the shading; feat is drawn over the finished head. */
const FACES = {
  fox: (a, u) => ({
    marks: `<path d="M8 64C18 55 32 56 40.5 62C46 66 49.5 71 51 77L50 95H8ZM94 64C84 55 73 56.5 65.5 62C60 66 56.5 71 55 77L50 95H94Z" fill="url(#${u.light})"/><path d="M44 78H62V96H44Z" fill="${a.light}"/><path d="M42 27Q50 24 60 27Q57 40 53.5 48Q46 40 42 27Z" fill="${a.hi}" opacity=".5"/><ellipse cx="38.5" cy="44" rx="4.4" ry="2.6" fill="${a.light}" opacity=".85" transform="rotate(-16 38.5 44)"/><ellipse cx="66" cy="44" rx="4" ry="2.5" fill="${a.light}" opacity=".85" transform="rotate(16 66 44)"/>`
      + ticks('24,50,-2,4 27,47,-1.6,4 78,50,2,4 75,47,1.6,4 20,72,-3,2 24,77,-3,2.5 81,72,3,2 77,77,3,2.5', a.lo, 0.55),
    feat: muzzle(u.light, 53.6, 73, 10.5, 7.6, a.ink) + `<path d="M47.5 58Q53 55 59 58Q58 64 57 67H50Q49 64 47.5 58Z" fill="${a.fur}" opacity=".9"/>` + eyes(u.eye, 57, { r: 7.1, gap: 13.2, lash: false })
      + nose(53.8, 67.4, 4.8, 4.2, a.nose) + `<path d="M53.8 70.6V73.6M46.5 73.4Q50 77 53.8 73.6Q58.5 77.4 64 71.4M64 71.4q1.4-.6 1.8-1.8" stroke="${a.ink}" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + blush(u.blush, 69.5, 28.5, 75),
  }),
  wolf: (a, u) => ({
    marks: `<path d="M50 24C36 24 27 34 25 47C33 41 42 43 48 50L52 58L56 50C62 43 70 41 77 47C75 34 65 24 50 24Z" fill="${a.dark}" opacity=".5"/><path d="M7 60C20 56 33 57 41 63C46 67 49 72 51 78L50 95H6ZM95 60C84 56 74 57.5 66 63C61 67 57.5 72 56 78L50 95H95Z" fill="url(#${u.light})"/><path d="M44 79H62V96H44Z" fill="${a.light}"/><path d="M28 47Q36 41 44 47Q37 49 32 52ZM77 47Q69 41 61 47Q67 49 72 52Z" fill="${a.light}"/>`
      + ticks('22,54,-3,3 24,58,-4,2 79,54,3,3 78,58,4,2 18,68,-3.4,2 22,75,-3,3 83,68,3.4,2 79,75,3,3 46,31,-1,5 50,30,0,5 54,31,1,5', a.dark, 0.4),
    feat: muzzle(u.light, 53.8, 73, 11.5, 8.2, a.ink) + `<path d="M47 57Q53 54 59.5 57Q58.5 63 57.6 66.5H50Q48.4 63 47 57Z" fill="${a.fur}"/>` + eyes(u.eye, 57, { r: 6.6, gap: 13.4, lid: 0.2, lidFill: a.fur, lash: false })
      + brow(a.dark, 47.6, { gap: 13.4, tilt: -1.6, w: 5.4, lift: 1.2, sw: 2.4 }) + nose(53.9, 67, 5.4, 4.5, a.nose)
      + `<path d="M53.9 70.4V73.8M45.5 73.6Q49.6 77.4 53.9 73.8Q59 77.8 65.5 71.6" stroke="${a.ink}" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M59.4 75.6l1.5 3.4 1.9-4.2Z" fill="#fff" stroke="${a.ink}" stroke-width=".7" stroke-linejoin="round"/>`,
  }),
  lynx: (a, u) => ({
    marks: `<path d="M8 63C20 57 33 57 41 63C46 67 49 72 51 78L50 95H6ZM94 63C84 57 73 57.5 65.5 63C60.5 67 57 72 55.5 78L50 95H95Z" fill="url(#${u.light})"/><path d="M44 79H62V96H44Z" fill="${a.light}"/>`
      + `<path d="M46 26q1.6 6 .6 12M52 25v13M58 26q-1.6 6-.6 12" stroke="${a.dark}" stroke-width="2.1" stroke-linecap="round" fill="none" opacity=".7"/><path d="M13 70Q22 71 27 78M17 80Q25 80 29 86M88 70Q80 71 75.5 78M84 80Q77 80 73 86" stroke="${a.dark}" stroke-width="2.3" stroke-linecap="round" fill="none" opacity=".75"/>`
      + `<g fill="${a.dark}" opacity=".5"><circle cx="30" cy="42" r="1.7"/><circle cx="25.5" cy="49" r="1.6"/><circle cx="36" cy="35.5" r="1.5"/><circle cx="73" cy="42" r="1.7"/><circle cx="77" cy="49" r="1.6"/><circle cx="67" cy="35.5" r="1.5"/></g><path d="M31 48Q37 43 44 47M73 48Q67.5 43 61 47" stroke="${a.light}" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    feat: `<path d="M27 58q-3 4-7 5M78 58q3 4 7 5" stroke="${a.dark}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".7"/>` + muzzle(u.light, 53.6, 73, 11, 7.6, a.ink) + `<path d="M48 58Q53 55.5 59 58L57 66H50.5Z" fill="${a.fur}"/>` + eyes(u.eye, 57, { r: 7, gap: 13.2, k: 0.9 })
      + nose(53.7, 67, 4.4, 3.7, a.nose) + smile(53.7, 73.4, 6.4, a.ink) + `<g fill="${a.dark}" opacity=".55"><circle cx="46.4" cy="71" r=".8"/><circle cx="45" cy="73.6" r=".8"/><circle cx="61" cy="71" r=".8"/><circle cx="62.3" cy="73.6" r=".8"/></g>` + whiskers('#fff', 71, 0.85) + blush(u.blush, 69, 29, 74.5, 5),
  }),
  raccoon: (a, u) => ({
    marks: `<path d="M18 46C27 38 40 38 48 46L52.5 53L57 46C64 38 76 38 84 46L88 60C78 56 66 64 58 66H47C38 64 24 56 12 60Z" fill="${a.light}"/><path d="M47.5 24h10L55.6 56h-6.4Z" fill="${a.lo}"/>`
      + `<path d="M12 62C18 48 34 45 44.5 51.5C47.5 53.5 50 55 52.5 55C55 55 57.5 53.5 60.5 51.5C70 45 84 48 90 62C86 70 74 71 65 65C60 62 57 61 53 61.5C49 61 45 62 40.5 65C31 71 17 70 12 62Z" fill="${a.dark}"/>`
      + ticks('22,40,-2,4 26,36,-1.6,4 79,40,2,4 75,36,1.6,4 20,76,-3,2 25,81,-2.4,2.6 81,76,3,2 76,81,2.4,2.6 40,30,-1,4 62,30,1,4', a.lo, 0.6),
    feat: muzzle(u.light, 53.6, 73, 12.4, 9, a.ink) + eyes(u.eye, 57.4, { r: 6.8, gap: 13.2, ink: a.light, lash: false }) + nose(53.7, 67, 4.8, 4, a.nose)
      + laugh(54.2, 73.6, 6.6, 6.4, a.ink, `<path d="M49.4 74.2l1.4 2.8 1.4-2.3Z" fill="#fff"/>`) + `<path d="M53.7 70v3.4" stroke="${a.ink}" stroke-width="1.6"/>` + blush(u.blush, 73.5, 31, 75.5, 4.6),
  }),
  beaver: (a, u) => ({
    marks: `<path d="M10 74C18 64 34 62 50 74C64 62 84 64 92 74V95H10Z" fill="${a.hi}" opacity=".5"/>` + ticks('24,46,-1.6,4 28,42,-1.4,4 78,46,1.6,4 74,42,1.4,4 22,66,-2,4 81,66,2,4 44,33,-1,4 50,32,0,4 56,33,1,4', a.lo, 0.5),
    feat: `<path d="M48.6 77h5v8.6q-2.4 1.4-5 0ZM54.2 77h5v8.4q-2.4 1.4-5 0Z" fill="#fffef8" stroke="#a98c70" stroke-width="1" stroke-linejoin="round"/>` + muzzle(u.light, 47, 72.6, 8.8, 7.4, a.ink) + muzzle(u.light, 60.4, 72.6, 8.6, 7.4, a.ink) + eyes(u.eye, 55.6, { r: 6.7, gap: 13.4, lash: false }) + brow(a.dark, 45.6, { gap: 13.4, lift: 3 })
      + nose(53.8, 66, 6.6, 5, a.nose) + `<g fill="${a.dark}" opacity=".5"><circle cx="42" cy="72" r=".9"/><circle cx="44" cy="75.4" r=".9"/><circle cx="65.4" cy="72" r=".9"/><circle cx="63.4" cy="75.4" r=".9"/></g>` + blush(u.blush, 68, 27.5, 77, 5.4),
  }),
  bunny: (a, u) => ({
    marks: `<path d="M14 78C24 66 40 66 52 78C64 66 80 66 90 78V95H14Z" fill="#fff" opacity=".7"/>` + ticks('27,52,-1.4,4 30,47,-1.2,4 76,52,1.4,4 73,47,1.2,4 26,73,-2,3 78,73,2,3 46,36,-1,4 51,35,0,4 56,36,1,4', a.lo, 0.7),
    feat: `<path d="M50.4 77h3.4v5q-1.8.8-3.4 0ZM54.2 77h3.4v5q-1.8.8-3.4 0Z" fill="#fff" stroke="#c0aa98" stroke-width=".9"/>` + muzzle(u.light, 48.2, 73.4, 7, 5.8, a.ink) + muzzle(u.light, 59.2, 73.4, 6.8, 5.8, a.ink) + eyes(u.eye, 58.4, { r: 7.3, gap: 13.2 })
      + nose(53.8, 69, 3.6, 3.1, a.nose) + `<path d="M53.8 71.4v2.4" stroke="${a.ink}" stroke-width="1.4" stroke-linecap="round"/>` + whiskers(a.dark, 72.4, 0.5) + blush(u.blush, 69.5, 29.5, 75, 6.4),
  }),
  frog: (a, u) => ({
    marks: `<path d="M10 74C24 82 80 82 92 74V96H8Z" fill="${a.light}"/><g fill="${a.lo}" opacity=".55"><ellipse cx="50" cy="45" rx="4" ry="2.4"/><ellipse cx="58.5" cy="42.5" rx="2.2" ry="1.4"/><ellipse cx="18" cy="60" rx="2.6" ry="3.4"/><ellipse cx="22" cy="67" rx="1.6" ry="2"/><ellipse cx="85" cy="62" rx="2.2" ry="3"/></g><path d="M18 52Q24 44 34 45" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".45"/>`,
    feat: `<path d="M24 68.5Q38 82 53 81.5Q70 82 81 67.5" stroke="${a.dark}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M22.4 66.4q.4 2.4 3 3.4M82.6 65.2q-.4 2.4-3 3.4" stroke="${a.dark}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M45 85.4Q53 88 62 85" stroke="${a.lo}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".6"/><ellipse cx="50" cy="66" rx="1.2" ry="1.6" fill="${a.dark}"/><ellipse cx="57" cy="65.8" rx="1.2" ry="1.6" fill="${a.dark}"/>` + blush(u.blush, 70.5, 21.5, 85, 5.6),
  }),
  owl: (a, u) => ({
    marks: `<g fill="${a.dark}" opacity=".6"><circle cx="34" cy="35" r="1.4"/><circle cx="41" cy="31" r="1.3"/><circle cx="59" cy="31" r="1.3"/><circle cx="67" cy="35" r="1.4"/><circle cx="50" cy="32.5" r="1.4"/><circle cx="24" cy="45" r="1.4"/><circle cx="77" cy="45" r="1.4"/></g><g fill="#fff" opacity=".8"><circle cx="36.6" cy="36.4" r=".9"/><circle cx="43" cy="33" r=".8"/><circle cx="61" cy="33" r=".8"/><circle cx="69" cy="37" r=".9"/><circle cx="52" cy="34.6" r=".9"/></g>`,
    feat: `<path d="M53 46C46 36 22 37 21.5 57C21.5 73 38 85 52.6 88.5C67 85 82.5 73 82.5 57C82 37 60 36 53 46Z" fill="${a.lo}"/><path d="M53 49C46.6 39.6 24.5 40.5 24.2 57.4C24.4 71.6 39.4 82.4 52.6 85.8C65.6 82.4 79.6 71.6 79.8 57.4C79.4 40.5 59.4 39.6 53 49Z" fill="url(#${u.light})"/>`
      + `<path d="M30 48l-3 2.4M28 54l-3 1M28 61l-3-.4M31 68l-2.6 1.4M37 74.4l-2 2M74 48l3 2.4M76 54l3 1M76 61l3-.4M73 68l2.6 1.4M67.6 74.4l2 2" stroke="${a.lo}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/><path d="M53 49Q50.4 58 51 66M53.4 49Q56 58 55.6 66" stroke="${a.lo}" stroke-width="1.4" fill="none" opacity=".5"/>`
      + `<ellipse cx="38.6" cy="58.6" rx="10" ry="10.4" fill="${a.fur}" opacity=".34"/><ellipse cx="66.4" cy="58.6" rx="9.4" ry="10.4" fill="${a.fur}" opacity=".34"/>` + eyes(u.eye, 58.6, { r: 8, gap: 14, k: 0.92 })
      + `<path d="M49.6 65.4Q53.4 62 57.2 65.4Q57 72 53.4 77Q49.8 72 49.6 65.4Z" fill="${a.nose}" stroke="${a.dark}" stroke-width="1.3" stroke-linejoin="round"/><path d="M51.6 66.6q.2 4 1.4 6.6" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".7"/>` + blush(u.blush, 71.5, 33, 72.5, 5),
  }),
  bear: (a, u) => ({
    marks: `<path d="M36 26Q50 20 66 26Q62 40 52.5 44Q42 40 36 26Z" fill="${a.hi}" opacity=".35"/>` + ticks('24,48,-2,4 27,43,-1.6,4 78,48,2,4 75,43,1.6,4 20,68,-2.6,3 24,76,-2.4,3 82,68,2.6,3 78,76,2.4,3 45,34,-1,5 50,33,0,5 55,34,1,5', a.lo, 0.65),
    feat: muzzle(u.light, 53.8, 72.4, 14, 10.4, a.ink) + `<ellipse cx="35" cy="46" rx="4.4" ry="2.4" fill="${a.hi}" opacity=".8" transform="rotate(-14 35 46)"/><ellipse cx="69" cy="46" rx="4" ry="2.3" fill="${a.hi}" opacity=".8" transform="rotate(14 69 46)"/>` + eyes(u.eye, 56, { r: 6.6, gap: 13.6, lash: false })
      + nose(53.8, 66.4, 6.2, 5, a.nose) + laugh(54, 73.6, 7, 6.8, a.ink) + `<path d="M53.8 70v4" stroke="${a.ink}" stroke-width="1.7"/>` + blush(u.blush, 68, 28.5, 77, 5.8),
  }),
  otter: (a, u) => ({
    marks: `<path d="M10 66C22 60 36 62 44 67L53 63L62 67C70 62 82 60 92 66V96H10Z" fill="url(#${u.light})"/>` + ticks('24,46,-1.6,4 28,42,-1.4,4 78,46,1.6,4 74,42,1.4,4 45,36,-1,4 50,35,0,4 55,36,1,4', a.lo, 0.55),
    feat: laugh(54, 76, 6, 7.4, a.ink) + muzzle(u.light, 47.4, 72, 8.4, 6.6, a.ink) + muzzle(u.light, 60.4, 72, 8.2, 6.6, a.ink) + eyes(u.eye, 56, { r: 6.9, gap: 14, lash: false }) + brow(a.dark, 46, { gap: 14, lift: 3.4, w: 4.4, op: 0.6 })
      + nose(53.8, 66.4, 6, 4.6, a.nose) + `<g fill="${a.dark}" opacity=".6"><circle cx="42.6" cy="71" r=".9"/><circle cx="45" cy="74.4" r=".9"/><circle cx="65" cy="71" r=".9"/><circle cx="62.8" cy="74.4" r=".9"/></g>` + whiskers(a.dark, 71, 0.7) + blush(u.blush, 68.4, 27, 78, 5.4),
  }),
  skunk: (a, u) => ({
    marks: `<path d="M42 22H62C61 34 58 46 53.4 54C48 46 43.4 34 42 22Z" fill="url(#${u.light})"/>` + ticks('24,48,-2,4 27,43,-1.6,4 78,48,2,4 75,43,1.6,4 21,70,-2.6,3 81,70,2.6,3', a.hi, 0.6),
    feat: `<path d="M29 74C36 66 46 66 53.5 71C61 66 70 66 76 74C73 83 63 88 53 88C42 88 32 83 29 74Z" fill="${a.hi}" opacity=".45"/>` + muzzle(u.muz, 53.6, 74, 9.6, 6.8, a.ink) + eyes(u.eye, 57.6, { r: 7.4, gap: 13.4, ink: a.light }) + nose(53.7, 69, 4, 3.4, a.nose) + smile(53.7, 74.8, 5.4, '#17131d', 3.2)
      + `<path d="M31 51.4q-3-1-4.4-3.4M75 51.4q3-1 4.4-3.4" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" fill="none"/>` + brow(a.hi, 47, { gap: 13.4, lift: 3, w: 4.4 }) + blush(u.blush, 70, 30, 74.5, 5.6),
  }),
  moose: (a, u) => ({
    marks: ticks('27,46,-1.4,4 30,41,-1.2,4 74,46,1.4,4 71,41,1.2,4 28,62,-1,4 74,62,1,4', a.lo, 0.6),
    feat: `<path d="M47 86C45 93 46 99 49.4 102.6C52 105 56.4 104 58 100C59.6 96 59.6 90 58.6 85Z" fill="${a.lo}" stroke="${a.ink}" stroke-width="1.7" stroke-linejoin="round"/><path d="M50 103l-1 3.4M53.6 104v3.6M57 102l1.6 3" stroke="${a.ink}" stroke-width="1.7" stroke-linecap="round"/>`
      + solid([[44, 55], [53, 52.5], [62, 55], [66, 65], [71.5, 74], [71, 84], [62, 91], [53, 92.5], [44, 91], [35.4, 84], [35, 74], [40.6, 65]], `url(#${u.muz})`, a.ink, { shade: 0.2, s: 4.5, w: 1.5 })
      + `<ellipse cx="47" cy="70" rx="7" ry="4" fill="#fff" opacity=".22" transform="rotate(-18 47 70)"/><path d="M43.4 77.6C42.6 73.6 45.4 71.6 47.8 73.6C49.6 75.4 48.8 80 46.2 80.6C44.8 80.8 43.6 79.6 43.4 77.6ZM63.6 77.6C64.4 73.6 61.8 71.6 59.6 73.6C57.8 75.4 58.4 80 61 80.6C62.4 80.8 63.4 79.6 63.6 77.6Z" fill="${a.nose}"/><path d="M42.6 84.6Q53.6 91.4 64.6 84" stroke="${a.ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
      + eyes(u.eye, 47.4, { r: 6.4, gap: 12.6, lid: 0.12, lidFill: a.fur, lash: false }) + brow(a.dark, 38, { gap: 12.6, lift: 3 }) + blush(u.blush, 59.5, 30, 75, 4.6),
  }),
};

function ears(id, a, u) {
  const o = { shade: 0.2, s: 3.5, r: 1.4, rim: 0.6 }, ink = a.ink;
  const pair = (l, q) => `<g class="c-ear c-ear-l">${l}</g><g class="c-ear c-ear-r">${q}</g>`;
  const both = (svg) => pair(svg, `<g transform="matrix(-1 0 0 1 100 0)">${svg}</g>`);
  switch (id) {
    case 'fox': case 'wolf': case 'lynx': {
      const tip = id === 'wolf' ? [20, 4] : [18.5, 5];
      const inner = `<path d="M24.5 45C22 34 21.6 23 23 13.5C30.5 19 37 25.6 41 33.6Z" fill="${id === 'lynx' ? '#c98f63' : id === 'wolf' ? '#6e5a68' : '#8a3d2c'}"/><path d="M25 47C24 40 24.6 35 25.6 30C27 34 28 36 30 38C30 33 31 29.6 32.6 26.6C33.4 31 34.6 33.6 37 36C37.6 34 38.4 32.6 40 31.6L43 38 30 48Z" fill="${a.light}"/>`;
      const cap = id === 'wolf' ? `<path d="M10 -4H40L30 14Q25 11.6 21 15L10 18Z" fill="${a.dark}" opacity=".75"/>` : `<path d="M8 -4H38L29.4 16.6Q25.6 14 23.8 18.4Q21 15.4 18 20L8 22Z" fill="${a.dark}"/>`;
      const tuft = id === 'lynx' ? `<path d="M20.6 9C17.6 5 16.4 .6 15.6 -4.4C19 -1.4 21.6 1.4 23.4 6Z" fill="${a.dark}" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>` : '';
      return both(tuft + solid([[20.5, 50], [17.6, 34], [16.8, 18], [tip[0], tip[1], 1], [30, 13], [40, 22.5], [46, 32], [36, 46]], `url(#${u.ear})`, ink, { ...o, marks: cap + inner }));
    }
    case 'raccoon':
      return both(solid([[21, 46], [14.5, 36], [14.6, 24], [22, 17], [32, 19.5], [40, 27], [42, 34], [32, 44]], `url(#${u.ear})`, ink, { ...o, marks: `<path d="M23 42C18.6 34 19 26.6 23.6 23.6C29 21.6 35.6 27 38 33Z" fill="${a.dark}"/><path d="M23 44C22 38 23 34 24.6 31C25.6 34 27 35.6 29 36.6C29.6 33.6 31 31.6 32.6 30.6C33 33 34 34.6 36 35.6L30 46Z" fill="${a.light}"/>` }));
    case 'bear':
      return both(solid([[24, 47], [13.5, 40], [12.6, 28], [20.5, 20], [31.5, 21.6], [38, 29], [36, 40]], `url(#${u.ear})`, ink, { ...o, marks: `<ellipse cx="25.4" cy="33.6" rx="7.4" ry="7.8" fill="#c78a72"/><path d="M20 42C20 37 21.6 34 23 32C24.4 35 26 36 28 36C28.4 34 30 32 31.6 31.6L34 42Z" fill="${a.hi}"/>` }));
    case 'beaver': case 'otter': case 'skunk': {
      const y = id === 'otter' ? 4.5 : 0, x = id === 'otter' ? -3 : 0;
      return both(`<g transform="translate(${x} ${y})">${solid([[27, 46], [18, 41], [17.4, 32.4], [23.6, 27], [31.4, 28.6], [35.6, 34], [34, 43]], `url(#${u.ear})`, ink, { ...o, s: 2.6, marks: `<ellipse cx="26.4" cy="36.8" rx="5" ry="5.2" fill="${id === 'skunk' ? '#b98aa6' : mix(a.dark, '#c97f66', 0.45)}"/>${id === 'skunk' ? `<path d="M16 26H34L30 31Q26 29 21 33Z" fill="${a.light}" opacity=".9"/>` : ''}` })}</g>`);
    }
    case 'bunny': {
      const up = solid([[36, 46], [29, 32], [26.4, 14], [31, 2], [38, 1], [43.6, 10], [45.6, 26], [44.6, 42]], `url(#${u.ear})`, ink, { ...o, marks: `<path d="M37 43C32.6 34 30 20 32.6 9.6C34.4 4.6 38.6 6 40 11C42.4 20 42.6 32 41 42Z" fill="url(#${u.pink})"/>` });
      const flop = solid([[56, 44], [56.6, 26], [61, 11], [70, 5], [80, 8.6], [88, 19], [91.6, 32], [87, 38.6], [79.6, 33], [74.6, 24], [70.6, 24], [67, 34], [66, 46]], `url(#${u.ear})`, ink, { ...o, marks: `<path d="M72 8.6C80 10 86 19 88.6 31C88 34 85.6 34.6 83.4 32C79 26 77 18.6 71 15.4Z" fill="${a.lo}" opacity=".6"/><path d="M60 42C60.4 30 63 18 69 15.4C71 16 71.4 19.6 69 23C66 28.6 64.6 36 64 43Z" fill="url(#${u.pink})"/>` });
      return pair(up, flop);
    }
    case 'moose':
      return both(solid([[31, 46], [22, 47], [12, 43], [3.4, 34.4, 1], [14, 33], [24, 34.6], [32, 39]], `url(#${u.ear})`, ink, { ...o, s: 2.6, marks: `<path d="M28 43.6C20 43.6 13.4 40.6 9 36.6C16 36 23.6 37 28.6 40.6Z" fill="#dba983"/>` }));
    case 'frog': {
      const bulge = (x, k) => solid(moved([[0, -13.4], [10, -9.4], [13.6, 1], [10, 11], [0, 14], [-10, 11], [-13.6, 1], [-10, -9.4]].map(([p, q]) => [p * k, q]), x, 38.6), `url(#${u.head})`, ink, { ...o, s: 3 });
      return bulge(33, 1) + bulge(68.6, 0.96) + '';
    }
    default: return '';
  }
}
/** The frog's eyes sit on top of its head, over everything else. */
const frogEyes = (a, u) => {
  const ball = (x, k) => `<ellipse cx="${x}" cy="38.6" rx="${f1(10.4 * k)}" ry="10.4" fill="#fffdf0"/><path d="M${f1(x + 9 * k)} 34a${f1(10.4 * k)} 10.4 0 0 1-9 14.6" stroke="${RIM}" stroke-width="1.6" fill="none" opacity=".6"/>`;
  return `<g class="c-eyes">${ball(33.6, 1)}${ball(68.4, 0.95)}${eye(35.4, 39.4, 7.4, u.eye, { k: 0.9, side: -1, lash: false })}${eye(69.6, 39.4, 7.4, u.eye, { k: 0.86, side: 1, lash: false })}</g><path class="c-happy" opacity="0" d="M26 42Q33.6 31 41 42M61.4 42Q68.4 31 75.6 42" stroke="${a.dark}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
};

// ---------------------------------------------------------------- hats
const BAND = [[21, 40], [34, 34.6], [50, 32.8], [66, 34.6], [80, 40], [81.6, 45], [78.6, 49.4], [66, 43.6], [50, 41.4], [34, 43.6], [21.6, 49.4], [18.6, 45]];
const DOME = [[24, 44], [22.4, 33], [27.6, 21.4], [38, 14.4], [50, 12.6], [62, 14.4], [72.6, 21.4], [78.4, 33], [77, 44], [50, 38]];
const flower = (x, y, s, c, c2, n = 5) => `<g transform="translate(${x} ${y}) scale(${s})">${Array.from({ length: n }, (_, i) => `<path transform="rotate(${f1((i * 360) / n)})" d="M0 -1C-3.4 -3.4 -3.2 -8.4 0 -9C3.2 -8.4 3.4 -3.4 0 -1Z" fill="${c}" stroke="${c2}" stroke-width=".9"/>`).join('')}<circle r="2.7" fill="#f6b93a" stroke="#c07a14" stroke-width=".8"/><circle cx="-.8" cy="-.8" r=".9" fill="#fff3c0"/></g>`;
const leafy = (x, y, rot, s = 1, c = '#6fae49') => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0C-4 -3 -4.4 -9 0 -13C4.4 -9 4 -3 0 0ZM0 -1V-10" fill="${c}" stroke="#355c22" stroke-width="1.1" stroke-linejoin="round"/>`;
const cone = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -10C5 -8 6.4 -2 5.4 3.4C4.4 8 2 9.6 0 9.6C-2 9.6 -4.4 8 -5.4 3.4C-6.4 -2 -5 -8 0 -10Z" fill="#9c6633" stroke="#46260f" stroke-width="1.6" stroke-linejoin="round"/><path d="M-4.4 -4.4Q-2 -1.8 0 -4.4Q2 -1.8 4.4 -4.4M-5.4 .4Q-2.8 3 0 .4Q2.8 3 5.4 .4M-4.4 5Q-2 7.4 0 5Q2 7.4 4.4 5" stroke="#5c3515" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M-3 -6.4Q-1.4 -8 0 -8" stroke="#e0ad72" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>`;

/** `up`: the frog's eyes sit where other critters keep their ears, so flaps and tails stick out sideways on it. */
function hat(id, up = false) {
  const defs = [], g = (a, b, x2 = 0, y2 = 1) => { const k = nid('h'); defs.push(lin(k, a, b, x2, y2)); return `url(#${k})`; };
  const ink = (c) => deep(c, 0.62), done = (svg) => `<g class="hat"><defs>${defs.join('')}</defs>${svg}</g>`;
  switch (id) {
    case 'beanie': {
      const ribs = [...Array(11)].map((_, i) => `M${f1(23.5 + i * 5.4)} ${f1(38.5 - Math.sin((i / 10) * Math.PI) * 5.6)}v8`).join('');
      return done(solid(DOME, g('#ef6a55', '#b5352b'), ink('#a8322a'), { s: 7, marks: `<path d="M20 31Q50 21 81 31V38Q50 28 20 38Z" fill="#fff1dc"/><path d="M22 34l4-3.4 4 1 4-3.4 4 1.6 4-3.2 4 2 4-2.6 4 2.6 4-2 4 3.2 4-1.6 4 3.4 4-1 4 3.4" stroke="#2f7d78" stroke-width="2" fill="none" stroke-linejoin="round"/><path d="M36 25q-1-5 3-9M50 21v-8M64 25q1-5-3-9M43 22q-.6-5 1-8.6M57 22q.6-5-1-8.6" stroke="#8b231b" stroke-width="1.3" fill="none" opacity=".6"/>` })
        + solid(BAND, g('#fff4e2', '#e3cfb2'), ink('#a8322a'), { shade: 0.16, marks: `<path d="${ribs}" stroke="#b89f80" stroke-width="1.5" stroke-linecap="round"/>` })
        + solid([[50, -1, 1], [55, 2.6], [59.6, 2, 1], [59.4, 7.4], [62.6, 11, 1], [57.4, 13.4], [55.4, 18, 1], [50, 16], [44.6, 18, 1], [42.6, 13.4], [37.4, 11, 1], [40.6, 7.4], [40.4, 2, 1], [45, 2.6]], g('#ffffff', '#e6d3ba'), ink('#a8322a'), { s: 3.4, w: 1.5 }));
    }
    case 'bandana': {
      const f = g('#ef5b47', '#a92a1f');
      return done(solid([[23, 45], [14, 41], [4, 44.6, 1], [9, 49.4], [7.6, 56, 1], [15.6, 52.4], [23, 49.6]], f, ink('#a92a1f'), { s: 2.6 }) + solid(BAND, f, ink('#a92a1f'), { marks: `<g fill="#fff1dc"><circle cx="30" cy="41.4" r="1.5"/><circle cx="40" cy="38" r="1.5"/><circle cx="50" cy="36.8" r="1.5"/><circle cx="60" cy="38" r="1.5"/><circle cx="70" cy="41.4" r="1.5"/></g><path d="M35 39.6l1.4-2.4 1.4 2M44.6 41l1-2.4 1.8 1.8M55 40.6l1.2-2.2 1.4 2.4M64 42l1.6-2 1 2.4" stroke="#fff1dc" stroke-width="1" fill="none" stroke-linecap="round" opacity=".8"/>` })
        + `<ellipse cx="22" cy="46" rx="4" ry="4.6" fill="#c63c2d" stroke="${ink('#a92a1f')}" stroke-width="1.7"/>`);
    }
    case 'ranger':
      return done(solid([[8, 41.6], [16, 36], [32, 33.4], [50, 32.6], [68, 33.4], [85, 36], [93, 41.6], [86, 46.4], [68, 44.6], [50, 43.4], [32, 44.6], [15, 46.4]], g('#d9b478', '#9a7440'), ink('#8a6a3a'), { s: 4 })
        + solid([[30, 39], [29, 27], [33.6, 14], [41, 9.4], [50, 14.4], [59, 9.4], [67, 14], [71.6, 27], [70.6, 39], [50, 36.4]], g('#ecca8f', '#b48a50'), ink('#8a6a3a'), { marks: `<path d="M50 14Q47 22 49.4 30M41 9.6Q38.6 16 39.6 23M60 9.6Q62.6 16 61.4 23" stroke="#8a6431" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/><path d="M26 32.6Q50 27.6 75 32.6V41H26Z" fill="#54321b"/><path d="M28 33.6Q50 28.8 73 33.6" stroke="#8a5a34" stroke-width="1" fill="none"/>` })
        + `<path d="M50 28.4l1.9 2.7 3.3.2-1.9 2.7.8 3.2-4.1-1.3-4.1 1.3.8-3.2-1.9-2.7 3.3-.2Z" fill="#ffd257" stroke="#8a5c08" stroke-width="1" stroke-linejoin="round"/>`);
    case 'flowers':
      return done(`<path d="M20.6 44Q50 25 80 44" stroke="#3f6b2a" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M21 43Q50 24.4 79 43" stroke="#7fb556" stroke-width="1.6" fill="none" stroke-linecap="round"/>${leafy(29, 37, -48)}${leafy(43, 31, -20, 0.9, '#8cc25e')}${leafy(58, 31, 22, 0.9)}${leafy(72, 37, 50, 1, '#8cc25e')}${leafy(20, 45, -78, 0.8, '#8cc25e')}${leafy(81, 45, 80, 0.8)}`
        + flower(24, 42, 0.86, '#ffb3d1', '#cf6a97') + flower(76.6, 42, 0.86, '#ffb3d1', '#cf6a97') + flower(36.4, 34.6, 0.94, '#fff7ea', '#cdb596', 8) + flower(64.6, 34.6, 0.94, '#ffc98a', '#cf7f34') + flower(50.4, 30.6, 1.14, '#b9a2ff', '#6f55c0', 6));
    case 'headlamp': {
      const glow = nid('h'); defs.push(rad(glow, [[0, '#fffbd0', 0.95], [0.35, '#fff1a0', 0.4], [1, '#fff1a0', 0]], '50%', '50%', '50%'));
      return done(solid(BAND, g('#ff8a3c', '#c4531a'), ink('#5a2a10'), { marks: `<path d="M18 43Q50 33 82 43" stroke="#2c2c35" stroke-width="3" fill="none"/>` }) + `<circle cx="50.6" cy="35" r="21" fill="url(#${glow})"/>`
        + solid([[41, 28], [50.6, 26.4], [60, 28], [62.4, 35], [60, 42.6], [50.6, 44], [41, 42.6], [38.8, 35]], g('#5b5b69', '#2b2b34'), '#15151b', { s: 3 }) + `<circle cx="50.6" cy="35.2" r="6.6" fill="#fff3a8" stroke="#15151b" stroke-width="1.4"/><circle cx="50.6" cy="35.2" r="3.6" fill="#fffef0"/><path d="M46.4 33a5 5 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);
    }
    case 'coonskin': {
      const o = ink('#5a4028');
      return done(`<g${up ? ' transform="rotate(-84 76 42)"' : ''}>` + solid([[73, 38], [84, 40], [92, 50], [95, 63], [92, 76, 1], [86.6, 72], [83, 62], [78, 52], [72, 48]], '#a5835e', o, { s: 3.4, marks: '<path d="M80 52l12-6M83 61l14-3M85 70l13 1" stroke="#3a2a1c" stroke-width="4.6"/>' }) + '</g>'
        + solid([[25, 45], [20.6, 38, 1], [23, 30], [21, 24.6, 1], [28.6, 20], [32, 13.6, 1], [41, 14], [47, 9.4, 1], [54, 12.6], [63, 11.6, 1], [67.6, 17.6], [76, 20.6, 1], [76, 28], [81.6, 35, 1], [77, 45], [50, 39]], g('#b08c65', '#6d5134'), o, { marks: ticks('33,24,-2,5 40,18,-1.6,5 48,15,-.4,5 56,16,1,5 64,20,1.8,5 71,27,1.8,5 28,33,-1.8,5 44,26,-1,5 54,26,1,5 62,30,1.2,5 37,32,-1.4,5', '#4d351f', 0.7, 1.4) })
        + solid(BAND, g('#7a5a3b', '#54391f'), o, { marks: ticks('26,42,-1.4,4 33,38.6,-1.2,4 41,37,-.8,4 49,36,0,4 57,37,.8,4 66,38.6,1.2,4 74,42,1.4,4', '#33200f', 0.7, 1.3) }));
    }
    case 'lumberjack': {
      const p = nid('h'), o = ink('#7a1c1c');
      defs.push(`<pattern id="${p}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#d8403a"/><rect width="5" height="10" fill="#2a1416" opacity=".5"/><rect width="10" height="5" fill="#2a1416" opacity=".5"/><path d="M7.5 0v10M0 7.5h10" stroke="#ffcf6a" stroke-width=".7" opacity=".55"/></pattern>`);
      const flap = [[24, 41], [31, 45], [31, 56], [28, 65], [20.6, 68], [15.6, 61], [17, 49]], fleece = '#fff3df', lift = up ? ' transform="rotate(104 26 42)"' : '';
      return done(`<g${lift}>` + solid(flap, `url(#${p})`, o, { s: 3, marks: `<path d="M12 62Q22 57 34 61V72H12Z" fill="${fleece}"/>` }) + `</g><g transform="matrix(-1 0 0 1 101 0)"><g${lift}>${solid(flap, `url(#${p})`, o, { s: 3, rim: 0, marks: `<path d="M12 62Q22 57 34 61V72H12Z" fill="${fleece}"/>` })}</g></g>`
        + solid(DOME, `url(#${p})`, o, { s: 7 }) + solid([[25, 44], [23, 36.6], [27, 29.6], [34, 28], [38.6, 25], [45, 26.4], [50, 24], [56, 26.4], [62, 25], [67.6, 28], [74, 29.6], [78, 36.6], [76.6, 44], [66, 42.6], [50, 40.4], [34, 42.6]], g('#fffaf0', '#e8d3b4'), o, { shade: 0.18, marks: '<path d="M31 36q2.4-3 5 0M42 33.6q2.4-3 5 0M54 33.6q2.4-3 5 0M65 36q2.4-3 5 0M37 40q2-2.6 4.4 0M49 38.4q2-2.6 4.4 0M60 39.6q2-2.6 4.4 0" stroke="#c9ae8a" stroke-width="1.3" fill="none" stroke-linecap="round"/>' }));
    }
    case 'bucket': {
      const o = ink('#5d683c');
      return done(solid([[31, 38], [30, 27], [34, 15.6], [50, 12.6], [66.6, 15.6], [70.6, 27], [70, 38], [50, 36]], g('#bcc98c', '#7f8c57'), o, { marks: '<path d="M27 32Q50 27.6 74 32V39H27Z" fill="#59643a"/><path d="M36 17Q50 13 65 17" stroke="#5d683c" stroke-width="1" stroke-dasharray="2 2" fill="none"/><circle cx="38" cy="25" r="1.1" fill="#4d5732"/><circle cx="42" cy="25" r="1.1" fill="#4d5732"/>' })
        + solid([[30, 34.6], [50, 32], [71, 34.6], [81, 41], [87.6, 49, 0], [80, 50.6], [66, 45.6], [50, 43.8], [34, 45.6], [20.6, 50.6], [13, 49, 0], [20, 41]], g('#b1be82', '#6f7b49'), o, { s: 4.6, marks: '<path d="M18 46Q50 33 83 46M23 42.6Q50 31 78 42.6" stroke="#5d683c" stroke-width="1" stroke-dasharray="2 2.2" fill="none"/>' })
        + '<path d="M62 30l9.4-6 2.4 9Z" fill="#ff7a3c" stroke="#7d2f10" stroke-width="1.3" stroke-linejoin="round"/><circle cx="66" cy="29.8" r="1.4" fill="#fff" stroke="#7d2f10" stroke-width=".6"/><path d="M65 33q-1 4 2 4.6t2-2" stroke="#dfe3e6" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M36 33.6q-4-4.4-1.6-9.6 4 3.4 1.6 9.6Z" fill="#57b0c9" stroke="#1f5566" stroke-width="1"/>');
    }
    case 'antlers':
      return done(antlerPair(36, 36, 65, 36, 0.78, null, '#6b4f2e', 10) + solid(BAND, g('#b8604a', '#7a3529'), ink('#7a3529'), { s: 3, marks: '<path d="M22 44.6Q50 34 79 44.6" stroke="#f0c69a" stroke-width="1.3" stroke-dasharray="2.4 2.4" fill="none"/>' }) + leafy(35, 39, -62, 0.7) + leafy(66, 39, 62, 0.7) + '<circle cx="34.6" cy="39" r="2.1" fill="#d8402f" stroke="#6d160e" stroke-width=".9"/><circle cx="66.6" cy="39" r="2.1" fill="#d8402f" stroke="#6d160e" stroke-width=".9"/>');
    case 'pinecrown':
      return done([[20, 45, -80], [27, 40, -58], [36, 35.6, -34], [45, 33, -14], [56, 33, 14], [65, 35.6, 34], [74, 40, 58], [81, 45, 80]].map(([x, y, r], i) => leafy(x, y, r, 1.02, i % 2 ? '#5d9440' : '#467a33')).join('') + '<path d="M20.6 44.6Q50 27 80 44.6" stroke="#6b4522" stroke-width="4.8" fill="none" stroke-linecap="round"/><path d="M22 43Q50 26.4 78 43" stroke="#a5743f" stroke-width="1.6" fill="none" stroke-linecap="round"/>' + cone(27.6, 35.6, 0.82) + cone(73.4, 35.6, 0.82) + cone(38, 29, 0.98) + cone(63, 29, 0.98) + cone(50.4, 25.6, 1.18)
        + '<g fill="#e0452f" stroke="#7a170c" stroke-width=".8"><circle cx="33" cy="39" r="2"/><circle cx="44.4" cy="35" r="2"/><circle cx="57" cy="35" r="2"/><circle cx="68.4" cy="39" r="2"/></g>');
    case 'goldantlers': {
      const k = g('#fff6bf', '#dd9a18');
      return done(antlerPair(36, 36, 65, 36, 0.82, k, '#7a4e06', 10) + solid(BAND, g('#ffe07a', '#c98a16'), '#6b4305', { s: 3, marks: '<path d="M22 41Q50 31 79 41" stroke="#fffbe0" stroke-width="1.4" fill="none"/>' }) + '<path d="M50.4 31l3.4 5.6-3.4 5.6-3.4-5.6Z" fill="#ff6f55" stroke="#6b1a0c" stroke-width="1.1" stroke-linejoin="round"/><path d="M48.6 36l1.8-3" stroke="#fff" stroke-width="1" stroke-linecap="round"/><path d="M50.4 11c.7 3.4 1.8 4.5 5.2 5.2-3.4.7-4.5 1.8-5.2 5.2-.7-3.4-1.8-4.5-5.2-5.2 3.4-.7 4.5-1.8 5.2-5.2Z" fill="#fff8d0" class="sparkle"/>');
    }
    case 'mooseking': {
      const k = g('#fff8cc', '#d38f12'), gem = nid('h'); defs.push(rad(gem, [[0, '#dcfff6'], [0.5, '#3fd6b4'], [1, '#0f6f62']]));
      return done(antlerPair(35, 34, 66, 34, 0.84, k, '#7a4e06', 10)
        + solid([[22, 45], [20, 34], [18.6, 22, 1], [27, 29], [34, 31], [36.6, 15, 1], [44, 26], [50.4, 7, 1], [57, 26], [64.6, 15, 1], [67, 31], [74, 29], [82.4, 22, 1], [81, 34], [79, 45], [66, 40.6], [50.4, 39], [35, 40.6]], k, '#6b4305', { s: 5, marks: '<path d="M18 39Q50 29 83 39V48Q50 37 18 48Z" fill="#c4301f"/><path d="M18 39Q50 29 83 39M18 46Q50 35.6 83 46" stroke="#fff3b8" stroke-width="1.5" fill="none"/>' })
        + `<circle cx="50.4" cy="27.6" r="4.4" fill="url(#${gem})" stroke="#6b4305" stroke-width="1.3"/><circle cx="48.8" cy="26" r="1.2" fill="#fff"/>${[[36, 31], [65, 31]].map(([x, y]) => `<path d="M${x} ${y - 3.4}l2.6 3.4-2.6 3.4-2.6-3.4Z" fill="#ff7d5c" stroke="#6b1a0c" stroke-width=".9"/>`).join('')}<g fill="#fffbe2" stroke="#7a4e06" stroke-width=".9"><circle cx="18.6" cy="21.6" r="2.3"/><circle cx="36.6" cy="14.4" r="2.3"/><circle cx="50.4" cy="6.4" r="2.7"/><circle cx="64.6" cy="14.4" r="2.3"/><circle cx="82.4" cy="21.6" r="2.3"/></g>`);
    }
    default: return '';
  }
}
const BARE_TOP = new Set(['none', 'headlamp', 'antlers', 'goldantlers', 'bandana']); // a cowlick still shows

/** The head's defs and drawing, in a 100×100 box. */
function headParts(id, hatId) {
  if (!Object.hasOwn(CAST, id)) id = 'fox';
  const a = { ...CAST[id] }; a.ink = deep(a.lo, 0.66);
  const u = { head: nid('hd'), ear: nid('er'), light: nid('lt'), muz: nid('mz'), eye: nid('ey'), blush: nid('bl'), pink: nid('pk'), clip: nid('cp') };
  const pts = sym(HEADS[id]);
  const F = FACES[id](a, u);
  const defs = rad(u.head, [[0, a.hi], [0.42, a.fur], [1, mix(a.fur, a.lo, 0.75)]], '36%', '20%', '88%')
    + lin(u.ear, a.hi, a.lo, 0.5, 1) + lin(u.light, '#ffffff', mix(a.light, a.fur, 0.2)) + rad(u.muz, [[0, lite(a.light, 0.3)], [1, mix(a.light, a.fur, 0.35)]])
    + `<linearGradient id="${u.eye}" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="${a.iris[0]}"/><stop offset=".95" stop-color="${a.iris[1]}"/></linearGradient>`
    + rad(u.blush, [[0, '#ff7f92', 0.62], [1, '#ff7f92', 0]], '50%', '50%', '50%') + lin(u.pink, '#ffc2cb', '#ee8fa0');
  const bare = !Object.hasOwn({ frog: 1, owl: 1, otter: 1 }, id) && BARE_TOP.has(hatId);
  const h = hat(hatId, id === 'frog'), sits = id === 'frog' ? 'translate(17.4 .5) scale(.67)' : id === 'otter' ? 'translate(0 2)' : id === 'moose' ? 'translate(3.5 1) scale(.93)' : '';
  const cast = h && id !== 'frog' ? `<path d="${path(moved(BAND, 0.6, 3.6))}" fill="${DUSK}" opacity=".26"/>` : '';
  const art = `${id === 'moose' && !['antlers', 'goldantlers', 'mooseking'].includes(hatId) ? antlerPair(36, 35, 65, 35, 0.86, null, '#6b4f2e', 10) : ''}${ears(id, a, u)}${bare ? cowlick(id === 'skunk' ? a.light : mix(a.fur, a.hi, 0.35), a.ink, 50, id === 'moose' ? 26 : 27, 1.05) : ''}
    ${solid(pts, `url(#${u.head})`, a.ink, { marks: F.marks + cast })}
    ${F.feat}${id === 'frog' ? frogEyes(a, u) : ''}
    ${sits ? `<g transform="${sits}">${h}</g>` : h}`;
  return { id, a, u, defs, art };
}

/** A critter's head (with optional hat) as an SVG string. */
export function mascotSVG(id = 'fox', hatId = 'none', cls = '') {
  const { defs, art } = headParts(id, hatId);
  return `<svg class="mascot ${cls}" viewBox="-2 -4 104 104" overflow="visible" aria-hidden="true"><defs>${defs}</defs><ellipse cx="51" cy="94" rx="24" ry="3.6" fill="#000" opacity=".28"/>${art}</svg>`;
}

// ---------------------------------------------------------------- tails (behind the left hip)
function tail(id, a, u) {
  const o = { s: 5, r: 1.5, rim: 0.35, shade: 0.26 }, f = `url(#${u.body})`;
  switch (id) {
    case 'fox': return solid([[40, 128], [26, 133], [10, 129], [0, 117], [-1.6, 103], [-7, 97, 1], [1, 95], [0, 86, 1], [7, 89], [11, 79, 1], [16, 90], [18.6, 100], [24, 97.6, 1], [23, 107], [30, 113], [40, 116]], f, a.ink, { ...o, marks: `<path d="M-10 74H26V100L19 97 16 104 10 98 6 105 1 99-10 106Z" fill="${a.light}"/>` + ticks('6,112,3,5 12,117,4,4 20,118,5,3 9,106,2,5', a.lo, 0.6, 1.4) });
    case 'wolf': return solid([[40, 128], [27, 134], [11, 130], [1, 119], [-6, 117, 1], [-1, 109], [-6, 103, 1], [2, 100], [3, 91, 1], [10, 95], [16, 88, 1], [18, 99], [24, 101, 1], [24, 110], [31, 115], [40, 117]], f, a.ink, { ...o, marks: `<path d="M-10 84H26V104L19 102 15 108 10 103 5 109 0 104-10 110Z" fill="${a.dark}"/>` + ticks('7,115,3,5 13,120,4,4 21,120,5,3', a.dark, 0.5, 1.4) });
    case 'raccoon': return solid([[40, 128], [26, 133], [11, 129], [2, 118], [0, 105], [4, 93], [12, 88], [19, 92], [19, 101], [22, 109], [30, 114], [40, 117]], f, a.ink, { ...o, marks: `<g stroke="${a.dark}" stroke-width="6.4" fill="none"><path d="M-2 95Q10 91 24 99"/><path d="M-4 110Q8 106 22 109"/><path d="M4 126Q12 118 24 113"/><path d="M22 136Q26 126 31 114"/></g><path d="M2 84H22V91Q10 85 0 91Z" fill="${a.dark}"/>` });
    case 'skunk': return solid([[40, 129], [24, 134], [8, 128], [-3, 114], [-9, 110, 1], [-6, 98], [-12, 90, 1], [-4, 84], [-5, 74, 1], [4, 76], [9, 68, 1], [15, 78], [23, 76, 1], [21, 88], [25, 93, 1], [20, 99], [22, 108], [30, 114], [40, 117]], f, a.ink, { ...o, marks: `<path d="M34 134C14 130 2 116 1 100C.4 88 4 80 10 66L22 74C15 86 12 96 15 106C18 116 27 121 40 123Z" fill="${a.light}"/>` + ticks('4,92,0,6 6,104,1.6,6 10,115,4,5', '#b9b2c8', 0.8, 1.5) });
    case 'beaver': return solid([[38, 126], [30, 134], [16, 136], [4, 129], [0, 118], [6, 109], [17, 109], [28, 114], [38, 118]], a.dark, deep(a.dark, 0.6), { ...o, marks: `<path d="M-2 112L20 140M7 106L30 136M17 104L36 128M2 128L18 104M10 136L28 108M20 138L36 114" stroke="${deep(a.dark, 0.45)}" stroke-width="1.5" opacity=".85"/><path d="M6 114Q12 110 20 112" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".25"/>` });
    case 'otter': return solid([[38, 128], [24, 135], [8, 133], [-4, 124], [-9, 112, 0], [-2, 113], [8, 118], [20, 118], [38, 116]], f, a.ink, o);
    case 'lynx': return solid([[38, 127], [26, 130], [16, 124], [11, 114], [14, 106], [22, 105], [27, 112], [38, 117]], f, a.ink, { ...o, marks: `<path d="M4 98H30L26 113Q18 110 8 117Z" fill="${a.dark}"/>` });
    case 'bunny': return solid([[34, 118], [26, 116, 1], [22, 111], [16, 113, 1], [16, 119], [10, 123, 1], [16, 127], [17, 134, 1], [24, 132], [30, 136, 1], [36, 130]], '#fffdf9', a.ink, { ...o, s: 3 });
    case 'moose': return solid([[34, 116], [24, 112], [18, 115], [18, 122, 1], [25, 124], [34, 124]], f, a.ink, { ...o, s: 3 });
    case 'bear': return solid([[34, 118], [25, 115], [19, 119], [19, 126], [26, 130], [34, 128]], f, a.ink, { ...o, s: 3 });
    case 'owl': return solid([[42, 124], [24, 126], [12, 137, 1], [22, 138], [27, 143, 1], [34, 139], [44, 140]], f, a.ink, { ...o, marks: `<path d="M16 137L36 126M24 140L40 128" stroke="${a.dark}" stroke-width="1.5" opacity=".6"/>` });
    default: return '';
  }
}

// ---------------------------------------------------------------- outfits
const TORSO = [[0, 80], [13, 83.4], [21, 92], [25, 105], [26.5, 119], [23, 131], [11, 135.6], [0, 136]];
const button = (x, y, c = '#fff3d8') => `<circle cx="${x}" cy="${y}" r="1.7" fill="${c}" stroke="#2a1712" stroke-width=".8"/>`;
/** What a critter wears: art on the torso, sleeve colour (or bare arms), cuffs, and bits on top. */
function outfit(kind, a, u, defs) {
  const g = (p, q, x2 = 0, y2 = 1) => { const k = nid('w'); defs.push(lin(k, p, q, x2, y2)); return `url(#${k})`; };
  const chest = `<path d="M52 88C41 88 35 98 35 112C35 126 42 134 52 134C62 134 69 126 69 112C69 98 63 88 52 88Z" fill="url(#${u.light})"/>` + ticks('46,108,-2,4 52,111,0,5 58,108,2,4 48,118,-1.6,4 56,118,1.6,4', mix(a.light, a.lo, 0.4), 0.7);
  const all = (f) => `<path d="M18 76H82V140H18Z" fill="${f}"/>`;
  const plaid = (base, dark, line) => { const p = nid('w'); defs.push(`<pattern id="${p}" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="translate(6 1)"><rect width="13" height="13" fill="${base}"/><rect width="6" height="13" fill="${dark}" opacity=".5"/><rect width="13" height="6" fill="${dark}" opacity=".5"/><path d="M9.5 0v13M0 9.5h13" stroke="${line}" stroke-width=".9" opacity=".6"/></pattern>`); return `url(#${p})`; };
  switch (kind) {
    case 'vest': { // quilted puffer vest
      const f = g('#4f9a6a', '#2b6547'), seam = '#1d4731';
      return { torso: chest + `<path d="M16 78H43Q46.6 104 44 140H16Z M84 78H61Q58 104 60.6 140H84Z" fill="${f}"/><path d="M18 99Q32 105 45 101M16 111Q32 117 45 113M16 123Q32 129 44.6 125M84 99Q72 105 59.6 101M86 111Q72 117 59.4 113M86 123Q72 129 60 125" stroke="${seam}" stroke-width="1.7" fill="none"/><path d="M22 95.4Q32 100 43 97.6M20 107.6Q32 112 43 110M20 119.6Q32 124 43 122" stroke="#a8e0b8" stroke-width="1.3" fill="none" opacity=".55" stroke-linecap="round"/><path d="M43 78Q46.6 104 44 140M61 78Q58 104 60.6 140" stroke="#ffd46b" stroke-width="1.9" fill="none"/>` };
    }
    case 'tee': // striped long-sleeve
      return { torso: all(g('#fff6e6', '#e6d6bd')) + '<path d="M16 92Q52 103 86 92M16 103Q52 114 86 103M16 114Q52 125 86 114M16 125Q52 136 86 125" stroke="#2f6f8f" stroke-width="5.2" fill="none"/>', sleeve: '#2f6f8f', cuff: '#fff1dc' };
    case 'dungarees': {
      const f = g('#5b86b8', '#33547f');
      return { torso: chest + `<path d="M34 82L38 106M70 82L66 106" stroke="#33547f" stroke-width="5.6"/><path d="M34 82L38 106M70 82L66 106" stroke="#6f9acb" stroke-width="3.2"/><path d="M34.6 105Q52 101 69.6 105L71.6 114Q79 116 84 122V140H18V122Q26 116 32.6 114Z" fill="${f}" stroke="#1f3654" stroke-width="1.5"/><path d="M43 111H61V120Q52 125 43 120Z" fill="#4a739f" stroke="#e9c169" stroke-width="1" stroke-dasharray="1.8 1.5"/><path d="M36 107Q52 103.4 68.4 107" stroke="#e9c169" stroke-width="1" stroke-dasharray="1.8 1.5" fill="none"/>` + button(38.4, 107.6, '#ffd46b') + button(66, 107.6, '#ffd46b') };
    }
    case 'sweater': { // chunky knit with a pine
      const f = g('#f2a0ab', '#c9657a');
      return { torso: all(f) + '<path d="M24 90q3 4 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0M22 128q3 4 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".6"/><path d="M40 108l3.4 5h-1.8l3 4.4h-3.4v2.6h-2.4v-2.6h-3.4l3-4.4h-1.8ZM64 108l3.4 5h-1.8l3 4.4h-3.4v2.6h-2.4v-2.6h-3.4l3-4.4h-1.8Z" fill="#fff7ec"/><path d="M18 131Q52 139 86 131" stroke="#a94c61" stroke-width="6" fill="none"/><path d="M24 129v7M30 130.4v7M36 131.4v7M42 132v7M48 132.4v7M54 132.4v7M60 132v7M66 131.4v7M72 130.4v7M78 129v7" stroke="#e58a99" stroke-width="1.3"/>', sleeve: '#df8292', cuff: '#a94c61' };
    }
    case 'raincoat': {
      const f = g('#ffd95a', '#eba21c');
      return { torso: all(f) + '<path d="M52 82V138" stroke="#b46f0c" stroke-width="1.7"/><path d="M55 84V138" stroke="#fff2b0" stroke-width="1.4" opacity=".7"/><path d="M30 98Q27 112 29 128" stroke="#fff6cf" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".65"/><path d="M18 129Q52 137 86 129" stroke="#b46f0c" stroke-width="1.4" fill="none"/><path d="M61 116h11v7H61Z" fill="#f4b731" stroke="#b46f0c" stroke-width="1.2" stroke-linejoin="round"/>' + [101, 112, 123].map((y) => `<path d="M46 ${y}h11" stroke="#7d4a10" stroke-width="1.4"/>${button(47, y, '#8a4f1e')}${button(57, y, '#8a4f1e')}`).join(''), sleeve: '#f8bf35', cuff: '#d98d12', hood: ['#ffd95a', '#e0951a', '#9a5c0a'] };
    }
    case 'ranger': { // the uniform shirt and its badge
      const f = g('#e3cd9b', '#b89a63');
      return { torso: all(f) + `<path d="M52 82V138" stroke="#7d6537" stroke-width="1.5"/><path d="M29 104h14v3.4L36 111l-7-3.6ZM60.6 104H74v3.4L67.4 111l-6.8-3.6Z" fill="#cdb27c" stroke="#7d6537" stroke-width="1.2" stroke-linejoin="round"/><path d="M29 107.4V118Q36 121 43 118V107.4M60.6 107.4V118Q67 121 74 118V107.4" stroke="#7d6537" stroke-width="1.2" fill="none"/><path d="M18 128Q52 136 86 128V140H18Z" fill="#5c7a45"/><path d="M18 127Q52 135 86 127" stroke="#3a2412" stroke-width="4" fill="none"/><rect x="48" y="129.4" width="8.4" height="5.6" rx="1.4" fill="#ffd257" stroke="#7a4e06" stroke-width="1.1"/>` + button(52, 113) + button(52, 122), sleeve: '#d2b87f', cuff: '#a98a52', over: '<path d="M67.4 97.6l1.8 2.7 3.2.2-1.9 2.6.7 3.1-3.8-1.2-3.8 1.2.7-3.1-1.9-2.6 3.2-.2Z" fill="#ffd257" stroke="#7a4e06" stroke-width="1" stroke-linejoin="round"/>' };
    }
    case 'flannel': {
      const f = plaid('#d8443a', '#2b1518', '#ffd27a');
      return { torso: all(f) + '<path d="M48.6 82H55.4V140H48.6Z" fill="#b5332b" stroke="#3d1012" stroke-width="1"/><path d="M60 104h13v11Q66 119 60 115Z" fill="#c23a32" stroke="#3d1012" stroke-width="1.2"/>' + button(52, 112) + button(52, 121) + button(52, 130), sleeve: f, cuff: '#a52c27' };
    }
    case 'lifevest': {
      const f = g('#ff8f3f', '#d9561b');
      return { torso: chest + `<path d="M22 76H46.6V134Q34 138 20 132ZM82 76H57.6V134Q70 138 84 132Z" fill="${f}" stroke="#7d2c0a" stroke-width="1.6"/><path d="M34 84V134M70 84V134" stroke="#a63f10" stroke-width="1.3" opacity=".7"/><path d="M18 106Q52 114 86 106M18 121Q52 129 86 121" stroke="#2a2a33" stroke-width="4.4" fill="none"/><path d="M27 88Q25.6 96 26 101" stroke="#ffd9b0" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".75"/><g fill="#4a4a57" stroke="#15151b" stroke-width="1.1"><rect x="46.4" y="106.6" width="11.4" height="6.8" rx="1.8"/><rect x="46.4" y="121.6" width="11.4" height="6.8" rx="1.8"/></g><path d="M49 110h6M49 125h6" stroke="#c9c9d6" stroke-width="1.2" stroke-linecap="round"/>` };
    }
    case 'hoodie': {
      const f = g('#a77bd8', '#6a439c');
      return { torso: all(f) + '<path d="M36 116H68L73 130Q52 136 31 130Z" fill="#7c52b0" stroke="#3e2264" stroke-width="1.3" stroke-linejoin="round"/><path d="M36 116L31.6 128M68 116L72.4 128" stroke="#cdaef0" stroke-width="1.1" stroke-dasharray="1.8 1.6"/><path d="M18 130Q52 138 86 130" stroke="#583487" stroke-width="6" fill="none"/>', sleeve: '#8a5ec0', cuff: '#583487', hood: ['#a77bd8', '#6a439c', '#3e2264'], over: '<path d="M45.6 98q-1.4 6 0 11M58.8 98q1.4 6 0 11" stroke="#fff3df" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M45.6 109v3M58.8 109v3" stroke="#ffd46b" stroke-width="2.2" stroke-linecap="round"/>' };
    }
    case 'anorak': {
      const f = g('#2f8f94', '#1c5c68');
      return { torso: all(f) + '<path d="M16 76H86V104Q52 112 16 104Z" fill="#f2b441"/><path d="M16 104Q52 112 86 104" stroke="#7a4a0c" stroke-width="1.5" fill="none"/><path d="M52 84V113" stroke="#3a2a12" stroke-width="1.7"/><path d="M34 115H70V130Q52 134 34 130Z" fill="#247a82" stroke="#0f3a42" stroke-width="1.4" stroke-linejoin="round"/><path d="M34 115H70L67.4 121Q52 124 36.6 121Z" fill="#2f8f94" stroke="#0f3a42" stroke-width="1.3" stroke-linejoin="round"/>' + button(52, 119.4, '#f2b441'), sleeve: '#2a828a', cuff: '#f2b441', hood: ['#e9eef4', '#b4bfcd', '#4a5464'] };
    }
    case 'nordic': {
      const f = g('#b8443f', '#7d2530');
      return { torso: all(f) + '<path d="M16 99Q52 109 86 99V113Q52 123 16 113Z" fill="#fff3df"/><path d="M20 107.6l5-3.4 5 5 5-3 5 4.6 5-3 6 3.6 6-3.6 5 3 5-4.6 5 3 5-5 5 3.4" stroke="#b8443f" stroke-width="2.3" fill="none" stroke-linejoin="round"/><g fill="#2f6f63"><circle cx="30" cy="114" r="1.3"/><circle cx="41" cy="116.4" r="1.3"/><circle cx="52" cy="117.4" r="1.3"/><circle cx="63" cy="116.4" r="1.3"/><circle cx="74" cy="114" r="1.3"/></g><path d="M28 122.6l1.6 1.8 1.6-1.8M38 124.8l1.6 1.8 1.6-1.8M50.4 126l1.6 1.8 1.6-1.8M62.8 124.8l1.6 1.8 1.6-1.8M72.8 122.6l1.6 1.8 1.6-1.8" stroke="#fff3df" stroke-width="1.4" fill="none"/><path d="M18 131Q52 139 86 131" stroke="#5c1822" stroke-width="5.4" fill="none"/>', sleeve: '#a23a3a', cuff: '#5c1822' };
    }
    default: return { torso: chest };
  }
}

// ---------------------------------------------------------------- the whole camper
/**
 * A camper sitting on a stump: outfit, neckerchief (in the camper's banner colour), and a marshmallow on a stick that
 * toasts as --roast goes from 0 to 1. viewBox 0 0 116 152; the feet hang over the stump's edge.
 */
export function camperSVG(id = 'fox', hatId = 'none', { scarf = '#c8402f', stick = true, cls = '' } = {}) {
  const H = headParts(id, hatId), { a, u } = H; id = H.id;
  u.body = nid('bd'); const mal = nid('ml'), toast = nid('to'), sc = nid('sf'), more = [];
  const W = outfit(a.wear, a, u, more), ink = a.ink;
  const sockInk = deep(a.sock, 0.6), sleeve = W.sleeve || a.fur, cuffed = !!W.sleeve, scInk = deep(scarf, 0.64);
  const paw = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-6.4 0C-6.8 -5 -3.6 -7 0 -7C4 -7 6.8 -4.6 6.4 .2C6 4.6 3.4 6.4 0 6.4C-3.6 6.4 -6 4.4 -6.4 0Z" fill="${a.sock === a.fur ? a.fur : a.sock}" stroke="${sockInk}" stroke-width="1.7"/><path d="M-2 6.2v-3.6M2 6.2v-3.6" stroke="${sockInk}" stroke-width="1.3" stroke-linecap="round" opacity=".8"/><path d="M-4 -3.6q1.8-2 4.4-2" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".35"/></g>`;
  // feet: soles towards the viewer
  const sole = (x, r) => {
    const o = `stroke="${sockInk}" stroke-width="1.8" stroke-linejoin="round"`;
    let s;
    if (id === 'moose') s = `<path d="M-.6 -8.4C-7 -8.6 -9.6 -3 -9 2.6C-8.6 7.4 -3.4 8.8 -.6 4.6ZM.6 -8.4C7 -8.6 9.6 -3 9 2.6C8.6 7.4 3.4 8.8 .6 4.6Z" fill="#4a3022" ${o}/><path d="M-6.8 -2.4Q-6 -6 -3 -6.6M2.6 -6.4Q5 -6 6 -3.6" stroke="#a07a5c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    else if (id === 'owl') s = [-6, 0, 6].map((t) => `<path d="M${t * 0.5} -4Q${t} 1 ${t * 1.15} 5" stroke="${sockInk}" stroke-width="6.6" stroke-linecap="round" fill="none"/>`).join('') + [-6, 0, 6].map((t) => `<path d="M${t * 0.5} -4Q${t} 1 ${t * 1.15} 5" stroke="${a.sock}" stroke-width="3.8" stroke-linecap="round" fill="none"/><path d="M${t * 1.15} 6.4v2" stroke="#3a2412" stroke-width="2" stroke-linecap="round"/>`).join('');
    else if (id === 'frog') s = `<path d="M-4 -7H4L11.6 3Q12.6 8.4 8 8.6Q5.6 8.6 4.6 6.6Q3.4 9.6 0 9.6Q-3.4 9.6 -4.6 6.6Q-5.6 8.6 -8 8.6Q-12.6 8.4 -11.6 3Z" fill="${a.fur}" ${o}/><g fill="${a.bean}"><circle cx="-8.2" cy="5" r="2.2"/><circle cx="0" cy="6" r="2.3"/><circle cx="8.2" cy="5" r="2.2"/></g>`;
    else {
      const long = id === 'bunny', web = id === 'otter' || id === 'beaver';
      s = `<ellipse rx="${web ? 9.6 : 8.8}" ry="${long ? 10.4 : 8.2}" cy="${long ? -1.6 : 0}" fill="${a.sock}" ${o}/><g fill="${a.bean}"><path d="M0 ${long ? -3 : -1.4}C3.4 ${long ? -3 : -1.4} 5 1 4.6 3.4C4.2 5.6 2 5.4 0 4.6C-2 5.4 -4.2 5.6 -4.6 3.4C-5 1 -3.4 ${long ? -3 : -1.4} 0 ${long ? -3 : -1.4}Z" transform="translate(0 ${long ? 1.6 : 0.6})"/><ellipse cx="-5" cy="${long ? -5 : -3.4}" rx="1.6" ry="2"/><ellipse cx="0" cy="${long ? -7 : -5}" rx="1.7" ry="2.1"/><ellipse cx="5" cy="${long ? -5 : -3.4}" rx="1.6" ry="2"/></g><path d="M-7 -3.4Q-5.6 -7 -2.4 -7.4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".3"/>`;
    }
    return `<g transform="translate(${x} 138) rotate(${r})">${s}</g>`;
  };
  const thigh = (x, k) => solid([[-9.4, 2], [-7.4, -6], [1, -8.6], [9, -5.4], [10, 3], [6, 8], [-6, 8]].map(([p, q]) => [x + p * k, 129 + q]), id === 'owl' ? `url(#${u.light})` : `url(#${u.body})`, ink, { s: 3.4, r: 1.3, rim: k < 0 ? 0.6 : 0.2, w: 1.6 });

  const mug = `<g transform="translate(35.4 113) rotate(-6) scale(.94)"><path d="M6.6 -4.4C13.6 -5.6 13.6 5.4 6.6 4.4" stroke="#1e3a44" stroke-width="4.6" fill="none"/><path d="M6.6 -4.4C13.6 -5.6 13.6 5.4 6.6 4.4" stroke="#f6eddc" stroke-width="2" fill="none"/><path d="M-7.6 -7.4L-6.8 7.4Q0 10.4 6.8 7.4L7.6 -7.4Z" fill="#f6eddc" stroke="#1e3a44" stroke-width="1.7" stroke-linejoin="round"/><path d="M3.4 -5v13.4Q6 8 6.8 7.4L7.6 -7Z" fill="#c9b79a" opacity=".7"/><path d="M-.4 -4l3.4 4.6H1.4l2.6 3.8H-4.8l2.6-3.8H-3.8Z" fill="#3f8a5c"/><ellipse cy="-7.4" rx="7.6" ry="2.5" fill="#5a3019" stroke="#1e3a44" stroke-width="1.6"/><rect x="-4.4" y="-9.6" width="4" height="3" rx="1.2" fill="#fffaf0"/><rect x=".4" y="-9" width="4" height="3" rx="1.2" fill="#fff3e0"/></g>`;
  const cuff = (x, y, r) => (cuffed ? `<rect x="-6.6" y="-2.6" width="13.2" height="5.4" rx="2.4" transform="translate(${x} ${y}) rotate(${r})" fill="${W.cuff}" stroke="${ink}" stroke-width="1.5"/>` : '');
  let left;
  if (a.left === 'wing') left = solid([[34, 92], [24, 97], [17, 110], [16, 124], [20, 133, 1], [24, 128], [29, 131, 1], [32, 124], [37, 122, 1], [38, 108]], `url(#${u.body})`, ink, { s: 4, rim: 0.2, marks: `<path d="M19 113Q26 116 34 112M18 121Q25 124 34 119" stroke="${a.dark}" stroke-width="1.6" fill="none" opacity=".6"/>` + ticks('25,102,0,3 30,105,0,3 22,108,0,3', '#fff', 0.8, 1.8) });
  else if (a.left === 'mug') left = tube('M33 96C24 99 18.6 107 23.6 114.6', 10, sleeve, ink) + mug + cuff(21.8, 110.6, 68) + paw(28.4, 117, -66);
  else if (a.left === 'wave') left = tube('M33 97C22 100 13 96 11 85', 9.6, sleeve, ink) + paw(10.6, 79, 178);
  else left = tube('M33 96C24 100 21.6 110 28 117', 10, sleeve, ink) + cuff(26.6, 114.6, -38) + paw(31, 121, -24);
  const right = stick
    ? `<g class="roast-arm"><path d="M75 116 104 78" stroke="#4a2c17" stroke-width="3.6" stroke-linecap="round"/><path d="M75 115.4 103.6 78" stroke="#b07d4a" stroke-width="1.5" stroke-linecap="round"/>
      <g class="mallow" transform="rotate(38 104 77)"><rect x="96.6" y="65.6" width="14.8" height="19" rx="5.6" fill="url(#${mal})" stroke="#a08a6c" stroke-width="1.4"/><rect x="96.6" y="65.6" width="14.8" height="19" rx="5.6" fill="url(#${toast})" stroke="#5e3013" stroke-width="1.4" style="opacity:var(--roast,0)"/><path d="M99.8 69.6v8" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/></g>
      ${id === 'owl' ? solid([[67, 93], [77, 97], [86, 104], [89, 111, 1], [82, 111.6], [82, 118, 1], [74, 114], [67, 108]], `url(#${u.body})`, ink, { s: 3, marks: `<path d="M72 103Q79 106 85 111" stroke="${a.dark}" stroke-width="1.5" fill="none" opacity=".6"/>` }) : tube('M69 96C74 104 78 110 84 105.6', 10, sleeve, ink) + cuff(80.6, 107.6, 60) + paw(85.6, 103.6, 40)}</g>`
    : tube('M69 96C78 100 81.4 110 75 117', 10, sleeve, ink) + cuff(76.4, 114.6, 38) + paw(72.6, 121, 24);
  // a rolled neckerchief through a woggle, like at camp
  const kerchief = `<g stroke="${scInk}" stroke-width="1.7" stroke-linejoin="round" fill="url(#${sc})"><path d="M50 102C46 105.6 43 110 42 116L47.4 113.4 50.2 116.4C51 111 52 107 53 103Z"/><path d="M53 102C57 105.6 60.4 110 61.6 115.4L56.4 113 54 116.6C53 111 52 107 51 103Z"/><path d="M30 84C35 91 43 96.6 52 98.6C61 96.6 69 91 74 84C78 86 78.4 90 76.4 92.4C70 100 61 104.4 52 105.4C43 104.4 34 100 27.6 92.4C25.6 90 26 86 30 84Z"/></g><path d="M29.4 90Q39 99 50 101.4M74.6 90Q65 99 54 101.4" stroke="#fff" stroke-opacity=".45" stroke-width="1.3" stroke-dasharray="2 2.4" fill="none" stroke-linecap="round"/><path d="M47.8 98.8Q52 97 56.2 98.8L55.4 105Q52 106.8 48.6 105Z" fill="#d09552" stroke="#4a2810" stroke-width="1.5" stroke-linejoin="round"/><path d="M49.8 100.4v3.4M52 100v4M54.2 100.4v3.4" stroke="#7a4a20" stroke-width=".9" stroke-linecap="round"/>`;
  const hood = W.hood ? `<path d="M23 93C20 80 34 74 51 74C69 74 83 80 80 93C76 101 64 104 51.6 104C39 104 27 101 23 93Z" fill="${W.hood[0]}" stroke="${W.hood[2]}" stroke-width="1.8"/><path d="M27 93C28 84 38 80 51.6 80C66 80 75 84 76 93Q64 101 51.6 101Q38 101 27 93Z" fill="${W.hood[1]}"/>` : '';
  return `<svg class="camper ${cls}" viewBox="0 0 116 152" overflow="visible" aria-hidden="true"><defs>${H.defs}${rad(u.body, [[0, a.hi], [0.45, a.fur], [1, mix(a.fur, a.lo, 0.85)]], '36%', '16%', '95%')}${lin(sc, lite(scarf, 0.24), deep(scarf, 0.22))}${lin(mal, '#ffffff', '#ecdcc0')}${lin(toast, '#f3b45c', '#8a4517')}${more.join('')}</defs>
    <g transform="translate(3.5 0)"><g class="c-tail">${tail(id, a, u)}</g>
    <g class="c-body">${hood}${solid(sym(TORSO, 1, 52), `url(#${u.body})`, ink, { marks: W.torso, s: 6.5 })}
    ${thigh(37, 1)}${thigh(67, -1)}${sole(33.8, -10)}${sole(70.2, 10)}
    <ellipse cx="52" cy="92" rx="25" ry="7.6" fill="${DUSK}" opacity=".32"/>${kerchief}${W.over || ''}${left}${right}</g>
    <g class="head">${H.art}</g></g></svg>`;
}

export const MASCOT_IDS = Object.keys(CAST);
