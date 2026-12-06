// «مرشد الرسومات» — a 5-step wizard that takes a non-designer from an idea to a themed invitation with Midjourney artwork.
// Midjourney has no usable API, so the loop is: copy a ready prompt → generate in Midjourney → upload the picture here.
// This module owns its state (persisted in project.priv.art for resume-after-refresh) and talks to the studio through `ctx`.
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { loadData, slotPrompt, anchorPrompt, srefText, MJ_URL } from './prompts.js';
import * as store from './artstore.js';
import { shrink, decode, removeBg, edgeRemove, encode, kb, transparency } from './imgproc.js';
import { seedRecords } from './seed.js';

const STEPS = ['اختر المظهر', 'صورة الأسلوب', 'الخانات', 'المعاينة والتحسين', 'حفظ الثيم'];
const NEXT = ['اختر مظهراً يعجبك، ثم اضغط «التالي».', 'ولّد ٤ صور في Midjourney، اختر أجملها وارفعها هنا.', 'لكل خانة: انسخ البرومبت ← ولّد الصورة ← ارفعها. ويمكنك التخطي.', 'شاهد الدعوة كاملة، وعدّل الألوان والحركة إن أردت.', 'سمِّ الثيم واحفظه لتستخدمه في دعوات أخرى.'];
const HEAVY = 400 * 1024, EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }, MIME = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const W = { ready: false, loading: false, pid: null, D: null, art: {}, busy: null, msg: '', err: '', bulk: { open: false, items: [], sel: -1 }, showOrig: {}, themes: null, copied: '', saving: false };
let ctx;

const A = () => (ctx.cur().priv.art ||= { step: 1, presetId: null, opts: { initials: '', venueType: 'hall', audience: 'women' }, sref: '', i: 0, skipped: {}, view: 'wizard', themeName: '' });
const save = () => ctx.saveDb();
const preset = () => W.D?.byId[A().presetId];
const slotDef = (id) => W.D.slots.find((s) => s.id === id);
const urlOf = (slot) => (W.art[slot] ? store.urlFor(W.pid, slot, W.art[slot]) : null);
const bi = (u) => (u ? `style="background-image:url('${u}')"` : '');

/* ------------------------------------------------------------------ data + assets */
export async function preload(pid) {
  const art = await store.listArt(pid); for (const [slot, rec] of Object.entries(art)) store.urlFor(pid, slot, rec);
  if (pid === ctx?.cur().id) { W.art = art; W.pid = pid; }
  return art;
}
async function ensure() {
  if (W.loading) return; const pid = ctx.cur().id; if (W.ready && W.pid === pid) return;
  W.loading = true; W.err = '';
  try { W.D = await loadData(); await preload(pid); W.pid = pid; W.ready = true; }
  catch { W.err = 'تعذّر تحميل ملفات الإعدادات (presets.json / prompt-templates.json). تأكد أنها داخل مجلد data.'; }
  W.loading = false; ctx.renderPanel();
}
/** keep project.data.assets pointing at the stored art (`idb:` refs are resolved to blob URLs when pushed to the preview) */
function syncAssets() {
  const d = ctx.D(); d.assets ||= {};
  for (const s of W.D.slots) { if (W.art[s.id]) d.assets[s.assetKey] = `idb:${s.id}`; else if (String(d.assets[s.assetKey] || '').startsWith('idb:')) delete d.assets[s.assetKey]; }
}
async function putSlot(slot, rec) { W.art[slot] = rec; await store.putArt(W.pid, slot, rec); store.urlFor(W.pid, slot, rec); }
async function dropSlot(slot) { delete W.art[slot]; await store.delArt(W.pid, slot); store.urlFor(W.pid, slot, null); }
const msg = (m) => { W.msg = m; if (W.busy) ctx.renderPanel(); };

/* ------------------------------------------------------------------ processing a picture */
async function processFile(file, def) {
  const transparent = !!def.transparent;
  const s = await shrink(file, { maxW: def.w, transparent });
  if (!transparent) return { blob: s.blob, w: s.w, h: s.h, bytes: s.blob.size, transparent: false, bg: 'none', at: Date.now() };
  const orig = s.blob; msg('جارٍ إزالة الخلفية…');
  const r = await removeBg(s.canvas, { onStatus: msg }), out = await encode(r.canvas, true);
  return { blob: out, orig, w: r.canvas.width, h: r.canvas.height, bytes: out.size, transparent: true, bg: r.method, at: Date.now() };
}
async function handleUpload(slot, file) {
  const def = slotDef(slot); if (!file || !def) return;
  W.busy = slot; W.msg = 'جارٍ تجهيز الصورة…'; ctx.renderPanel();
  try {
    const big = file.size > 6 * 1048576; const rec = await processFile(file, def);
    await putSlot(slot, rec); syncAssets(); delete A().skipped[slot]; ctx.commit(false);
    ctx.toast(big ? 'الصورة كبيرة، صغّرتها تلقائياً ✓' : 'تم رفع الصورة ✓');
  } catch { ctx.toast('تعذّر قراءة الصورة. جرّب صورة PNG أو JPG أو WebP أخرى', 'err'); }
  W.busy = null; W.msg = ''; ctx.renderPanel();
}
async function redoRemoval(slot, mode) {
  const rec = W.art[slot], def = slotDef(slot); if (!rec?.orig) return;
  W.busy = slot; W.msg = 'جارٍ إعادة المحاولة…'; ctx.renderPanel();
  try {
    const img = await decode(rec.orig), c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
    const r = await removeBg(c, { onStatus: msg, mode, tol: mode === 'edge' ? 70 : 34 }), out = await encode(r.canvas, true);
    await putSlot(slot, { ...rec, blob: out, bytes: out.size, bg: r.method, at: Date.now() }); ctx.commit(false); ctx.toast(r.method === 'ai' ? 'تمت الإزالة بالذكاء الاصطناعي ✓' : 'تمت الإزالة السريعة ✓');
  } catch { ctx.toast('تعذّرت إعادة المحاولة', 'err'); }
  W.busy = null; W.msg = ''; ctx.renderPanel(); void def;
}
async function useOriginal(slot) { const rec = W.art[slot]; if (!rec?.orig) return; await putSlot(slot, { ...rec, blob: rec.orig, bytes: rec.orig.size, bg: 'none', at: Date.now() }); ctx.commit(false); ctx.renderPanel(); ctx.toast('استُخدمت الصورة الأصلية'); }

