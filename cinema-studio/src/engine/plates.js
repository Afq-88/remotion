// Procedural matte paintings. Each world is built once per (genre, palette, size) into depth layers
// (sky → far → mid → near) on overscanned canvases, so the camera can move through them with real parallax.
// Everything is seeded: the same film always renders the same frames (preview === export).
import { rng, hash, rgba, mixHex, canvas } from './util.js';

const OS = 1.32; // overscan so camera moves never reveal edges

function layer(PW, PH) { const c = canvas(PW, PH); return [c, c.getContext('2d')]; }
function vgrad(g, h, stops) { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function glow(g, x, y, r, col, a = 1) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.35, rgba(col, a * 0.35)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
function blob(g, x, y, rx, ry, col, a, blur = 0) { g.save(); if (blur) { g.shadowColor = rgba(col, a); g.shadowBlur = blur; } g.fillStyle = rgba(col, a); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
/** painterly strokes: short, slightly curved, semi-transparent dabs */
function strokes(g, R, x, y, w, h, cols, n, len, width, a = 0.5) {
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const px = x + R() * w, py = y + R() * h, ang = (R() - 0.5) * 0.5, l = len * (0.5 + R());
    g.strokeStyle = rgba(cols[(R() * cols.length) | 0], a * (0.4 + R() * 0.6)); g.lineWidth = width * (0.5 + R());
    g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + l / 2, py + (R() - 0.5) * width * 2, px + Math.cos(ang) * l, py + Math.sin(ang) * l); g.stroke();
  }
  g.restore();
}
function grainBake(g, R, w, h, a) { const n = (w * h) / 900; g.save(); for (let i = 0; i < n; i++) { g.fillStyle = R() > 0.5 ? `rgba(255,255,255,${a * R()})` : `rgba(0,0,0,${a * R()})`; g.fillRect(R() * w, R() * h, 1.6, 1.6); } g.restore(); }
function stars(g, R, w, h, n, col) { for (let i = 0; i < n; i++) { const s = R() ** 3 * 2.6 + 0.4; g.fillStyle = rgba(col, 0.25 + R() * 0.7); g.beginPath(); g.arc(R() * w, R() * h, s, 0, 7); g.fill(); } }
function hills(g, R, w, baseY, amp, col, steps = 5, top = null) {
  g.beginPath(); g.moveTo(0, baseY); let px = 0, py = baseY; const seg = w / steps;
  for (let i = 1; i <= steps; i++) { const nx = i * seg, ny = baseY - amp * (0.3 + R() * 0.7); g.bezierCurveTo(px + seg * 0.4, py, nx - seg * 0.5, ny, nx, ny); px = nx; py = ny; }
  g.lineTo(w, g.canvas.height); g.lineTo(0, g.canvas.height); g.closePath();
  g.fillStyle = top ? vgrad(g, g.canvas.height, [[Math.max(0, (baseY - amp) / g.canvas.height), top], [1, col]]) : col; g.fill();
}
/** onion dome + drum + body; used for palace skylines */
function dome(g, cx, by, w, h, col) {
  g.fillStyle = col; g.fillRect(cx - w / 2, by - h * 0.55, w, h * 0.55);
  g.beginPath(); g.moveTo(cx - w * 0.42, by - h * 0.55); g.bezierCurveTo(cx - w * 0.55, by - h * 0.95, cx - w * 0.05, by - h * 1.05, cx, by - h * 1.25);
  g.bezierCurveTo(cx + w * 0.05, by - h * 1.05, cx + w * 0.55, by - h * 0.95, cx + w * 0.42, by - h * 0.55); g.fill();
}
function minaret(g, cx, by, w, h, col) { g.fillStyle = col; g.fillRect(cx - w / 2, by - h, w, h); g.fillRect(cx - w * 0.8, by - h * 0.72, w * 1.6, w * 0.35); g.beginPath(); g.moveTo(cx - w * 0.55, by - h); g.lineTo(cx, by - h - w * 2.2); g.lineTo(cx + w * 0.55, by - h); g.fill(); }
/** pointed (Islamic) arch path */
function archPath(g, x, y, w, h) { g.moveTo(x, y + h); g.lineTo(x, y + w * 0.55); g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.12); g.quadraticCurveTo(x + w, y, x + w, y + w * 0.55); g.lineTo(x + w, y + h); }
function petal(g, x, y, r, ang, col, a) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = rgba(col, a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.5, -r * 0.45, r, -r * 0.2, r, 0); g.bezierCurveTo(r, r * 0.2, r * 0.5, r * 0.45, 0, 0); g.fill(); g.restore(); }
function flower(g, R, x, y, r, col, center) { const n = 5 + ((R() * 3) | 0), off = R() * 6; for (let i = 0; i < n; i++) petal(g, x, y, r, off + (i / n) * Math.PI * 2, col, 0.55 + R() * 0.3); blob(g, x, y, r * 0.18, r * 0.18, center, 0.9); }
function leaf(g, x, y, l, ang, col, a = 0.8) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = rgba(col, a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -l * 0.28, l, 0); g.quadraticCurveTo(l * 0.5, l * 0.28, 0, 0); g.fill(); g.restore(); }
function dhow(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x - s * 0.2, y + s * 0.28, x + s * 0.9, y + s * 0.02); g.lineTo(x + s * 1.15, y - s * 0.18); g.lineTo(x - s * 1.25, y - s * 0.12); g.closePath(); g.fill();
  g.fillRect(x - s * 0.05, y - s * 1.35, s * 0.035, s * 1.25);
  g.beginPath(); g.moveTo(x - s * 0.05, y - s * 1.45); g.quadraticCurveTo(x + s * 0.65, y - s * 0.9, x + s * 0.7, y - s * 0.22); g.lineTo(x - s * 0.6, y - s * 0.2); g.closePath(); g.fill();
}
function saduBand(g, x, y, w, h, cols) {
  g.fillStyle = cols[0]; g.fillRect(x, y, w, h); const s = h / 2;
  for (let i = 0; i * s < w + s; i++) {
    const cx = x + i * s; g.fillStyle = cols[1 + (i % 2)];
    g.beginPath(); g.moveTo(cx, y + h * 0.15); g.lineTo(cx + s / 2, y + h / 2); g.lineTo(cx, y + h * 0.85); g.lineTo(cx - s / 2, y + h / 2); g.closePath(); g.fill();
    g.fillStyle = cols[0]; g.fillRect(cx - s * 0.08, y + h / 2 - s * 0.08, s * 0.16, s * 0.16);
  }
  g.fillStyle = cols[3] || cols[1]; g.fillRect(x, y, w, h * 0.06); g.fillRect(x, y + h * 0.94, w, h * 0.06);
}

