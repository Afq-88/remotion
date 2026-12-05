// Procedural "gouache" placeholder artwork for both themes.
// Run: npm run art   → writes SVGs into public/themes/<theme>/
// Replace any file with your Midjourney / Nano Banana export (same name, .webp) and
// set `ext: 'webp'` for the theme in src/themes.js.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'themes');

const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const f = (n) => Math.round(n * 10) / 10;
const pick = (r, a) => a[Math.floor(r() * a.length)];

/** closed wobbly blob path */
function blob(r, cx, cy, rx, ry, wob = 0.18, n = 9) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * wob * 2;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${f((pts[0][0] + pts[n - 1][0]) / 2)} ${f((pts[0][1] + pts[n - 1][1]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    d += `Q${f(p[0])} ${f(p[1])} ${f((p[0] + q[0]) / 2)} ${f((p[1] + q[1]) / 2)}`;
  }
  return d + 'Z';
}
const cloud = (r, cx, cy, w, col, op = 0.55) => {
  let s = '';
  for (let i = 0; i < 6; i++) {
    const x = cx + (r() - 0.5) * w * 0.8, y = cy + (r() - 0.5) * w * 0.12;
    s += `<path d="${blob(r, x, y, w * (0.16 + r() * 0.14), w * (0.07 + r() * 0.06))}" fill="${col}" opacity="${op}"/>`;
  }
  return s;
};
const flower = (r, cx, cy, rad, cols, ctr = '#e9c46a', petals = 5) => {
  const col = pick(r, cols), rot = r() * 72;
  let s = '';
  for (let i = 0; i < petals; i++) {
    const a = rot + (i * 360) / petals;
    s += `<ellipse cx="${f(cx)}" cy="${f(cy - rad * 0.52)}" rx="${f(rad * 0.4)}" ry="${f(rad * 0.58)}" fill="${col}" opacity=".93" transform="rotate(${f(a)} ${f(cx)} ${f(cy)})"/>`;
  }
  return s + `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad * 0.2)}" fill="${ctr}"/>`;
};
const leaf = (r, x, y, len, col, ang) =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(len * 0.26)}" ry="${f(len * 0.5)}" fill="${col}" opacity=".92" transform="rotate(${f(ang)} ${f(x)} ${f(y)})"/>`;