/* ------------------------------------------------------------------ small views */
const esc = (s) => ctx.esc(s);
const TU = new Map(); const thumbUrl = (t) => { if (!TU.has(t.id)) TU.set(t.id, URL.createObjectURL(t.thumb)); return TU.get(t.id); };
const recipes = (forId) => { const r = (W.D.templates.recipes || []).filter((x) => x.for === forId); return r.length ? `<details class="aw-rc"><summary>وصفات جاهزة من الموقع (${r.length})</summary>${r.map((x) => `<p class="aw-note">${esc(x.title)}</p><textarea class="aw-ta" readonly rows="5" data-aw-sel>${esc(x.text)}</textarea><div class="aw-row"><button class="aw-btn" data-aw="copy" data-v="r:${x.id}">${W.copied === 'r:' + x.id ? 'تم النسخ ✓' : 'نسخ الوصفة'}</button></div>`).join('')}</details>` : ''; };
function prompt(slot) { return slotPrompt(W.D, preset() || W.D.presets.presets[0], A().opts, A().sref, slot); }

/** schematic phone/envelope diagram: the slot being worked on glows; everything else is dimmed. Uses the real uploaded art when there is some. */
function mock(slotId) {
  const th = ctx.D().theme, B = ctx.BASE, on = (...ids) => (ids.includes(slotId) ? 'hl' : 'dim'), U = urlOf;
  const builtin = (n) => `${B}themes/${th}/${n}.svg`;
  if (slotId === 'hero') return `<div class="mk mk-cover"><div class="mk-h ${on('hero')}" ${bi(U('hero') || builtin('hero-sky'))}><i>${esc(A().opts.initials || 'S ♥ A')}</i></div><div class="mk-l"></div><div class="mk-l s"></div><div class="mk-l"></div></div>`;
  if (slotId === 'envelope-cover') return `<div class="mk mk-cover"><div class="mk-h ${on('envelope-cover')}" ${bi(U('envelope-cover'))}><i>✦</i></div></div>`;
  if (['envelope', 'flap', 'ribbon'].includes(slotId)) return `<div class="mk mk-env"><div class="mk-eb ${on('envelope')}" ${bi(U('envelope'))}></div><div class="mk-ef ${on('flap')}" ${bi(U('flap'))}></div><div class="mk-er ${on('ribbon')}" ${bi(U('ribbon'))}></div><div class="mk-seal"></div></div>`;
  if (slotId === 'frame') return `<div class="mk mk-frame"><div class="mk-cd"><b>١٤</b><b>٠٦</b><b>٢٢</b></div><div class="mk-fr ${on('frame')}" ${bi(U('frame') || builtin('frame'))}></div></div>`;
  if (slotId === 'clouds') return `<div class="mk mk-story"><div class="mk-cl ${on('clouds')}" ${bi(U('clouds') || builtin('clouds'))}></div><div class="mk-l"></div><div class="mk-l s"></div><div class="mk-l"></div></div>`;
  if (/^icon-/.test(slotId)) return `<div class="mk mk-tl">${Array.from({ length: 8 }, (_, i) => `<div class="mk-ti"><span class="${on(`icon-${i + 1}`)}" ${bi(U(`icon-${i + 1}`))}>${i + 1}</span><em></em></div>`).join('')}</div>`;
  return `<div class="mk mk-venue"><div class="mk-vn ${on('venue-dark')}" ${bi(U('venue-dark') || builtin('venue'))}><div class="mk-l"></div><div class="mk-l s"></div></div></div>`;
}
const stepBar = () => { const a = A(); return `<div class="aw-top"><div class="aw-steps">${STEPS.map((n, i) => `<button class="aw-st ${a.step === i + 1 ? 'on' : ''} ${a.step > i + 1 ? 'done' : ''}" data-aw="step" data-v="${i + 1}" aria-label="${n}"><b>${i + 1}</b><span>${n}</span></button>`).join('')}</div><div class="aw-prog" role="progressbar" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${a.step}"><i style="width:${(a.step / 5) * 100}%"></i></div><p class="aw-say"><b>الخطوة ${a.step} من 5</b> — ${NEXT[a.step - 1]}</p></div>`; };
const nav = (back, primary, extra = '') => `<div class="aw-bar">${back ? `<button class="aw-btn ghost" data-aw="${back[0]}" ${back[2] ? `data-v="${back[2]}"` : ''}>${back[1]}</button>` : '<span></span>'}${extra}<button class="aw-btn primary" data-aw="${primary[0]}" ${primary[2] != null ? `data-v="${primary[2]}"` : ''} ${primary[3] ? 'disabled' : ''}>${primary[1]}</button></div>`;
const fileBtn = (key, label, multiple = false) => `<label class="aw-btn up"><span>${label}</span><input type="file" accept="image/png,image/webp,image/jpeg,image/*" ${multiple ? 'multiple' : ''} hidden data-awf="${key}"></label>`;
const cb = (url, cls = '') => `<div class="aw-chk ${cls}">${url ? `<img src="${url}" alt="">` : ''}</div>`;

