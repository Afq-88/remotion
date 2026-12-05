import { BASE } from '../themes.js';
import { eventTitle, ui } from '../i18n.js';
import { getMusic } from './blobstore.js';

export const slugOk = (s) => /^[a-z0-9-]+$/.test(s || '');
export function download(name, blob) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const dataToBytes = (u) => { const [h, b] = u.split(','); const bin = atob(b); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return [a, /image\/(\w+)/.exec(h)?.[1] || 'png']; };

/** JSON for deployment: assets that are data: URLs are replaced by file paths (returned separately) */
export function publishable(project) {
  const d = JSON.parse(JSON.stringify(project.data)), files = {};
  for (const [k, v] of Object.entries(d.assets || {})) {
    if (v?.startsWith('data:')) { const [bytes, ext] = dataToBytes(v); const p = `custom/${d.slug}-${k}.${ext === 'jpeg' ? 'jpg' : ext}`; files[p] = bytes; d.assets[k] = p; }
    else if (!v) delete d.assets[k];
  }
  if (!Object.keys(d.palette || {}).length) delete d.palette; else for (const k in d.palette) if (!d.palette[k]) delete d.palette[k];
  if (!Object.keys(d.fonts || {}).length) delete d.fonts; else for (const k in d.fonts) if (!d.fonts[k]) delete d.fonts[k];
  if (!Object.keys(d.assets || {}).length) delete d.assets;
  if (!d.kicker?.ar && !d.kicker?.en) delete d.kicker;
  d.venues?.forEach((v) => { if (!v.date) delete v.date; });
  return { json: d, files };
}

