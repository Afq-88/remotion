// Deterministic frame renderer: frame(t) is a pure function of the film and time.
// The studio preview, the guest player and the MP4 exporter all call this same code, so what you see is what you export.
import { FORMATS, GRADES, STOCKS, TYPESETS, CAMERAS } from './looks.js';
import { buildWorld, drawParticles } from './plates.js';
import { sceneLines } from './script.js';
import { E, clamp, lerp, inv, rgba, mixHex, canvas, rng, hash } from './util.js';
import { GENRES } from './genres.js';

export const TR_LEN = { dissolve: 0.9, dip: 1.3, flash: 0.8, wipe: 1, cut: 0 };
export const FADE_IN = 1.1, FADE_OUT = 1.4;

export function timeline(film) {
  let t = 0; const out = film.scenes.map((s) => { const r = { s, start: t, end: t + s.dur }; t += s.dur; return r; });
  return { items: out, total: t };
}
export function palette(film) { return { ...GENRES[film.genre]?.palette, ...(film.look?.palette || {}) }; }

/** which scenes are on screen at t, with transition weights */
function sceneAt(tl, t) {
  const { items } = tl;
  for (let i = 0; i < items.length; i++) {
    const it = items[i], nx = items[i + 1];
    if (nx) {
      const tr = nx.s.tr || 'dissolve', L = TR_LEN[tr] ?? 0.9, a = nx.start - L / 2, b = nx.start + L / 2;
      if (L && t >= a && t < b) return { A: it, B: nx, m: (t - a) / L, tr };
    }
    if (t < it.end || !nx) return { A: it };
  }
  return { A: items[items.length - 1] };
}

export function fontStr([fam, wt = 400, st = 'normal'], px) { return `${st} ${wt} ${Math.round(px)}px "${fam}"`; }
/** load every face this film uses (canvas text does not wait for fonts by itself) */
export async function ensureFonts(film) {
  const T = TYPESETS[film.look?.typeset] || TYPESETS.classic, faces = [T.namesAr, T.namesEn, T.textAr, T.textEn, T.label];
  if (!document.fonts?.load) return;
  await Promise.all(faces.flatMap((f) => [document.fonts.load(fontStr(f, 40), 'سارة أحمد'), document.fonts.load(fontStr(f, 40), 'Sara 2026')]).map((p) => p.catch(() => {})));
}

const noiseTiles = [];
function noise(i) {
  if (!noiseTiles.length) for (let k = 0; k < 4; k++) { const c = canvas(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256), R = rng(k + 7); for (let p = 0; p < d.data.length; p += 4) { const v = 128 + (R() - 0.5) * 255; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = 255; } g.putImageData(d, 0, 0); noiseTiles.push(c); }
  return noiseTiles[i % 4];
}

