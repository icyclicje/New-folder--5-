// New Folder 5: wood, paper and canvas, painted once into small seamless tiles at boot.
// Every tile is transparent (only the darker and lighter marks), so one wood grain works on any wood colour.

/** Seamless value noise: a random lattice that wraps, smoothly interpolated. */
function lattice(cols, rows, seed) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = Float32Array.from({ length: cols * rows }, rnd);
  const ease = (t) => t * t * (3 - 2 * t);
  return (u, v) => { // u, v in 0..1 across the tile
    const x = u * cols, y = v * rows, x0 = Math.floor(x), y0 = Math.floor(y), fx = ease(x - x0), fy = ease(y - y0);
    const at = (i, j) => g[(((j % rows) + rows) % rows) * cols + (((i % cols) + cols) % cols)];
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
  };
}

function tile(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const v = paint(x / w, y / h, x, y); // −1 (dark) … 1 (light)
    const light = v > 0;
    img.data[i] = light ? 255 : 24; img.data[i + 1] = light ? 226 : 10; img.data[i + 2] = light ? 178 : 4;
    img.data[i + 3] = Math.min(255, Math.abs(v) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function wood(w, h, seed) {
  const warp = lattice(3, 5, seed), warp2 = lattice(7, 9, seed + 5), fine = lattice(26, h / 2, seed + 11), pores = lattice(60, h, seed + 17), tone = lattice(2, 7, seed + 23);
  return tile(w, h, (u, v) => {
    // growth rings cut lengthwise: long lines that wander, bunch up and occasionally swirl
    const r = v * 13 + warp(u, v) * 3.4 + warp2(u, v) * 0.9;
    const ring = Math.pow(Math.abs(Math.sin(r * Math.PI)), 0.55);
    let a = -(1 - ring) * 0.5;
    a += (fine(u, v) - 0.5) * 0.2;
    if (pores(u, v) > 0.86) a -= 0.13;
    a += (tone(u, v) - 0.5) * 0.24;
    return a;
  });
}

function paper(w, h) {
  const blotch = lattice(3, 3, 77), mid = lattice(8, 8, 91), small = lattice(21, 21, 57), fibre = lattice(w / 2, 40, 13), speck = lattice(w / 2, h / 2, 31);
  return tile(w, h, (u, v) => (blotch(u, v) - 0.5) * 0.07 + (mid(u, v) - 0.5) * 0.06 + (small(u, v) - 0.5) * 0.04 + (fibre(u, v) - 0.5) * 0.035 - (speck(u, v) > 0.975 ? 0.12 : 0));
}

function cloth(w, h) {
  const n = lattice(9, 9, 5);
  return tile(w, h, (u, v, x, y) => ((x + y) % 4 < 2 ? 0.05 : -0.05) + (x % 2 ? 0.02 : -0.03) + (n(u, v) - 0.5) * 0.12);
}

/** Topographic contour lines, as a transparent tile. */
function contours(w, h) {
  const a = lattice(4, 3, 401), b = lattice(9, 7, 77);
  const f = (u, v) => a(u, v) * 9 + b(u, v) * 2.2;
  return tile(w, h, (u, v) => {
    const z = f(u, v), dz = Math.abs(f(u + 1 / w, v) - z) + Math.abs(f(u, v + 1 / h) - z);
    const d = Math.abs(z - Math.round(z)) / Math.max(dz, 0.002);
    return d < 1 ? -(Math.round(z) % 4 === 0 ? 0.26 : 0.15) * (1 - d) : 0;
  });
}

/** Publish the tiles as CSS custom properties: --wood, --wood-2, --paper, --cloth, --topo. */
export function installTextures(root = document.documentElement) {
  const set = (name, canvas) => canvas.toBlob((blob) => { if (blob) root.style.setProperty(name, `url("${URL.createObjectURL(blob)}")`); });
  set('--wood', wood(560, 220, 1234));
  set('--wood-2', wood(480, 160, 98765));
  set('--paper', paper(320, 320));
  set('--cloth', cloth(128, 128));
  set('--topo', contours(640, 480));
}
