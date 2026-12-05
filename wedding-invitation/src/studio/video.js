// Video invitation maker: composes the invitation's own artwork, names and music on a canvas and records it
// (MP4 when the browser can, otherwise WebM). Ideal for WhatsApp status / Instagram stories & reels.
import { BASE } from '../themes.js';
import { ui } from '../i18n.js';
import { SINGLE_HOST } from './presets.js';
import { loadImg, assetUrl, cover } from './exporter.js';
import { createAudio, audioFor } from '../lib/audio.js';
import { kashida } from '../lib/text.js';

export const RATIOS = { story: [1080, 1920, 'ستوري / ريلز  9:16'], post: [1080, 1350, 'منشور  4:5'], square: [1080, 1080, 'مربع  1:1'] };
const ease = { out: (t) => 1 - (1 - t) ** 3, io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), expo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)) };
const clamp = (v) => Math.max(0, Math.min(1, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
const MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;

export async function renderVideo(d, { lang = 'ar', seconds = 12, ratio = 'story', music = true, cta = '', musicUrl = '', onProgress = () => {} } = {}) {
  if (!canRecord()) throw new Error('المتصفح لا يدعم تسجيل الفيديو (MediaRecorder).');
  const [W, H] = RATIOS[ratio], T = seconds, pal = d.palette || {}, th = d.theme, en = lang === 'en';
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const off = document.createElement('canvas'); off.width = W; off.height = H; const ox = off.getContext('2d');
  const namesFont = en ? d.fonts?.namesEn || 'Cormorant Garamond' : d.fonts?.namesAr || (th === 'kuwaiti-heritage' || th === 'royal-night' ? 'Reem Kufi' : 'Aref Ruqaa');
  const bodyFont = en ? d.fonts?.bodyEn || 'EB Garamond' : d.fonts?.bodyAr || 'IBM Plex Sans Arabic';
  await Promise.all([`700 120px "${namesFont}"`, `400 40px "${bodyFont}"`].map((f) => document.fonts.load(f, en ? 'Abc' : 'أبجد').catch(() => 0)));
  const [sky, scene, fore] = await Promise.all(['hero-sky', 'hero-scene', 'hero-fore'].map((n) => loadImg(assetUrl(d, n)).catch(() => null)));
  const T_ = ui(lang, d), nm = (k) => (en ? d.couple[k] : d.couple[k + 'Ar']) || '', ks = d.nameStyle?.kashida | 0;
  const A = en ? nm('bride') : kashida(nm('bride'), ks), B = SINGLE_HOST.has(d.event) ? '' : en ? nm('groom') : kashida(nm('groom'), ks);
  const ink = pal.heroInk || (th === 'kuwaiti-heritage' || th === 'royal-night' ? '#fff1d6' : '#2f2f66'), gold = pal.gold || '#b08d4e', light = ink.toLowerCase() > '#888888';
  const date = new Intl.DateTimeFormat(en ? 'en-GB' : 'ar', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: d.tz }).format(new Date(d.date));
  const venue = d.venues?.[0] ? `${d.venues[0].name?.[lang] || ''}` : '', city = d.city?.[lang] || '';
  const rtl = !en, u = W / 1080;
  const fit = (str, font, size, maxW) => { x.font = font(size); const w = x.measureText(str).width; return w > maxW ? Math.floor(size * (maxW / w)) : size; };

  /** draws text with a feathered wipe (right→left for Arabic, left→right for Latin) */
  function reveal(str, cx, cy, font, color, p, alpha = 1) {
    if (p <= 0) return;
    ox.clearRect(0, 0, W, H); ox.globalCompositeOperation = 'source-over'; ox.font = x.font; ox.textAlign = 'center'; ox.direction = rtl ? 'rtl' : 'ltr'; ox.fillStyle = color; ox.fillText(str, cx, cy);
    const w = ox.measureText(str).width, l = cx - w / 2 - 20, r = cx + w / 2 + 20, fe = Math.max(60, w * 0.22);
    ox.globalCompositeOperation = 'destination-in';
    const edge = rtl ? r + fe - p * (w + 40 + fe * 2) : l - fe + p * (w + 40 + fe * 2);
    const g = rtl ? ox.createLinearGradient(edge - fe, 0, edge, 0) : ox.createLinearGradient(edge + fe, 0, edge, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); ox.fillStyle = g; ox.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = alpha; x.drawImage(off, 0, 0); x.restore();
  }
  const fade = (str, cx, cy, color, p, rise = 18) => { if (p <= 0) return; x.save(); x.globalAlpha = ease.out(p); x.fillStyle = color; x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(str, cx, cy + (1 - ease.out(p)) * rise * u); x.restore(); };

  const nameSize = fit(A.length > (B || '').length ? A : B || A, (s) => `${en ? 'italic ' : ''}700 ${s}px "${namesFont}"`, (B ? 230 : 280) * u * (d.nameStyle?.scale || 1), W * 0.82);

  function frame(t) {
    const p = t / T;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = pal.paper || '#f8f3ea'; x.fillRect(0, 0, W, H);
    const layer = (img, z0, z1, dy, ay, a = 1) => { if (!img) return; x.save(); x.globalAlpha = a; x.translate(W / 2, H / 2 + dy * p); const z = z0 + (z1 - z0) * ease.io(p); x.scale(z, z); x.translate(-W / 2, -H / 2); cover(x, img, W, H, ay); x.restore(); };
    layer(sky, 1.1, 1.02, 30, 0.5); layer(scene, 1.14, 1.03, -10, 1, ease.out(seg(t, 0, 1.4))); layer(fore, 1.28, 1.02, -26, 1, ease.out(seg(t, 0.2, 1.8)));
    const cy = H * (ratio === 'story' ? 0.2 : 0.22), g = x.createRadialGradient(W / 2, cy + 120 * u, 0, W / 2, cy + 120 * u, Math.max(W, H) * 0.5);
    g.addColorStop(0, light ? 'rgba(20,10,40,.5)' : 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textBaseline = 'alphabetic'; x.textAlign = 'center';
    x.font = `${Math.round(40 * u)}px "${bodyFont}"`; fade(T_.invite, W / 2, cy - 40 * u, ink, seg(t, 0.8, 2));
    const f1 = (s) => `${en ? 'italic ' : ''}700 ${s}px "${namesFont}"`; x.font = f1(nameSize);
    const y1 = cy + nameSize * 0.9;
    reveal(A, W / 2, y1, f1, ink, ease.io(seg(t, 1.4, 3.4)));
    if (B) {
      x.font = `italic ${Math.round(nameSize * 0.45)}px "Cormorant Garamond"`; fade('&', W / 2, y1 + nameSize * 0.62, gold, seg(t, 3, 3.9), 0);
      x.font = f1(nameSize); reveal(B, W / 2, y1 + nameSize * 1.4, f1, ink, ease.io(seg(t, 3.4, 5.4)));
    }
    const yb = y1 + nameSize * (B ? 1.4 : 0.2) + 140 * u;
    x.font = `${Math.round(50 * u)}px "${bodyFont}"`; fade(date, W / 2, yb, ink, seg(t, 5.6, 6.8));
    x.font = `${Math.round(38 * u)}px "${bodyFont}"`; fade([venue, city].filter(Boolean).join(' · '), W / 2, yb + 74 * u, ink, seg(t, 6.2, 7.4));
    const ctaT = cta || (en ? 'Open your invitation via the link' : 'افتح دعوتك من الرابط');
    x.font = `${Math.round(34 * u)}px "${bodyFont}"`; fade(ctaT, W / 2, H - 150 * u, light ? '#fff1d6' : gold, seg(t, Math.max(8, T - 4), Math.max(9, T - 3)));
    x.save(); x.globalAlpha = ease.out(seg(t, T - 0.8, T)) * 0; x.restore();
    x.fillStyle = `rgba(0,0,0,${0.0})`;
    const fo = seg(t, 0, 0.6); if (fo < 1) { x.fillStyle = pal.paper || '#f8f3ea'; x.globalAlpha = 1 - fo; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  }

  // audio → recorder
  const stream = c.captureStream(30); let a2 = null;
  if (music) {
    const dd = JSON.parse(JSON.stringify(d)); if (musicUrl) dd.music = musicUrl; const [src, cfg] = audioFor(dd, BASE);
    a2 = createAudio(src, { ...cfg, fade: 0.8 }); try { await a2.start(); stream.addTrack(a2.stream().getAudioTracks()[0]); } catch { a2 = null; }
  }
  const mime = MIMES.find((m) => MediaRecorder.isTypeSupported(m)) || '', rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 6e6 }), chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((res) => (rec.onstop = res));
  frame(0); rec.start(250);
  await new Promise((res) => { const t0 = performance.now(); let fadedAudio = false; const loop = (now) => { const t = (now - t0) / 1000; frame(Math.min(t, T)); onProgress(Math.min(1, t / T)); if (a2 && !fadedAudio && t > T - 1.2) { fadedAudio = true; a2.stop(); } if (t < T) requestAnimationFrame(loop); else res(); }; requestAnimationFrame(loop); });
  await new Promise((r) => setTimeout(r, 300)); rec.stop(); await done; a2?.stop();
  const type = (rec.mimeType || mime || 'video/webm').split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm', type };
}