/** quadratic branch with flowers & leaves along it */
function branch(r, [x0, y0], [cx, cy], [x1, y1], o) {
  let s = `<path d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="${o.wood}" stroke-width="${o.w || 6}" stroke-linecap="round"/>`;
  const N = o.n || 14;
  for (let i = 1; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const jx = (r() - 0.5) * 60, jy = (r() - 0.5) * 60;
    s += leaf(r, x + jx * 0.8, y + jy * 0.8, 46 + r() * 30, pick(r, o.leaves), r() * 360);
    if (r() > 0.25) s += flower(r, x + jx, y + jy, (o.size || 26) * (0.7 + r() * 0.7), o.flowers, o.ctr, o.petals || 5);
  }
  return s;
}
const palmFrond = (r, x, y, ang, len, col, col2) => {
  let s = '';
  const cx = x + Math.cos(ang) * len * 0.5, cy = y + Math.sin(ang) * len * 0.5 - len * 0.25;
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len + len * 0.1;
  s += `<path d="M${f(x)} ${f(y)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}" stroke="${col2}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  for (let i = 1; i < 26; i++) {
    const t = i / 26, u = 1 - t;
    const px = u * u * x + 2 * u * t * cx + t * t * ex, py = u * u * y + 2 * u * t * cy + t * t * ey;
    const tx = 2 * u * (cx - x) + 2 * t * (ex - cx), ty = 2 * u * (cy - y) + 2 * t * (ey - cy);
    const na = Math.atan2(ty, tx), ll = len * 0.2 * (1 - t * 0.55);
    for (const side of [-1, 1]) {
      const la = na + side * (1.0 + t * 0.1);
      s += `<path d="M${f(px)} ${f(py)}Q${f(px + Math.cos(la) * ll * 0.6)} ${f(py + Math.sin(la) * ll * 0.6 + ll * 0.15)} ${f(px + Math.cos(la) * ll)} ${f(py + Math.sin(la) * ll + ll * 0.4)}" stroke="${col}" stroke-width="${f(5 - t * 3)}" fill="none" stroke-linecap="round"/>`;
    }
  }
  return s;
};

const defs = (id) => `<defs>
<filter id="paint${id}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="${id}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9"/></filter>
<filter id="soft${id}"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="grain${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" result="t"/><feColorMatrix type="matrix" values="0 0 0 0 .4  0 0 0 0 .3  0 0 0 0 .2  0 0 0 .5 0"/></filter>
</defs>`;
const svg = (w, h, body, id = 1, extra = '', par = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${par}>${defs(id)}${body}${extra}</svg>`;
const grad = (id, stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const strokes = (r, W, H, cols, n, op = 0.12) => {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<path d="${blob(r, r() * W, r() * H, 140 + r() * 380, 6 + r() * 18, 0.25, 6)}" fill="${pick(r, cols)}" opacity="${f(op * (0.5 + r()))}"/>`;
  }
  return s;
};
const write = (theme, name, content) => {
  mkdirSync(join(root, theme), { recursive: true });
  writeFileSync(join(root, theme, name), content);
};

/* ===================================================================== */
/*  THEME 1 — MEDITERRANEAN COAST                                         */
/* ===================================================================== */
function mediterranean() {
  const T = 'mediterranean', W = 1080, H = 1920;
  const pastel = ['#f3c9c0', '#f6e3c4', '#d9c9ec', '#c9dcec', '#f1d6df', '#fbefd9', '#bcd2e8'];
  const flowers = ['#f4b8c6', '#fbe3e8', '#ffffff', '#e8a0b8'];
  const leaves = ['#8fae8b', '#a7c4a0', '#6f9a7c'];

  // SKY
  let r = rng(11);
  let sky = `<defs>${grad('sk', [[0, '#cdbbe6'], [0.38, '#ead2e6'], [0.62, '#f7d9d6'], [1, '#fbe9cf']])}
  <radialGradient id="sun" cx=".72" cy=".6" r=".5"><stop offset="0" stop-color="#fff3d0" stop-opacity=".95"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sk)"/><rect width="${W}" height="${H}" fill="url(#sun)"/>`;
  sky += `<g filter="url(#paint1)">${strokes(r, W, H, ['#ffffff', '#c9b5e3', '#f6c7cf'], 40, 0.16)}`;
  for (let i = 0; i < 9; i++) sky += cloud(r, r() * W, 160 + i * 150 + r() * 80, 380 + r() * 300, pick(r, ['#ffffff', '#f9dfe6', '#ddd0f0']), 0.5);
  sky += '</g>';
  write(T, 'hero-sky.svg', svg(W, H, sky, 1));

  // SCENE — cliff village + sea (sits in lower ~60 %)
  r = rng(23);
  let sc = `<defs>${grad('sea', [[0, '#7aa6d2'], [0.5, '#2f5f9a'], [1, '#1c3f70']])}${grad('cliffL', [[0, '#cdb9a6'], [1, '#9c8a82']])}</defs>`;
  sc += `<g filter="url(#paint2)">`;
  sc += `<rect x="-20" y="1000" width="${W + 40}" height="${H - 1000 + 20}" fill="url(#sea)"/>`;
  for (let i = 0; i < 46; i++) sc += `<path d="${blob(r, r() * W, 1040 + r() * 800, 90 + r() * 200, 3 + r() * 6, 0.3, 6)}" fill="${pick(r, ['#ffffff', '#bcd6ee', '#4d7fb8'])}" opacity="${f(0.15 + r() * 0.25)}"/>`;
  // glittering sun path
  for (let i = 0; i < 18; i++) sc += `<ellipse cx="${f(720 + (r() - 0.5) * 120)}" cy="${1020 + i * 36}" rx="${f(26 + r() * 40)}" ry="4" fill="#fff0c0" opacity="${f(0.5 - i * 0.02)}"/>`;
  // distant headland
  sc += `<path d="M300 1010Q520 930 760 1000T1100 990V1030H300Z" fill="#a9b6d8" opacity=".7"/>`;
  // houses cascading on cliffs (left & right)
  const village = (side) => {
    let s = '';
    const dir = side === 'L' ? 1 : -1, x0 = side === 'L' ? -40 : W + 40;
    s += `<path d="M${x0} 700Q${x0 + dir * 300} 760 ${x0 + dir * 420} 1180T${x0 + dir * 520} 1900H${x0}Z" fill="url(#cliffL)"/>`;
    for (let row = 0; row < 9; row++) {
      const y = 760 + row * 118 + r() * 20;
      const span = 190 + row * 38;
      for (let k = 0; k < 4; k++) {
        const w = 90 + r() * 50, h = 80 + r() * 50, x = x0 + dir * (20 + k * (span / 4) + r() * 20) - (dir < 0 ? w : 0);
        const col = pick(r, pastel);
        s += `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${col}"/>`;
        s += `<path d="M${f(x - 8)} ${f(y - h)}L${f(x + w / 2)} ${f(y - h - 26)}L${f(x + w + 8)} ${f(y - h)}Z" fill="${pick(r, ['#d98c78', '#c9795f', '#e0a58f'])}"/>`;
        s += `<path d="M${f(x + w * 0.2)} ${f(y - h * 0.5)}v-${f(h * 0.22)}a${f(w * 0.1)} ${f(w * 0.1)} 0 0 1 ${f(w * 0.2)} 0v${f(h * 0.22)}z" fill="#5b7fa8" opacity=".85"/>`;
        s += `<path d="M${f(x + w * 0.62)} ${f(y - h * 0.5)}v-${f(h * 0.22)}a${f(w * 0.1)} ${f(w * 0.1)} 0 0 1 ${f(w * 0.2)} 0v${f(h * 0.22)}z" fill="#5b7fa8" opacity=".85"/>`;
        if (r() > 0.55) s += `<path d="M${f(x)} ${f(y - 6)}h${f(w)}" stroke="#ffffff" stroke-width="5" opacity=".5"/>`;
      }
      // greenery
      for (let g = 0; g < 4; g++) s += `<path d="${blob(r, x0 + dir * (r() * span), y + 4, 36 + r() * 30, 22 + r() * 14)}" fill="${pick(r, ['#8fae8b', '#a7c4a0', '#6f9a7c'])}"/>`;
      if (r() > 0.5) s += `<path d="${blob(r, x0 + dir * (r() * span), y - 20, 18, 56, 0.1)}" fill="#4f7a64"/>`; // cypress
      if (r() > 0.5) s += `<path d="${blob(r, x0 + dir * (r() * span), y - 10, 30, 20)}" fill="#e88aa6" opacity=".9"/>`; // bougainvillea
    }
    return s;
  };
  sc += village('L') + village('R');
  // sailboats
  for (const [bx, by, s] of [[470, 1320, 1], [600, 1190, 0.7], [380, 1460, 1.25], [650, 1500, 0.9]]) {
    sc += `<g transform="translate(${bx} ${by}) scale(${s})"><path d="M-40 0H40L28 18H-28Z" fill="#f7f1e6"/><path d="M0-8V-96L40-8Z" fill="#ffffff"/><path d="M-4-8V-72L-36-8Z" fill="#f2dfe6"/></g>`;
  }
  sc += '</g>';
  write(T, 'hero-scene.svg', svg(W, H, sc, 2));

  // FOREGROUND — blossoming branches framing the corners
  r = rng(31);
  const fo = { wood: '#7b6a5d', leaves, flowers, ctr: '#f1c76a', size: 30 };
  let fg = `<g filter="url(#paint3)">`;
  fg += branch(r, [-20, 120], [260, 90], [500, 260], { ...fo, w: 8, n: 16 });
  fg += branch(r, [-20, 330], [180, 260], [330, 470], { ...fo, n: 9 });
  fg += branch(r, [W + 20, 80], [W - 260, 120], [W - 480, 330], { ...fo, w: 8, n: 16 });
  fg += branch(r, [W + 20, 300], [W - 180, 330], [W - 300, 520], { ...fo, n: 9 });
  const bg = { wood: '#6f5d4d', leaves: ['#7ea58a', '#97b896'], flowers: ['#e0558f', '#ee86b3', '#c43a7c'], ctr: '#f5d36b', size: 36, petals: 4 };
  fg += branch(r, [-20, H - 40], [220, H - 280], [470, H - 150], { ...bg, w: 9, n: 15 });
  fg += branch(r, [W + 20, H - 60], [W - 240, H - 300], [W - 520, H - 120], { ...bg, w: 9, n: 15 });
  fg += '</g>';
  write(T, 'hero-fore.svg', svg(W, H, fg, 3));

  // FLORAL FRAME for countdown (900 × 1200, empty centre)
  write(T, 'frame.svg', floralFrame(41, { flowers, leaves, ctr: '#f1c76a', tile: ['#2f5f9a', '#ffffff'], fruit: '#f2b441', wood: '#7b6a5d', size: 34 }));

  // CLOUDS for "Our story" (repeat-x)
  r = rng(52);
  let cl = `<defs>${grad('cs', [[0, '#d8c6ee'], [0.5, '#f0d5e6'], [1, '#fbe6dc']])}</defs><rect width="1600" height="2000" fill="url(#cs)"/><g filter="url(#paint4)">${strokes(r, 1600, 2000, ['#ffffff', '#c9b5e3', '#f6c7cf'], 60, 0.18)}`;
  for (let i = 0; i < 26; i++) {
    const x = r() * 1600, y = 80 + r() * 1840, w = 360 + r() * 360, c = pick(r, ['#ffffff', '#f9dfe6', '#e3d6f4']);
    for (const dx of [-1600, 0, 1600]) cl += cloud(rng(i * 7 + 3), x + dx, y, w, c, 0.6);
  }
  write(T, 'clouds.svg', svg(1600, 2000, cl + '</g>', 4, '', ' preserveAspectRatio="none"'));

  // DARK VENUE painting
  r = rng(63);
  let v = `<defs>${grad('vd', [[0, '#16324a'], [0.45, '#10332f'], [0.72, '#0b2420'], [1, '#07130f']])}
  <radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd58a" stop-opacity=".8"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#vd)"/><g filter="url(#paint5)">`;
  for (let i = 0; i < 70; i++) v += `<circle cx="${f(r() * W)}" cy="${f(r() * 520)}" r="${f(1 + r() * 2.4)}" fill="#fff6dc" opacity="${f(0.3 + r() * 0.6)}"/>`;
  for (const x of [90, 190, 880, 990]) v += `<path d="${blob(r, x, 760, 46, 300, 0.12)}" fill="#0b2a22"/>`;
  v += `<ellipse cx="540" cy="1020" rx="300" ry="46" fill="#7d8f95"/><ellipse cx="540" cy="990" rx="230" ry="34" fill="#a9b9bc"/><rect x="522" y="800" width="36" height="200" fill="#8a9ba0"/><ellipse cx="540" cy="800" rx="130" ry="22" fill="#b7c6c8"/><rect x="530" y="660" width="20" height="140" fill="#8a9ba0"/><ellipse cx="540" cy="660" rx="70" ry="14" fill="#c4d2d3"/>`;
  for (let i = 0; i < 9; i++) v += `<path d="M${540 + (i - 4) * 12} 680q${(i - 4) * 26} 120 ${(i - 4) * 46} 330" stroke="#bfe0ee" stroke-width="3" fill="none" opacity=".55"/>`;
  v += '</g>';
  for (let i = 0; i < 32; i++) {
    const x = 60 + r() * 960, y = 880 + r() * 300;
    v += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(24 + r() * 26)}" fill="url(#gl)"/>`;
  }
  v += `<g filter="url(#paint5)">`;
  v += branch(r, [-20, 600], [180, 560], [380, 720], { wood: '#4a3a2c', leaves: ['#3f7a62', '#2f6a55'], flowers: ['#e88aa6', '#f4b8c6', '#ffe6ec'], ctr: '#ffd58a', size: 30, n: 16 });
  v += branch(r, [W + 20, 600], [W - 180, 560], [W - 380, 720], { wood: '#4a3a2c', leaves: ['#3f7a62', '#2f6a55'], flowers: ['#e88aa6', '#f4b8c6', '#ffe6ec'], ctr: '#ffd58a', size: 30, n: 16 });
  v += `</g><rect y="1100" width="${W}" height="820" fill="url(#vd)" opacity=".0"/>`;
  write(T, 'venue.svg', svg(W, H, v, 5));
}

/* floral rectangular frame (shared by both themes with different options) */
function floralFrame(seed, o) {
  const W = 900, H = 1200, r = rng(seed);
  let s = `<g filter="url(#paint6)">`;
  // tile border
  const bw = 26, x = 70, y = 70, w = W - 140, h = H - 140;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${o.tile[0]}" stroke-width="${bw}" opacity=".9"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${o.tile[1]}" stroke-width="${bw - 10}" stroke-dasharray="18 18" opacity=".95"/>`;
  s += `<rect x="${x + 22}" y="${y + 22}" width="${w - 44}" height="${h - 44}" fill="none" stroke="#c7a15a" stroke-width="2.5"/>`;
  const edge = (t, side) => {
    if (side === 0) return [x + t * w, y];
    if (side === 1) return [x + w, y + t * h];
    if (side === 2) return [x + (1 - t) * w, y + h];
    return [x, y + (1 - t) * h];
  };
  for (let side = 0; side < 4; side++) {
    const n = side % 2 ? 22 : 15;
    for (let i = 0; i <= n; i++) {
      const [px, py] = edge(i / n, side);
      const jx = (r() - 0.5) * 70, jy = (r() - 0.5) * 70;
      s += leaf(r, px + jx, py + jy, 70 + r() * 40, pick(r, o.leaves), r() * 360);
      s += leaf(r, px - jx * 0.5, py - jy * 0.6, 56 + r() * 30, pick(r, o.leaves), r() * 360);
    }
  }
  for (let side = 0; side < 4; side++) {
    const n = side % 2 ? 22 : 15;
    for (let i = 0; i <= n; i++) {
      const [px, py] = edge(i / n, side);
      const jx = (r() - 0.5) * 60, jy = (r() - 0.5) * 60;
      s += flower(r, px + jx, py + jy, o.size * (0.8 + r() * 0.9), o.flowers, o.ctr);
      if (r() > 0.78 && o.fruit) s += `<circle cx="${f(px - jx)}" cy="${f(py - jy)}" r="${f(15 + r() * 8)}" fill="${o.fruit}"/><circle cx="${f(px - jx - 4)}" cy="${f(py - jy - 4)}" r="5" fill="#fff" opacity=".35"/>`;
    }
  }
  // corner bouquets
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    for (let i = 0; i < 9; i++) s += flower(r, cx + (r() - 0.5) * 120, cy + (r() - 0.5) * 120, o.size * (1 + r() * 0.9), o.flowers, o.ctr);
  }
  return svg(W, H, s + '</g>', 6);
}

/* ===================================================================== */
/*  THEME 2 — KUWAITI HERITAGE                                            */
/* ===================================================================== */
function kuwaiti() {
  const T = 'kuwaiti-heritage', W = 1080, H = 1920;

  // SKY — sunset over the Gulf
  let r = rng(71);
  let sky = `<defs>${grad('sk', [[0, '#2c2a5a'], [0.25, '#6a3560'], [0.5, '#c4586a'], [0.7, '#eb9a62'], [1, '#f6cf8c']])}
  <radialGradient id="sun" cx=".3" cy=".62" r=".42"><stop offset="0" stop-color="#fff0b8" stop-opacity=".95"/><stop offset="1" stop-color="#fff0b8" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sk)"/><rect width="${W}" height="${H}" fill="url(#sun)"/>`;
  sky += `<g filter="url(#paint1)">${strokes(r, W, H, ['#f7c07a', '#9b4a68', '#ffe6a8'], 44, 0.15)}`;
  for (let i = 0; i < 8; i++) sky += cloud(r, r() * W, 220 + i * 140, 420 + r() * 300, pick(r, ['#f4a77a', '#d27a8a', '#ffd9a0']), 0.4);
  sky += '</g>';
  for (let i = 0; i < 50; i++) sky += `<circle cx="${f(r() * W)}" cy="${f(r() * 560)}" r="${f(0.8 + r() * 1.6)}" fill="#fff6dc" opacity="${f(0.2 + r() * 0.6)}"/>`;
  write(T, 'hero-sky.svg', svg(W, H, sky, 1));

  // SCENE — Gulf, Kuwait Towers, dhows, skyline
  r = rng(83);
  let sc = `<defs>${grad('sea', [[0, '#e7a46a'], [0.18, '#a1566a'], [0.6, '#2c3c70'], [1, '#161f45']])}
  <linearGradient id="tw" x1="0" x2="1"><stop offset="0" stop-color="#6fb7c4"/><stop offset=".5" stop-color="#e8f4f2"/><stop offset="1" stop-color="#4f8f9e"/></linearGradient></defs><g filter="url(#paint2)">`;
  sc += `<rect x="-20" y="1120" width="${W + 40}" height="${H - 1120 + 20}" fill="url(#sea)"/>`;
  for (let i = 0; i < 40; i++) sc += `<path d="${blob(r, r() * W, 1150 + r() * 720, 80 + r() * 220, 3 + r() * 5, 0.3, 6)}" fill="${pick(r, ['#ffd9a0', '#5d6aa6', '#f1b27a'])}" opacity="${f(0.15 + r() * 0.25)}"/>`;
  for (let i = 0; i < 16; i++) sc += `<ellipse cx="${f(330 + (r() - 0.5) * 100)}" cy="${1140 + i * 40}" rx="${f(24 + r() * 46)}" ry="4" fill="#ffe9ae" opacity="${f(0.55 - i * 0.03)}"/>`;
  // low skyline
  for (let i = 0; i < 26; i++) {
    const bx = i * 44 + r() * 10, bh = 40 + r() * 100;
    sc += `<rect x="${f(bx)}" y="${f(1120 - bh)}" width="${f(30 + r() * 20)}" height="${f(bh)}" fill="#3a2c55" opacity=".9"/>`;
  }
  // Kuwait Towers
  const tower = (x, top, base, sphereY, sr, spire) => {
    let s = `<path d="M${x - 14} ${base}L${x - 4} ${sphereY + sr}H${x + 4}L${x + 14} ${base}Z" fill="url(#tw)"/>`;
    s += `<path d="M${x - 4} ${sphereY - sr + 6}L${x - 2} ${top + spire}H${x + 2}L${x + 4} ${sphereY - sr + 6}Z" fill="url(#tw)"/><path d="M${x} ${top + spire}V${top}" stroke="#e8f4f2" stroke-width="3"/>`;
    s += `<circle cx="${x}" cy="${sphereY}" r="${sr}" fill="url(#tw)"/>`;
    for (let i = -3; i <= 3; i++) s += `<path d="M${x + i * sr * 0.28} ${sphereY - Math.sqrt(sr * sr - (i * sr * 0.28) ** 2)}V${sphereY + Math.sqrt(sr * sr - (i * sr * 0.28) ** 2)}" stroke="#2f6a7a" stroke-width="2.4" opacity=".6"/>`;
    return s;
  };
  sc += tower(700, 640, 1130, 880, 56, 120) + tower(790, 800, 1130, 960, 38, 90) + tower(850, 1000, 1130, 1060, 16, 30);
  // dhows
  const dhow = (x, y, s, col) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-120 0Q-60 36 40 30Q110 26 150-30L120-22Q70 12-10 10Q-70 8-120 0Z" fill="${col}"/><path d="M-110 -2h210" stroke="#d6a04a" stroke-width="3"/><path d="M-6 8V-190" stroke="#2b1b17" stroke-width="5"/><path d="M-2-186L110-30H-2Z" fill="#f0e2c4"/><path d="M-10-150L-92-30H-10Z" fill="#e8d3ac"/></g>`;
  sc += dhow(240, 1330, 1.1, '#3b2219') + dhow(560, 1220, 0.65, '#2b1b17') + dhow(760, 1500, 1.4, '#4a2a1d');
  sc += '</g>';
  write(T, 'hero-scene.svg', svg(W, H, sc, 2));

  // FOREGROUND — palm fronds & desert roses
  r = rng(91);
  let fg = '<g filter="url(#paint3)">';
  const dg = '#1f4a38', dg2 = '#143327';
  for (const [x, y, a, l] of [[-30, 60, 0.3, 560], [-30, 100, 0.75, 480], [-10, 40, 0.05, 420], [W + 30, 60, Math.PI - 0.3, 560], [W + 30, 100, Math.PI - 0.75, 480], [W + 10, 40, Math.PI - 0.05, 420]])
    fg += palmFrond(r, x, y, a, l, dg, dg2);
  const rose = { wood: '#5a3a2a', leaves: ['#4d7a5a', '#6b8f63'], flowers: ['#f2a7b5', '#e9768f', '#fbd3d9'], ctr: '#f6c85f', size: 34, petals: 5 };
  fg += branch(r, [-20, H - 30], [200, H - 300], [440, H - 130], { ...rose, w: 9, n: 14 });
  fg += branch(r, [W + 20, H - 40], [W - 220, H - 310], [W - 470, H - 110], { ...rose, w: 9, n: 14 });
  // jasmine
  for (let i = 0; i < 18; i++) fg += flower(r, (i < 9 ? 20 : W - 20) + (r() - 0.5) * 200, 520 + r() * 300, 20 + r() * 12, ['#ffffff', '#fff6e2'], '#f6c85f', 6);
  write(T, 'hero-fore.svg', svg(W, H, fg + '</g>', 3));

  // FRAME — carved wooden door with brass studs + jasmine & desert roses
  {
    const FW = 900, FH = 1200, rr = rng(97);
    let s = `<defs>${grad('wd', [[0, '#6b3a22'], [0.5, '#8a4d2e'], [1, '#5a2f1c']], 1, 0)}</defs><g filter="url(#paint6)">`;
    s += `<rect x="40" y="40" width="${FW - 80}" height="${FH - 80}" rx="20" fill="none" stroke="url(#wd)" stroke-width="64"/>`;
    s += `<rect x="40" y="40" width="${FW - 80}" height="${FH - 80}" rx="20" fill="none" stroke="#b3763f" stroke-width="3" stroke-dasharray="2 12" opacity=".7"/>`;
    s += `<rect x="82" y="82" width="${FW - 164}" height="${FH - 164}" rx="6" fill="none" stroke="#d6a04a" stroke-width="3"/>`;
    // geometric carving
    for (let i = 0; i < 28; i++) {
      const t = i / 28;
      for (const [px, py] of [[40 + t * (FW - 80), 40], [40 + t * (FW - 80), FH - 40], [40, 40 + t * (FH - 80)], [FW - 40, 40 + t * (FH - 80)]])
        s += `<path d="M${f(px)} ${f(py - 12)}l9 12l-9 12l-9 -12z" fill="#3e1f10" opacity=".55"/>`;
    }
    for (let i = 0; i <= 16; i++) for (const [px, py] of [[40 + (i / 16) * (FW - 80), 62], [40 + (i / 16) * (FW - 80), FH - 62]])
      s += `<circle cx="${f(px)}" cy="${f(py)}" r="7" fill="#d6a04a"/><circle cx="${f(px - 2)}" cy="${f(py - 2)}" r="2.5" fill="#fff0b8"/>`;
    for (let i = 0; i <= 22; i++) for (const [px, py] of [[62, 40 + (i / 22) * (FH - 80)], [FW - 62, 40 + (i / 22) * (FH - 80)]])
      s += `<circle cx="${f(px)}" cy="${f(py)}" r="7" fill="#d6a04a"/><circle cx="${f(px - 2)}" cy="${f(py - 2)}" r="2.5" fill="#fff0b8"/>`;
    const fl = ['#f2a7b5', '#e9768f', '#ffffff', '#fff6e2'];
    for (const [cx, cy] of [[40, 40], [FW - 40, 40], [40, FH - 40], [FW - 40, FH - 40]]) {
      for (let i = 0; i < 6; i++) s += leaf(rr, cx + (rr() - 0.5) * 150, cy + (rr() - 0.5) * 150, 80, pick(rr, ['#4d7a5a', '#6b8f63']), rr() * 360);
      for (let i = 0; i < 8; i++) s += flower(rr, cx + (rr() - 0.5) * 130, cy + (rr() - 0.5) * 130, 24 + rr() * 18, fl, '#f6c85f', i % 2 ? 6 : 5);
    }
    for (const [cx, cy] of [[FW / 2, 40], [FW / 2, FH - 40]]) for (let i = 0; i < 6; i++) s += flower(rr, cx + (rr() - 0.5) * 220, cy + (rr() - 0.5) * 40, 20 + rr() * 12, fl, '#f6c85f', 6);
    write(T, 'frame.svg', svg(FW, FH, s + '</g>', 6));
  }

  // CLOUDS — dusk sky for the story (repeat-x)
  r = rng(103);
  let cl = `<defs>${grad('cs', [[0, '#3a2f66'], [0.45, '#9a4b6b'], [1, '#e9a672']])}</defs><rect width="1600" height="2000" fill="url(#cs)"/><g filter="url(#paint4)">${strokes(r, 1600, 2000, ['#f7c07a', '#c4586a', '#ffe6a8'], 60, 0.2)}`;
  for (let i = 0; i < 26; i++) {
    const x = r() * 1600, y = 80 + r() * 1840, w = 360 + r() * 360, c = pick(r, ['#f4a77a', '#d27a8a', '#ffd9a0', '#7a5aa0']);
    for (const dx of [-1600, 0, 1600]) cl += cloud(rng(i * 5 + 9), x + dx, y, w, c, 0.5);
  }
  write(T, 'clouds.svg', svg(1600, 2000, cl + '</g>', 4, '', ' preserveAspectRatio="none"'));

  // DARK VENUE — courtyard house at night
  r = rng(113);
  let v = `<defs>${grad('vd', [[0, '#0d1630'], [0.5, '#16203f'], [0.8, '#0c1226'], [1, '#070b18']])}
  <radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffbf5e" stop-opacity=".9"/><stop offset="1" stop-color="#ffbf5e" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#vd)"/><g filter="url(#paint5)">`;
  for (let i = 0; i < 80; i++) v += `<circle cx="${f(r() * W)}" cy="${f(r() * 500)}" r="${f(0.8 + r() * 2)}" fill="#fff6dc" opacity="${f(0.2 + r() * 0.7)}"/>`;
  v += `<circle cx="820" cy="190" r="56" fill="#f5e7b8"/><circle cx="846" cy="176" r="52" fill="#0d1630"/>`; // crescent
  v += `<rect x="-20" y="620" width="${W + 40}" height="900" fill="#c79a62" opacity=".55"/>`;
  v += `<rect x="-20" y="620" width="${W + 40}" height="24" fill="#a47a48"/>`;
  for (const ax of [120, 400, 680, 960]) {
    v += `<path d="M${ax - 90} 1180V820a90 90 0 0 1 180 0V1180Z" fill="#2a1c24"/><path d="M${ax - 68} 1180V830a68 68 0 0 1 136 0V1180Z" fill="#ffb25e" opacity=".5"/>`;
    v += `<path d="M${ax - 90} 820a90 90 0 0 1 180 0" fill="none" stroke="#6b4a3a" stroke-width="10"/>`;
  }
  for (let i = 0; i < 6; i++) v += `<path d="M${470 + i * 4} 1100q${(i - 3) * 30} -160 ${(i - 3) * 48} -420" stroke="#e8dcc4" stroke-width="${f(10 - i)}" fill="none" opacity="${f(0.12 + i * 0.01)}"/>`;
  v += '</g>';
  for (const lx of [120, 260, 400, 540, 680, 820, 960]) {
    const ly = 700 + (lx % 3) * 24;
    v += `<circle cx="${lx}" cy="${ly + 48}" r="86" fill="url(#gl)"/><path d="M${lx} 640V${ly}" stroke="#6b4a3a" stroke-width="3"/><path d="M${lx - 18} ${ly}h36l10 56h-56z" fill="#d6a04a"/><path d="M${lx - 12} ${ly + 8}h24l6 40h-36z" fill="#ffd488"/><path d="M${lx - 18} ${ly}q18 -22 36 0z" fill="#8a5a2a"/>`;
  }
  write(T, 'venue.svg', svg(W, H, v, 5));
}


/* ===================================================================== */
/*  THEME 3 — GARDEN BLOOM                                                */
/* ===================================================================== */
function garden() {
  const T = 'garden', W = 1080, H = 1920;
  let r = rng(121);
  let sky = `<defs>${grad('sk', [[0, '#d5ecdc'], [0.5, '#f1efd9'], [1, '#fde6d2']])}<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe6" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sk)"/><circle cx="780" cy="560" r="420" fill="url(#sun)"/><g filter="url(#paint1)">${strokes(r, W, H, ['#ffffff', '#bfe0cb', '#fbd3bd'], 40, 0.16)}`;
  for (let i = 0; i < 8; i++) sky += cloud(r, r() * W, 180 + i * 150, 380 + r() * 300, '#ffffff', 0.55);
  write(T, 'hero-sky.svg', svg(W, H, sky + '</g>', 1));

  r = rng(131);
  let sc = `<defs>${grad('h1', [[0, '#b9d8b0'], [1, '#8fbf9a']])}${grad('h2', [[0, '#8fbf9a'], [1, '#5f9a78']])}${grad('h3', [[0, '#5f9a78'], [1, '#3f7a60']])}</defs><g filter="url(#paint2)">`;
  sc += `<path d="M-40 1020Q300 900 620 990T1120 940V1920H-40Z" fill="url(#h1)"/><path d="M-40 1180Q260 1080 560 1160T1120 1110V1920H-40Z" fill="url(#h2)"/><path d="M-40 1380Q300 1290 600 1360T1120 1320V1920H-40Z" fill="url(#h3)"/>`;
  for (let i = 0; i < 9; i++) { const x = 60 + r() * 960, y = 1000 + r() * 200, h = 90 + r() * 90; sc += `<path d="${blob(r, x, y - h / 2, 26, h / 2, 0.1)}" fill="#3f7a60"/><path d="${blob(r, x - 40, y - h / 2 - 20, 48, 40)}" fill="#7fb28a" opacity="0"/>`; }
  // pergola arch with garland
  sc += `<g transform="translate(540 1130)"><rect x="-120" y="-250" width="22" height="260" fill="#f6f1e4"/><rect x="98" y="-250" width="22" height="260" fill="#f6f1e4"/><path d="M-120 -250a120 120 0 0 1 240 0" fill="none" stroke="#f6f1e4" stroke-width="22"/></g>`;
  for (let i = 0; i < 26; i++) { const a = Math.PI * (i / 25); sc += flower(r, 540 - Math.cos(a) * 120 + (r() - 0.5) * 20, 880 - Math.sin(a) * 120 + (r() - 0.5) * 16, 18 + r() * 10, ['#f4b9b0', '#fbe3dc', '#ffffff', '#e89aa0']); }
  for (let i = 0; i < 90; i++) sc += `<circle cx="${f(r() * W)}" cy="${f(1000 + r() * 800)}" r="${f(3 + r() * 5)}" fill="${pick(r, ['#f4b9b0', '#fbe3dc', '#ffffff', '#f7d98a'])}" opacity=".8"/>`;
  write(T, 'hero-scene.svg', svg(W, H, sc + '</g>', 2));

  r = rng(141);
  const ro = { wood: '#6d8461', leaves: ['#6f9a7c', '#8fb39a', '#a7c4a0'], flowers: ['#f4b9b0', '#fbe3dc', '#ffffff', '#e89aa0', '#f7c9a5'], ctr: '#f1c76a', size: 38, petals: 6 };
  let fg = '<g filter="url(#paint3)">';
  fg += branch(r, [-20, 100], [260, 80], [520, 260], { ...ro, w: 8, n: 16 }) + branch(r, [W + 20, 120], [W - 250, 100], [W - 500, 300], { ...ro, w: 8, n: 16 });
  fg += branch(r, [-20, H - 40], [230, H - 300], [480, H - 140], { ...ro, w: 9, n: 15 }) + branch(r, [W + 20, H - 60], [W - 230, H - 320], [W - 500, H - 130], { ...ro, w: 9, n: 15 });
  write(T, 'hero-fore.svg', svg(W, H, fg + '</g>', 3));
  write(T, 'frame.svg', floralFrame(151, { flowers: ro.flowers, leaves: ro.leaves, ctr: '#f1c76a', tile: ['#7fa88a', '#ffffff'], fruit: null, size: 36 }));

  r = rng(161);
  let cl = `<defs>${grad('cs', [[0, '#cfe8d6'], [0.5, '#f1efd9'], [1, '#fbdcc7']])}</defs><rect width="1600" height="2000" fill="url(#cs)"/><g filter="url(#paint4)">${strokes(r, 1600, 2000, ['#ffffff', '#bfe0cb', '#fbd3bd'], 60, 0.18)}`;
  for (let i = 0; i < 26; i++) { const x = r() * 1600, y = 80 + r() * 1840, w = 360 + r() * 360; for (const dx of [-1600, 0, 1600]) cl += cloud(rng(i * 11 + 5), x + dx, y, w, '#ffffff', 0.6); }
  write(T, 'clouds.svg', svg(1600, 2000, cl + '</g>', 4, '', ' preserveAspectRatio="none"'));

  r = rng(171);
  let v = `<defs>${grad('vd', [[0, '#0d2a22'], [0.5, '#0a2019'], [1, '#06130e']])}<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#vd)"/><g filter="url(#paint5)">`;
  for (let i = 0; i < 60; i++) v += `<circle cx="${f(r() * W)}" cy="${f(r() * 480)}" r="${f(1 + r() * 2)}" fill="#fff6dc" opacity="${f(0.3 + r() * 0.6)}"/>`;
  for (let i = 0; i < 12; i++) v += `<path d="${blob(r, r() * W, 700 + r() * 200, 60 + r() * 50, 200 + r() * 120, 0.12)}" fill="#0c2e24"/>`;
  v += `<path d="M300 1100V860a240 240 0 0 1 480 0V1100" fill="none" stroke="#d9c9a0" stroke-width="16"/></g>`;
  for (let i = 0; i < 40; i++) v += `<circle cx="${f(60 + r() * 960)}" cy="${f(560 + r() * 560)}" r="${f(14 + r() * 24)}" fill="url(#gl)"/>`;
  write(T, 'venue.svg', svg(W, H, v, 5));
}

/* ===================================================================== */
/*  THEME 4 — ROYAL NIGHT                                                 */
/* ===================================================================== */
function royal() {
  const T = 'royal-night', W = 1080, H = 1920, GOLD = '#d9b86a';
  let r = rng(181);
  let sky = `<defs>${grad('sk', [[0, '#080c26'], [0.4, '#162058'], [0.75, '#3a3470'], [1, '#6a4a82']])}<radialGradient id="mg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#sk)"/><circle cx="800" cy="330" r="260" fill="url(#mg)"/>`;
  for (let i = 0; i < 160; i++) sky += `<circle cx="${f(r() * W)}" cy="${f(r() * 1200)}" r="${f(0.7 + r() * 2.2)}" fill="#fff6dc" opacity="${f(0.25 + r() * 0.7)}"/>`;
  sky += `<path d="M830 250a110 110 0 1 0 60 200A90 90 0 0 1 830 250z" fill="#f6e7b4"/><g filter="url(#paint1)">${strokes(r, W, H, ['#6a4a82', '#3a4a9a', '#d9b86a'], 24, 0.1)}</g>`;
  write(T, 'hero-sky.svg', svg(W, H, sky, 1));

  r = rng(191);
  let sc = `<defs>${grad('wt', [[0, '#2a2a66'], [1, '#080c26']])}</defs><g filter="url(#paint2)"><rect x="-20" y="1250" width="${W + 40}" height="700" fill="url(#wt)"/>`;
  const dome = (x, y, w, h) => `<path d="M${x - w / 2} ${y}Q${x - w / 2} ${y - h} ${x} ${y - h * 1.15}Q${x + w / 2} ${y - h} ${x + w / 2} ${y}Z" fill="#0b0f2e"/><path d="M${x} ${y - h * 1.15}V${y - h * 1.5}" stroke="${GOLD}" stroke-width="4"/><circle cx="${x}" cy="${y - h * 1.55}" r="7" fill="${GOLD}"/>`;
  const mina = (x, y, h) => `<rect x="${x - 14}" y="${y - h}" width="28" height="${h}" fill="#0b0f2e"/><path d="M${x - 20} ${y - h}h40l-20 -50z" fill="#0b0f2e"/><circle cx="${x}" cy="${y - h - 58}" r="5" fill="${GOLD}"/>`;
  sc += `<rect x="150" y="1100" width="780" height="150" fill="#0b0f2e"/>` + dome(540, 1100, 360, 190) + dome(330, 1100, 160, 90) + dome(750, 1100, 160, 90) + mina(120, 1250, 360) + mina(960, 1250, 360) + mina(230, 1250, 250) + mina(850, 1250, 250);
  for (let i = 0; i < 9; i++) sc += `<path d="M${200 + i * 85} 1250v-70a22 22 0 0 1 44 0v70z" fill="#ffcf72" opacity="${f(0.55 + r() * 0.4)}"/>`;
  for (let i = 0; i < 30; i++) sc += `<ellipse cx="${f(540 + (r() - 0.5) * 520)}" cy="${1280 + i * 18}" rx="${f(30 + r() * 80)}" ry="3" fill="#ffcf72" opacity="${f(0.45 - i * 0.012)}"/>`;
  write(T, 'hero-scene.svg', svg(W, H, sc + '</g>', 2));

  const star8 = (cx, cy, R, sw = 2) => { let d = ''; for (let k = 0; k < 2; k++) { const a0 = (k * Math.PI) / 4; let pts = []; for (let i = 0; i < 4; i++) { const a = a0 + (i * Math.PI) / 2; pts.push(`${f(cx + R * Math.cos(a))} ${f(cy + R * Math.sin(a))}`); } d += `M${pts.join('L')}Z`; } return `<path d="${d}" fill="none" stroke="${GOLD}" stroke-width="${sw}"/>`; };
  r = rng(201);
  let fg = '<g>';
  for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]]) { for (let i = 1; i <= 6; i++) fg += `<circle cx="${cx}" cy="${cy}" r="${i * 62}" fill="none" stroke="${GOLD}" stroke-width="${i % 2 ? 2.4 : 1.2}" opacity="${f(0.9 - i * 0.1)}"/>`; for (let i = 0; i < 5; i++) fg += star8(cx + (cx ? -1 : 1) * (70 + i * 62), cy + (cy ? -1 : 1) * (70 + i * 62), 20 + i * 2); }
  for (const x of [200, 880]) fg += `<path d="M${x} 0V150" stroke="${GOLD}" stroke-width="2"/><path d="M${x - 24} 150h48l-8 70h-32z" fill="#ffcf72" opacity=".9"/><path d="M${x - 24} 150q24 -26 48 0z" fill="${GOLD}"/><circle cx="${x}" cy="200" r="46" fill="#ffcf72" opacity=".18"/>`;
  write(T, 'hero-fore.svg', svg(W, H, fg + '</g>', 3));

  let fr = '<g>';
  fr += `<rect x="60" y="60" width="780" height="1080" rx="24" fill="none" stroke="${GOLD}" stroke-width="5"/><rect x="82" y="82" width="736" height="1036" rx="14" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`;
  for (const [cx, cy] of [[60, 60], [840, 60], [60, 1140], [840, 1140]]) { fr += `<circle cx="${cx}" cy="${cy}" r="46" fill="#10173a" stroke="${GOLD}" stroke-width="3"/>` + star8(cx, cy, 30, 3); }
  for (let i = 1; i < 14; i++) { fr += star8(60 + i * 60, 71, 7, 1.6) + star8(60 + i * 60, 1129, 7, 1.6); }
  for (let i = 1; i < 18; i++) { fr += star8(71, 60 + i * 60, 7, 1.6) + star8(829, 60 + i * 60, 7, 1.6); }
  write(T, 'frame.svg', svg(900, 1200, fr + '</g>', 6));

  r = rng(211);
  let cl = `<defs>${grad('cs', [[0, '#0b1030'], [0.5, '#1a2460'], [1, '#2f2a68']])}</defs><rect width="1600" height="2000" fill="url(#cs)"/><g filter="url(#paint4)">${strokes(r, 1600, 2000, ['#6a4a82', '#3a4a9a', '#d9b86a'], 50, 0.1)}</g>`;
  for (let i = 0; i < 220; i++) { const x = r() * 1600, y = r() * 2000; for (const dx of [-1600, 0, 1600]) cl += `<circle cx="${f(x + dx)}" cy="${f(y)}" r="${f(0.8 + r() * 2.2)}" fill="#fff6dc" opacity="${f(0.2 + r() * 0.7)}"/>`; }
  write(T, 'clouds.svg', svg(1600, 2000, cl, 4, '', ' preserveAspectRatio="none"'));

  r = rng(221);
  let v = `<defs>${grad('vd', [[0, '#0a0f30'], [0.5, '#121a48'], [0.85, '#090d28'], [1, '#05071a']])}<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf72" stop-opacity=".95"/><stop offset="1" stop-color="#ffcf72" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#vd)"/>`;
  for (let i = 0; i < 90; i++) v += `<circle cx="${f(r() * W)}" cy="${f(r() * 420)}" r="${f(0.8 + r() * 2)}" fill="#fff6dc" opacity="${f(0.2 + r() * 0.7)}"/>`;
  for (const ax of [140, 400, 680, 940]) v += `<path d="M${ax - 100} 1250V760a100 100 0 0 1 200 0V1250z" fill="#0b1236" stroke="${GOLD}" stroke-width="5"/><path d="M${ax - 74} 1250V770a74 74 0 0 1 148 0V1250z" fill="#ffcf72" opacity=".22"/>`;
  for (const cx of [270, 540, 810]) v += `<circle cx="${cx}" cy="640" r="120" fill="url(#gl)"/><path d="M${cx} 520V440M${cx - 46} 640h92M${cx - 30} 640l30 40 30 -40" stroke="${GOLD}" stroke-width="3" fill="none"/>`;
  write(T, 'venue.svg', svg(W, H, v, 5));
}