/* ------------------------------------------------------------------ worlds */
const WORLDS = {
  /* ليلة ملكية — palace skyline under a vast moon, gold-lit arches, rising gold dust */
  epic(P, PW, PH, R) {
    const u = Math.min(PW, PH), hz = PH * 0.62;
    const [s, g] = layer(PW, PH);
    g.fillStyle = vgrad(g, PH, [[0, P.sky1], [0.55, P.sky2], [1, P.sky3]]); g.fillRect(0, 0, PW, PH);
    stars(g, R, PW, hz, 520, '#ffffff'); const mx = PW * 0.5, my = PH * 0.3;
    glow(g, mx, my, u * 0.75, P.light, 0.42); blob(g, mx, my, u * 0.11, u * 0.11, mixHex(P.light, '#ffffff', 0.6), 1, u * 0.08);
    for (let i = 0; i < 9; i++) blob(g, R() * PW, hz - R() * PH * 0.25, u * (0.2 + R() * 0.3), u * 0.03, P.sky2, 0.18, u * 0.05);
    grainBake(g, R, PW, PH, 0.05);
    const [f, fg] = layer(PW, PH), far = mixHex(P.deep, P.sky2, 0.45);
    fg.fillStyle = far; fg.fillRect(0, hz, PW, PH);
    for (let i = 0; i < 7; i++) { const x = PW * (0.12 + i * 0.13) + (R() - 0.5) * u * 0.05, w = u * (0.06 + R() * 0.05); fg.fillStyle = far; fg.fillRect(x - w, hz - u * 0.12, w * 2, u * 0.12); dome(fg, x, hz - u * 0.12, w * 1.4, u * (0.1 + R() * 0.06), far); }
    dome(fg, PW / 2, hz - u * 0.16, u * 0.26, u * 0.2, far); fg.fillRect(PW / 2 - u * 0.2, hz - u * 0.16, u * 0.4, u * 0.16);
    minaret(fg, PW / 2 - u * 0.32, hz, u * 0.028, u * 0.42, far); minaret(fg, PW / 2 + u * 0.32, hz, u * 0.028, u * 0.42, far);
    for (let i = 0; i < 60; i++) { fg.fillStyle = rgba(P.accent, 0.35 + R() * 0.5); fg.fillRect(PW * 0.1 + R() * PW * 0.8, hz - R() * u * 0.1, u * 0.004, u * 0.008); }
    glow(fg, PW / 2, hz, u * 0.6, P.accent, 0.18);
    const [m, mg] = layer(PW, PH), floor = mixHex(P.deep, '#000000', 0.25);
    mg.fillStyle = vgrad(mg, PH, [[0, 'rgba(0,0,0,0)'], [0.74, 'rgba(0,0,0,0)'], [0.76, rgba(floor, 0.9)], [1, floor]]); mg.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 26; i++) { mg.strokeStyle = rgba(P.accent, 0.05 + R() * 0.08); mg.lineWidth = 1 + R() * 2; const y = PH * (0.77 + R() * 0.2); mg.beginPath(); mg.moveTo(PW * 0.3 + R() * PW * 0.2, y); mg.lineTo(PW * 0.5 + R() * PW * 0.2, y); mg.stroke(); }
    const [n, ng] = layer(PW, PH), col = mixHex(P.deep, '#000000', 0.45), aw = PW * 0.82, ax = (PW - aw) / 2, ay = PH * 0.16;
    ng.fillStyle = col; ng.beginPath(); ng.rect(0, 0, PW, PH); archPath(ng, ax, ay, aw, PH); ng.fill('evenodd');
    ng.strokeStyle = rgba(P.accent, 0.8); ng.lineWidth = u * 0.006; ng.beginPath(); archPath(ng, ax + u * 0.02, ay + u * 0.02, aw - u * 0.04, PH); ng.stroke();
    ng.strokeStyle = rgba(P.accent, 0.3); ng.lineWidth = u * 0.002; ng.beginPath(); archPath(ng, ax + u * 0.045, ay + u * 0.05, aw - u * 0.09, PH); ng.stroke();
    return { layers: [[s, 0.12], [f, 0.32], [m, 0.55], [n, 1]], light: [0.5, 0.3], particles: { kind: 'dust', n: 70, col: P.accent } };
  },

  /* ريفييرا — impasto coast at golden hour: cobalt sea, terracotta town, bougainvillea */
  riviera(P, PW, PH, R) {
    const u = Math.min(PW, PH), hz = PH * 0.56;
    const [s, g] = layer(PW, PH);
    g.fillStyle = vgrad(g, PH, [[0, P.sky1], [0.45, P.sky2], [0.6, P.sky3], [1, P.sky3]]); g.fillRect(0, 0, PW, PH);
    glow(g, PW * 0.68, PH * 0.26, u * 0.6, P.light, 0.55);
    for (let i = 0; i < 6; i++) { const cx = R() * PW, cy = PH * (0.1 + R() * 0.32); for (let k = 0; k < 7; k++) blob(g, cx + (R() - 0.5) * u * 0.35, cy + (R() - 0.5) * u * 0.06, u * (0.06 + R() * 0.08), u * (0.03 + R() * 0.03), k % 3 ? '#ffffff' : P.light, 0.55, u * 0.01); }
    strokes(g, R, 0, 0, PW, hz, [P.sky1, P.sky2, '#ffffff', P.light], 900, u * 0.05, u * 0.012, 0.32);
    const [f, fg] = layer(PW, PH);
    hills(fg, R, PW * 0.55, hz + u * 0.005, u * 0.06, mixHex(P.deep, P.sky3, 0.5), 4);
    fg.fillStyle = vgrad(fg, PH, [[hz / PH, P.deep], [1, mixHex(P.deep, '#000000', 0.2)]]); fg.fillRect(0, hz, PW, PH - hz);
    strokes(fg, R, 0, hz, PW, PH - hz, [P.deep, mixHex(P.deep, '#ffffff', 0.25), mixHex(P.deep, '#000000', 0.25)], 1600, u * 0.06, u * 0.008, 0.6);
    for (let i = 0; i < 260; i++) { const y = hz + (R() ** 1.6) * (PH - hz) * 0.5, x = PW * 0.5 + (R() - 0.5) * u * (0.25 + (y - hz) / PH); fg.fillStyle = rgba(P.light, 0.35 + R() * 0.5); fg.fillRect(x, y, u * (0.01 + R() * 0.03), u * 0.003); }
    const [m, mg] = layer(PW, PH), cliffX = PW * 0.58;
    mg.fillStyle = mixHex(P.accent, '#5a3a2a', 0.55); mg.beginPath(); mg.moveTo(cliffX, PH); mg.bezierCurveTo(cliffX + u * 0.05, hz, PW * 0.78, PH * 0.38, PW, PH * 0.3); mg.lineTo(PW, PH); mg.fill();
    const houses = ['#f4e3c8', P.accent, '#e9b872', '#f2c4b3', '#fff4e2', '#d98b62', '#efd2a2'];
    for (let row = 0; row < 9; row++) for (let i = 0; i < 6; i++) {
      const t = row / 9, x = cliffX + u * 0.04 + i * u * 0.075 + t * u * 0.12 + R() * u * 0.02, y = PH * (0.88 - t * 0.48) - R() * u * 0.02;
      if (x > PW + u * 0.05 || R() < 0.15) continue; const w = u * (0.05 + R() * 0.04), h = u * (0.05 + R() * 0.05), col = houses[(R() * houses.length) | 0];
      mg.fillStyle = col; mg.fillRect(x, y - h, w, h); strokes(mg, R, x, y - h, w, h, [col, mixHex(col, '#ffffff', 0.3), mixHex(col, '#000000', 0.15)], 14, w * 0.4, u * 0.006, 0.6);
      mg.fillStyle = rgba(mixHex(col, '#000000', 0.55), 0.85); for (let k = 0; k < 2; k++) mg.fillRect(x + w * (0.2 + k * 0.4), y - h * 0.65, w * 0.16, h * 0.22);
      mg.fillStyle = rgba('#000000', 0.18); mg.fillRect(x + w * 0.85, y - h, w * 0.15, h);
    }
    const [n, ng] = layer(PW, PH);
    for (let i = 0; i < 2; i++) { const left = i === 0, bx = left ? -u * 0.02 : PW + u * 0.02, by = left ? PH * 0.05 : PH * 0.92;
      for (let k = 0; k < 90; k++) { const x = bx + (left ? 1 : -1) * R() ** 1.5 * u * 0.42, y = by + (R() - (left ? 0.1 : 0.9)) * u * 0.42; leaf(ng, x, y, u * (0.04 + R() * 0.035), R() * 7, R() > 0.5 ? '#2f5d3a' : '#467a4c', 0.85); }
      for (let k = 0; k < 70; k++) { const x = bx + (left ? 1 : -1) * R() ** 1.4 * u * 0.38, y = by + (R() - (left ? 0.1 : 0.9)) * u * 0.38; flower(ng, R, x, y, u * (0.012 + R() * 0.012), R() > 0.3 ? '#e0569a' : '#f58fbf', '#fff1c1'); }
    }
    return { layers: [[s, 0.12], [f, 0.3], [m, 0.6], [n, 1.05]], light: [0.68, 0.26], particles: { kind: 'glint', n: 40, col: P.light } };
  },

  /* ليالي الصحراء — layered dunes at blue hour, a low sun, sand drifting on the wind */
  desert(P, PW, PH, R) {
    const u = Math.min(PW, PH);
    const [s, g] = layer(PW, PH);
    g.fillStyle = vgrad(g, PH, [[0, P.sky1], [0.42, P.sky2], [0.62, P.sky3], [1, P.sky3]]); g.fillRect(0, 0, PW, PH);
    stars(g, R, PW, PH * 0.35, 240, '#ffffff');
    glow(g, PW * 0.72, PH * 0.6, u * 0.9, P.light, 0.5); blob(g, PW * 0.72, PH * 0.6, u * 0.08, u * 0.08, mixHex(P.light, '#ffffff', 0.5), 1, u * 0.05);
    for (let i = 0; i < 7; i++) blob(g, R() * PW, PH * (0.4 + R() * 0.15), u * (0.3 + R() * 0.3), u * 0.012, P.light, 0.22, u * 0.02);
    const [f, fg] = layer(PW, PH);
    hills(fg, R, PW, PH * 0.62, u * 0.1, mixHex(P.sky3, P.deep, 0.35), 4, mixHex(P.light, P.sky3, 0.4));
    hills(fg, R, PW, PH * 0.7, u * 0.1, mixHex(P.sky3, P.deep, 0.55), 3, mixHex(P.accent, P.sky3, 0.5));
    const [m, mg] = layer(PW, PH);
    hills(mg, R, PW, PH * 0.8, u * 0.14, mixHex(P.deep, P.accent, 0.25), 3, mixHex(P.accent, P.light, 0.35));
    strokes(mg, R, 0, PH * 0.72, PW, PH * 0.28, [P.accent, P.light, P.deep], 500, u * 0.08, u * 0.003, 0.18);
    for (let i = 0; i < 5; i++) { const x = PW * (0.58 + i * 0.03), y = PH * 0.705 - i * u * 0.003; mg.fillStyle = mixHex(P.deep, '#000', 0.4); mg.beginPath(); mg.ellipse(x, y, u * 0.012, u * 0.006, 0, 0, 7); mg.fill(); mg.fillRect(x - u * 0.008, y, u * 0.002, u * 0.012); mg.fillRect(x + u * 0.006, y, u * 0.002, u * 0.012); mg.fillRect(x + u * 0.01, y - u * 0.012, u * 0.003, u * 0.012); }
    const [n, ng] = layer(PW, PH);
    hills(ng, R, PW, PH * 0.93, u * 0.12, mixHex(P.deep, '#000000', 0.35), 2, mixHex(P.deep, P.accent, 0.2));
    return { layers: [[s, 0.1], [f, 0.3], [m, 0.6], [n, 1.1]], light: [0.72, 0.6], particles: { kind: 'sand', n: 120, col: P.light } };
  },

  /* حديقة الحلم — watercolour blossoms framing a milky sky; petals and bokeh drifting */
  garden(P, PW, PH, R) {
    const u = Math.min(PW, PH);
    const [s, g] = layer(PW, PH);
    g.fillStyle = vgrad(g, PH, [[0, P.sky1], [0.6, P.sky2], [1, P.sky3]]); g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 26; i++) blob(g, R() * PW, R() * PH, u * (0.12 + R() * 0.2), u * (0.1 + R() * 0.16), [P.accent, P.light, P.sky3, '#ffffff'][i % 4], 0.12, u * 0.08);
    grainBake(g, R, PW, PH, 0.04);
    const cols = [P.accent, mixHex(P.accent, '#ffffff', 0.45), '#ffffff', mixHex(P.accent, P.light, 0.5)], leafC = [P.deep, mixHex(P.deep, '#ffffff', 0.3)];
    const cluster = (cg, cx, cy, spread, size, count, blur) => {
      cg.save(); if (blur) cg.globalAlpha = 0.5;
      for (let k = 0; k < count * 0.8; k++) leaf(cg, cx + (R() - 0.5) * spread * 1.3, cy + (R() - 0.5) * spread * 1.3, size * (1.2 + R()), R() * 7, leafC[k % 2], 0.55);
      for (let k = 0; k < count; k++) flower(cg, R, cx + (R() - 0.5) * spread, cy + (R() - 0.5) * spread, size * (0.6 + R() * 0.7), cols[(R() * cols.length) | 0], mixHex(P.light, '#c99a4a', 0.4));
      cg.restore();
    };
    const [f, fg] = layer(PW, PH);
    cluster(fg, PW * 0.85, PH * 0.2, u * 0.25, u * 0.03, 26, 2); cluster(fg, PW * 0.14, PH * 0.82, u * 0.25, u * 0.03, 26, 2);
    const [m, mg] = layer(PW, PH);
    cluster(mg, PW * 0.08, PH * 0.12, u * 0.36, u * 0.05, 34, 0); cluster(mg, PW * 0.94, PH * 0.9, u * 0.36, u * 0.05, 34, 0);
    cluster(mg, PW * 0.96, PH * 0.45, u * 0.16, u * 0.035, 12, 0);
    const [n, ng] = layer(PW, PH);
    cluster(ng, -u * 0.02, PH * 0.42, u * 0.2, u * 0.09, 8, u * 0.012); cluster(ng, PW + u * 0.03, PH * 0.12, u * 0.2, u * 0.09, 8, u * 0.012);
    return { layers: [[s, 0.1], [f, 0.35], [m, 0.65], [n, 1.15]], light: [0.25, 0.15], particles: { kind: 'petal', n: 34, col: P.accent } };
  },

  /* أسود وذهب — art-deco stage: sunburst lines, spotlights, polished floor */
  noir(P, PW, PH, R) {
    const u = Math.min(PW, PH), cx = PW / 2, cy = PH * 0.46;
    const [s, g] = layer(PW, PH);
    g.fillStyle = vgrad(g, PH, [[0, P.sky1], [0.6, P.sky2], [1, P.sky3]]); g.fillRect(0, 0, PW, PH);
    glow(g, cx, cy, u * 0.8, P.light, 0.16); grainBake(g, R, PW, PH, 0.06);
    const [f, fg] = layer(PW, PH);
    fg.strokeStyle = rgba(P.accent, 0.22); fg.lineWidth = u * 0.0018;
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; fg.beginPath(); fg.moveTo(cx + Math.cos(a) * u * 0.3, cy + Math.sin(a) * u * 0.3); fg.lineTo(cx + Math.cos(a) * u * 1.4, cy + Math.sin(a) * u * 1.4); fg.stroke(); }
    const [m, mg] = layer(PW, PH);
    for (let i = 0; i < 4; i++) { mg.strokeStyle = rgba(P.accent, 0.75 - i * 0.15); mg.lineWidth = u * (0.005 - i * 0.001); mg.beginPath(); const w = u * (0.62 + i * 0.12), h = PH; archPath(mg, cx - w / 2, cy - u * (0.42 + i * 0.07), w, h); mg.stroke(); }
    mg.fillStyle = vgrad(mg, PH, [[0.8, 'rgba(0,0,0,0)'], [0.82, rgba(P.deep, 0.95)], [1, P.deep]]); mg.fillRect(0, 0, PW, PH);
    mg.strokeStyle = rgba(P.accent, 0.5); mg.lineWidth = u * 0.002; mg.beginPath(); mg.moveTo(0, PH * 0.82); mg.lineTo(PW, PH * 0.82); mg.stroke();
    for (let i = 0; i < 9; i++) { mg.strokeStyle = rgba(P.accent, 0.08); mg.beginPath(); mg.moveTo(cx, PH * 0.82); mg.lineTo(cx + (i - 4) * u * 0.35, PH); mg.stroke(); }
    const [n, ng] = layer(PW, PH);
    for (const side of [-1, 1]) { const x = cx + side * PW * 0.3, gr = ng.createLinearGradient(x, 0, cx, PH * 0.8); gr.addColorStop(0, rgba(P.light, 0.22)); gr.addColorStop(1, rgba(P.light, 0)); ng.fillStyle = gr; ng.beginPath(); ng.moveTo(x - u * 0.02, 0); ng.lineTo(x + u * 0.02, 0); ng.lineTo(cx + side * u * 0.3, PH * 0.85); ng.lineTo(cx - side * u * 0.05, PH * 0.85); ng.fill(); }
    return { layers: [[s, 0.08], [f, 0.25], [m, 0.5], [n, 0.8]], light: [0.5, 0.46], particles: { kind: 'dust', n: 50, col: P.light } };
  },

  /* تراث الخليج — dhows on a burning gulf sunset, a mud-wall window, sadu ribbons */
  heritage(P, PW, PH, R) {
    const u = Math.min(PW, PH), hz = PH * 0.6;
    const [s, g] = layer(PW, PH);
    g.fillStyle = vgrad(g, PH, [[0, P.sky1], [0.4, P.sky2], [0.6, P.sky3], [1, P.sky3]]); g.fillRect(0, 0, PW, PH);
    glow(g, PW * 0.7, hz - u * 0.03, u * 0.8, P.light, 0.55); blob(g, PW * 0.7, hz - u * 0.03, u * 0.09, u * 0.09, mixHex(P.light, '#ffffff', 0.5), 1, u * 0.06);
    for (let i = 0; i < 10; i++) blob(g, R() * PW, PH * (0.18 + R() * 0.35), u * (0.2 + R() * 0.3), u * (0.012 + R() * 0.01), i % 2 ? P.light : P.sky2, 0.3, u * 0.02);
    strokes(g, R, 0, 0, PW, hz, [P.sky2, P.sky3, P.light], 500, u * 0.06, u * 0.01, 0.2);
    const [f, fg] = layer(PW, PH), sea = mixHex(P.deep, P.sky3, 0.25);
    fg.fillStyle = vgrad(fg, PH, [[hz / PH, sea], [1, mixHex(P.deep, '#000', 0.3)]]); fg.fillRect(0, hz, PW, PH - hz);
    for (let i = 0; i < 300; i++) { const y = hz + (R() ** 1.8) * (PH - hz) * 0.6, x = PW * 0.7 + (R() - 0.5) * u * (0.12 + (y - hz) / PH * 1.2); fg.fillStyle = rgba(P.light, 0.3 + R() * 0.6); fg.fillRect(x, y, u * (0.01 + R() * 0.04), u * 0.0025); }
    const boat = mixHex(P.deep, '#000', 0.5); dhow(fg, PW * 0.3, hz + u * 0.012, u * 0.05, boat); dhow(fg, PW * 0.76, hz + u * 0.008, u * 0.035, boat);
    const [m, mg] = layer(PW, PH); dhow(mg, PW * 0.6, hz + u * 0.07, u * 0.11, mixHex(P.deep, '#000', 0.6));
    const [n, ng] = layer(PW, PH), wall = mixHex(P.accent, '#5b3b24', 0.6), ww = PW * 0.84, wx = (PW - ww) / 2;
    ng.fillStyle = wall; ng.beginPath(); ng.rect(0, 0, PW, PH); archPath(ng, wx, PH * 0.14, ww, PH * 0.7); ng.fill('evenodd');
    strokes(ng, R, 0, 0, PW, PH, [wall, mixHex(wall, '#ffffff', 0.15), mixHex(wall, '#000', 0.15)], 1400, u * 0.04, u * 0.01, 0.35);
    ng.fillStyle = wall; ng.fillRect(0, PH * 0.84, PW, PH * 0.16);
    saduBand(ng, 0, PH * 0.86, PW, u * 0.07, ['#7a1d1d', '#f3e6c8', '#1d1a17', P.accent]);
    return { layers: [[s, 0.1], [f, 0.32], [m, 0.62], [n, 1]], light: [0.7, 0.58], particles: { kind: 'glint', n: 30, col: P.light } };
  },
};
export const WORLD_IDS = Object.keys(WORLDS);