export function createRenderer(out, opts = {}) {
  const ctx = out.getContext('2d');
  let W = 0, H = 0, A, B, F, S, film, tl, P, T, G, ST, world, lineCache = new Map();

  function size(w, h) {
    if (w === W && h === H) return; W = w; H = h; out.width = w; out.height = h;
    A = canvas(w, h); B = canvas(w, h); F = canvas(w, h); S = canvas(w, h); lineCache.clear(); world = null;
  }
  function setFilm(f, scale = opts.scale || 1) {
    film = f; tl = timeline(f); P = palette(f); T = TYPESETS[f.look?.typeset] || TYPESETS.classic;
    G = GRADES[f.look?.grade] || GRADES.clean; ST = STOCKS[f.look?.stock] || STOCKS.digital;
    const fm = FORMATS[f.format] || FORMATS['9:16']; size(Math.round(fm.w * scale), Math.round(fm.h * scale));
    world = buildWorld(GENRES[f.genre]?.world || 'epic', P, W, H, f.seed || 0);
    if (lineCache.size > 300) lineCache.clear();
  }

  /* ------------------------------------------------ layout */
  const bars = () => { const lb = film.look?.letterbox || 'off'; if (lb === 'thin') return H * 0.035; if (lb === 'cinema') return W / H > 1.2 ? Math.max(0, (H - W / 2.39) / 2) : H * 0.075; return 0; };
  function roleStyle(l, u) {
    const ar = l.lang === 'ar', gold = P.gold || P.accent;
    switch (l.role) {
      case 'names': return { font: ar ? T.namesAr : T.namesEn, px: (ar ? 21 : 16) * u, fill: 'gold', gap: 0.1 };
      case 'namesEn2': return { font: T.namesEn, px: 6 * u, fill: P.ink2, gap: 0.1 };
      case 'amp': return { font: ['Playfair Display', 400, 'italic'], px: 10 * u, fill: 'gold', gap: 0, ...(l.text === 'و' && { font: T.textAr, px: 8 * u }) };
      case 'big': return { font: T.label, px: 26 * u, fill: 'gold', gap: 0.05 };
      case 'hosts': return { font: ar ? T.textAr : T.textEn, px: (ar ? 6.6 : 6) * u, fill: P.ink, gap: 0.35, wrap: 0.84 };
      case 'text': return { font: ar ? T.textAr : T.textEn, px: (ar ? 5.2 : 4.8) * u, fill: P.ink, gap: 0.35, wrap: 0.84 };
      case 'verse': return { font: ar ? T.textAr : T.textEn, px: (ar ? 5.4 : 5) * u, fill: P.ink, gap: 0.55, wrap: 0.78, lh: 1.75 };
      case 'sub': return { font: ar ? T.textAr : T.textEn, px: 4 * u, fill: P.ink2, gap: 0.3 };
      case 'echo': return { font: T.textEn, px: 3 * u, fill: P.ink2, gap: 0.3, wrap: 0.84, alpha: 0.85 };
      case 'small': return { font: ar ? T.textAr : T.label, px: (ar ? 3.1 : 2.6) * u, fill: P.ink2, gap: 0.3, wrap: 0.84, spacing: ar ? 0 : 0.12 };
      case 'label': return { font: ar ? T.textAr : T.label, px: (ar ? 3.6 : 2.7) * u, fill: P.ink2, gap: 0.45, spacing: ar ? 0 : 0.32, upper: !ar };
      case 'rule': return { h: 3.2 * u, gap: 0.4 };
      case 'pin': return { h: 6 * u, gap: 0.2 };
      default: return { font: T.textAr, px: 4 * u, fill: P.ink };
    }
  }
  function wrapText(g, text, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  /** pre-rendered line bitmap (text + legibility shadow), cached */
  function lineBitmap(text, st, ar, px) {
    const G0 = P.gold || P.accent, key = `${text}|${st.font}|${px}|${st.fill}|${st.spacing}|${G0}|${P.shadow}`;
    let c = lineCache.get(key); if (c) return c;
    const m = S.getContext('2d'); m.font = fontStr(st.font, px); if ('letterSpacing' in m) m.letterSpacing = st.spacing ? `${st.spacing}em` : '0px';
    const tw = m.measureText(text).width, pad = px * 0.6; c = canvas(tw + pad * 2, px * 2 + pad);
    const g = c.getContext('2d'); g.font = m.font; if ('letterSpacing' in g) g.letterSpacing = m.letterSpacing; g.direction = ar ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = c.width / 2, cy = c.height / 2;
    g.shadowColor = rgba(P.shadow || '#000000', st.fill === 'gold' ? 0.55 : 0.45); g.shadowBlur = px * 0.35; g.shadowOffsetY = px * 0.04;
    if (st.fill === 'gold') { const gr = g.createLinearGradient(0, cy - px * 0.6, 0, cy + px * 0.6); gr.addColorStop(0, mixHex(G0, '#ffffff', 0.55)); gr.addColorStop(0.45, G0); gr.addColorStop(0.62, mixHex(G0, '#000000', 0.28)); gr.addColorStop(1, mixHex(G0, '#ffffff', 0.3)); g.fillStyle = gr; }
    else g.fillStyle = st.fill;
    g.fillText(text, cx, cy);
    c.tw = tw; lineCache.set(key, c); return c;
  }
  /** turn scene lines into positioned rows (auto-fitting to the safe area) */
  function layout(scene) {
    const u = Math.min(W, H) / 100, lines = sceneLines(film, scene), m = S.getContext('2d');
    const build = (k) => {
      const rows = [];
      for (const l of lines) {
        const st = roleStyle(l, u * k);
        if (l.role === 'rule' || l.role === 'pin') { rows.push({ l, st, h: st.h }); continue; }
        let px = st.px; m.font = fontStr(st.font, px); if ('letterSpacing' in m) m.letterSpacing = st.spacing ? `${st.spacing}em` : '0px';
        const text = st.upper ? l.text.toUpperCase() : l.text, maxW = W * (st.wrap || 0.86);
        let parts = st.wrap ? wrapText(m, text, maxW) : [text];
        if (!st.wrap) { const w = m.measureText(text).width; if (w > maxW) px *= maxW / w; }
        parts.forEach((p, j) => rows.push({ l, st, text: p, px, h: px * (st.lh || 1.3), sub: j }));
      }
      const total = rows.reduce((s, r, i) => s + r.h + (i ? r.st.gap * u * 10 * k * 0.5 : 0), 0);
      return { rows, total };
    };
    const avail = H - bars() * 2 - H * 0.16; let k = 1, L = build(1);
    if (L.total > avail) { k = avail / L.total; L = build(k); }
    const cy = H * (GENRES[film.genre]?.copyY ?? 0.5), top = bars() + H * 0.08; let y = Math.max(top, Math.min(H - top - L.total, cy - L.total / 2));
    L.rows.forEach((r, i) => { if (i) y += r.st.gap * u * 10 * k * 0.5; r.y = y + r.h / 2; y += r.h; });
    L.rows.fit = k; return L.rows;
  }

  /* ------------------------------------------------ camera */
  // each kind of shot has its own framing ("angle") inside the world, so the film cuts between real set-ups
  const ANGLE = { open: [0, 0, 0], verse: [0.04, -0.08, 0.16], names: [0, 0.01, 0.03], date: [-0.04, -0.09, 0.2], venue: [0.02, -0.1, 0.24], end: [0, 0.02, 0] };
  function cam(scene, p) {
    const c = CAMERAS[scene.cam] || CAMERAS.push, e = E.inOutSine(clamp(p, -0.2, 1.2) * 0.85 + 0.075), a = scene.angle || ANGLE[scene.kind] || [0, 0, 0];
    return [lerp(c.from[0], c.to[0], e) + a[0], lerp(c.from[1], c.to[1], e) + a[1], lerp(c.from[2], c.to[2], e) + a[2]];
  }

  /* ------------------------------------------------ one shot */
  function drawShot(g, item, t) {
    const scene = item.s, lt = t - item.start, p = lt / scene.dur, c = cam(scene, p), { PW, PH } = world;
    g.save(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = P.sky3 || '#000'; g.fillRect(0, 0, W, H);
    for (const [lc, depth] of world.layers) {
      const s = 1 + c[2] * depth, dw = PW * s, dh = PH * s, mx = (dw - W) / 2, my = (dh - H) / 2; // clamp so no edge is ever revealed
      g.drawImage(lc, (W - dw) / 2 + clamp(c[0] * depth * W, -mx, mx), (H - dh) / 2 + clamp(c[1] * depth * H, -my, my), dw, dh);
    }
    drawParticles(g, world, t, W, H, c);
    // legibility scrim: a soft pool of shadow behind the copy, strength set by the world
    const scrim = GENRES[film.genre]?.scrim ?? 0.3;
    if (scrim) { const sy = H * (GENRES[film.genre]?.copyY ?? 0.5), gr = g.createRadialGradient(W / 2, sy, 0, W / 2, sy, Math.max(W, H) * 0.55); gr.addColorStop(0, rgba(P.shadow || '#000', scrim)); gr.addColorStop(1, rgba(P.shadow || '#000', 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    drawCopy(g, scene, lt, c);
    g.restore();
  }

  function drawCopy(g, scene, lt, c) {
    const rows = layout(scene), u = Math.min(W, H) / 100, fx = scene.fx || 'rise', isNames = scene.kind === 'names';
    const ox = -c[0] * W * 0.12, oy = -c[1] * H * 0.12; // copy floats against the camera → depth
    let idx = -1, last = null;
    rows.forEach((r) => {
      if (r.l !== last) { idx++; last = r.l; }
      const delay = (isNames ? 0.55 : 0.4) + idx * (isNames ? 0.5 : 0.24) + (r.sub || 0) * 0.12, dur = isNames ? 1.6 : 1.15;
      const k = clamp((lt - delay) / dur); if (k <= 0) return;
      const x = W / 2 + ox, y = r.y + oy, ar = r.l.lang === 'ar';
      if (r.l.role === 'rule') return drawRule(g, x, y, u * 18 * E.outCubic(k), u, k);
      if (r.l.role === 'pin') return drawPin(g, x, y, u * 4.6, E.outCubic(k));
      const bm = lineBitmap(r.text, r.st, ar, r.px), alpha = (r.st.alpha || 1);
      const mode = fx === 'track' && ar ? 'rise' : fx === 'mask' && !['names', 'big', 'hosts', 'verse', 'text'].includes(r.l.role) ? 'rise' : fx;
      g.save();
      if (mode === 'mask') {
        const e = E.inOutCubic(k), sg = S.getContext('2d'); S.width = bm.width; S.height = bm.height; sg.drawImage(bm, 0, 0);
        const gr = ar ? sg.createLinearGradient(bm.width, 0, 0, 0) : sg.createLinearGradient(0, 0, bm.width, 0), soft = 0.18, pos = e * (1 + soft);
        gr.addColorStop(clamp(pos - soft), 'rgba(0,0,0,1)'); gr.addColorStop(clamp(pos), 'rgba(0,0,0,0)');
        sg.globalCompositeOperation = 'destination-in'; sg.fillStyle = gr; sg.fillRect(0, 0, bm.width, bm.height); sg.globalCompositeOperation = 'source-over';
        g.globalAlpha = alpha * clamp(k * 4); g.drawImage(S, x - bm.width / 2, y - bm.height / 2);
      } else if (mode === 'track' && !ar) {
        const e = E.outExpo(k); g.globalAlpha = alpha * E.outCubic(k); g.font = fontStr(r.st.font, r.px); g.textAlign = 'center'; g.textBaseline = 'middle';
        if ('letterSpacing' in g) g.letterSpacing = `${(r.st.spacing || 0) + (1 - e) * 0.45}em`;
        g.shadowColor = rgba(P.shadow || '#000', 0.45); g.shadowBlur = r.px * 0.35; g.fillStyle = r.st.fill === 'gold' ? (P.gold || P.accent) : r.st.fill; g.fillText(r.text, x, y);
      } else if (mode === 'glow') {
        const e = E.outCubic(k); g.globalAlpha = alpha * e; g.shadowColor = rgba(P.light, 0.9 * (1 - e)); g.shadowBlur = r.px * 1.2 * (1 - e);
        const s = 1.04 - 0.04 * e; g.translate(x, y); g.scale(s, s); g.drawImage(bm, -bm.width / 2, -bm.height / 2);
      } else {
        const e = E.outQuart(k), dist = (isNames ? 2.4 : 1.6) * u; g.globalAlpha = alpha * E.outCubic(k);
        g.drawImage(bm, x - bm.width / 2, y - bm.height / 2 + (1 - e) * dist);
        if (mode === 'shine' && r.st.fill === 'gold') {
          const sk = clamp((lt - delay - dur * 0.7) / 1.4);
          if (sk > 0 && sk < 1) { const sg = S.getContext('2d'); S.width = bm.width; S.height = bm.height; sg.drawImage(bm, 0, 0); sg.globalCompositeOperation = 'source-atop'; const bx = lerp(-0.3, 1.3, E.inOutSine(sk)) * bm.width, gr = sg.createLinearGradient(bx - bm.height, 0, bx + bm.height, bm.height); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,250,235,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, bm.width, bm.height); sg.globalCompositeOperation = 'source-over'; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.drawImage(S, x - bm.width / 2, y - bm.height / 2); }
        }
      }
      g.restore();
    });
  }
  function drawRule(g, x, y, half, u, k) {
    g.save(); g.globalAlpha = E.outCubic(k); g.strokeStyle = rgba(P.accent, 0.85); g.fillStyle = P.accent; g.lineWidth = Math.max(1, u * 0.18);
    g.beginPath(); g.moveTo(x - half, y); g.lineTo(x - u * 1.4, y); g.moveTo(x + u * 1.4, y); g.lineTo(x + half, y); g.stroke();
    g.beginPath(); g.moveTo(x, y - u * 0.8); g.lineTo(x + u * 0.8, y); g.lineTo(x, y + u * 0.8); g.lineTo(x - u * 0.8, y); g.closePath(); g.fill(); g.restore();
  }
  function drawPin(g, x, y, s, k) {
    g.save(); g.globalAlpha = k; g.translate(x, y - (1 - k) * s * 0.6); g.fillStyle = P.accent; g.shadowColor = rgba(P.shadow || '#000', 0.4); g.shadowBlur = s * 0.4;
    g.beginPath(); g.moveTo(0, s * 0.55); g.bezierCurveTo(-s * 0.55, -s * 0.05, -s * 0.45, -s * 0.6, 0, -s * 0.6); g.bezierCurveTo(s * 0.45, -s * 0.6, s * 0.55, -s * 0.05, 0, s * 0.55); g.fill();
    g.fillStyle = P.shadow || '#000'; g.beginPath(); g.arc(0, -s * 0.2, s * 0.16, 0, 7); g.fill(); g.restore();
  }

  /* ------------------------------------------------ transitions + post */
  function frame(t, o = {}) {
    if (!film) return;
    t = clamp(t, 0, tl.total - 1e-3);
    const at = sceneAt(tl, t), fg = F.getContext('2d');
    fg.save(); fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over';
    if (!at.B) { drawShot(fg, at.A, t); }
    else {
      drawShot(A.getContext('2d'), at.A, t); drawShot(B.getContext('2d'), at.B, t);
      const m = at.m, rtl = film.lang !== 'en';
      if (at.tr === 'dip') { const k = m < 0.5 ? m * 2 : (1 - m) * 2; fg.drawImage(m < 0.5 ? A : B, 0, 0); fg.fillStyle = `rgba(0,0,0,${E.inOutSine(k)})`; fg.fillRect(0, 0, W, H); }
      else if (at.tr === 'wipe') {
        fg.drawImage(A, 0, 0); const sg = S.getContext('2d'); S.width = W; S.height = H; sg.drawImage(B, 0, 0);
        const e = E.inOutCubic(m), soft = 0.25, gr = rtl ? sg.createLinearGradient(W, 0, 0, 0) : sg.createLinearGradient(0, 0, W, 0), pos = e * (1 + soft);
        gr.addColorStop(clamp(pos - soft), 'rgba(0,0,0,1)'); gr.addColorStop(clamp(pos), 'rgba(0,0,0,0)'); sg.globalCompositeOperation = 'destination-in'; sg.fillStyle = gr; sg.fillRect(0, 0, W, H); sg.globalCompositeOperation = 'source-over';
        fg.drawImage(S, 0, 0);
      } else {
        fg.drawImage(A, 0, 0); fg.globalAlpha = E.inOutSine(m); fg.drawImage(B, 0, 0); fg.globalAlpha = 1;
        if (at.tr === 'flash') { const k = Math.sin(Math.PI * m) ** 2; leak(fg, t, 0.9 * k, true); }
      }
    }
    fg.restore();
    post(t, o);
  }
  function leak(g, t, a, burst) {
    if (a <= 0.003) return; g.save(); g.globalCompositeOperation = 'screen';
    const pts = [[0.15 + 0.1 * Math.sin(t * 0.21), 0.2 + 0.1 * Math.cos(t * 0.17), '#ff8a3c'], [0.9 + 0.06 * Math.cos(t * 0.13), 0.75 + 0.1 * Math.sin(t * 0.19), '#ff4f7b']];
    for (const [x, y, c] of pts) { const r = Math.max(W, H) * (burst ? 0.9 : 0.6), gr = g.createRadialGradient(x * W, y * H, 0, x * W, y * H, r); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    if (burst) { g.fillStyle = rgba('#fff4e0', a * 0.5); g.fillRect(0, 0, W, H); }
    g.restore();
  }
  function post(t, o) {
    const L = film.look || {}, I = L.intensity ?? 1, fi = Math.floor(t * 24), R = rng(hash(fi + 'g' + (film.seed || 0)));
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const wv = ST.weave * (W / 1080); ctx.drawImage(F, (R() - 0.5) * wv, (R() - 0.5) * wv);
    if (G.mono) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = G.mono * Math.min(1, I); ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); }
    if (G.contrast) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = clamp(G.contrast * I); ctx.drawImage(F, 0, 0); }
    for (const [c, a, mode] of G.passes) { ctx.globalCompositeOperation = mode; ctx.globalAlpha = clamp(a * I); ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (L.leaks) leak(ctx, t, 0.16 * L.leaks, false);
    if (L.flare) flare(t, L.flare);
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.5 * (L.vignette ?? 1)})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (ST.grain) { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = ST.grain * 1.6; const pat = ctx.createPattern(noise(fi), 'repeat'); ctx.translate(R() * 256, R() * 256); ctx.fillStyle = pat; ctx.fillRect(-256, -256, W + 512, H + 512); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (ST.flicker) { const f = (R() - 0.5) * 2 * ST.flicker; ctx.fillStyle = f > 0 ? `rgba(255,255,255,${f})` : `rgba(0,0,0,${-f})`; ctx.fillRect(0, 0, W, H); }
    const fade = Math.max(1 - clamp(t / FADE_IN), clamp((t - (tl.total - FADE_OUT)) / FADE_OUT));
    if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${E.inOutSine(fade)})`; ctx.fillRect(0, 0, W, H); }
    const b = bars(); if (b) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); }
    if (o.guides) guides(b);
    ctx.restore();
  }
  function flare(t, k) {
    const [lx, ly] = world.light, x = lx * W, y = ly * H, a = 0.35 * k * (0.85 + 0.15 * Math.sin(t * 1.3));
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const gr = ctx.createLinearGradient(0, y, W, y); gr.addColorStop(0, 'rgba(120,170,255,0)'); gr.addColorStop(clamp(lx - 0.25), `rgba(120,170,255,${a * 0.3})`); gr.addColorStop(lx, `rgba(200,225,255,${a})`); gr.addColorStop(clamp(lx + 0.25), `rgba(120,170,255,${a * 0.3})`); gr.addColorStop(1, 'rgba(120,170,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, y - H * 0.004, W, H * 0.008);
    const gl = ctx.createRadialGradient(x, y, 0, x, y, Math.min(W, H) * 0.12); gl.addColorStop(0, `rgba(255,240,220,${a})`); gl.addColorStop(1, 'rgba(255,240,220,0)'); ctx.fillStyle = gl; ctx.fillRect(x - W, y - H, W * 2, H * 2);
    ctx.restore();
  }
  function guides(b) {
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 1;
    ctx.strokeRect(W * 0.05, b + H * 0.05, W * 0.9, H - b * 2 - H * 0.1); ctx.strokeStyle = 'rgba(255,255,255,.15)';
    for (const f of [1 / 3, 2 / 3]) { ctx.beginPath(); ctx.moveTo(W * f, 0); ctx.lineTo(W * f, H); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); ctx.stroke(); }
    ctx.restore();
  }

  /** analysis for the director: how much each scene had to shrink to fit */
  function fitReport() { return tl.items.map((it) => { const rows = layout(it.s); return { id: it.s.id, fit: rows.fit, lines: rows.length }; }); }

  return { setFilm, frame, fitReport, get total() { return tl?.total || 0; }, get size() { return [W, H]; }, get timeline() { return tl; } };
}
export { inv };