/* ---- step 1 */
function step1() {
  const a = A(), P = W.D.presets, o = P.options;
  const cards = P.presets.map((p) => `<button class="aw-pc ${a.presetId === p.id ? 'on' : ''}" data-aw="preset" data-v="${p.id}"><div class="aw-sw">${p.swatches.map((c) => `<i style="background:${c}"></i>`).join('')}</div><b>${esc(p.name)}</b><small>${esc(p.mood)}</small></button>`).join('');
  const seg = (key, map, cur) => `<div class="aw-seg">${Object.entries(map).map(([k, v]) => `<button class="${cur === k ? 'on' : ''}" data-aw="opt" data-k="${key}" data-v="${k}">${esc(v.ar)}</button>`).join('')}</div>`;
  return `<div class="aw-grid">${cards}</div>
  <div class="aw-card"><h4>تفاصيل إضافية (اختيارية)</h4>
   <label class="aw-f"><span>الحرفان الأولان من الاسمين</span><input data-awi="initials" maxlength="6" value="${esc(a.opts.initials)}" placeholder="S ♥ A" dir="ltr"></label>
   <p class="aw-l">نوع المكان</p>${seg('venueType', o.venueTypes, a.opts.venueType)}<p class="aw-l">الجمهور</p>${seg('audience', o.audiences, a.opts.audience)}</div>
  <div class="aw-card soft"><p class="aw-note">لا تحتاج معرفة بالتصميم: اختيارك هنا يحدد الألوان والعناصر في كل البرومبتات تلقائياً.</p><button class="aw-btn" data-aw="seed">✨ جرّب بصور تجريبية (بدون رفع شيء)</button></div>
  ${nav(null, ['next1', 'التالي: صورة الأسلوب ←', null, !a.presetId])}`;
}
/* ---- step 2 */
function step2() {
  const a = A(), p = preset(), anchor = urlOf('_anchor');
  return `<div class="aw-card"><h4>١) انسخ البرومبت الرئيسي</h4><textarea class="aw-ta" readonly rows="6" data-aw-sel>${esc(anchorPrompt(W.D, p, a.opts))}</textarea>
  <div class="aw-row"><button class="aw-btn primary" data-aw="copy" data-v="anchor">${W.copied === 'anchor' ? 'تم النسخ ✓' : 'نسخ البرومبت'}</button><a class="aw-btn" href="${MJ_URL}" target="_blank" rel="noopener">فتح Midjourney ↗</a></div>${recipes('anchor')}</div>
  <div class="aw-card"><h4>٢) ولّد ٤ صور، ثم ارفع المفضلة</h4>${anchor ? cb(anchor, 'tall') : '<div class="aw-empty">لم تُرفع صورة بعد</div>'}
   <div class="aw-row">${fileBtn('anchor', anchor ? 'تغيير الصورة' : 'رفع الصورة المفضلة')}${anchor ? '<button class="aw-btn ghost" data-aw="anchor-del">حذف</button>' : ''}</div>
   ${anchor ? `<div class="aw-tip"><b>الآن في Midjourney:</b> اسحب هذه الصورة إلى خانة <b>Style Reference</b>. هذا يجعل كل الصور القادمة بنفس الأسلوب.</div>` : ''}</div>
  <div class="aw-card"><h4>٣) رمز الأسلوب (sref) — اختياري</h4><p class="aw-note">بعد رفع الصورة في Style Reference سيعطيك Midjourney رمزاً (رقماً). الصقه هنا أو الصق رابط الصورة، وسأضيفه تلقائياً لكل برومبت.</p>
   <label class="aw-f"><input data-awi="sref" value="${esc(a.sref)}" placeholder="مثال: 1234567890  أو  https://…" dir="ltr"></label>${a.sref ? `<p class="aw-mono">${esc(srefText(a.sref))}</p>` : ''}</div>
  ${nav(['step', '→ السابق', 1], ['step', 'التالي: الخانات ←', 3], !anchor ? '<span class="aw-warn">ينصح برفع صورة الأسلوب أولاً</span>' : '')}`;
}
/* ---- step 3 */
const status = (s) => (W.art[s.id] ? (W.art[s.id].seed ? 'seed' : 'ok') : A().skipped[s.id] ? 'skip' : 'todo');
function step3() {
  const a = A(), S = W.D.slots, i = Math.min(a.i, S.length - 1), s = S[i], st = status(s), rec = W.art[s.id], busy = W.busy === s.id;
  if (W.bulk.open) return bulk();
  const done = S.filter((x) => W.art[x.id] || a.skipped[x.id]).length;
  const chips = S.map((x, k) => `<button class="aw-dot ${status(x)} ${k === i ? 'cur' : ''}" data-aw="slot" data-v="${k}" aria-label="${esc(x.title)}">${/^icon-/.test(x.id) ? x.id.slice(5) : k + 1}</button>`).join('');
  const result = busy ? `<div class="aw-busy"><i></i><p>${esc(W.msg || 'جارٍ العمل…')}</p></div>` : rec ? resultBlock(s, rec) : `<div class="aw-empty">${s.transparent ? 'سيُزال خلفية الصورة تلقائياً بعد الرفع' : 'لم تُرفع صورة — يُستخدم الرسم المدمج'}</div>`;
  return `<div class="aw-card slotbar"><div class="aw-prog sm"><i style="width:${(done / S.length) * 100}%"></i></div><p class="aw-note">${done} من ${S.length} خانات جاهزة أو متخطّاة</p><div class="aw-dots">${chips}</div><button class="aw-btn" data-aw="bulk-open">🗂 رفع مجمّع لعدة صور</button></div>
  <div class="aw-slot"><div class="aw-mk">${mock(s.id)}<p class="aw-cap">${esc(s.where)}</p></div>
   <div class="aw-main"><h3>${i + 1}/${S.length} — ${esc(s.title)} <small>${s.aspect}${s.transparent ? ' · شفافة' : ''}</small></h3><p class="aw-note">${esc(s.tip)}</p>
    <textarea class="aw-ta" readonly rows="6" data-aw-sel>${esc(prompt(s))}</textarea>
    <div class="aw-row"><button class="aw-btn primary" data-aw="copy" data-v="${s.id}">${W.copied === s.id ? 'تم النسخ ✓' : 'نسخ البرومبت'}</button><a class="aw-btn" href="${MJ_URL}" target="_blank" rel="noopener">فتح Midjourney ↗</a></div>
    ${recipes(s.id)}<div class="aw-row">${fileBtn(`slot:${s.id}`, rec ? 'استبدال الصورة' : '⬆ رفع الصورة')}${rec ? '<button class="aw-btn ghost" data-aw="slot-del">حذف</button>' : ''}</div>${result}</div></div>
  ${nav(['slot', '→ السابق', Math.max(0, i - 1)], i < S.length - 1 ? ['slot-next', st === 'ok' || st === 'seed' ? 'التالي ←' : 'تخطّي هذه الخانة ←'] : ['step', 'إنهاء: المعاينة ←', 4])}`;
}
function resultBlock(s, rec) {
  const showO = W.showOrig[s.id] && rec.orig, url = showO ? URL.createObjectURL(rec.orig) : urlOf(s.id);
  const tag = rec.seed ? 'صورة تجريبية' : rec.bg === 'ai' ? 'إزالة بالذكاء الاصطناعي' : rec.bg === 'edge' ? 'إزالة سريعة' : s.transparent ? 'الأصل' : 'جاهزة';
  return `<div class="aw-res">${cb(url, `${s.transparent ? 'checker' : ''} ${s.aspect === '9:16' ? 'tall' : ''}`)}<p class="aw-meta"><b>${tag}</b> · ${rec.w}×${rec.h} · ${kb(rec.bytes)}</p>
   ${rec.orig ? `<div class="aw-seg"><button class="${!showO ? 'on' : ''}" data-aw="orig" data-v="0">بعد</button><button class="${showO ? 'on' : ''}" data-aw="orig" data-v="1">قبل</button></div><div class="aw-row"><button class="aw-btn" data-aw="redo" data-v="ai">🔁 إعادة (ذكاء اصطناعي)</button><button class="aw-btn" data-aw="redo" data-v="edge">إزالة أقوى</button><button class="aw-btn ghost" data-aw="useorig">استخدم الأصل</button></div>` : ''}</div>`;
}
function bulk() {
  const S = W.D.slots, B = W.bulk, items = B.items;
  const grid = items.length ? `<div class="aw-bgrid">${items.map((it, k) => `<button class="aw-bi ${B.sel === k ? 'sel' : ''} ${it.slot ? 'used' : ''}" data-aw="bsel" data-v="${k}"><img src="${it.url}" alt="">${it.slot ? `<em>${esc(slotDef(it.slot).title)}</em>` : ''}</button>`).join('')}</div>` : '<div class="aw-empty">اختر عدة صور من جهازك دفعة واحدة</div>';
  return `<div class="aw-card"><h4>رفع مجمّع</h4><p class="aw-note">١) ارفع الصور كلها. ٢) المس صورة. ٣) المس الخانة التي تناسبها. لا حاجة لتغيير أسماء الملفات.</p>
   <div class="aw-row">${fileBtn('bulk', '⬆ اختيار صور متعددة', true)}${B.sel >= 0 ? '<button class="aw-btn" data-aw="bsplit">✂ قصّ كشبكة 2×2</button>' : ''}<button class="aw-btn ghost" data-aw="bulk-close">← رجوع للخانات</button></div>${W.busy === 'bulk' ? `<div class="aw-busy"><i></i><p>${esc(W.msg || 'جارٍ العمل…')}</p></div>` : ''}${grid}
   <p class="aw-l">${B.sel >= 0 ? 'الآن المس الخانة:' : 'اختر صورة أولاً'}</p><div class="aw-slotlist ${B.sel < 0 ? 'off' : ''}">${S.map((s) => `<button class="aw-sl ${status(s)}" data-aw="bassign" data-v="${s.id}">${esc(s.title)}${W.art[s.id] ? ' ✓' : ''}</button>`).join('')}</div></div>`;
}
/* ---- step 4 */
function quality() {
  const out = [], S = W.D.slots; let total = 0;
  const miss = S.filter((s) => !W.art[s.id]);
  if (miss.length) out.push(['warn', `${miss.length} خانات بلا صورة (${miss.slice(0, 6).map((s) => s.title).join('، ')}${miss.length > 6 ? '…' : ''}) — سيُستخدم الرسم المدمج لها.`]);
  for (const s of S) {
    const r = W.art[s.id]; if (!r) continue; total += r.bytes;
    if (r.seed) { out.push(['info', `«${s.title}»: صورة تجريبية — استبدلها بصورة Midjourney الحقيقية.`]); continue; }
    if (r.w < s.min) out.push(['warn', `«${s.title}»: الصورة صغيرة (${r.w}px) وقد تبدو ضبابية. الأفضل ${s.min}px أو أكثر — جرّب Upscale في Midjourney.`]);
    if (r.bytes > HEAVY) out.push(['warn', `«${s.title}»: ثقيلة (${kb(r.bytes)}). ستبطئ فتح الدعوة على الجوال.`]);
    if (s.transparent && r.bg !== 'none' && r.canvasT === undefined && r.bg === 'edge') out.push(['info', `«${s.title}»: أُزيلت الخلفية بالطريقة السريعة — تأكد من الحواف على اللوحة المربعة.`]);
  }
  if (total > 3 * 1048576) out.push(['warn', `وزن الصور الإجمالي ${kb(total)} — كبير. الأفضل أقل من ٣ ميغابايت.`]);
  out.push(['info', 'تذكير: افتح كل صورة وتأكد أنها بلا حروف أو كلمات مطبوعة داخل الرسم (Midjourney يخطئ في الكتابة).']);
  return { out, total };
}
function step4() {
  const d = ctx.D(), q = quality(), m = d.motion || {}, ns = d.nameStyle?.scale ?? 1, mv = m.dist ?? 1;
  const sl = (key, label, val, min, max, st, fmt) => `<label class="aw-sli"><span>${label} <b>${fmt(val)}</b></span><input type="range" data-awr="${key}" min="${min}" max="${max}" step="${st}" value="${val}"></label>`;
  return `<div class="aw-card"><h4>معاينة الدعوة الحقيقية</h4><p class="aw-note">تظهر بالصور التي رفعتها. الخانات الفارغة تبقى بالرسم المدمج.</p><button class="aw-btn primary big" data-aw="present">▶ معاينة بملء الشاشة</button></div>
  <div class="aw-card"><h4>تحسين سريع</h4><div class="aw-row tw"><span>الألوان</span><button class="aw-btn" data-aw="tw" data-v="lighter">☀ أفتح</button><button class="aw-btn" data-aw="tw" data-v="deeper">🌙 أغمق</button><button class="aw-btn ghost" data-aw="tw" data-v="reset">↺</button></div>
   ${sl('motion', 'قوة الحركة', mv, 0.4, 1.8, 0.1, (v) => `${Math.round(v * 100)}٪`)}${sl('names', 'حجم الأسماء', ns, 0.7, 1.4, 0.05, (v) => `${Math.round(v * 100)}٪`)}</div>
  ${W.art['envelope-cover'] ? `<div class="aw-card"><h4>طريقة فتح الغلاف</h4><div class="aw-seg">${[['doors', 'مصراعان ينفتحان'], ['dissolve', 'ذوبان نحو الختم']].map(([k, n]) => `<button class="${(d.motion?.cover || 'doors') === k ? 'on' : ''}" data-aw="cover" data-v="${k}">${n}</button>`).join('')}</div></div>` : ''}
  <div class="aw-card"><h4>فحص الجودة <small>الوزن الكلي ${kb(q.total)}</small></h4><ul class="aw-q">${q.out.map(([l, t]) => `<li class="${l}">${esc(t)}</li>`).join('')}</ul></div>
  ${nav(['step', '→ السابق', 3], ['step', 'التالي: حفظ الثيم ←', 5])}`;
}
/* ---- step 5 + themes */
function step5() {
  const a = A(), p = preset(), n = Object.keys(W.art).filter((k) => !k.startsWith('_')).length;
  return `<div class="aw-card"><h4>احفظ كل ما صنعته كثيم</h4><p class="aw-note">يُحفظ: ${n} صورة جاهزة + المظهر + البرومبتات + رمز الأسلوب. لاستخدامه لاحقاً في أي دعوة جديدة بنقرتين.</p>
   <label class="aw-f"><span>اسم الثيم</span><input data-awi="themeName" value="${esc(a.themeName || (p ? p.name : ''))}" placeholder="مثال: ورد لعائلة الصالح"></label>
   <button class="aw-btn primary big" data-aw="theme-save" ${W.saving ? 'disabled' : ''}>${W.saving ? 'جارٍ الحفظ…' : '💾 حفظ كثيم'}</button></div>
  <div class="aw-card soft"><button class="aw-btn" data-aw="view" data-v="themes">📚 الثيمات المحفوظة</button>${store.state.persistent ? '' : '<p class="aw-warn">التخزين الدائم غير متاح في هذا المتصفح (وضع التصفح الخاص؟). ستضيع الصور عند الإغلاق — صدّر الثيم zip.</p>'}</div>
  ${nav(['step', '→ السابق', 4], ['view', 'عرض الثيمات', 'themes'])}`;
}
function themesView() {
  const T = W.themes;
  if (!T) { store.listThemes().then((t) => { W.themes = t; ctx.renderPanel(); }); return '<div class="aw-busy"><i></i><p>جارٍ التحميل…</p></div>'; }
  const cards = T.length ? `<div class="aw-tgrid">${T.map((t) => `<div class="aw-tc"><div class="aw-th" ${bi(t.thumb ? thumbUrl(t) : '')}></div><b>${esc(t.name)}</b><small>${new Date(t.at).toLocaleDateString('ar')} · ${Object.keys(t.slots).length} صورة</small>
    <div class="aw-row"><button class="aw-btn primary" data-aw="theme-new" data-v="${t.id}">دعوة جديدة</button><button class="aw-btn" data-aw="theme-apply" data-v="${t.id}">طبّق هنا</button></div><div class="aw-row"><button class="aw-btn ghost" data-aw="theme-zip" data-v="${t.id}">⬇ zip</button><button class="aw-btn ghost" data-aw="theme-del" data-v="${t.id}">حذف</button></div></div>`).join('')}</div>` : '<div class="aw-empty">لا توجد ثيمات محفوظة بعد</div>';
  return `<div class="aw-card"><h4>الثيمات المحفوظة</h4>${cards}<div class="aw-row">${fileBtn('theme-zip', '⬆ استيراد ثيم (zip)').replace('image/png,image/webp,image/jpeg,image/*', '.zip,application/zip')}<button class="aw-btn ghost" data-aw="view" data-v="wizard">← رجوع للمرشد</button></div></div>`;
}