export function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
const PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export const assetUrl = (d, n) => {
  const A = d.assets || {}, u = (v) => (/^(data|blob|https?):/.test(v) ? v : BASE + v.replace(/^\//, ''));
  if (A[n]) return u(A[n]);
  if (A.hero && n === 'hero-sky') return u(A.hero);
  if (A.hero && (n === 'hero-scene' || n === 'hero-fore')) return PX;
  if (n === 'venue' && A['venue-dark']) return u(A['venue-dark']);
  return `${BASE}themes/${d.theme}/${n}.svg`;
};
export const cover = (x, img, W, H, ay = 0.5) => { const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s; x.drawImage(img, (W - w) / 2, (H - h) * ay, w, h); };

/** static share card (PNG) from the same artwork/fonts as the live invitation */
export async function renderCard(d, lang, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const cs = getComputedStyle(document.documentElement), pal = d.palette || {};
  const namesFont = (lang === 'ar' ? d.fonts?.namesAr || (d.theme === 'kuwaiti-heritage' || d.theme === 'royal-night' ? 'Reem Kufi' : 'Aref Ruqaa') : d.fonts?.namesEn || 'Cormorant Garamond');
  const bodyFont = lang === 'ar' ? d.fonts?.bodyAr || 'IBM Plex Sans Arabic' : d.fonts?.bodyEn || 'EB Garamond';
  await Promise.all([`700 100px "${namesFont}"`, `400 30px "${bodyFont}"`].map((f) => document.fonts.load(f, lang === 'ar' ? 'أبجد' : 'Abc').catch(() => 0)));
  const [sky, scene, fore] = await Promise.all(['hero-sky', 'hero-scene', 'hero-fore'].map((n) => loadImg(assetUrl(d, n)).catch(() => null)));
  const wide = W > H;
  x.fillStyle = pal.paper || '#f8f3ea'; x.fillRect(0, 0, W, H);
  if (sky) cover(x, sky, W, H, wide ? 0.3 : 0.5);
  if (scene) cover(x, scene, W, H, wide ? 0.36 : 1);
  if (fore && !wide) cover(x, fore, W, H, 1);
  const ink = pal.heroInk || (d.theme === 'kuwaiti-heritage' || d.theme === 'royal-night' ? '#fff1d6' : '#2f2f66');
  const light = ink.toLowerCase() > '#888888';
  const g = x.createRadialGradient(W / 2, H * (wide ? 0.5 : 0.24), 0, W / 2, H * (wide ? 0.5 : 0.24), Math.max(W, H) * 0.55);
  g.addColorStop(0, light ? 'rgba(20,10,40,.45)' : 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.direction = lang === 'ar' ? 'rtl' : 'ltr'; x.fillStyle = ink;
  const T = ui(lang, d), nm = (k) => (lang === 'ar' ? d.couple[k + 'Ar'] : d.couple[k]), a = nm('bride'), b = nm('groom');
  const u = H / 1920, cy = wide ? H * 0.5 : H * 0.17;
  x.font = `${Math.round((wide ? 34 : 38) * (wide ? 1 : W / 1080))}px "${bodyFont}"`; x.fillText(T.invite, W / 2, cy - (wide ? 150 : 120 * u * 2) / (wide ? 1 : 2), W * 0.8);
  const size = Math.round((b ? 190 : 220) * (wide ? H / 1000 * 1.6 : W / 1080)); x.font = `${lang === 'en' && namesFont !== 'Great Vibes' ? 'italic ' : ''}700 ${size}px "${namesFont}"`;
  let y = cy + (wide ? 0 : 130 * u * 2 * 0.5);
  if (b) { x.fillText(a, W / 2, y); x.fillStyle = pal.gold || '#b08d4e'; x.font = `italic ${size * 0.5}px "Cormorant Garamond"`; x.fillText('&', W / 2, y + size * 0.6); x.fillStyle = ink; x.font = `${lang === 'en' && namesFont !== 'Great Vibes' ? 'italic ' : ''}700 ${size}px "${namesFont}"`; x.fillText(b, W / 2, y + size * 1.35); y += size * 1.35; } else x.fillText(a, W / 2, y);
  x.font = `${Math.round(46 * (wide ? H / 1000 * 1.3 : W / 1080))}px "${bodyFont}"`;
  const date = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: d.tz }).format(new Date(d.date));
  x.fillText(date, W / 2, y + size * 0.55); x.font = `${Math.round(34 * (wide ? H / 1000 * 1.3 : W / 1080))}px "${bodyFont}"`; x.fillText(d.city?.[lang] || '', W / 2, y + size * 0.55 + 64 * (wide ? 0.8 : W / 1080));
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

/** per-slug page with Open Graph tags (+ <base> when the engine was built with relative paths) */
export function slugPage(html, d, baseRelative, origin = '') {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const og = d.og || {}, title = og.title || eventTitle(d, 'ar', d.couple.brideAr, d.couple.groomAr), img = `/og/${d.slug}.png`;
  const block = `<!--OG-->\n  ${baseRelative ? '<base href="/" />\n  ' : ''}<meta name="invite-slug" content="${d.slug}" />\n  <meta property="og:type" content="website" />\n  <meta property="og:title" content="${esc(title)}" />\n  <meta property="og:description" content="${esc(og.description || '')}" />\n  <meta property="og:url" content="${origin}/${d.slug}" />\n  <meta property="og:image" content="${origin}${img}" />\n  <meta property="og:image:width" content="1200" />\n  <meta property="og:image:height" content="630" />\n  <meta name="twitter:card" content="summary_large_image" />\n  <meta name="robots" content="noindex" />\n  <!--/OG-->`;
  return html.replace(/<!--OG-->[\s\S]*<!--\/OG-->/, block).replace(/<title>.*<\/title>/, `<title>${esc(title)}</title>`);
}

export async function exportSite(project, { origin = '' } = {}) {
  const { zipSync, strToU8 } = await import('fflate');
  const man = await (await fetch(BASE + 'engine-manifest.json')).json().catch(() => null);
  if (!man) throw new Error('engine-manifest.json غير موجود — شغّل «npm run build» ثم افتح الاستيديو من النسخة المبنية.');
  const entry = man.entry || 'index.html';
  const { json, files: custom } = publishable(project), d = project.data, out = {};
  const keepTheme = `themes/${d.theme}/`, usesCustom = Object.keys(custom).length;
  const text = {};
  for (const f of man.files) {
    if (f.startsWith('themes/') && !f.startsWith(keepTheme)) continue;
    const r = await fetch(BASE + f); if (!r.ok) continue;
    if (f === entry) text[f] = await r.text(); else out[f] = new Uint8Array(await r.arrayBuffer());
  }
  if (d.musicCfg?.source === 'file') {
    const m = await getMusic(project.id);
    if (m) { const ext = (m.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3', path = `audio/${d.slug}.${ext}`; out[path] = new Uint8Array(await m.blob.arrayBuffer()); json.music = path; }
    else { json.musicCfg = { ...json.musicCfg, source: 'synth' }; delete json.music; }
  } else delete json.music;
  const page = slugPage(text[entry], d, man.base !== '/', origin);
  out['index.html'] = strToU8(page); out[`${d.slug}/index.html`] = strToU8(page);
  out[`data/${d.slug}.json`] = strToU8(JSON.stringify(json, null, 2));
  Object.assign(out, custom);
  const og = await renderCard(d, 'ar', 1200, 630); out[`og/${d.slug}.png`] = new Uint8Array(await og.arrayBuffer());
  out['vercel.json'] = strToU8(JSON.stringify({ cleanUrls: true, rewrites: [{ source: '/:slug([a-z0-9-]+)', destination: '/index.html' }] }, null, 2));
  out['README.txt'] = strToU8(`موقع دعوة: ${d.slug}\n\n1) ارفع هذا المجلد (بعد فك الضغط) إلى Vercel / Netlify / أي استضافة ثابتة.\n2) الرابط: https://دومينك/${d.slug}${Object.keys(d.guests || {}).length ? '?g=<رمز الضيف>' : ''}\n3) لتعديل الدعوة لاحقاً: افتح الاستيديو وأعد التصدير.\n${usesCustom ? '\nرسوماتك الخاصة داخل المجلد custom/\n' : ''}`);
  return new Blob([zipSync(out, { level: 6 })], { type: 'application/zip' });
}