/* ===================================================================== */
/*  THEME 5 — WATERCOLOR BLOOM (blush + powder blue washes, line-art botanicals) */
/*  THEME 6 — IMPASTO COAST (oil-paint cobalt coast, terracotta villages)         */
const IMP = `<filter id="imp" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="4" seed="7" result="n"/><feDiffuseLighting in="n" lighting-color="#ffffff" surfaceScale="2.8" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.28" k2="0" k3="0" k4="0"/></filter>`;
const WCF = (id) => `<filter id="wc" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="4" seed="${id}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="46" result="d"/><feGaussianBlur in="d" stdDeviation="7"/></filter>`;
const wash = (r, W, H, cols, n, rmin, rmax, op = 0.5) => { let s = ''; for (let i = 0; i < n; i++) s += `<path d="${blob(r, r() * W, r() * H, rmin + r() * (rmax - rmin), (rmin + r() * (rmax - rmin)) * 0.8, 0.3, 7)}" fill="${pick(r, cols)}" opacity="${f(op * (0.4 + r() * 0.8))}"/>`; return s; };
/** hand-drawn botanical sprig: stem + outlined leaves + tiny outlined blooms */
const sprig = (r, x, y, ang, len, col = '#a08880', sw = 2.6, bloom = '#c99f98') => {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, bend = len * 0.28 * (r() - 0.5), cx = x + dx * len * 0.5 + nx * bend, cy = y + dy * len * 0.5 + ny * bend, ex = x + dx * len, ey = y + dy * len;
  let o = `<path d="M${f(x)} ${f(y)}Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const n = 7 + Math.floor(r() * 4);
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1), px = (1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ey, side = i % 2 ? 1 : -1, a = ang + side * (0.9 + r() * 0.3), L = (30 + r() * 20) * (1 - t * 0.45), lx = Math.cos(a), ly = Math.sin(a), px2 = -ly, py2 = lx;
    o += `<path d="M${f(px)} ${f(py)}Q${f(px + lx * L * 0.5 + px2 * L * 0.3)} ${f(py + ly * L * 0.5 + py2 * L * 0.3)} ${f(px + lx * L)} ${f(py + ly * L)}Q${f(px + lx * L * 0.5 - px2 * L * 0.3)} ${f(py + ly * L * 0.5 - py2 * L * 0.3)} ${f(px)} ${f(py)}Z" fill="none" stroke="${col}" stroke-width="${sw * 0.8}" stroke-linejoin="round"/>`;
    if (r() < 0.28) { const bx = px + lx * L * 1.1, by = py + ly * L * 1.1; for (let k = 0; k < 5; k++) { const q = (k / 5) * Math.PI * 2; o += `<circle cx="${f(bx + Math.cos(q) * 7)}" cy="${f(by + Math.sin(q) * 7)}" r="6" fill="none" stroke="${bloom}" stroke-width="${sw * 0.8}"/>`; } o += `<circle cx="${f(bx)}" cy="${f(by)}" r="2.6" fill="${bloom}"/>`; }
  }
  return o + `<g transform="translate(${f(ex)} ${f(ey)})">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${f(Math.cos((k / 5) * 6.283) * 9)}" cy="${f(Math.sin((k / 5) * 6.283) * 9)}" r="7.5" fill="none" stroke="${bloom}" stroke-width="${sw * 0.9}"/>`).join('')}<circle r="3.4" fill="${bloom}"/></g>`;
};

