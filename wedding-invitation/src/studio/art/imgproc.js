// Image processing for uploaded Midjourney pictures — all in the browser, nothing leaves the device:
// resize → WebP (JPEG/PNG where the browser cannot encode WebP), background removal, quality measurements.
const toBlob = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));
export async function decode(blob) {
  try { return await createImageBitmap(blob); } catch { /* old Safari: fall back to <img> */ }
  return new Promise((res, rej) => { const u = URL.createObjectURL(blob), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('decode')); }; i.src = u; });
}
export const dims = (img) => [img.width || img.naturalWidth, img.height || img.naturalHeight];
function drawScaled(img, maxW) {
  const [w, h] = dims(img), s = Math.min(1, maxW / w), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c;
}
/** encode: WebP ~0.82 when the browser can, else JPEG (opaque) / PNG (transparent) */
export async function encode(canvas, transparent) {
  let b = await toBlob(canvas, 'image/webp', 0.82);
  if (b && b.type === 'image/webp') return b;
  if (!transparent) { b = await toBlob(canvas, 'image/jpeg', 0.86); if (b) return b; }
  return toBlob(canvas, 'image/png');
}
export async function shrink(blob, { maxW = 1290, transparent = false } = {}) {
  const img = await decode(blob), c = drawScaled(img, maxW), out = await encode(c, transparent), [w, h] = [c.width, c.height];
  return { blob: out, w, h, bytes: out.size, canvas: c };
}

/* ---- background removal ---- */
/** edge flood-fill: Midjourney objects asked "on a plain white background" separate cleanly this way. Works offline, instant. */
export function edgeRemove(canvas, tol = 34) {
  const w = canvas.width, h = canvas.height, x = canvas.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, w, h), d = im.data;
  // background colour = median of the border pixels
  const rs = [], gs = [], bs = [], at = (px, py) => { const i = (py * w + px) * 4; rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]); };
  for (let i = 0; i < w; i += 3) { at(i, 0); at(i, h - 1); } for (let j = 0; j < h; j += 3) { at(0, j); at(w - 1, j); }
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1], R = med(rs), G = med(gs), B = med(bs);
  const dist = (i) => Math.max(Math.abs(d[i] - R), Math.abs(d[i + 1] - G), Math.abs(d[i + 2] - B));
  const seen = new Uint8Array(w * h), stack = [];
  const push = (px, py) => { const k = py * w + px; if (!seen[k] && dist(k * 4) <= tol) { seen[k] = 1; stack.push(k); } };
  for (let i = 0; i < w; i++) { push(i, 0); push(i, h - 1); } for (let j = 0; j < h; j++) { push(0, j); push(w - 1, j); }
  while (stack.length) { const k = stack.pop(), px = k % w, py = (k / w) | 0; if (px > 0) push(px - 1, py); if (px < w - 1) push(px + 1, py); if (py > 0) push(px, py - 1); if (py < h - 1) push(px, py + 1); }
  let cleared = 0;
  for (let k = 0; k < w * h; k++) if (seen[k]) { d[k * 4 + 3] = 0; cleared++; }
  // soften the rim: pixels touching removed background get partial alpha by how close they are to the background colour
  for (let py = 1; py < h - 1; py++) for (let px = 1; px < w - 1; px++) {
    const k = py * w + px; if (seen[k]) continue;
    if (seen[k - 1] || seen[k + 1] || seen[k - w] || seen[k + w]) { const t = Math.min(1, dist(k * 4) / (tol * 2.6)); d[k * 4 + 3] = Math.round(255 * t); }
  }
  x.putImageData(im, 0, 0);
  return { canvas, ratio: cleared / (w * h) };
}
/** AI cut-out (@imgly/background-removal, runs on-device; model files download once from the library CDN). Falls back to edgeRemove. */
export async function removeBg(canvas, { onStatus = () => {}, timeoutMs = 90000, tol = 34, mode = 'auto' } = {}) {
  if (mode !== 'edge') {
    try {
      onStatus('جارٍ تحميل أداة إزالة الخلفية (مرة واحدة)…');
      const lib = await import('@imgly/background-removal');
      const src = await toBlob(canvas, 'image/png');
      const out = await Promise.race([
        lib.removeBackground(src, { model: 'isnet_quint8', output: { format: 'image/png' }, progress: (key, cur, tot) => onStatus(`جارٍ التحميل… ${tot ? Math.round((cur / tot) * 100) : 0}٪`) }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs)),
      ]);
      const img = await decode(out), c = drawScaled(img, canvas.width); return { canvas: c, method: 'ai' };
    } catch (e) { onStatus('تعذّر الذكاء الاصطناعي (قد لا يكون هناك إنترنت) — أستخدم الإزالة السريعة'); }
  }
  const c2 = document.createElement('canvas'); c2.width = canvas.width; c2.height = canvas.height; c2.getContext('2d').drawImage(canvas, 0, 0);
  const r = edgeRemove(c2, tol); return { canvas: r.canvas, method: 'edge', ratio: r.ratio };
}
/** fraction of fully transparent pixels (to tell if a "transparent" slot actually got cut out) */
export function transparency(canvas) { const x = canvas.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, canvas.width, canvas.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 8) n++; return n / (d.length / 28); }
export const kb = (n) => (n < 1024 * 1024 ? `${Math.round(n / 1024)}KB` : `${(n / 1048576).toFixed(1)}MB`);
