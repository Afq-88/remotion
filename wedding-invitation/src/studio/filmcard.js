// «بطاقة الفيلم» — the "film-first" invitation: you bring a finished card film (or a still of the card) made in Gemini/Veo etc.,
// and this tab (1) writes the Gemini prompt that produces it, (2) analyses the file in the browser (palette from real pixels,
// fade-to-black tail), (3) asks every detail in one form, (4) exports ONE self-contained .html with the file embedded as base64.
// The film is never re-encoded, slowed, cropped or filtered; a black tail is handled by stopping playback on the last visible frame.
import * as store from './art/artstore.js';
import { loadData } from './art/prompts.js';

const SLOT = '_film', OPEN_GEMINI = 'https://gemini.google.com/app';
const DEF = { occasion: '', names: '', date: '', weekday: true, start: '', end: '', venue: '', address: '', map: '', dress: '', program: '', rsvpName: '', rsvpPhone: '', rsvpEmail: '', rsvpWeb: '', rsvpBy: '', host: '', closing: '', extra: '', lang: 'ar', cue: 'المس البطاقة لتفتحها', gOcc: '', gColors: '', gMotif: '', blank: true, meta: null };
const F = { pid: null, loading: false, rec: null, busy: '', url: null, presets: null, copied: false };
let ctx;
const P = () => (ctx.cur().priv.film ||= { ...DEF });
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mb = (n) => `${(n / 1048576).toFixed(1)}MB`;
const hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1] || 0; };
const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

/* ------------------------------------------------------------------ analysis (all in the browser) */
const seek = (v, t) => new Promise((res) => { let d = false; const f = () => { if (d) return; d = true; v.removeEventListener('seeked', f); res(); }; v.addEventListener('seeked', f); v.currentTime = t; setTimeout(f, 3500); });
const grab = (src, w = 96) => { const c = document.createElement('canvas'), s = w / (src.videoWidth || src.naturalWidth || src.width); c.width = w; c.height = Math.max(1, Math.round((src.videoHeight || src.naturalHeight || src.height) * s)); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, c.width, c.height); return { c, x }; };
const luma = ({ c, x }) => { const d = x.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; return s / (d.length / 4) / 255; };
function palette({ c, x }) {
  const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data, edge = [[], [], []], mid = [[], [], []], chroma = [];
  const bx = Math.max(2, Math.round(W * 0.05)), by = Math.max(2, Math.round(H * 0.05));
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = (y * W + xx) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
    if (xx < bx || xx >= W - bx || y < by || y >= H - by) { edge[0].push(r); edge[1].push(g); edge[2].push(b); }
    else if (xx > W * 0.3 && xx < W * 0.7 && y > H * 0.3 && y < H * 0.7) { mid[0].push(r); mid[1].push(g); mid[2].push(b); chroma.push([Math.max(r, g, b) - Math.min(r, g, b), r, g, b]); }
  }
  const el = edge[0].map((r, i) => 0.299 * r + 0.587 * edge[1][i] + 0.114 * edge[2][i]), em = el.reduce((a, v) => a + v, 0) / el.length, sd = Math.sqrt(el.reduce((a, v) => a + (v - em) ** 2, 0) / el.length);
  const outer = [med(edge[0]), med(edge[1]), med(edge[2])], paper = [med(mid[0]), med(mid[1]), med(mid[2])];
  chroma.sort((p, q) => q[0] - p[0]); const top = chroma.slice(0, Math.max(3, chroma.length * 0.04 | 0)), acc = top.length && top[0][0] > 40 ? [0, 1, 2].map((k) => top.reduce((s, t) => s + t[k + 1], 0) / top.length) : null;
  const L = (c3) => (0.299 * c3[0] + 0.587 * c3[1] + 0.114 * c3[2]) / 255, light = L(paper) > 0.55;
  const ink = light ? paper.map((v) => v * 0.2) : paper.map((v) => v + (255 - v) * 0.88);
  const accent = acc && Math.abs(L(acc) - L(paper)) > 0.22 ? acc : ink.map((v) => (light ? v + 40 : v - 40));
  return { outer: hex(...outer), paper: hex(...paper), ink: hex(...ink), accent: hex(...accent), flat: sd < 16 };
}
async function analyze(file) {
  const url = URL.createObjectURL(file);
  try {
    if (file.type.startsWith('image/')) {
      const img = new Image(); img.src = url; await img.decode(); const g = grab(img, 120), p = grab(img, 360);
      return { kind: 'image', dur: 0, endAt: 0, w: img.naturalWidth, h: img.naturalHeight, colors: palette(g), poster: p.c.toDataURL('image/jpeg', 0.7), fade: false };
    }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('video')); setTimeout(() => rej(new Error('timeout')), 15000); });
    let dur = v.duration; if (!isFinite(dur)) { v.currentTime = 1e6; await new Promise((r) => setTimeout(r, 400)); dur = v.duration; v.currentTime = 0; }
    if (!isFinite(dur) || dur <= 0) throw new Error('dur');
    const body = []; let best = null; for (let k = 2; k <= 9; k++) { await seek(v, (dur * k) / 10); const g = grab(v, 120), l = luma(g); body.push(l); if (!best || l > best.l) best = { l, g }; }
    body.sort((a, b) => a - b); const ref = body[Math.floor(body.length * 0.75)] || 0.3, thr = ref * 0.88;
    let endAt = dur, fade = false, first = true; const t0 = Math.max(0.2, dur - 4);
    for (let t = dur - 0.05; t >= t0; t -= 0.1) { await seek(v, t); const l = luma(grab(v)); if (l >= thr) { endAt = first ? dur : +(t).toFixed(2); break; } fade = true; first = false; if (t - 0.1 < t0) endAt = dur; }
    if (fade && endAt === dur) fade = false;
    const colors = palette(best.g); await seek(v, 0.05); const p = grab(v, 360);
    return { kind: 'video', dur: +dur.toFixed(2), endAt, w: v.videoWidth, h: v.videoHeight, colors, poster: p.c.toDataURL('image/jpeg', 0.7), fade };
  } finally { URL.revokeObjectURL(url); }
}