export function html() {
  const a = A();
  if (W.err) return `<div class="aw"><div class="aw-card"><p class="aw-warn">${esc(W.err)}</p></div></div>`;
  if (!W.ready || W.pid !== ctx.cur().id) { ensure(); return '<div class="aw"><div class="aw-busy"><i></i><p>جارٍ التحضير…</p></div></div>'; }
  if (a.view === 'themes') return `<div class="aw">${themesView()}</div>`;
  const body = [step1, step2, step3, step4, step5][a.step - 1]();
  return `<div class="aw">${stepBar()}${body}</div>`;
}

/* ------------------------------------------------------------------ actions */
function persist(fn) { fn(A()); save(); }
const goStep = (n) => { persist((a) => { a.step = n; a.view = 'wizard'; }); W.bulk.open = false; ctx.renderPanel(); document.getElementById('panel')?.scrollTo?.({ top: 0 }); };
async function applyPreset() { const p = preset(), d = ctx.D(); d.theme = p.baseTheme; d.palette = { ...p.appPalette }; ctx.commit(false); ctx.push({ reset: true, envelope: true }); }

/* ---- themes */
async function thumbOf() {
  const src = W.art.hero || W.art.venue || W.art.frame || W.art.clouds; if (!src) return null;
  const img = await decode(src.blob), c = document.createElement('canvas'), s = 360 / img.width; c.width = 360; c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return encode(c, false);
}
async function saveTheme() {
  const a = A(), p = preset(); W.saving = true; ctx.renderPanel();
  try {
    const slots = {}, prompts = {};
    for (const s of W.D.slots) { const r = W.art[s.id]; prompts[s.id] = prompt(s); if (r) slots[s.id] = { blob: r.blob, w: r.w, h: r.h, bytes: r.bytes, transparent: r.transparent, bg: r.bg, seed: !!r.seed }; }
    if (!Object.keys(slots).length) { ctx.toast('لا توجد صور لحفظها بعد', 'err'); W.saving = false; return ctx.renderPanel(); }
    const name = (a.themeName || p?.name || 'ثيم').trim(), t = { id: `t${Date.now().toString(36)}`, name, at: Date.now(), presetId: a.presetId, sref: a.sref, opts: a.opts, baseTheme: ctx.D().theme, appPalette: { ...ctx.D().palette }, slots, prompts, thumb: await thumbOf() };
    await store.putTheme(t); W.themes = null; ctx.toast(`حُفظ الثيم «${name}» ✓`);
  } catch { ctx.toast('تعذّر حفظ الثيم', 'err'); }
  W.saving = false; ctx.renderPanel();
}
async function applyTheme(t, pid = ctx.cur().id) {
  const isCur = pid === ctx.cur().id;
  if (isCur) { for (const s of Object.keys(W.art)) if (!s.startsWith('_')) await dropSlot(s); }
  for (const [slot, r] of Object.entries(t.slots)) { const rec = { ...r, at: Date.now() }; if (isCur) await putSlot(slot, rec); else await store.putArt(pid, slot, rec); }
  const d = ctx.projectData(pid); d.theme = t.baseTheme || d.theme; d.palette = { ...t.appPalette };
  const pr = ctx.projectPriv(pid); pr.art = { ...(pr.art || {}), step: 4, presetId: t.presetId, opts: { ...t.opts }, sref: t.sref || '', i: 0, skipped: {}, view: 'wizard', themeName: t.name };
  d.assets ||= {}; for (const s of W.D.slots) { if (t.slots[s.id]) d.assets[s.assetKey] = `idb:${s.id}`; else if (String(d.assets[s.assetKey] || '').startsWith('idb:')) delete d.assets[s.assetKey]; }
}
async function themeZip(t) {
  const files = { 'theme.json': strToU8(JSON.stringify({ v: 1, id: t.id, name: t.name, at: t.at, presetId: t.presetId, sref: t.sref, opts: t.opts, baseTheme: t.baseTheme, appPalette: t.appPalette, prompts: t.prompts, slots: Object.fromEntries(Object.entries(t.slots).map(([k, v]) => [k, { w: v.w, h: v.h, transparent: v.transparent, bg: v.bg, seed: v.seed, ext: EXT[v.blob.type] || 'png' }])) }, null, 1)) };
  for (const [k, v] of Object.entries(t.slots)) files[`images/${k}.${EXT[v.blob.type] || 'png'}`] = new Uint8Array(await v.blob.arrayBuffer());
  if (t.thumb) files[`thumb.${EXT[t.thumb.type] || 'png'}`] = new Uint8Array(await t.thumb.arrayBuffer());
  return new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' });
}
async function importZip(file) {
  try {
    const z = unzipSync(new Uint8Array(await file.arrayBuffer())), meta = JSON.parse(strFromU8(z['theme.json'] || (() => { throw new Error('x'); })())), slots = {};
    for (const [k, m] of Object.entries(meta.slots)) { const b = z[`images/${k}.${m.ext}`]; if (b) slots[k] = { blob: new Blob([b], { type: MIME[m.ext] }), w: m.w, h: m.h, bytes: b.length, transparent: m.transparent, bg: m.bg, seed: m.seed }; }
    const th = Object.keys(z).find((n) => n.startsWith('thumb.')), thumb = th ? new Blob([z[th]], { type: MIME[th.split('.').pop()] }) : null;
    await store.putTheme({ ...meta, id: `t${Date.now().toString(36)}`, at: Date.now(), slots, thumb }); W.themes = null; ctx.toast('تم استيراد الثيم ✓');
  } catch { ctx.toast('الملف ليس ثيماً صالحاً (zip من هذا الاستوديو)', 'err'); }
  ctx.renderPanel();
}