function watercolor() {
  const T = 'watercolor', W = 1080, H = 1920;
  let r = rng(401);
  let sky = `<defs>${WCF(3)}${grad('sk', [[0, '#fbf3f0'], [0.55, '#f6e6e1'], [1, '#f3dcd8']])}</defs><rect width="${W}" height="${H}" fill="url(#sk)"/><g filter="url(#wc)">${wash(r, W, H * 0.8, ['#ecd3d0', '#f4e1da', '#d6e2ee', '#f8e8df'], 14, 120, 360, 0.26)}</g><rect width="${W}" height="${H}" filter="url(#grain1)" opacity=".35"/>`;
  write(T, 'hero-sky.svg', svg(W, H, sky, 1));
  r = rng(411);
  let sc = `<defs>${WCF(5)}</defs><g filter="url(#wc)"><circle cx="760" cy="1180" r="150" fill="#f3d4cd" opacity=".55"/>${wash(r, W, 300, ['#e8c4c0', '#d9b6b2'], 6, 200, 460, 0.45).replace(/<path /g, '<path transform="translate(0 1560)" ')}${wash(r, W, 220, ['#cfdcea', '#b9cbe0'], 4, 220, 460, 0.4).replace(/<path /g, '<path transform="translate(0 1480)" ')}</g>`;
  for (let i = 0; i < 9; i++) sc += `<path d="M${f(80 + r() * 900)} ${f(1100 + r() * 300)}c-9-12-26 4-14 18l14 14 14-14c12-14-5-30-14-18z" fill="none" stroke="#d3a6a6" stroke-width="2" opacity=".75"/>`;
  write(T, 'hero-scene.svg', svg(W, H, sc, 2));
  r = rng(421);
  let fg = '<g>';
  fg += sprig(r, -10, 260, 0.45, 520) + sprig(r, -10, 900, -0.25, 480) + sprig(r, W + 10, 420, Math.PI - 0.5, 540) + sprig(r, W + 10, 1100, Math.PI + 0.3, 500) + sprig(r, 120, H + 10, -1.15, 560) + sprig(r, W - 120, H + 10, -Math.PI + 1.15, 540);
  write(T, 'hero-fore.svg', svg(W, H, fg + '</g>', 3));
  r = rng(431);
  let fr = `<g>`; const FW = 900, FH = 1200;
  fr += sprig(r, 40, 120, 0.7, 380) + sprig(r, FW - 40, 120, Math.PI - 0.7, 380) + sprig(r, 40, FH - 120, -0.7, 380) + sprig(r, FW - 40, FH - 120, -Math.PI + 0.7, 380) + `<rect x="64" y="64" width="${FW - 128}" height="${FH - 128}" rx="34" fill="none" stroke="#d7b4ae" stroke-width="2" opacity=".9"/>`;
  write(T, 'frame.svg', svg(FW, FH, fr + '</g>', 4));
  r = rng(441);
  let cl = `<defs>${WCF(8)}${grad('cs', [[0, '#e6eef7'], [0.5, '#f7ebe8'], [1, '#f1dcd8']])}</defs><rect width="1600" height="2000" fill="url(#cs)"/><g filter="url(#wc)">${wash(r, 1600, 2000, ['#ffffff', '#cfdcea', '#f1d3cf'], 26, 160, 380, 0.55)}</g><rect width="1600" height="2000" filter="url(#grain5)" opacity=".28"/>`;
  write(T, 'clouds.svg', svg(1600, 2000, cl, 5, '', ' preserveAspectRatio="none"'));
  r = rng(451);
  let v = `<defs>${WCF(9)}${grad('vd', [[0, '#3a2736'], [0.6, '#2b1d27'], [1, '#1c1219']])}</defs><rect width="${W}" height="${H}" fill="url(#vd)"/><g filter="url(#wc)" opacity=".55">${wash(r, W, H * 0.55, ['#6b4a5c', '#4a3447', '#7a5a68'], 9, 140, 320, 0.4)}</g>`;
  for (let i = 0; i < 70; i++) v += `<circle cx="${f(r() * W)}" cy="${f(r() * 620)}" r="${f(1 + r() * 2)}" fill="#f6e7df" opacity="${f(0.25 + r() * 0.5)}"/>`;
  v += sprig(r, -10, 1500, -0.2, 520, '#8e6e78', 2.2, '#c9a1a3') + sprig(r, W + 10, 1500, Math.PI + 0.2, 520, '#8e6e78', 2.2, '#c9a1a3');
  write(T, 'venue.svg', svg(W, H, v, 6));
}