/* ------------------------------------------------------------------ the Gemini / Veo prompt */
function gPrompt() {
  const f = P(), pre = F.presets?.byId?.[ctx.cur().priv.art?.presetId], c = f.meta?.colors;
  const pal = f.gColors || pre?.paletteNames || 'deep burgundy and soft blush pink', motif = f.gMotif || (pre?.motifs || 'butterfly').split(',')[0].trim();
  const text = f.blank
    ? 'Leave the inner card completely blank: no text, no letters, no numbers, no logos (the wording is added later in the website, so there is nothing to misspell).'
    : `On the inner card, animated typography reveals sequentially. Occasion: ${f.gOcc || f.occasion || '[occasion]'}. Names: ${f.names || '[Name 1 & Name 2]'}. Spell every word exactly as given.`;
  return `Create an animated video invitation built around a card-opening mechanism. It opens on a closed, intricate, textured envelope (or outer folded layer) centred in frame on a flat, clean background; it then opens smoothly to reveal an elegant inner card.

Camera and layout: static, front-facing, symmetrical, card centred with generous margins; at most a very gentle push-in. Delicate floating accent: a ${motif} drifting slowly around the card.

Colour palette: ${pal}${c ? ` (sampled reference: background ${c.outer}, card paper ${c.paper})` : ''}. The scene background must be the SAME flat colour as the inside of the card, with no gradient and no vignette, so the frame edges disappear into the page.

${text}

Constraints: one continuous shot, no cuts, no camera shake, no watermark. Hold the final frame fully visible. Do NOT fade to black and do not add any fade-out at the end. 8 seconds, vertical 9:16, 1080p.`;
}