async function splitGrid() {
  const B = W.bulk, it = B.items[B.sel]; if (!it) return ctx.toast('اختر الصورة أولاً', 'err');
  try {
    const img = await decode(it.file), w2 = Math.floor(img.width / 2), h2 = Math.floor(img.height / 2), out = [];
    for (let k = 0; k < 4; k++) {
      const c = document.createElement('canvas'); c.width = w2; c.height = h2; c.getContext('2d').drawImage(img, (k % 2) * w2, (k >> 1) * h2, w2, h2, 0, 0, w2, h2);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.93)), file = new File([blob], `grid-${k + 1}.jpg`, { type: 'image/jpeg' }); out.push({ file, url: URL.createObjectURL(file), slot: null });
    }
    B.items.splice(B.sel, 1, ...out); B.sel = -1; ctx.toast('قُصّت إلى ٤ صور ✓');
  } catch { ctx.toast('تعذّر قص الصورة', 'err'); }
  ctx.renderPanel();
}
/* ---- dispatcher */
async function onClick(e) {
  const b = e.target.closest('[data-aw]'); if (!b || b.disabled) return; const k = b.dataset.aw, v = b.dataset.v, a = A();
  switch (k) {
    case 'step': return goStep(+v);
    case 'view': persist((x) => { x.view = v; }); if (v === 'themes') W.themes = null; return ctx.renderPanel();
    case 'preset': persist((x) => { x.presetId = v; }); return ctx.renderPanel();
    case 'opt': persist((x) => { x.opts[b.dataset.k] = v; }); return ctx.renderPanel();
    case 'next1': await applyPreset(); return goStep(2);
    case 'seed': { const p = preset() || W.D.presets.presets[0]; persist((x) => { x.presetId = p.id; }); W.busy = 'seed'; ctx.toast('أجهّز الصور التجريبية…'); const recs = await seedRecords(p); for (const [slot, r] of Object.entries(recs)) await putSlot(slot, r); await applyPreset(); syncAssets(); ctx.commit(false); W.busy = null; ctx.toast('جاهزة — تصفّح الخطوات ✓'); return goStep(3); }
    case 'copy': { const text = v.startsWith('r:') ? W.D.templates.recipes.find((x) => x.id === v.slice(2)).text : v === 'anchor' ? anchorPrompt(W.D, preset(), a.opts) : prompt(slotDef(v)); await ctx.copy(text, 'تم النسخ ✓'); W.copied = v; ctx.renderPanel(); setTimeout(() => { if (W.copied === v) { W.copied = ''; ctx.renderPanel(); } }, 1800); return; }
    case 'anchor-del': await dropSlot('_anchor'); return ctx.renderPanel();
    case 'slot': persist((x) => { x.i = +v; }); return ctx.renderPanel();
    case 'slot-next': { const s = W.D.slots[a.i]; persist((x) => { if (!W.art[s.id]) x.skipped[s.id] = true; x.i = Math.min(W.D.slots.length - 1, x.i + 1); }); return ctx.renderPanel(); }
    case 'slot-del': { const s = W.D.slots[a.i]; await dropSlot(s.id); syncAssets(); ctx.commit(false); return ctx.renderPanel(); }
    case 'orig': W.showOrig[W.D.slots[a.i].id] = v === '1'; return ctx.renderPanel();
    case 'redo': return redoRemoval(W.D.slots[a.i].id, v);
    case 'useorig': return useOriginal(W.D.slots[a.i].id);
    case 'bulk-open': W.bulk.open = true; return ctx.renderPanel();
    case 'bulk-close': W.bulk.open = false; return ctx.renderPanel();
    case 'bsel': W.bulk.sel = W.bulk.sel === +v ? -1 : +v; return ctx.renderPanel();
    case 'bassign': { const it = W.bulk.items[W.bulk.sel]; if (!it) return ctx.toast('اختر صورة أولاً', 'err'); it.slot = v; W.bulk.items.forEach((x, i) => { if (i !== W.bulk.sel && x.slot === v) x.slot = null; }); W.bulk.sel = -1; await handleUpload(v, it.file); W.busy = null; return ctx.renderPanel(); }
    case 'cover': { const d = ctx.D(); (d.motion ||= {}).cover = v; ctx.commit(false); ctx.push({ reset: true, envelope: true }); return ctx.renderPanel(); }
    case 'bsplit': return splitGrid();
    case 'present': return ctx.present('phone');
    case 'tw': { const d = ctx.D(); if (v === 'reset') { d.palette = { ...(preset()?.appPalette || {}) }; } else ctx.tweak(d, v); ctx.commit(false); ctx.push(); return ctx.renderPanel(); }
    case 'theme-save': return saveTheme();
    case 'theme-new': { const t = W.themes.find((x) => x.id === v); const p = await ctx.createProject(t.baseTheme, t.name); await applyTheme(t, p.id); await ctx.afterSwitch(p.id); ctx.toast(`دعوة جديدة من «${t.name}» ✓ — املأ الأسماء والتاريخ`); return; }
    case 'theme-apply': { const t = W.themes.find((x) => x.id === v); await applyTheme(t); syncAssets(); ctx.commit(true); ctx.push({ reset: true, envelope: true }); ctx.toast(`طُبّق «${t.name}» ✓ — يمكنك التراجع ↶`); persist((x) => { x.view = 'wizard'; x.step = 4; }); return ctx.renderPanel(); }
    case 'theme-zip': { const t = W.themes.find((x) => x.id === v); ctx.download(`${t.name.replace(/[^\w؀-ۿ-]+/g, '-')}.zip`, await themeZip(t)); return; }
    case 'theme-del': { if (!confirm('حذف هذا الثيم؟')) return; await store.delTheme(v); W.themes = null; return ctx.renderPanel(); }
    default:
  }
}
async function onChange(e) {
  const f = e.target.closest('[data-awf]'); if (!f || !f.files?.length) return; const key = f.dataset.awf, files = [...f.files]; f.value = '';
  if (key === 'anchor') {
    W.busy = 'anchor'; try { const s = await shrink(files[0], { maxW: 1000 }); await putSlot('_anchor', { blob: s.blob, w: s.w, h: s.h, bytes: s.blob.size, transparent: false, bg: 'none', at: Date.now() }); ctx.toast('حُفظت صورة الأسلوب ✓'); } catch { ctx.toast('تعذّر قراءة الصورة', 'err'); }
    W.busy = null; return ctx.renderPanel();
  }
  if (key === 'bulk') { for (const file of files) W.bulk.items.push({ file, url: URL.createObjectURL(file), slot: null }); return ctx.renderPanel(); }
  if (key === 'theme-zip') return importZip(files[0]);
  if (key.startsWith('slot:')) return handleUpload(key.slice(5), files[0]);
}
function onInput(e) {
  const t = e.target;
  if (t.dataset.awi) { const k = t.dataset.awi; persist((a) => { if (k === 'initials') a.opts.initials = t.value; else a[k] = t.value; }); if (k === 'initials') { /* no re-render while typing */ } return; }
  if (t.dataset.awr) {
    const d = ctx.D(), v = +t.value, out = t.closest('label').querySelector('b'); out.textContent = `${Math.round(v * 100)}٪`;
    if (t.dataset.awr === 'motion') d.motion = { ...(d.motion || {}), dist: v, speed: 1 / Math.max(0.6, Math.min(1.4, v)) }; else (d.nameStyle ||= {}).scale = v;
    ctx.commit(false);
  }
}
const onFocus = (e) => { if (e.target.matches?.('[data-aw-sel]')) e.target.select(); };

let wired = false;
export function init(c) {
  ctx = c; if (wired) return; wired = true;
  document.addEventListener('click', (e) => { if (e.target.closest('.aw')) onClick(e); });
  document.addEventListener('change', (e) => { if (e.target.closest('.aw')) onChange(e); });
  document.addEventListener('input', (e) => { if (e.target.closest('.aw')) onInput(e); });
  document.addEventListener('focusin', (e) => { if (e.target.closest?.('.aw')) onFocus(e); });
}
export const reset = () => { W.ready = false; W.bulk = { open: false, items: [], sel: -1 }; W.themes = null; };
export { W as _state };