/** build (and cache) a world for the given size */
const cache = new Map();
export function buildWorld(world, P, W, H, seed = 0) {
  const key = `${world}|${JSON.stringify(P)}|${W}x${H}|${seed}`;
  if (cache.has(key)) return cache.get(key);
  const PW = Math.round(W * OS), PH = Math.round(H * OS), R = rng(hash(key));
  const out = (WORLDS[world] || WORLDS.epic)(P, PW, PH, R);
  const pr = rng(hash(key + 'p'));
  out.dots = Array.from({ length: out.particles.n }, () => ({ x: pr(), y: pr(), s: pr(), v: pr(), ph: pr() * 6.28 }));
  out.PW = PW; out.PH = PH;
  if (cache.size > 24) cache.delete(cache.keys().next().value);
  cache.set(key, out);
  return out;
}

/** animated atmosphere, drawn in frame space with a little parallax */
export function drawParticles(ctx, w, t, W, H, cam) {
  const { kind, col } = w.particles, u = Math.min(W, H);
  ctx.save();
  for (const d of w.dots) {
    let x, y, r, a;
    if (kind === 'dust') { y = ((d.y - t * (0.012 + d.v * 0.02)) % 1 + 1) % 1; x = d.x + Math.sin(t * 0.6 + d.ph) * 0.01; r = u * (0.0012 + d.s * 0.003); a = (0.25 + 0.6 * Math.abs(Math.sin(t * (0.8 + d.v) + d.ph))) * Math.sin(y * Math.PI); }
    else if (kind === 'sand') { x = ((d.x + t * (0.02 + d.v * 0.05)) % 1 + 1) % 1; y = 0.55 + d.y * 0.45 + Math.sin(t + d.ph) * 0.01; r = u * (0.0008 + d.s * 0.0016); a = 0.18 + d.s * 0.4; }
    else if (kind === 'petal') { y = ((d.y + t * (0.02 + d.v * 0.03)) % 1.1) - 0.05; x = d.x + Math.sin(t * 0.7 + d.ph) * 0.04; r = u * (0.006 + d.s * 0.01); a = 0.55; }
    else { x = 0.2 + d.x * 0.7; y = 0.58 + d.y * 0.35; r = u * (0.001 + d.s * 0.003); a = Math.max(0, Math.sin(t * (1.5 + d.v * 2) + d.ph)) ** 6; }
    const px = (x - cam[0] * (0.4 + d.s)) * W, py = (y - cam[1] * (0.4 + d.s)) * H;
    if (kind === 'petal') { petal(ctx, px, py, r, t * (0.6 + d.v) + d.ph, col, a); continue; }
    ctx.fillStyle = rgba(col, a); ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    if (d.s > 0.8) { ctx.fillStyle = rgba(col, a * 0.15); ctx.beginPath(); ctx.arc(px, py, r * 4, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