function impasto() {
  const T = 'impasto', W = 1080, H = 1920;
  let r = rng(501);
  let sky = `<defs>${IMP}${grad('sk', [[0, '#2c5db3'], [0.5, '#7fa6dc'], [1, '#f1e3df']])}</defs><rect width="${W}" height="${H}" fill="url(#sk)"/><g filter="url(#imp)">`;
  for (let i = 0; i < 22; i++) sky += cloud(r, r() * W, 120 + i * 80 + r() * 60, 300 + r() * 380, pick(r, ['#ffffff', '#f5e4ea', '#d9cfe8', '#f3e1d3']), 0.78);
  write(T, 'hero-sky.svg', svg(W, H, sky + '</g>', 1));
  r = rng(511);
  const house = (x, y, w, h) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${pick(r, ['#f0d9b8', '#e8b98a', '#d98f6a', '#f6ecd9', '#e3a47c', '#efc9a2'])}"/><path d="M${f(x - 5)} ${f(y)}L${f(x + w / 2)} ${f(y - h * 0.4)}L${f(x + w + 5)} ${f(y)}Z" fill="${pick(r, ['#b4553a', '#c4673f', '#9d4a35'])}"/><rect x="${f(x + w * 0.3)}" y="${f(y + h * 0.3)}" width="${f(w * 0.2)}" height="${f(h * 0.35)}" fill="#3b3a4a" opacity=".7"/>`;
  let sc = `<defs>${IMP}${grad('sea', [[0, '#1f4a9c'], [1, '#2f6ec4']])}</defs><g filter="url(#imp)">`;
  sc += `<rect y="1240" width="${W}" height="${H - 1240}" fill="url(#sea)"/>` + strokes(r, W, 700, ['#7fb0e6', '#ffffff', '#1a3d85'], 50, 0.35).replace(/<path /g, '<path transform="translate(0 1260)" ');
  sc += `<path d="M-40 1500C100 1380 220 1300 380 1180C470 1110 560 1150 640 1250C500 1360 420 1500 300 1920H-40Z" fill="#8a7f4f"/><path d="M${W + 40} 1560C900 1440 820 1380 720 1300C680 1260 760 1160 900 1180C1000 1200 1050 1180 ${W + 40} 1150Z" fill="#7a7348"/>`;
  for (let row = 0; row < 7; row++) for (let c = 0; c < 6; c++) { const x = 70 + c * 85 + row * 12 + r() * 20, y = 1280 + row * 70 + c * 22 - r() * 10; if (x < 600 - row * 20) sc += house(x, y, 56 + r() * 26, 48 + r() * 24); }
  for (let i = 0; i < 8; i++) { const x = 560 + r() * 440, y = 1330 + r() * 480; sc += `<path d="M${f(x)} ${f(y)}l22 0l-11 -38zM${f(x + 2)} ${f(y - 6)}l-26 0l13 -34z" fill="#ffffff" opacity=".92"/>`; }
  write(T, 'hero-scene.svg', svg(W, H, sc + '</g>', 2));
  r = rng(521);
  const ro = { wood: '#3d3b2f', leaves: ['#2f4a3a', '#3d5f49', '#587a5c'], flowers: ['#ffffff', '#f7e9ef', '#f3d3d9'], ctr: '#e9c46a', size: 34, petals: 5 };
  let fg = `<defs>${IMP}</defs><g filter="url(#imp)">` + branch(r, [-20, 120], [250, 90], [520, 280], { ...ro, w: 9, n: 16 }) + branch(r, [W + 20, 140], [W - 250, 110], [W - 500, 320], { ...ro, w: 9, n: 15 }) + branch(r, [-20, H - 40], [220, H - 300], [470, H - 140], { ...ro, w: 9, n: 14 }) + branch(r, [W + 20, H - 60], [W - 220, H - 320], [W - 480, H - 130], { ...ro, w: 9, n: 14 });
  write(T, 'hero-fore.svg', svg(W, H, fg + '</g>', 3));
  write(T, 'frame.svg', floralFrame(531, { flowers: ro.flowers, leaves: ro.leaves, ctr: '#e9c46a', tile: ['#2a52a0', '#ffffff'], fruit: null, size: 34 }));
  r = rng(541);
  let cl = `<defs>${IMP}${grad('cs', [[0, '#6f95d3'], [0.5, '#d9cfe8'], [1, '#f3e1d3']])}</defs><rect width="1600" height="2000" fill="url(#cs)"/><g filter="url(#imp)">`;
  for (let i = 0; i < 30; i++) { const x = r() * 1600, y = 80 + r() * 1840, w = 360 + r() * 360; for (const dx of [-1600, 0, 1600]) cl += cloud(rng(i * 13 + 3), x + dx, y, w, pick(r, ['#ffffff', '#f5e4ea', '#d9cfe8']), 0.8); }
  write(T, 'clouds.svg', svg(1600, 2000, cl + '</g>', 4, '', ' preserveAspectRatio="none"'));
  r = rng(551);
  let v = `<defs>${IMP}${grad('vd', [[0, '#1d2a26'], [0.6, '#151e1b'], [1, '#0d1412']])}</defs><rect width="${W}" height="${H}" fill="url(#vd)"/><g filter="url(#imp)" opacity=".9">${strokes(r, W, H * 0.6, ['#2f4a42', '#3a5a50', '#26403a'], 18, 0.5)}`;
  for (let i = 0; i < 60; i++) v += `<circle cx="${f(r() * W)}" cy="${f(r() * 500)}" r="${f(1 + r() * 2)}" fill="#e8ecea" opacity="${f(0.25 + r() * 0.5)}"/>`;
  for (let i = 0; i < 26; i++) v += house(60 + r() * 880, 1000 + r() * 260, 50 + r() * 40, 50 + r() * 40).replace(/fill="#[0-9a-f]{6}"/g, 'fill="#2a3a36"');
  write(T, 'venue.svg', svg(W, H, v + '</g>', 5));
}

mediterranean();
kuwaiti();
garden();
royal();
watercolor();
impasto();
console.log('Artwork written to', root);