/* ------------------------------------------------------------------ the exported page */
const L = {
  ar: { date: 'التاريخ', time: 'الوقت', venue: 'المكان', dress: 'الزي', prog: 'برنامج الحفل', rsvp: 'تأكيد الحضور', host: 'المضيفون', map: 'فتح الخريطة', by: 'يُرجى الرد قبل', again: 'شاهد الدعوة مرة أخرى', cue: 'تابع للأسفل', to: 'إلى', fonts: 'family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@400;500', serif: "'Amiri','Noto Naskh Arabic','Times New Roman',serif", script: "'Aref Ruqaa','Amiri','Noto Naskh Arabic',serif", sans: "'Tajawal','Segoe UI',Tahoma,sans-serif" },
  en: { date: 'DATE', time: 'TIME', venue: 'VENUE', dress: 'DRESS CODE', prog: 'PROGRAMME', rsvp: 'RSVP', host: 'HOSTED BY', map: 'Open map', by: 'Kindly reply by', again: 'Watch again', cue: 'Scroll', to: 'to', fonts: 'family=Cormorant+Garamond:wght@400;600&family=Great+Vibes&family=Montserrat:wght@400;500', serif: "'Cormorant Garamond',Georgia,'Times New Roman',serif", script: "'Great Vibes','Snell Roundhand',cursive", sans: "'Montserrat','Helvetica Neue',Arial,sans-serif" },
};
function fmtDate(f) { if (!/^\d{4}-\d\d-\d\d$/.test(f.date)) return ''; const [y, m, d] = f.date.split('-').map(Number), dt = new Date(y, m - 1, d), ar = f.lang === 'ar'; return dt.toLocaleDateString(ar ? 'ar-KW-u-nu-latn' : 'en-GB', { weekday: f.weekday ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric' }); }
function fmtTime(t, ar) { const m = /^(\d\d):(\d\d)$/.exec(t || ''); if (!m) return ''; const h = +m[1], pm = h >= 12, h12 = h % 12 || 12; return `${h12}:${m[2]} ${ar ? (pm ? 'م' : 'ص') : (pm ? 'PM' : 'AM')}`; }
function details(f) {
  const t = L[f.lang], ar = f.lang === 'ar', row = (k, v) => (v ? `<div class="row"><small>${t[k]}</small>${v}</div>` : '');
  const when = [fmtDate(f) && `<p class="big">${e(fmtDate(f))}</p>`, (f.start || f.end) && `<p>${[fmtTime(f.start, ar), f.end && fmtTime(f.end, ar)].filter(Boolean).join(` ${t.to} `)}</p>`].filter(Boolean).join('');
  const where = [f.venue && `<p class="big">${e(f.venue)}</p>`, f.address && `<p>${e(f.address)}</p>`, safeUrl(f.map) && `<a class="btn" href="${e(safeUrl(f.map))}" target="_blank" rel="noopener">${t.map}</a>`].filter(Boolean).join('');
  const prog = (f.program || '').split('\n').map((s) => s.trim()).filter(Boolean).map((s) => { const m = /^(.{1,12}?)\s+[-–—|]\s+(.+)$/.exec(s); return m && /\d/.test(m[1]) ? `<li><b>${e(m[1])}</b><span>${e(m[2])}</span></li>` : `<li><span>${e(s)}</span></li>`; }).join('');
  const tel = (f.rsvpPhone || '').replace(/[^\d+]/g, '');
  const rsvp = [f.rsvpName && `<p class="big">${e(f.rsvpName)}</p>`, f.rsvpPhone && `<p><a href="tel:${e(tel)}" dir="ltr">${e(f.rsvpPhone)}</a></p>`, f.rsvpEmail && `<p><a href="mailto:${e(f.rsvpEmail)}" dir="ltr">${e(f.rsvpEmail)}</a></p>`, safeUrl(f.rsvpWeb) && `<p><a href="${e(safeUrl(f.rsvpWeb))}" target="_blank" rel="noopener" dir="ltr">${e(f.rsvpWeb.replace(/^https?:\/\//, ''))}</a></p>`, f.rsvpBy && `<p>${t.by} ${e(f.rsvpBy)}</p>`].filter(Boolean).join('');
  return `<div class="head">${f.occasion ? `<p class="occ">${e(f.occasion)}</p>` : ''}${f.names ? `<h1>${e(f.names)}</h1>` : ''}<i class="orn"></i></div>
  ${row('date', when)}${row('venue', where)}${row('dress', f.dress && `<p>${e(f.dress)}</p>`)}${row('prog', prog && `<ul class="prog">${prog}</ul>`)}${row('rsvp', rsvp)}${row('host', f.host && `<p class="big">${e(f.host)}</p>`)}
  ${f.extra ? `<div class="row extra">${e(f.extra).replace(/\n/g, '<br>')}</div>` : ''}${f.closing ? `<p class="closing">${e(f.closing)}</p>` : ''}`;
}
export function buildPage(f, src, poster) {
  const m = f.meta, c = m.colors, t = L[f.lang], dir = f.lang === 'ar' ? 'rtl' : 'ltr', ar = m.w / m.h, video = m.kind === 'video';
  const media = video
    ? `<video id="v" src="${src}" poster="${poster}" playsinline webkit-playsinline preload="auto"></video>`
    : `<div class="flip"><img class="front" src="${src}" alt=""><div class="back"><div>${f.occasion ? `<p class="occ">${e(f.occasion)}</p>` : ''}${f.names ? `<h1>${e(f.names)}</h1>` : ''}</div></div></div>`;
  const cfg = JSON.stringify({ kind: m.kind, endAt: m.endAt || m.dur });
  return `<!DOCTYPE html><html lang="${f.lang}" dir="${dir}" class="sealed"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="${c.outer}"><title>${e(f.names || f.occasion || 'Invitation')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${t.fonts}&display=swap">
<style>:root{--bg:${c.outer};--paper:${c.paper};--ink:${c.ink};--acc:${c.accent};--ar:${ar.toFixed(4)};--bar:7svh;--cw:min(78vw,440px,calc(62svh*var(--ar)));--ow:min(100vw,calc((100svh - 2*var(--bar))*var(--ar)));--serif:${t.serif};--script:${t.script};--sans:${t.sans}}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--serif);-webkit-text-size-adjust:100%}html.sealed,html.sealed body{overflow:hidden;height:100%;overscroll-behavior:none}
.hero{isolation:isolate;overflow:hidden;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:16px;position:relative}
.stage{width:var(--cw);aspect-ratio:var(--ar);cursor:pointer;transition:width 1.1s cubic-bezier(.65,0,.25,1);-webkit-tap-highlight-color:transparent;outline:none;perspective:1400px}
.stage video,.stage img{width:100%;height:100%;display:block;object-fit:contain}
${c.flat === false ? `.hero:before{content:"";position:absolute;inset:-40px;z-index:-1;background:url(${poster}) center/cover;filter:blur(30px) brightness(.85);transform:scale(1.1)}.stage{border-radius:14px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)}.stage video{border-radius:14px}` : ''}
body.opening .stage,body.done .stage{width:var(--ow)}body.still.opening .stage,body.still.done .stage{width:var(--cw)}
.flip{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform 1.5s cubic-bezier(.6,0,.2,1)}.flip>*{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}.back{transform:rotateY(180deg);background:var(--paper);display:grid;place-items:center;text-align:center;padding:10%}body.opening .flip,body.done .flip{transform:rotateY(180deg)}
.line{margin:0;font:500 .78rem/1.6 var(--sans);letter-spacing:.22em;text-transform:uppercase;opacity:.8;animation:pulse 2.6s ease-in-out infinite;transition:opacity .5s;text-align:center}body.opening .line,body.done .line{opacity:0;animation:none}
.dim{position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 42%,rgba(0,0,0,.6));opacity:0;transition:opacity 1s;z-index:5}body.opening .dim{opacity:1}
.bar{position:fixed;left:0;right:0;height:0;background:#000;z-index:6;transition:height .9s cubic-bezier(.6,0,.2,1)}.bar.t{top:0}.bar.b{bottom:0}body.opening .bar{height:var(--bar)}
.chev{position:absolute;bottom:max(14px,env(safe-area-inset-bottom));left:50%;margin-left:-24px;width:48px;height:48px;border:0;background:none;color:var(--ink);opacity:0;pointer-events:none;transition:opacity .8s;cursor:pointer}body.done .chev{opacity:.75;pointer-events:auto;animation:bob 1.9s ease-in-out infinite}.chev svg{width:26px;height:26px;stroke:currentColor;fill:none;stroke-width:1.6}
.details{background:var(--paper);color:var(--ink);padding:60px 24px calc(64px + env(safe-area-inset-bottom));border-radius:30px 30px 0 0;opacity:0;transform:translateY(26px);transition:opacity 1.3s .2s,transform 1.3s .2s}body.done .details{opacity:1;transform:none}
.wrap{max-width:560px;margin:0 auto;text-align:center}.head{margin-bottom:34px}.occ{font:500 .8rem var(--sans);letter-spacing:.28em;text-transform:uppercase;margin:0 0 14px;color:var(--acc)}h1{font:400 clamp(2.4rem,9vw,3.6rem)/1.3 var(--script);margin:0}.orn{display:block;width:84px;height:1px;background:var(--acc);margin:26px auto 0;position:relative}.orn:after{content:"";position:absolute;left:50%;top:-3px;width:7px;height:7px;margin-left:-3.5px;background:var(--acc);transform:rotate(45deg)}
.row{padding:26px 0;border-top:1px solid color-mix(in srgb,var(--ink) 14%,transparent)}.row small{display:block;font:500 .68rem var(--sans);letter-spacing:.3em;color:var(--acc);margin-bottom:12px}.row p{margin:.3em 0;font-size:1.12rem;line-height:1.8}.row .big{font-size:1.4rem}
.prog{list-style:none;padding:0;margin:0}.prog li{display:flex;gap:14px;justify-content:center;padding:6px 0;font-size:1.1rem}.prog b{font-weight:700;min-width:5.5em;text-align:end;color:var(--acc)}.prog span{text-align:start}
a{color:inherit}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;margin-top:12px;padding:0 26px;border:1px solid var(--acc);border-radius:99px;text-decoration:none;font:500 .8rem var(--sans);letter-spacing:.18em;color:var(--ink);background:transparent;cursor:pointer}
.closing{font:400 1.7rem/1.6 var(--script);margin:34px 0 0}.extra{font-size:1rem;line-height:1.9}.replay{margin-top:40px}
@keyframes pulse{50%{opacity:.35}}@keyframes bob{50%{transform:translateY(7px)}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;animation:none!important}.dim,.bar{display:none}}</style></head>
<body class="${video ? '' : 'still'}"><div class="dim"></div><div class="bar t"></div><div class="bar b"></div>
<section class="hero"><div class="stage" id="stage" role="button" tabindex="0" aria-label="${e(f.cue)}">${media}</div><p class="line">${e(f.cue)}</p><button class="chev" id="chev" aria-label="${t.cue}"><svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button></section>
<section class="details" id="det"><div class="wrap">${details(f)}<button class="btn replay" id="replay">${t.again}</button></div></section>
<script>(()=>{const C=${cfg},H=document.documentElement,B=document.body,v=document.getElementById('v'),st=document.getElementById('stage'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let opened=false,done=false,raf=0;
const lock=ev=>{if(H.classList.contains('sealed'))ev.preventDefault()};addEventListener('touchmove',lock,{passive:false});addEventListener('wheel',lock,{passive:false});addEventListener('keydown',ev=>{if(H.classList.contains('sealed')&&[' ','PageDown','PageUp','ArrowDown','ArrowUp','End','Home'].includes(ev.key)&&ev.target===document.body)ev.preventDefault()});
function finish(){if(done)return;done=true;cancelAnimationFrame(raf);if(v)v.pause();B.classList.remove('opening');B.classList.add('done');H.classList.remove('sealed')}
function watch(){if(done)return;if(v.currentTime>=C.endAt-0.03){v.pause();finish();return}raf=requestAnimationFrame(watch)}
function open(){if(opened)return;opened=true;B.classList.add('opening');if(C.kind==='video'){v.currentTime=0;v.muted=false;const p=v.play();if(p&&p.catch)p.catch(()=>{v.muted=true;return v.play()}).catch(finish);raf=requestAnimationFrame(watch)}else setTimeout(finish,reduce?50:1700)}
if(v)v.addEventListener('ended',finish);st.addEventListener('click',open);st.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();open()}});
document.getElementById('chev').addEventListener('click',()=>document.getElementById('det').scrollIntoView({behavior:reduce?'auto':'smooth'}));
document.getElementById('replay').addEventListener('click',()=>{scrollTo({top:0,behavior:reduce?'auto':'smooth'});setTimeout(()=>{B.classList.remove('done','opening');H.classList.add('sealed');opened=false;done=false;if(v){v.pause();v.currentTime=0}setTimeout(open,reduce?0:900)},reduce?0:650)});})();</script></body></html>`;
}

/* ------------------------------------------------------------------ panel */
async function ensure() {
  const pid = ctx.cur().id; if (F.loading || (F.pid === pid && F.presets)) return; F.loading = true;
  try { F.presets = await loadData(); } catch { F.presets = { byId: {} }; }
  try { F.rec = await store.getArt(pid, SLOT); } catch { F.rec = null; }
  if (F.url) { URL.revokeObjectURL(F.url); F.url = null; } if (F.rec) F.url = URL.createObjectURL(F.rec.blob);
  const f = P(), d = ctx.D(); // first visit: borrow what the project already knows
  if (!f.names && d.couple) f.names = [d.couple.brideAr, d.couple.groomAr].filter(Boolean).join(' و ');
  if (!f.date && /^\d{4}-\d\d-\d\d/.test(d.date || '')) f.date = d.date.slice(0, 10);
  F.pid = pid; F.loading = false; ctx.rerender();
}
const inp = (k, label, o = {}) => `<label class="aw-f"><span>${label}</span>${o.area ? `<textarea class="aw-ta fc-ta" rows="${o.area}" data-fc="${k}" placeholder="${e(o.ph || '')}">${e(P()[k])}</textarea>` : `<input data-fc="${k}" type="${o.type || 'text'}" value="${e(P()[k])}" placeholder="${e(o.ph || '')}" ${o.dir ? `dir="${o.dir}"` : ''}>`}</label>`;
export function html() {
  if (!F.presets || F.pid !== ctx.cur().id) { ensure(); return '<div class="aw"><div class="aw-busy"><i></i><p>جارٍ التحضير…</p></div></div>'; }
  const f = P(), m = f.meta, c = m?.colors, big = F.rec && F.rec.bytes > 18 * 1048576;
  const sw = (n, v) => `<span class="fc-sw"><i style="background:${v}"></i>${n}<small dir="ltr">${v}</small></span>`;
  const analysis = F.busy ? `<div class="aw-busy"><i></i><p>${e(F.busy)}</p></div>` : m ? `<div class="fc-an"><img class="fc-poster" src="${m.poster}" alt="">
    <div><p><b>${m.kind === 'video' ? `فيديو ${m.dur}ث` : 'صورة'}</b> · ${m.w}×${m.h} · ${mb(F.rec?.bytes || 0)}</p><div class="fc-sws">${sw('الخلفية', c.outer)}${sw('الورقة', c.paper)}${sw('الحبر', c.ink)}${sw('اللمسة', c.accent)}</div>
    ${m.kind === 'video' ? `<p class="${m.fade ? 'aw-warn' : 'aw-note'}">${m.fade ? `✂ اكتشفت تلاشياً إلى الأسود في النهاية. سيتوقف الفيلم عند آخر لقطة ظاهرة (${m.endAt}ث من ${m.dur}ث) دون تعديل الملف.` : 'لا يوجد تلاشٍ إلى الأسود — سيُعرض الفيلم كاملاً.'}</p>
    <div class="aw-row"><span class="aw-note">نهاية العرض (ثانية)</span><button class="aw-btn" data-fc-act="end-" aria-label="أنقص">−</button><input class="fc-end" data-fc-end type="number" step="0.05" min="0.5" max="${m.dur}" value="${m.endAt}"><button class="aw-btn" data-fc-act="end+" aria-label="زِد">+</button></div>` : ''}
    ${big ? `<p class="aw-warn">الملف كبير (${mb(F.rec.bytes)}): سيصبح الـHTML أكبر بثلث تقريباً. الأفضل أقل من ١٥MB ليسهل إرساله ونشره.</p>` : ''}</div></div>` : '<div class="aw-empty">لم يُرفع ملف بعد</div>';
  return `<div class="aw fc">
  <div class="aw-card soft"><h4>فكرة هذه الأداة</h4><p class="aw-note">١) انسخ البرومبت وولّد الفيلم في Gemini ٢) ارفع الفيلم هنا ٣) املأ التفاصيل ← تحصل على <b>ملف HTML واحد</b> يعمل بلا إنترنت: بطاقة مغلقة، لمسة تفتحها، الفيلم يُعرض كما هو، ثم تظهر التفاصيل تحته.</p></div>
  <div class="aw-card"><h4>١) برومبت Gemini لتوليد الفيلم</h4>
   <label class="aw-f"><span>الألوان (بالإنجليزية، اختياري — يؤخذ من المظهر المختار في المرشد)</span><input data-fc="gColors" value="${e(f.gColors)}" placeholder="deep burgundy, soft blush pink" dir="ltr"></label>
   <label class="aw-f"><span>العنصر المتحرك الصغير (اختياري)</span><input data-fc="gMotif" value="${e(f.gMotif)}" placeholder="butterfly" dir="ltr"></label>
   <label class="fc-chk"><input type="checkbox" data-fc="blank" ${f.blank ? 'checked' : ''}><span>اترك البطاقة الداخلية بلا كتابة <small>(موصى به: الذكاء الاصطناعي يخطئ في الحروف العربية، والأسماء تُكتب بنص حقيقي في الصفحة)</small></span></label>
   ${f.blank ? '' : `<label class="aw-f"><span>المناسبة والأسماء تُكتب داخل الفيلم</span><input data-fc="gOcc" value="${e(f.gOcc)}" placeholder="${e(f.occasion || 'occasion')}"></label>`}
   <textarea class="aw-ta" readonly rows="9" data-fc-sel>${e(gPrompt())}</textarea>
   <div class="aw-row"><button class="aw-btn primary" data-fc-act="copy">${F.copied ? 'تم النسخ ✓' : 'نسخ البرومبت'}</button><a class="aw-btn" href="${OPEN_GEMINI}" target="_blank" rel="noopener">فتح Gemini ↗</a></div>
   <p class="aw-note">أرفق في Gemini صورة تصميم البطاقة المرجعية إن وُجدت. اطلب فيديو (Veo) بنسبة 9:16.</p></div>
  <div class="aw-card"><h4>٢) ارفع الفيلم (أو صورة البطاقة)</h4>${analysis}
   <div class="aw-row"><label class="aw-btn up primary"><span>${m ? 'استبدال الملف' : '⬆ رفع فيديو أو صورة'}</span><input type="file" accept="video/*,image/*" hidden data-fc-file></label>${m ? '<button class="aw-btn ghost" data-fc-act="clear">حذف</button>' : ''}</div>
   <p class="aw-note">يُحلَّل الملف داخل جهازك فقط: تُؤخذ الألوان من البكسلات الحقيقية، ويُفحص آخر الفيلم بحثاً عن تلاشٍ إلى الأسود. لا يُعاد ترميز الفيديو ولا يُبطَّأ ولا يُقص.</p></div>
  <div class="aw-card"><h4>٣) تفاصيل الدعوة <small>(ما تتركه فارغاً لا يظهر)</small></h4>
   <div class="aw-seg">${[['ar', 'عربي (يمين←يسار)'], ['en', 'English']].map(([k, n]) => `<button class="${f.lang === k ? 'on' : ''}" data-fc-act="lang" data-v="${k}">${n}</button>`).join('')}</div>
   ${inp('cue', 'السطر تحت البطاقة المغلقة')}${inp('occasion', 'سطر المناسبة فوق الأسماء')}${inp('names', 'الأسماء كما تظهر')}
   ${inp('date', 'التاريخ', { type: 'date', dir: 'ltr' })}<label class="fc-chk"><input type="checkbox" data-fc="weekday" ${f.weekday ? 'checked' : ''}><span>إظهار اسم اليوم</span></label>
   <div class="fc-two">${inp('start', 'يبدأ', { type: 'time', dir: 'ltr' })}${inp('end', 'ينتهي', { type: 'time', dir: 'ltr' })}</div>
   ${inp('venue', 'اسم المكان')}${inp('address', 'العنوان')}${inp('map', 'رابط الخريطة', { dir: 'ltr', ph: 'https://maps.app.goo.gl/…' })}${inp('dress', 'الزي')}
   ${inp('program', 'برنامج الحفل — سطر لكل فقرة', { area: 4, ph: '19:00 - استقبال الضيوف\n20:00 - الزفة' })}
   ${inp('rsvpName', 'الرد على الدعوة: الاسم')}${inp('rsvpPhone', 'الهاتف', { dir: 'ltr' })}${inp('rsvpEmail', 'البريد', { dir: 'ltr' })}${inp('rsvpWeb', 'الموقع', { dir: 'ltr' })}${inp('rsvpBy', 'آخر موعد للرد')}
   ${inp('host', 'المضيفون')}${inp('extra', 'أي معلومات أخرى (مواقف، سكن، هدايا، هاشتاق)', { area: 3 })}${inp('closing', 'سطر ختامي')}</div>
  <div class="aw-card"><h4>٤) المعاينة والتنزيل</h4>
   <div class="aw-row"><button class="aw-btn primary big" data-fc-act="preview" ${m ? '' : 'disabled'}>▶ معاينة بملء الشاشة</button></div>
   <div class="aw-row"><button class="aw-btn big" data-fc-act="download" ${m ? '' : 'disabled'}>⬇ تنزيل ملف HTML واحد</button></div>
   <p class="aw-note">الملف يحمل الفيلم داخله (base64) فيعمل دون إنترنت ويُرفع على أي استضافة. الخطوط من Google Fonts بخطوط بديلة احتياطية. على iPad: بعد التنزيل افتحه من «الملفات».</p></div></div>`;
}

/* ------------------------------------------------------------------ actions */
const toB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
async function upload(file) {
  F.busy = 'جارٍ تحليل الملف…'; ctx.rerender();
  try {
    const m = await analyze(file); const rec = { blob: file, w: m.w, h: m.h, bytes: file.size, transparent: false, bg: 'none', at: Date.now() };
    await store.putArt(ctx.cur().id, SLOT, rec); F.rec = rec; if (F.url) URL.revokeObjectURL(F.url); F.url = URL.createObjectURL(file);
    P().meta = { ...m, type: file.type, name: file.name }; ctx.saveDb(); ctx.toast(m.fade ? 'تم التحليل ✓ — اكتشفت تلاشياً في النهاية' : 'تم التحليل ✓');
  } catch { ctx.toast('تعذّر قراءة الملف. جرّب MP4 أو WebM أو صورة PNG/JPG', 'err'); }
  F.busy = ''; ctx.rerender();
}
async function build(embed) {
  const f = P(); let src = F.url; if (embed) src = await toB64(F.rec.blob.type ? F.rec.blob : new Blob([F.rec.blob], { type: f.meta.type }));
  return buildPage(f, src, f.meta.poster);
}
async function onClick(ev) {
  const b = ev.target.closest('[data-fc-act]'); if (!b || b.disabled) return; const a = b.dataset.fcAct, f = P();
  if (a === 'copy') { await ctx.copy(gPrompt(), 'تم النسخ ✓'); F.copied = true; ctx.rerender(); setTimeout(() => { F.copied = false; ctx.rerender(); }, 1800); }
  else if (a === 'lang') { f.lang = b.dataset.v; ctx.saveDb(); ctx.rerender(); }
  else if (a === 'clear') { await store.delArt(ctx.cur().id, SLOT); F.rec = null; f.meta = null; ctx.saveDb(); ctx.rerender(); }
  else if (a === 'end-' || a === 'end+') { f.meta.endAt = Math.min(f.meta.dur, Math.max(0.5, +(f.meta.endAt + (a === 'end+' ? 0.1 : -0.1)).toFixed(2))); ctx.saveDb(); ctx.rerender(); }
  else if (a === 'preview') {
    const url = URL.createObjectURL(new Blob([await build(false)], { type: 'text/html' })), o = document.createElement('div'); o.className = 'fc-pv';
    o.innerHTML = `<button class="aw-btn" data-x>✕ إغلاق</button><iframe title="معاينة" allow="autoplay" src="${url}"></iframe>`; o.addEventListener('click', (x) => { if (x.target.closest('[data-x]')) { o.remove(); URL.revokeObjectURL(url); } }); document.body.append(o);
  } else if (a === 'download') {
    b.disabled = true; const t = b.textContent; b.textContent = 'جارٍ التجهيز…';
    try { const h = await build(true); ctx.download(`${(f.names || 'invitation').replace(/[^\w؀-ۿ-]+/g, '-')}.html`, new Blob([h], { type: 'text/html' })); ctx.toast(`تم التجهيز ✓ (${mb(h.length)})`); } catch { ctx.toast('تعذّر تجهيز الملف (الذاكرة؟) — جرّب فيلماً أصغر', 'err'); }
    b.disabled = false; b.textContent = t;
  }
}
function onInput(ev) {
  const t = ev.target, f = P();
  if (t.dataset.fc) { f[t.dataset.fc] = t.type === 'checkbox' ? t.checked : t.value; ctx.saveDb(); if (t.type === 'checkbox') ctx.rerender(); else if (/^g(Colors|Motif|Occ)$/.test(t.dataset.fc) || t.dataset.fc === 'names' || t.dataset.fc === 'occasion') { const ta = document.querySelector('[data-fc-sel]'); if (ta) ta.value = gPrompt(); } }
  else if (t.matches('[data-fc-end]') && f.meta) { const v = +t.value; if (v >= 0.5 && v <= f.meta.dur) { f.meta.endAt = v; ctx.saveDb(); } }
}
let wired = false;
export function init(c) {
  ctx = c; if (wired) return; wired = true;
  document.addEventListener('click', (x) => { if (x.target.closest('.fc')) onClick(x); });
  document.addEventListener('input', (x) => { if (x.target.closest('.fc')) onInput(x); });
  document.addEventListener('change', (x) => { const t = x.target; if (t.matches?.('[data-fc-file]') && t.files?.[0]) { const file = t.files[0]; t.value = ''; upload(file); } });
  document.addEventListener('focusin', (x) => { if (x.target.matches?.('[data-fc-sel]')) x.target.select(); });
}
export const reset = () => { F.pid = null; F.rec = null; };
